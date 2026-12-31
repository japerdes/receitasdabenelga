import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Heart,
  Lightbulb,
  MessageCircle,
  Minus,
  Pause,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  Sparkles,
  Sun,
  Timer,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Recipe } from '../data/benelgaData';
import { toThumb } from '../utils/media';
import {
  buildShoppingListText,
  extractStepSmartTimer,
  formatCountdown,
  formatSmartQuantity,
  getRecipeCompletionInfo,
  getRelatedRecipes,
  getSmartChefInsights,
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
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    setSpeakingKey(null);
  }, []);

  const releaseWakeLock = useCallback(async () => {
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

  // Load saved kitchen progress whenever the active recipe changes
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
    setCustomServings(saved.customServings ?? recipe.servingsBase);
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

  // Persist progress to localStorage without triggering render loops
  const persistProgress = useCallback(
    (
      targetRecipe: Recipe,
      nextChecked: Record<string, boolean>,
      nextDone: Record<string, boolean>,
      nextServings: number
    ) => {
      if (hydratedRecipeIdRef.current !== targetRecipe.id) return;
      saveRecipeProgress(targetRecipe.id, {
        checkedMap: nextChecked,
        doneSteps: nextDone,
        customServings: nextServings !== targetRecipe.servingsBase ? nextServings : undefined,
      });
      onProgressUpdateRef.current?.();
    },
    []
  );

  // Live countdown timer loop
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

  // Escape & arrow navigation shortcuts
  useEffect(() => {
    if (!recipe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [recipe, onClose]);

  // Cleanup speech and wake lock on unmount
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
    if (!recipe || recipe.servingsBase <= 0) return 1;
    return customServings / recipe.servingsBase;
  }, [recipe, customServings]);

  const insights = useMemo(() => {
    if (!recipe) return null;
    return getSmartChefInsights(recipe, scale);
  }, [recipe, scale]);

  const relatedRecipes = useMemo(() => {
    if (!recipe) return [];
    return getRelatedRecipes(recipe, recipes, 3);
  }, [recipe, recipes]);

  if (!recipe || !insights) return null;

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
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (speakingKey === key) {
        stopSpeech();
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-PT';
      utter.rate = 0.98;
      utter.onend = () => setSpeakingKey(null);
      utter.onerror = () => setSpeakingKey(null);
      setSpeakingKey(key);
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeakingKey(null);
    }
  };

  const handleToggleWakeLock = async () => {
    if (wakeActive) {
      await releaseWakeLock();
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
      window.setTimeout(() => setCopiedState('none'), 2200);
    } catch {
      setCopiedState('none');
    }
  };

  const shareText = encodeURIComponent(
    `Adorei esta receita de Receitas da Benelga: ${recipe.title}! Vê o original em ${recipe.facebookUrl}`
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
                aria-label="Receita anterior"
                title="Receita anterior"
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
                aria-label="Próxima receita"
                title="Próxima receita"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <span className="rmodal-cat-tag">{CATEGORY_LABELS[recipe.category]}</span>
          </div>

          <div className="rmodal-mode-switch" role="tablist" aria-label="Modo de leitura">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'full'}
              className={`rmodal-mode-btn ${viewMode === 'full' ? 'active' : ''}`}
              onClick={() => setViewMode('full')}
            >
              Ficha Inteligente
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

          <div className="rmodal-topbar-right">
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
              onClick={() => window.print()}
              aria-label="Imprimir receita"
              title="Imprimir ficha"
            >
              <Printer size={15} />
            </button>

            <button
              type="button"
              className="rmodal-icon-btn rmodal-close-btn"
              onClick={onClose}
              aria-label="Fechar receita"
            >
              <X size={18} />
            </button>
          </div>

          <div className="rmodal-top-progress" aria-hidden="true">
            <div
              className="rmodal-top-progress-fill"
              style={{ width: `${completion.pct}%` }}
            />
          </div>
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
                <div className="rmodal-thumbs" role="group" aria-label="Fotos da receita">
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
                  className={`badge ${
                    recipe.format === 'escrita' ? 'badge-written' : 'badge-special'
                  }`}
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
                <div className="rmodal-spec-tile">
                  <Clock size={14} className="rmodal-spec-icon" />
                  <small>Tempo</small>
                  <strong>{recipe.prepTime}</strong>
                </div>
                <div className="rmodal-spec-tile">
                  <Users size={14} className="rmodal-spec-icon" />
                  <small>Rendimento</small>
                  <strong>
                    {customServings} {recipe.servingsLabel}
                  </strong>
                </div>
                <div className="rmodal-spec-tile">
                  <Sparkles size={14} className="rmodal-spec-icon" />
                  <small>Dificuldade</small>
                  <strong>{recipe.difficulty}</strong>
                </div>
                <div className="rmodal-spec-tile is-accent">
                  <Check size={14} className="rmodal-spec-icon" />
                  <small>Progresso</small>
                  <strong className="rmodal-mono-val">{completion.pct}%</strong>
                </div>
              </div>

              <div className="rmodal-identity-links">
                <a
                  href={`https://wa.me/?text=${shareText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rmodal-inline-action"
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
              </div>
            </div>
          </div>

          {/* Mode A — Ficha Inteligente */}
          {viewMode === 'full' ? (
            <div className="rmodal-workspace">
              {/* Left Card — Smart Ingredients & Portion Engine */}
              <section className="rmodal-card rmodal-ingredients-card">
                <div className="rmodal-card-head">
                  <div>
                    <span className="rmodal-card-kicker">Calculadora Inteligente</span>
                    <h3 className="rmodal-card-title">Ingredientes</h3>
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

                {/* Smart Precision Portion Engine */}
                <div className="smart-scaler-box">
                  <div className="smart-scaler-row">
                    <div>
                      <span className="smart-scaler-label">Ajustar rendimento</span>
                      <div className="smart-scaler-value">
                        <strong>{customServings}</strong>
                        <span>{recipe.servingsLabel}</span>
                        <span className="smart-scale-badge">
                          {String(Math.round(scale * 100) / 100).replace('.', ',')}×
                        </span>
                      </div>
                    </div>

                    <div className="smart-stepper">
                      <button
                        type="button"
                        onClick={() => handleUpdateServings(customServings - 1)}
                        aria-label="Diminuir rendimento"
                      >
                        <Minus size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateServings(customServings + 1)}
                        aria-label="Aumentar rendimento"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="smart-presets-row">
                    {SCALE_PRESETS.map((mult) => {
                      const target = Math.max(1, Math.round(recipe.servingsBase * mult));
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
                    {customServings !== recipe.servingsBase && (
                      <button
                        type="button"
                        className="smart-reset-pill"
                        onClick={() => handleUpdateServings(recipe.servingsBase)}
                        title="Repor porções originais"
                      >
                        <RefreshCw size={12} />
                        <span>Repor</span>
                      </button>
                    )}
                  </div>

                  {insights.scaleNote && (
                    <div className="smart-batch-note">
                      <AlertTriangle size={14} />
                      <span>{insights.scaleNote}</span>
                    </div>
                  )}
                </div>

                {/* Separation Progress */}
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

                {/* Smart Shopping List Bar */}
                <div className="smart-shopping-bar">
                  <span className="smart-shopping-status">
                    {onlyMissing
                      ? `Lista inteligente (${missingCount} em falta)`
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
                    >
                      <MessageCircle size={14} />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </section>

              {/* Right Card — Smart Linked Preparation Steps */}
              <section className="rmodal-card rmodal-steps-card">
                <div className="rmodal-card-head">
                  <div>
                    <span className="rmodal-card-kicker">
                      {completion.doneStepsCount}/{completion.totalSteps} passos concluídos
                    </span>
                    <h3 className="rmodal-card-title">Modo de Preparo</h3>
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

                {/* Quick Timer Strip */}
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
                      const smartTimer = extractStepSmartTimer(step);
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
                              isDone ? `Desmarcar passo ${sIdx + 1}` : `Concluir passo ${sIdx + 1}`
                            }
                            title={isDone ? 'Desmarcar passo' : 'Marcar passo concluído'}
                          >
                            {isDone ? <Check size={14} /> : sIdx + 1}
                          </button>

                          <div className="step-body">
                            <p className="step-text">{step}</p>

                            {matchedIngs.length > 0 && (
                              <div className="step-ing-chips" aria-label="Ingredientes deste passo">
                                {matchedIngs.map((chip) => (
                                  <span key={chip.key} className="step-ing-chip">
                                    {chip.text}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="step-smart-actions">
                              {smartTimer && (
                                <button
                                  type="button"
                                  className="step-action-pill is-timer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartTimer(
                                      smartTimer.seconds,
                                      `Passo ${sIdx + 1} · ${smartTimer.label}`
                                    );
                                  }}
                                >
                                  <Timer size={12} />
                                  <span>{smartTimer.label}</span>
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
              </section>
            </div>
          ) : (
            /* Mode B — Hands-Free Guided Step-by-Step Stage */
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
          )}

          {/* Bottom 2-Card Intelligence & Pairing Row */}
          <div className="rmodal-intelligence-grid">
            <section className="rmodal-card rmodal-assistant-card">
              <div className="rmodal-card-head">
                <div>
                  <span className="rmodal-card-kicker">Assistente Culinário</span>
                  <h3 className="rmodal-card-title">Dicas &amp; Substituições</h3>
                </div>
                <Lightbulb size={18} className="rmodal-head-icon" aria-hidden="true" />
              </div>

              <div className="rmodal-tip-block">
                <strong>Apresentação da Cláudia</strong>
                <p>{recipe.servingTip}</p>
              </div>

              <div className="rmodal-tip-block is-technique">
                <strong>Segredo Técnico</strong>
                <p>{insights.techniqueTip}</p>
              </div>

              <div className="rmodal-subs-wrap">
                <span className="rmodal-subs-kicker">Substituições inteligentes</span>
                <ul className="rmodal-subs-list">
                  {insights.substitutions.map((sub) => (
                    <li key={sub.from}>
                      <span className="sub-from">{sub.from}</span>
                      <ArrowRight size={12} className="sub-arrow" aria-hidden="true" />
                      <span className="sub-to">{sub.to}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="rmodal-card rmodal-pairing-card">
              <div className="rmodal-card-head">
                <div>
                  <span className="rmodal-card-kicker">Mesa Completa</span>
                  <h3 className="rmodal-card-title">Harmonização &amp; Combinações</h3>
                </div>
                <Sparkles size={18} className="rmodal-head-icon" aria-hidden="true" />
              </div>

              <p className="rmodal-pairing-note">{insights.pairing}</p>

              <div className="rmodal-related-list">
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
                        Nº {rel.number} • {rel.prepTime}
                      </span>
                      <strong>{rel.shortTitle}</strong>
                    </div>
                    <ArrowRight size={15} className="rmodal-related-arrow" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div className="rmodal-tags-row">
                {recipe.hashtags.map((tag) => (
                  <span key={tag} className="rmodal-hash-pill">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
