import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Film,
  Heart,
  MessageCircle,
  Minus,
  Music2,
  Pause,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  Sun,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { PAGE_INFO, Recipe } from '../data/benelgaData';
import type { SiteWhatsAppSettings } from '../utils/catalogStore';
import { trackLeadConversion, trackRecipeShare } from '../utils/analyticsEngine';
import {
  isRunningInNativeApk,
  printRecipeDocument,
  setDeviceKeepAwake,
  shareContentUniversal,
  speakStepPortuguese,
  stopSpeakingStep,
} from '../utils/firebaseCloud';
import { toThumb } from '../utils/media';
import { buildWhatsAppUrl, hasConfiguredWhatsApp } from '../utils/whatsappHelper';
import {
  buildShoppingListText,
  extractStepSmartTimer,
  formatCountdown,
  formatSmartQuantity,
  getRecipeCompletionInfo,
  getRelatedRecipes,
  loadRecipeProgress,
  matchStepIngredients,
  playTimerChime,
  saveRecipeProgress,
} from '../utils/smartKitchen';

interface RecipeModalProps {
  recipe: Recipe | null;
  recipes: Recipe[];
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelectRecipe: (recipe: Recipe) => void;
  onClose: () => void;
  onProgressUpdate?: () => void;
  whatsapp?: SiteWhatsAppSettings;
}

interface ActiveTimerState {
  label: string;
  remainingSec: number;
  totalSec: number;
  running: boolean;
}

interface FlatStep {
  key: string;
  groupTitle?: string;
  stepNumInGroup: number;
  globalIndex: number;
  text: string;
}

const CATEGORY_LABELS: Record<Recipe['category'], string> = {
  doces: 'Doces & Bebidas',
  petiscos: 'Petiscos',
  peixe: 'Peixe & Polvo',
  carnes: 'Carnes & Tacho',
  angola: 'Raízes de Angola',
};

const SCALE_PRESETS = [0.5, 1, 1.5, 2, 3];
const QUICK_TIMERS_MIN = [3, 5, 10, 15, 20];

export const RecipeModal: React.FC<RecipeModalProps> = ({
  recipe,
  recipes,
  isSaved,
  onToggleSave,
  onSelectRecipe,
  onClose,
  onProgressUpdate,
  whatsapp,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const onProgressUpdateRef = useRef(onProgressUpdate);
  const hydratedRecipeIdRef = useRef<string | null>(null);
  onProgressUpdateRef.current = onProgressUpdate;

  const [activePhoto, setActivePhoto] = useState(0);
  const [customServings, setCustomServings] = useState(1);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [doneSteps, setDoneSteps] = useState<Record<string, boolean>>({});
  const [activeStepKey, setActiveStepKey] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'full' | 'guided'>('full');
  const [guidedIndex, setGuidedIndex] = useState(0);
  const [timer, setTimer] = useState<ActiveTimerState | null>(null);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [wakeActive, setWakeActive] = useState(false);
  const [copiedState, setCopiedState] = useState<'none' | 'missing' | 'all'>('none');

  const stopSpeech = useCallback(() => {
    stopSpeakingStep();
    setSpeakingKey(null);
  }, []);

  const releaseWakeLock = useCallback(async () => {
    setDeviceKeepAwake(false);
    try {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    } catch {
      // ignore
    }
    setWakeActive(false);
  }, []);

  useEffect(() => {
    if (!recipe) {
      hydratedRecipeIdRef.current = null;
      stopSpeech();
      releaseWakeLock();
      return;
    }
    const saved = loadRecipeProgress(recipe.id);
    hydratedRecipeIdRef.current = recipe.id;
    setActivePhoto(0);
    setCustomServings(saved.customServings ?? recipe.servingsBase ?? 1);
    setCheckedMap(saved.checkedMap ?? {});
    setDoneSteps(saved.doneSteps ?? {});
    setActiveStepKey(null);
    setViewMode('full');
    setGuidedIndex(0);
    setCopiedState('none');
    stopSpeech();
    if (sheetRef.current) {
      sheetRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [recipe?.id, stopSpeech, releaseWakeLock]);

  const persistProgress = useCallback(
    (
      targetRecipe: Recipe,
      nextChecked: Record<string, boolean>,
      nextDone: Record<string, boolean>,
      nextServings: number
    ) => {
      if (hydratedRecipeIdRef.current !== targetRecipe.id) return;
      const base = targetRecipe.servingsBase ?? 1;
      saveRecipeProgress(targetRecipe.id, {
        checkedMap: nextChecked,
        doneSteps: nextDone,
        customServings: nextServings !== base ? nextServings : undefined,
      });
      onProgressUpdateRef.current?.();
    },
    []
  );

  useEffect(() => {
    if (!timer || !timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev || !prev.running) return prev;
        if (prev.remainingSec <= 1) {
          playTimerChime();
          return { ...prev, remainingSec: 0, running: false };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer?.running]);

  useEffect(() => {
    if (!recipe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [recipe, onClose]);

  useEffect(() => {
    return () => {
      stopSpeech();
      releaseWakeLock();
    };
  }, [stopSpeech, releaseWakeLock]);

  const flatSteps = useMemo<FlatStep[]>(() => {
    if (!recipe) return [];
    const list: FlatStep[] = [];
    let globalIndex = 0;
    recipe.stepGroups.forEach((group, sgIdx) => {
      group.steps.forEach((text, sIdx) => {
        list.push({
          key: `${sgIdx}-${sIdx}`,
          groupTitle: group.title,
          stepNumInGroup: sIdx + 1,
          globalIndex,
          text,
        });
        globalIndex += 1;
      });
    });
    return list;
  }, [recipe]);

  const recipeIndex = useMemo(() => {
    if (!recipe) return -1;
    return recipes.findIndex((r) => r.id === recipe.id);
  }, [recipe, recipes]);

  const scale = useMemo(() => {
    if (!recipe || !recipe.servingsBase || recipe.servingsBase <= 0) return 1;
    return customServings / recipe.servingsBase;
  }, [recipe, customServings]);

  const relatedRecipes = useMemo(() => {
    if (!recipe) return [];
    return getRelatedRecipes(recipe, recipes, 3);
  }, [recipe, recipes]);

  if (!recipe) return null;

  const hasWrittenRecipe =
    recipe.ingredientGroups.length > 0 && recipe.stepGroups.length > 0;
  const baseServings = recipe.servingsBase ?? 1;
  const servingsLabel = recipe.servingsLabel ?? 'doses';

  const completion = getRecipeCompletionInfo(recipe, {
    checkedMap,
    doneSteps,
    customServings,
  });

  const ingProgressPct =
    completion.totalIngredients > 0
      ? Math.round((completion.checkedCount / completion.totalIngredients) * 100)
      : 0;
  const missingCount = Math.max(0, completion.totalIngredients - completion.checkedCount);

  const handleStepRecipe = (delta: number) => {
    if (recipes.length === 0 || recipeIndex < 0) return;
    const nextIdx = (recipeIndex + delta + recipes.length) % recipes.length;
    onSelectRecipe(recipes[nextIdx]);
  };

  const handleStepPhoto = (delta: number) => {
    if (recipe.images.length <= 1) return;
    setActivePhoto((prev) => (prev + delta + recipe.images.length) % recipe.images.length);
  };

  const handleUpdateServings = (nextVal: number) => {
    const clamped = Math.min(30, Math.max(1, nextVal));
    setCustomServings(clamped);
    persistProgress(recipe, checkedMap, doneSteps, clamped);
  };

  const handleToggleIngredient = (key: string) => {
    const next = { ...checkedMap, [key]: !checkedMap[key] };
    setCheckedMap(next);
    persistProgress(recipe, next, doneSteps, customServings);
  };

  const handleToggleAllIngredients = () => {
    if (completion.checkedCount === completion.totalIngredients) {
      setCheckedMap({});
      persistProgress(recipe, {}, doneSteps, customServings);
    } else {
      const next: Record<string, boolean> = {};
      recipe.ingredientGroups.forEach((g, gIdx) => {
        g.items.forEach((_, iIdx) => {
          next[`${gIdx}-${iIdx}`] = true;
        });
      });
      setCheckedMap(next);
      persistProgress(recipe, next, doneSteps, customServings);
    }
  };

  const handleToggleDoneStep = (stepKey: string, nextFlatIndex?: number) => {
    const willBeDone = !doneSteps[stepKey];
    const next = { ...doneSteps, [stepKey]: willBeDone };
    setDoneSteps(next);
    persistProgress(recipe, checkedMap, next, customServings);
    if (willBeDone && nextFlatIndex !== undefined && nextFlatIndex < flatSteps.length) {
      setActiveStepKey(flatSteps[nextFlatIndex].key);
      if (viewMode === 'guided') {
        setGuidedIndex(nextFlatIndex);
      }
    }
  };

  const handleStartTimer = (seconds: number, label: string) => {
    setTimer({
      label,
      remainingSec: seconds,
      totalSec: seconds,
      running: true,
    });
  };

  const handleSpeakStep = (key: string, text: string) => {
    if (speakingKey === key) {
      stopSpeech();
      return;
    }
    const started = speakStepPortuguese(text);
    setSpeakingKey(started ? key : null);
  };

  const handleToggleWakeLock = async () => {
    if (wakeActive) {
      await releaseWakeLock();
      return;
    }
    if (isRunningInNativeApk()) {
      setDeviceKeepAwake(true);
      setWakeActive(true);
      return;
    }
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        const sentinel = await nav.wakeLock.request('screen');
        wakeLockRef.current = sentinel;
        setWakeActive(true);
      } else {
        setWakeActive(true);
      }
    } catch {
      setWakeActive(false);
    }
  };

  const onlyMissing = completion.checkedCount > 0 && missingCount > 0;
  const shoppingText = buildShoppingListText(
    recipe,
    scale,
    customServings,
    checkedMap,
    onlyMissing
  );

  const handleCopyShoppingList = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shoppingText);
      }
      setCopiedState(onlyMissing ? 'missing' : 'all');
      trackRecipeShare(
        { id: recipe.id, title: recipe.title, category: recipe.category },
        'shopping_list_copy'
      );
      window.setTimeout(() => setCopiedState('none'), 2200);
    } catch {
      setCopiedState('none');
    }
  };

  const shareText = encodeURIComponent(
    `Publicação original de Receitas da Benelga: ${recipe.title} — ${recipe.facebookUrl}`
  );
  const waShoppingUrl = `https://wa.me/?text=${encodeURIComponent(shoppingText)}`;
  const activeGuidedStep = flatSteps[guidedIndex] ?? flatSteps[0];
  const timerPct =
    timer && timer.totalSec > 0
      ? Math.round(((timer.totalSec - timer.remainingSec) / timer.totalSec) * 100)
      : 0;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        className="modal-sheet rmodal-sheet"
        style={{ '--rmodal-accent': recipe.accentColor } as React.CSSProperties}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Frosted Apple Command Bar */}
        <header className="rmodal-topbar">
          <div className="rmodal-topbar-left">
            <div className="rmodal-recipe-nav">
              <button
                type="button"
                className="rmodal-icon-btn"
                onClick={() => handleStepRecipe(-1)}
                aria-label="Publicação anterior"
                title="Publicação anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="rmodal-recipe-counter">
                Nº {recipe.number} • {recipeIndex + 1}/{recipes.length}
              </span>
              <button
                type="button"
                className="rmodal-icon-btn"
                onClick={() => handleStepRecipe(1)}
                aria-label="Próxima publicação"
                title="Próxima publicação"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <span className="rmodal-cat-tag">{CATEGORY_LABELS[recipe.category]}</span>
          </div>

          {hasWrittenRecipe && (
            <div className="rmodal-mode-switch" role="tablist" aria-label="Modo de leitura">
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'full'}
                className={`rmodal-mode-btn ${viewMode === 'full' ? 'active' : ''}`}
                onClick={() => setViewMode('full')}
              >
                Ficha Original
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'guided'}
                className={`rmodal-mode-btn ${viewMode === 'guided' ? 'active' : ''}`}
                onClick={() => setViewMode('guided')}
              >
                Modo Guiado
              </button>
            </div>
          )}

          <div className="rmodal-topbar-right">
            {hasWrittenRecipe && (
              <button
                type="button"
                className={`rmodal-pill-btn rmodal-wake-btn ${wakeActive ? 'active' : ''}`}
                onClick={handleToggleWakeLock}
                title="Manter o ecrã aceso enquanto cozinha"
                aria-pressed={wakeActive}
              >
                <Sun size={14} />
                <span>{wakeActive ? 'Aceso' : 'Ecrã'}</span>
              </button>
            )}

            <button
              type="button"
              className={`rmodal-pill-btn rmodal-save-btn ${isSaved ? 'saved' : ''}`}
              onClick={() => onToggleSave(recipe.id)}
              aria-label={isSaved ? 'Remover do Meu Caderno' : 'Guardar no Meu Caderno'}
            >
              <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Guardada' : 'Guardar'}</span>
            </button>

            <button
              type="button"
              className="rmodal-icon-btn"
              onClick={() => printRecipeDocument(recipe.title)}
              aria-label="Imprimir publicação"
              title="Imprimir ficha"
            >
              <Printer size={15} />
            </button>

            <button
              type="button"
              className="rmodal-icon-btn rmodal-close-btn"
              onClick={onClose}
              aria-label="Fechar janela"
            >
              <X size={18} />
            </button>
          </div>

          {hasWrittenRecipe && (
            <div className="rmodal-top-progress" aria-hidden="true">
              <div
                className="rmodal-top-progress-fill"
                style={{ width: `${completion.pct}%` }}
              />
            </div>
          )}
        </header>

        {/* Live Floating Kitchen Countdown Bar */}
        {timer && (
          <div
            className={`rmodal-timer-bar ${timer.remainingSec === 0 ? 'is-done' : ''}`}
            role="status"
            aria-live="polite"
          >
            <div className="rmodal-timer-info">
              <span className="rmodal-timer-icon">
                <Timer size={16} />
              </span>
              <div>
                <small>{timer.remainingSec === 0 ? 'Tempo concluído!' : timer.label}</small>
                <strong className="rmodal-timer-digits">
                  {formatCountdown(timer.remainingSec)}
                </strong>
              </div>
            </div>

            <div className="rmodal-timer-track" aria-hidden="true">
              <div className="rmodal-timer-fill" style={{ width: `${timerPct}%` }} />
            </div>

            <div className="rmodal-timer-controls">
              <button
                type="button"
                onClick={() =>
                  setTimer((p) =>
                    p ? { ...p, remainingSec: Math.max(0, p.remainingSec - 60) } : null
                  )
                }
              >
                -1m
              </button>
              <button
                type="button"
                onClick={() =>
                  setTimer((p) =>
                    p
                      ? {
                          ...p,
                          remainingSec: p.remainingSec + 60,
                          totalSec: Math.max(p.totalSec, p.remainingSec + 60),
                        }
                      : null
                  )
                }
              >
                +1m
              </button>
              <button
                type="button"
                className="rmodal-timer-play"
                onClick={() =>
                  setTimer((p) => (p ? { ...p, running: !p.running } : null))
                }
                aria-label={timer.running ? 'Pausar temporizador' : 'Retomar temporizador'}
              >
                {timer.running ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
              </button>
              <button
                type="button"
                className="rmodal-timer-dismiss"
                onClick={() => setTimer(null)}
                aria-label="Fechar temporizador"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        <div className="rmodal-body">
          {/* 2-Card Apple Bento Hero Row */}
          <div className="rmodal-hero-bento">
            <div className="rmodal-photo-card">
              <div className="rmodal-photo-frame">
                <img src={recipe.images[activePhoto]} alt={recipe.alt} />
                <div className="rmodal-photo-shade" aria-hidden="true" />
                {recipe.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="rmodal-photo-arrow prev"
                      onClick={() => handleStepPhoto(-1)}
                      aria-label="Foto anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="rmodal-photo-arrow next"
                      onClick={() => handleStepPhoto(1)}
                      aria-label="Próxima foto"
                    >
                      <ChevronRight size={18} />
                    </button>
                    <span className="rmodal-photo-counter">
                      {String(activePhoto + 1).padStart(2, '0')} /{' '}
                      {String(recipe.images.length).padStart(2, '0')}
                    </span>
                  </>
                )}
              </div>

              {recipe.images.length > 1 && (
                <div className="rmodal-thumbs" role="group" aria-label="Fotos originais">
                  {recipe.images.map((img, i) => (
                    <button
                      key={img}
                      type="button"
                      className={`rmodal-thumb ${activePhoto === i ? 'active' : ''}`}
                      onClick={() => setActivePhoto(i)}
                      aria-label={`Ver foto ${i + 1}`}
                    >
                      <img
                        src={toThumb(img)}
                        alt={`${recipe.shortTitle} foto ${i + 1}`}
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rmodal-identity-card">
              <div className="rmodal-identity-meta">
                <span
                  className={`badge ${hasWrittenRecipe ? 'badge-written' : 'badge-special'}`}
                >
                  {recipe.formatLabel}
                </span>
                <span className="rmodal-date">{recipe.datePosted}</span>
              </div>

              <h2 id="recipe-modal-title" className="rmodal-title">
                {recipe.title}
              </h2>

              <p className="rmodal-intro">{recipe.intro}</p>

              {recipe.verbatimQuote && (
                <blockquote className="rmodal-quote">“{recipe.verbatimQuote}”</blockquote>
              )}

              <div className="rmodal-specs-grid">
                {hasWrittenRecipe ? (
                  <>
                    <div className="rmodal-spec-tile">
                      <Calendar size={14} className="rmodal-spec-icon" />
                      <small>Publicação</small>
                      <strong>{recipe.datePosted}</strong>
                    </div>
                    <div className="rmodal-spec-tile">
                      <Users size={14} className="rmodal-spec-icon" />
                      <small>Base Original</small>
                      <strong>
                        {customServings} {servingsLabel}
                      </strong>
                    </div>
                    <div className="rmodal-spec-tile">
                      <Check size={14} className="rmodal-spec-icon" />
                      <small>Receita</small>
                      <strong>
                        {completion.totalIngredients} ingr. • {completion.totalSteps} passos
                      </strong>
                    </div>
                    <div className="rmodal-spec-tile is-accent">
                      <Timer size={14} className="rmodal-spec-icon" />
                      <small>Progresso</small>
                      <strong className="rmodal-mono-val">{completion.pct}%</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rmodal-spec-tile">
                      <Film size={14} className="rmodal-spec-icon" />
                      <small>Formato</small>
                      <strong>{recipe.reelUrl ? 'Vídeo / Reel' : 'Fotografia'}</strong>
                    </div>
                    <div className="rmodal-spec-tile">
                      <Calendar size={14} className="rmodal-spec-icon" />
                      <small>Publicação</small>
                      <strong>{recipe.datePosted}</strong>
                    </div>
                    <div className="rmodal-spec-tile">
                      <Eye size={14} className="rmodal-spec-icon" />
                      <small>Registo</small>
                      <strong>{recipe.views ?? 'Álbum Oficial'}</strong>
                    </div>
                    <div className="rmodal-spec-tile is-accent">
                      <ExternalLink size={14} className="rmodal-spec-icon" />
                      <small>Página</small>
                      <strong>Receitas da Benelga</strong>
                    </div>
                  </>
                )}
              </div>

              <div className="rmodal-identity-links">
                {hasConfiguredWhatsApp(whatsapp) && whatsapp && (
                  <a
                    href={buildWhatsAppUrl(whatsapp, 'recipe', { recipeTitle: recipe.title })}
                    target="_blank"
                    rel="noreferrer"
                    className="rmodal-inline-action"
                    style={{
                      background: '#e6f6ec',
                      borderColor: 'rgba(31, 139, 76, 0.35)',
                      color: '#176c3a',
                    }}
                    onClick={() =>
                      trackLeadConversion({
                        channel: 'whatsapp',
                        intent: 'recipe_modal',
                        recipeId: recipe.id,
                        recipeTitle: recipe.title,
                      })
                    }
                  >
                    <MessageCircle size={14} />
                    <span>Perguntar no WhatsApp</span>
                  </a>
                )}
                <a
                  href={`https://wa.me/?text=${shareText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rmodal-inline-action"
                  onClick={(e) => {
                    trackRecipeShare(
                      { id: recipe.id, title: recipe.title, category: recipe.category },
                      'recipe_modal'
                    );
                    if (isRunningInNativeApk()) {
                      e.preventDefault();
                      void shareContentUniversal(
                        recipe.title,
                        `Publicação original de Receitas da Benelga: ${recipe.title} — https://receitasdabenelga.com/?receita=${encodeURIComponent(recipe.id)}`
                      );
                    }
                  }}
                >
                  <Share2 size={14} />
                  <span>Partilhar</span>
                </a>
                <a
                  href={recipe.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rmodal-inline-action"
                >
                  <ExternalLink size={14} />
                  <span>Original no Facebook</span>
                </a>
                {recipe.reelUrl && recipe.reelUrl !== recipe.facebookUrl && (
                  <a
                    href={recipe.reelUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rmodal-inline-action"
                  >
                    <Play size={14} />
                    <span>Ver Reel</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Written Recipe Interactive Workspace OR Authentic Non-Written Publication Card */}
          {hasWrittenRecipe ? (
            viewMode === 'full' ? (
              <div className="rmodal-workspace">
                {/* Left Card — Original Ingredients & Portion Scaler */}
                <section className="rmodal-card rmodal-ingredients-card">
                  <div className="rmodal-card-head">
                    <div>
                      <span className="rmodal-card-kicker">Texto Original da Cláudia</span>
                      <h3 className="rmodal-card-title">Ingredientes Originais</h3>
                    </div>
                    <button
                      type="button"
                      className="rmodal-link-btn"
                      onClick={handleToggleAllIngredients}
                    >
                      {completion.checkedCount === completion.totalIngredients
                        ? 'Limpar'
                        : 'Marcar tudo'}
                    </button>
                  </div>

                  <div className="smart-scaler-box">
                    <div className="smart-scaler-row">
                      <div>
                        <span className="smart-scaler-label">Ajustar base original</span>
                        <div className="smart-scaler-value">
                          <strong>{customServings}</strong>
                          <span>{servingsLabel}</span>
                          <span className="smart-scale-badge">
                            {String(Math.round(scale * 100) / 100).replace('.', ',')}×
                          </span>
                        </div>
                      </div>

                      <div className="smart-stepper">
                        <button
                          type="button"
                          onClick={() => handleUpdateServings(customServings - 1)}
                          aria-label="Diminuir base"
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateServings(customServings + 1)}
                          aria-label="Aumentar base"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="smart-presets-row">
                      {SCALE_PRESETS.map((mult) => {
                        const target = Math.max(1, Math.round(baseServings * mult));
                        const active = Math.abs(scale - mult) < 0.08;
                        return (
                          <button
                            key={mult}
                            type="button"
                            className={`smart-preset-pill ${active ? 'active' : ''}`}
                            onClick={() => handleUpdateServings(target)}
                          >
                            {mult === 0.5 ? '½×' : `${String(mult).replace('.', ',')}×`}
                          </button>
                        );
                      })}
                      {customServings !== baseServings && (
                        <button
                          type="button"
                          className="smart-reset-pill"
                          onClick={() => handleUpdateServings(baseServings)}
                          title="Repor quantidades originais"
                        >
                          <RefreshCw size={12} />
                          <span>Repor</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rmodal-sub-progress">
                    <div className="ing-progress" style={{ margin: '0 0 0.45rem' }}>
                      <div className="ing-progress-fill" style={{ width: `${ingProgressPct}%` }} />
                    </div>
                    <span>
                      {completion.checkedCount}/{completion.totalIngredients} separados
                      {missingCount > 0 ? ` • faltam ${missingCount}` : ' • tudo pronto ✓'}
                    </span>
                  </div>

                  {recipe.ingredientGroups.map((group, gIdx) => (
                    <div key={group.title} className="rmodal-ing-group">
                      <h4 className="ing-group-title">{group.title}</h4>
                      <ul className="ing-list">
                        {group.items.map((ing, iIdx) => {
                          const key = `${gIdx}-${iIdx}`;
                          const checked = !!checkedMap[key];
                          const formatted =
                            ing.amount !== undefined
                              ? formatSmartQuantity(ing.amount, ing.unit, scale)
                              : null;
                          return (
                            <li
                              key={key}
                              className={`ing-item ${checked ? 'checked' : ''}`}
                              onClick={() => handleToggleIngredient(key)}
                            >
                              <span className="ing-check">{checked && <Check size={12} />}</span>
                              <span className="ing-text">
                                {formatted && (
                                  <strong className="ing-qty">
                                    {formatted.qtyText}
                                    {formatted.unitText ? ` ${formatted.unitText}` : ''}{' '}
                                  </strong>
                                )}
                                {ing.item}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}

                  <div className="smart-shopping-bar">
                    <span className="smart-shopping-status">
                      {onlyMissing
                        ? `Lista de compras (${missingCount} em falta)`
                        : `Lista completa (${completion.totalIngredients} itens)`}
                    </span>
                    <div className="smart-shopping-actions">
                      <button
                        type="button"
                        className="smart-shop-btn"
                        onClick={handleCopyShoppingList}
                      >
                        {copiedState !== 'none' ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedState !== 'none' ? 'Copiada!' : 'Copiar'}</span>
                      </button>
                      <a
                        href={waShoppingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="smart-shop-btn is-wa"
                        onClick={() =>
                          trackRecipeShare(
                            { id: recipe.id, title: recipe.title, category: recipe.category },
                            'shopping_list_whatsapp'
                          )
                        }
                      >
                        <MessageCircle size={14} />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </section>

                {/* Right Card — Original Preparation Steps */}
                <section className="rmodal-card rmodal-steps-card">
                  <div className="rmodal-card-head">
                    <div>
                      <span className="rmodal-card-kicker">
                        {completion.doneStepsCount}/{completion.totalSteps} passos concluídos
                      </span>
                      <h3 className="rmodal-card-title">Modo de Preparo Original</h3>
                    </div>
                    <button
                      type="button"
                      className="rmodal-guided-cta"
                      onClick={() => setViewMode('guided')}
                    >
                      <span>Modo Guiado</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  <div className="rmodal-quick-timers">
                    <span className="rmodal-qt-label">
                      <Timer size={13} /> Temporizador rápido:
                    </span>
                    <div className="rmodal-qt-pills">
                      {QUICK_TIMERS_MIN.map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => handleStartTimer(mins * 60, `Timer ${mins} min`)}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>

                  {recipe.stepGroups.map((group, sgIdx) => (
                    <div key={sgIdx} className="rmodal-step-group">
                      {group.title && <h4 className="ing-group-title">{group.title}</h4>}
                      {group.steps.map((step, sIdx) => {
                        const key = `${sgIdx}-${sIdx}`;
                        const isDone = !!doneSteps[key];
                        const isActive = activeStepKey === key;
                        const flatPos = flatSteps.findIndex((fs) => fs.key === key);
                        const matchedIngs = matchStepIngredients(step, recipe, scale);
                        const explicitTimer = extractStepSmartTimer(step);
                        const isSpeaking = speakingKey === key;

                        return (
                          <article
                            key={key}
                            className={`step-card ${isActive ? 'active' : ''} ${
                              isDone ? 'is-done' : ''
                            }`}
                            onClick={() => setActiveStepKey(isActive ? null : key)}
                          >
                            <button
                              type="button"
                              className={`step-num ${isDone ? 'is-done' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleDoneStep(key, flatPos + 1);
                              }}
                              aria-label={
                                isDone
                                  ? `Desmarcar passo ${sIdx + 1}`
                                  : `Concluir passo ${sIdx + 1}`
                              }
                              title={isDone ? 'Desmarcar passo' : 'Marcar passo concluído'}
                            >
                              {isDone ? <Check size={14} /> : sIdx + 1}
                            </button>

                            <div className="step-body">
                              <p className="step-text">{step}</p>

                              {matchedIngs.length > 0 && (
                                <div
                                  className="step-ing-chips"
                                  aria-label="Ingredientes deste passo"
                                >
                                  {matchedIngs.map((chip) => (
                                    <span key={chip.key} className="step-ing-chip">
                                      {chip.text}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <div className="step-smart-actions">
                                {explicitTimer && (
                                  <button
                                    type="button"
                                    className="step-action-pill is-timer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleStartTimer(
                                        explicitTimer.seconds,
                                        `Passo ${sIdx + 1} · ${explicitTimer.label}`
                                      );
                                    }}
                                  >
                                    <Timer size={12} />
                                    <span>{explicitTimer.label}</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  className={`step-action-pill ${isSpeaking ? 'is-speaking' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSpeakStep(key, step);
                                  }}
                                >
                                  {isSpeaking ? <VolumeX size={12} /> : <Volume2 size={12} />}
                                  <span>{isSpeaking ? 'Parar' : 'Ouvir'}</span>
                                </button>

                                <button
                                  type="button"
                                  className={`step-action-pill ${isDone ? 'is-completed' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleDoneStep(key, flatPos + 1);
                                  }}
                                >
                                  <Check size={12} />
                                  <span>{isDone ? 'Feito' : 'Concluir'}</span>
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ))}

                  {recipe.servingTip && (
                    <div className="rmodal-tip-block" style={{ marginTop: '0.85rem', marginBottom: 0 }}>
                      <strong>{recipe.servingTipTitle ?? 'Nota Original da Cláudia'}</strong>
                      <p>{recipe.servingTip}</p>
                    </div>
                  )}
                </section>
              </div>
            ) : (
              /* Hands-Free Guided Step-by-Step Stage */
              activeGuidedStep && (
                <section className="rmodal-guided-stage" aria-label="Modo Guiado passo a passo">
                  <div className="rmodal-guided-dots">
                    {flatSteps.map((st, idx) => {
                      const isDone = !!doneSteps[st.key];
                      return (
                        <button
                          key={st.key}
                          type="button"
                          className={`rmodal-guided-dot ${
                            idx === guidedIndex ? 'active' : ''
                          } ${isDone ? 'is-done' : ''}`}
                          onClick={() => setGuidedIndex(idx)}
                          aria-label={`Ir para passo ${idx + 1}`}
                        >
                          {isDone ? <Check size={12} /> : idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rmodal-guided-card">
                    <div className="rmodal-guided-meta">
                      <span className="rmodal-guided-badge">
                        Passo {String(guidedIndex + 1).padStart(2, '0')} de{' '}
                        {String(flatSteps.length).padStart(2, '0')}
                      </span>
                      {activeGuidedStep.groupTitle && (
                        <span className="rmodal-guided-group">{activeGuidedStep.groupTitle}</span>
                      )}
                    </div>

                    <p className="rmodal-guided-text">{activeGuidedStep.text}</p>

                    {(() => {
                      const matched = matchStepIngredients(activeGuidedStep.text, recipe, scale);
                      const gTimer = extractStepSmartTimer(activeGuidedStep.text);
                      const isSpk = speakingKey === activeGuidedStep.key;
                      return (
                        <>
                          {matched.length > 0 && (
                            <div className="step-ing-chips is-large">
                              {matched.map((chip) => (
                                <span key={chip.key} className="step-ing-chip">
                                  {chip.text}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="rmodal-guided-tools">
                            {gTimer && (
                              <button
                                type="button"
                                className="step-action-pill is-timer is-lg"
                                onClick={() =>
                                  handleStartTimer(
                                    gTimer.seconds,
                                    `Passo ${guidedIndex + 1} · ${gTimer.label}`
                                  )
                                }
                              >
                                <Timer size={15} />
                                <span>Iniciar {gTimer.label}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              className={`step-action-pill is-lg ${isSpk ? 'is-speaking' : ''}`}
                              onClick={() =>
                                handleSpeakStep(activeGuidedStep.key, activeGuidedStep.text)
                              }
                            >
                              {isSpk ? <VolumeX size={15} /> : <Volume2 size={15} />}
                              <span>{isSpk ? 'Parar leitura' : 'Ouvir Passo'}</span>
                            </button>
                          </div>
                        </>
                      );
                    })()}

                    <div className="rmodal-guided-nav">
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={guidedIndex === 0}
                        onClick={() => setGuidedIndex((i) => Math.max(0, i - 1))}
                      >
                        <ChevronLeft size={16} />
                        <span>Passo Anterior</span>
                      </button>

                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                          const isLast = guidedIndex === flatSteps.length - 1;
                          const next = { ...doneSteps, [activeGuidedStep.key]: true };
                          setDoneSteps(next);
                          persistProgress(recipe, checkedMap, next, customServings);
                          if (!isLast) {
                            setGuidedIndex((i) => i + 1);
                          } else {
                            setViewMode('full');
                          }
                        }}
                      >
                        <Check size={16} />
                        <span>
                          {guidedIndex === flatSteps.length - 1
                            ? 'Concluir Receita'
                            : 'Concluir & Próximo Passo'}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>
              )
            )
          ) : (
            <section className="rmodal-card rmodal-authentic-post-card">
              <div className="rmodal-card-head">
                <div>
                  <span className="rmodal-card-kicker">Registo Autêntico da Página</span>
                  <h3 className="rmodal-card-title">Registo Original • @receitasdabenelga</h3>
                </div>
                <Film size={18} className="rmodal-head-icon" aria-hidden="true" />
              </div>

              {(recipe.engagement || recipe.audio || recipe.videoDuration) && (
                <div className="rmodal-authentic-stats">
                  {recipe.engagement && (
                    <span className="rmodal-authentic-pill">
                      <Eye size={13} />
                      <span>{recipe.engagement}</span>
                    </span>
                  )}
                  {recipe.audio && (
                    <span className="rmodal-authentic-pill">
                      <Music2 size={13} />
                      <span>{recipe.audio}</span>
                    </span>
                  )}
                  {recipe.videoDuration && (
                    <span className="rmodal-authentic-pill">
                      <Clock size={13} />
                      <span>Duração: {recipe.videoDuration}</span>
                    </span>
                  )}
                </div>
              )}

              <p className="rmodal-authentic-note">
                Esta publicação foi partilhada originalmente por Cláudia Marinela na página
                Receitas da Benelga em formato de{' '}
                <strong>{recipe.reelUrl ? 'vídeo / Reel' : 'fotografia de álbum'}</strong>, sem
                lista escrita de ingredientes — mantemos apenas os ficheiros e textos 100%
                originais da autora, sem nada inventado.
              </p>

              <div className="rmodal-authentic-actions">
                {hasConfiguredWhatsApp(whatsapp) && whatsapp && (
                  <a
                    href={buildWhatsAppUrl(whatsapp, 'recipe', { recipeTitle: recipe.title })}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                    style={{
                      background: '#e6f6ec',
                      borderColor: 'rgba(31, 139, 76, 0.35)',
                      color: '#176c3a',
                    }}
                    onClick={() =>
                      trackLeadConversion({
                        channel: 'whatsapp',
                        intent: 'recipe_modal_post',
                        recipeId: recipe.id,
                        recipeTitle: recipe.title,
                      })
                    }
                  >
                    <MessageCircle size={15} />
                    <span>Perguntar no WhatsApp</span>
                  </a>
                )}
                <a
                  href={recipe.reelUrl ?? recipe.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                >
                  {recipe.reelUrl ? <Play size={15} fill="currentColor" /> : <ExternalLink size={15} />}
                  <span>
                    {recipe.reelUrl
                      ? 'Assistir Vídeo Original no Facebook'
                      : 'Abrir Publicação Original no Facebook'}
                  </span>
                </a>
                <a
                  href={PAGE_INFO.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary"
                >
                  <Youtube size={15} />
                  <span>Canal YouTube @receitasdabenelga1</span>
                </a>
              </div>
            </section>
          )}

          {/* Clean Related Original Publications Grid */}
          <section className="rmodal-card rmodal-related-section">
            <div className="rmodal-card-head">
              <div>
                <span className="rmodal-card-kicker">Arquivo @receitasdabenelga</span>
                <h3 className="rmodal-card-title">Mais Publicações Originais da Cláudia</h3>
              </div>
            </div>

            <div className="rmodal-related-grid">
              {relatedRecipes.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  className="rmodal-related-card"
                  onClick={() => onSelectRecipe(rel)}
                >
                  <img
                    src={toThumb(rel.images[0])}
                    alt={rel.shortTitle}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="rmodal-related-info">
                    <span className="rmodal-related-code">
                      Nº {rel.number} • {rel.datePosted}
                    </span>
                    <strong>{rel.shortTitle}</strong>
                  </div>
                  <ArrowRight size={15} className="rmodal-related-arrow" aria-hidden="true" />
                </button>
              ))}
            </div>

            {recipe.hashtags.length > 0 && (
              <div className="rmodal-tags-row">
                {recipe.hashtags.map((tag) => (
                  <span key={tag} className="rmodal-hash-pill">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
