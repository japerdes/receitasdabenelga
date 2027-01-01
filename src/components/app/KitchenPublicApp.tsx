import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  CookingPot,
  ExternalLink,
  Heart,
  MessageCircle,
  Play,
  Search,
  Share2,
  Sparkles,
  Timer,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CATEGORY_OPTIONS, Recipe, RecipeCategory } from '../../data/benelgaData';
import type { SiteWhatsAppSettings } from '../../utils/catalogStore';
import { trackLeadConversion, trackRecipeShare, trackRecipeView } from '../../utils/analyticsEngine';
import {
  setDeviceKeepAwake,
  shareContentUniversal,
  speakStepPortuguese,
  stopSpeakingStep,
} from '../../utils/firebaseCloud';
import { toThumb } from '../../utils/media';
import { buildWhatsAppUrl, hasConfiguredWhatsApp } from '../../utils/whatsappHelper';
import {
  extractStepSmartTimer,
  formatSmartQuantity,
  matchStepIngredients,
} from '../../utils/smartKitchen';
import { ActiveLabTimer, KitchenToolsPanel } from './KitchenToolsPanel';

export type PublicAppTab = 'discover' | 'search' | 'tools' | 'saved';
type DiscoverFilter = 'all' | 'recipes' | 'tools' | 'collections';

interface KitchenPublicAppProps {
  recipes: Recipe[];
  activeTab: PublicAppTab;
  onTabChange: (tab: PublicAppTab) => void;
  resetPlayerKey: number;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  timers: ActiveLabTimer[];
  onAddTimer: (label: string, seconds: number) => void;
  onToggleTimer: (id: string) => void;
  onAdjustTimer: (id: string, deltaSec: number) => void;
  onRemoveTimer: (id: string) => void;
  onOpenLab: () => void;
  whatsapp?: SiteWhatsAppSettings;
  isOwner?: boolean;
}

const PANTRY_CHIPS = ['alho', 'banana', 'frango', 'polvo', 'limão', 'abacate', 'canela', 'queijo'];

const CAT_LABELS: Record<Recipe['category'], string> = {
  doces: 'Doces & Bebidas',
  petiscos: 'Petiscos',
  peixe: 'Peixe & Polvo',
  carnes: 'Carnes & Tacho',
  angola: 'Raízes de Angola',
};

export const KitchenPublicApp: React.FC<KitchenPublicAppProps> = ({
  recipes,
  activeTab,
  onTabChange,
  resetPlayerKey,
  savedIds,
  onToggleSave,
  timers,
  onAddTimer,
  onToggleTimer,
  onAdjustTimer,
  onRemoveTimer,
  onOpenLab,
  whatsapp,
  isOwner = false,
}) => {
  const [discoverFilter, setDiscoverFilter] = useState<DiscoverFilter>('all');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<RecipeCategory>('todas');
  const [pantryTag, setPantryTag] = useState<string | null>(null);

  // Active Step-by-Step Cooking Player (Dribbble Screen 3)
  const [playerRecipe, setPlayerRecipe] = useState<Recipe | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [scale, setScale] = useState(1);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Close the Step-by-Step Cooking Player whenever the user switches tabs via the dock
  useEffect(() => {
    setPlayerRecipe(null);
    setIsSpeaking(false);
    stopSpeakingStep();
  }, [activeTab, resetPlayerKey]);

  // Keep the screen awake automatically while cooking in the Step-by-Step Player
  useEffect(() => {
    setDeviceKeepAwake(Boolean(playerRecipe));
    return () => {
      setDeviceKeepAwake(false);
    };
  }, [playerRecipe]);

  const featuredWritten = useMemo(
    () => recipes.find((r) => r.format === 'escrita') ?? recipes[0],
    [recipes]
  );

  const writtenCount = useMemo(
    () => recipes.filter((r) => r.format === 'escrita').length,
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (activeTab === 'saved' && !savedIds.includes(r.id)) return false;
      if (categoryFilter === 'escritas' && r.format !== 'escrita') return false;
      if (
        categoryFilter !== 'todas' &&
        categoryFilter !== 'escritas' &&
        r.category !== categoryFilter &&
        !(r.secondaryCategories ?? []).includes(categoryFilter)
      ) {
        return false;
      }
      const haystack = [
        r.title,
        r.subtitle,
        r.verbatimQuote ?? '',
        r.hashtags.join(' '),
        ...r.ingredientGroups.flatMap((g) => g.items.map((i) => i.item)),
      ]
        .join(' ')
        .toLowerCase();
      if (pantryTag && !haystack.includes(pantryTag)) return false;
      if (q && !haystack.includes(q)) return false;
      return true;
    });
  }, [recipes, activeTab, savedIds, categoryFilter, pantryTag, query]);

  const flatSteps = useMemo(() => {
    if (!playerRecipe) return [];
    const list: Array<{ key: string; title: string; text: string }> = [];
    playerRecipe.stepGroups.forEach((g, gi) => {
      g.steps.forEach((text, si) => {
        list.push({
          key: `${gi}-${si}`,
          title: g.title || `Passo ${list.length + 1}`,
          text,
        });
      });
    });
    return list;
  }, [playerRecipe]);

  const openRecipePlayer = (recipe: Recipe) => {
    trackRecipeView({ id: recipe.id, title: recipe.title, category: recipe.category });
    setPlayerRecipe(recipe);
    setStepIdx(0);
    setScale(1);
    setDoneMap({});
    stopSpeakingStep();
    setIsSpeaking(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeakingStep();
      setIsSpeaking(false);
      return;
    }
    const started = speakStepPortuguese(text);
    setIsSpeaking(started);
  };

  // ---------------- Dribbble Screen 3 — Step-by-Step Cooking Player ----------------
  if (playerRecipe) {
    const isSaved = savedIds.includes(playerRecipe.id);
    const hasSteps = flatSteps.length > 0;
    const currentStep = flatSteps[stepIdx] ?? flatSteps[0];
    const progressPct = hasSteps ? Math.round(((stepIdx + 1) / flatSteps.length) * 100) : 100;
    const stepTimer = currentStep ? extractStepSmartTimer(currentStep.text) : null;
    const matchedIngs = currentStep
      ? matchStepIngredients(currentStep.text, playerRecipe, scale)
      : [];
    const baseServings = playerRecipe.servingsBase ?? 1;
    const scaledServings = Math.max(1, Math.round(baseServings * scale));

    return (
      <div className="kapp-container">
        <article className="kapp-player-overlay">
          <div className="kapp-player-hero">
            <img src={playerRecipe.images[0]} alt={playerRecipe.alt} />
            <div className="kapp-player-hero-shade" />
            <div className="kapp-player-top">
              <button
                type="button"
                className="kapp-circle-btn"
                onClick={() => {
                  stopSpeakingStep();
                  setIsSpeaking(false);
                  setPlayerRecipe(null);
                }}
                aria-label="Voltar à lista"
              >
                <ArrowLeft size={18} />
              </button>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="kapp-circle-btn"
                  onClick={() => {
                    trackRecipeShare(
                      {
                        id: playerRecipe.id,
                        title: playerRecipe.title,
                        category: playerRecipe.category,
                      },
                      'app_player'
                    );
                    const url = `https://receitasdabenelga.com/?receita=${encodeURIComponent(playerRecipe.id)}`;
                    void shareContentUniversal(
                      playerRecipe.title,
                      `Receita de Cláudia Marinela — ${playerRecipe.title}: ${url}`
                    );
                  }}
                  aria-label="Partilhar receita"
                  title="Partilhar receita"
                >
                  <Share2 size={17} />
                </button>
                <button
                  type="button"
                  className={`kapp-circle-btn ${isSaved ? 'is-saved' : ''}`}
                  onClick={() => onToggleSave(playerRecipe.id)}
                  aria-label={isSaved ? 'Remover das guardadas' : 'Guardar receita'}
                >
                  <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <h1 className="kapp-player-title">{playerRecipe.title}</h1>
          </div>

          <div className="kapp-player-meta-pill">
            <span>
              <Sparkles size={14} color="#f06449" />
              {playerRecipe.format === 'escrita'
                ? `${flatSteps.length} passos`
                : playerRecipe.views ?? playerRecipe.datePosted}
            </span>
            <span className="kapp-player-meta-sep" />
            <span>
              <Users size={14} color="#3e9e78" />
              {playerRecipe.format === 'escrita' && playerRecipe.servingsBase
                ? `${scaledServings} ${playerRecipe.servingsLabel ?? 'doses'}`
                : CAT_LABELS[playerRecipe.category]}
            </span>
          </div>

          <div className="kapp-player-body">
            {hasSteps && currentStep ? (
              <>
                <div className="kapp-step-header">
                  <div>
                    <div className="kapp-step-counter">
                      Passo {stepIdx + 1} / {flatSteps.length}
                    </div>
                    <h2 className="kapp-step-heading">{currentStep.title}</h2>
                  </div>

                  <button
                    type="button"
                    className="kapp-coral-play-btn"
                    onClick={() => handleToggleSpeak(currentStep.text)}
                    aria-label={isSpeaking ? 'Parar leitura do passo' : 'Ouvir passo em voz alta'}
                    title={isSpeaking ? 'Parar leitura' : 'Ouvir passo em português'}
                  >
                    {isSpeaking ? (
                      <VolumeX size={22} />
                    ) : (
                      <Play size={22} fill="currentColor" style={{ marginLeft: 2 }} />
                    )}
                  </button>
                </div>

                <div className="kapp-coral-progress">
                  <div
                    className="kapp-coral-progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="kapp-step-card-text">
                  <p style={{ margin: 0 }}>{currentStep.text}</p>
                  {matchedIngs.length > 0 && (
                    <div className="kapp-step-ing-chips">
                      {matchedIngs.map((chip) => (
                        <span key={chip.key} className="kapp-step-ing-chip">
                          {chip.text}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Horizontal Step Carousel with Coral Active Ring & ▲ Pointer */}
                <div className="kapp-step-strip" role="tablist" aria-label="Passos da receita">
                  {flatSteps.map((st, idx) => {
                    const isActive = idx === stepIdx;
                    const isDone = !!doneMap[st.key];
                    return (
                      <button
                        key={st.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`kapp-step-thumb ${isActive ? 'is-active' : ''} ${
                          isDone ? 'is-done' : ''
                        }`}
                        onClick={() => setStepIdx(idx)}
                      >
                        <strong>{isDone ? <Check size={16} /> : String(idx + 1).padStart(2, '0')}</strong>
                        <span>Passo</span>
                      </button>
                    );
                  })}
                </div>

                <div className="kapp-player-nav">
                  <div className="kapp-scale-row">
                    {[0.5, 1, 2, 3].map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`kapp-scale-btn ${scale === m ? 'is-active' : ''}`}
                        onClick={() => setScale(m)}
                      >
                        {m === 0.5 ? '½×' : `${m}×`}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {stepTimer && (
                      <button
                        type="button"
                        className="kapp-btn-mint"
                        onClick={() =>
                          onAddTimer(`${playerRecipe.shortTitle} · Passo ${stepIdx + 1}`, stepTimer.seconds)
                        }
                      >
                        <Timer size={15} />
                        <span>Iniciar {stepTimer.label}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="kapp-btn-ghost"
                      disabled={stepIdx === 0}
                      onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    >
                      <ChevronLeft size={16} />
                      <span>Anterior</span>
                    </button>

                    <button
                      type="button"
                      className="kapp-btn-coral"
                      onClick={() => {
                        setDoneMap((prev) => ({ ...prev, [currentStep.key]: true }));
                        if (stepIdx < flatSteps.length - 1) {
                          setStepIdx((i) => i + 1);
                        }
                      }}
                    >
                      {stepIdx === flatSteps.length - 1 ? (
                        <>
                          <Check size={16} />
                          <span>Concluir Receita</span>
                        </>
                      ) : (
                        <>
                          <span>Próximo Passo</span>
                          <ChevronRight size={16} />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Compact Full Ingredients List below Player */}
                <div
                  style={{
                    marginTop: '1.45rem',
                    background: 'rgba(255,255,255,0.72)',
                    borderRadius: 22,
                    padding: '1rem 1.2rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '0.6rem',
                    }}
                  >
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem' }}>
                      Ingredientes ({scale === 1 ? 'Base Original' : `${scale}× ajustada`})
                    </strong>
                    <button
                      type="button"
                      className="kapp-chip"
                      style={{ padding: '0.28rem 0.65rem' }}
                      onClick={() => handleToggleSpeak(currentStep.text)}
                    >
                      <Volume2 size={13} />
                      <span>{isSpeaking ? 'A ler…' : 'Ler passo'}</span>
                    </button>
                  </div>
                  {hasConfiguredWhatsApp(whatsapp) && whatsapp && (
                    <a
                      href={buildWhatsAppUrl(whatsapp, 'recipe', {
                        recipeTitle: playerRecipe.title,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="kapp-chip"
                      style={{
                        display: 'inline-flex',
                        marginBottom: '0.65rem',
                        background: '#e6f6ec',
                        color: '#176c3a',
                        borderColor: 'rgba(31, 139, 76, 0.35)',
                      }}
                      onClick={() =>
                        trackLeadConversion({
                          channel: 'whatsapp',
                          intent: 'app_player',
                          recipeId: playerRecipe.id,
                          recipeTitle: playerRecipe.title,
                        })
                      }
                    >
                      <MessageCircle size={13} />
                      <span>Dúvida no WhatsApp</span>
                    </a>
                  )}
                  <ul className="kapp-shop-list" style={{ maxHeight: 210 }}>
                    {playerRecipe.ingredientGroups.flatMap((g, gi) =>
                      g.items.map((ing, ii) => {
                        const q =
                          ing.amount !== undefined
                            ? formatSmartQuantity(ing.amount, ing.unit, scale)
                            : null;
                        return (
                          <li key={`${gi}-${ii}`} className="kapp-shop-item" style={{ background: '#fff' }}>
                            {q && (
                              <strong
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  color: 'var(--kapp-coral-deep)',
                                }}
                              >
                                {q.qtyText}
                                {q.unitText ? ` ${q.unitText}` : ''}
                              </strong>
                            )}
                            <span>{ing.item}</span>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              </>
            ) : (
              /* Authentic Non-Written Facebook Publication View inside App */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {playerRecipe.verbatimQuote && (
                  <blockquote
                    style={{
                      margin: 0,
                      fontFamily: 'var(--font-serif-apple)',
                      fontStyle: 'italic',
                      fontSize: '1.06rem',
                      lineHeight: 1.56,
                      background: 'rgba(255,255,255,0.82)',
                      padding: '1.05rem 1.25rem',
                      borderRadius: 20,
                      borderLeft: '4px solid #f06449',
                    }}
                  >
                    “{playerRecipe.verbatimQuote}”
                  </blockquote>
                )}

                <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--kapp-ink-soft)', lineHeight: 1.55 }}>
                  Esta publicação foi partilhada originalmente por Cláudia Marinela em formato de{' '}
                  <strong>{playerRecipe.reelUrl ? 'vídeo / Reel' : 'fotografia de álbum'}</strong>,
                  sem lista escrita de ingredientes. Pode ver o registo original no Facebook ou
                  explorar os utensílios de cozinha na app.
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                  {hasConfiguredWhatsApp(whatsapp) && whatsapp && (
                    <a
                      href={buildWhatsAppUrl(whatsapp, 'recipe', {
                        recipeTitle: playerRecipe.title,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="kapp-btn-mint"
                      onClick={() =>
                        trackLeadConversion({
                          channel: 'whatsapp',
                          intent: 'app_post_player',
                          recipeId: playerRecipe.id,
                          recipeTitle: playerRecipe.title,
                        })
                      }
                    >
                      <MessageCircle size={15} />
                      <span>Dúvida no WhatsApp</span>
                    </a>
                  )}
                  <a
                    href={playerRecipe.reelUrl ?? playerRecipe.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="kapp-btn-coral"
                  >
                    <ExternalLink size={15} />
                    <span>Abrir Original no Facebook</span>
                  </a>
                  <button
                    type="button"
                    className="kapp-btn-ghost"
                    onClick={() => {
                      setPlayerRecipe(null);
                      onTabChange('tools');
                    }}
                  >
                    <CookingPot size={15} />
                    <span>Ir para Utensílios</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    );
  }

  const renderCard = (recipe: Recipe, idx: number) => {
    const isSaved = savedIds.includes(recipe.id);
    const isWritten = recipe.format === 'escrita';
    const ingCount = recipe.ingredientGroups.reduce((s, g) => s + g.items.length, 0);
    const tintClass = idx % 3 === 0 ? 'tint-coral' : idx % 3 === 1 ? 'tint-mint' : '';

    return (
      <article
        key={recipe.id}
        className={`kapp-recipe-card ${tintClass}`}
        onClick={() => openRecipePlayer(recipe)}
      >
        <div className="kapp-recipe-card-img">
          <img src={recipe.images[0]} alt={recipe.alt} loading="lazy" decoding="async" />
          <span className={`kapp-card-badge ${isWritten ? 'is-coral' : ''}`}>
            {isWritten ? 'Receita Escrita' : recipe.reelUrl ? 'Vídeo & Reel' : 'Álbum'}
          </span>
          <button
            type="button"
            className={`kapp-card-fav ${isSaved ? 'is-saved' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(recipe.id);
            }}
            aria-label={isSaved ? 'Remover das guardadas' : 'Guardar receita'}
          >
            <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="kapp-recipe-card-body">
          <div className="kapp-recipe-card-meta">
            <span>Nº {recipe.number}</span>
            <span>{isWritten ? `${ingCount} ingr.` : recipe.datePosted}</span>
          </div>
          <h3>{recipe.title}</h3>
          <p>{recipe.subtitle}</p>
          <div className="kapp-recipe-card-foot">
            <span style={{ fontSize: '0.74rem', color: 'var(--kapp-ink-muted)', fontWeight: 600 }}>
              {CAT_LABELS[recipe.category]}
            </span>
            <span className="kapp-card-cta">
              {isWritten ? 'Cozinhar' : 'Abrir'} <ArrowRight size={13} />
            </span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="kapp-container">
      {/* DISCOVER TAB — Faithful Dribbble Screen 1 + Screen 2 */}
      {activeTab === 'discover' && (
        <>
          <div className="kapp-hero-stage">
            {/* Screen 1 — Welcome Onboarding Hero */}
            <section className="kapp-welcome-card">
              <img
                src="images/benelga/tempero-caseiro.webp"
                alt="Cláudia Marinela — Receitas da Benelga"
                className="kapp-welcome-photo"
              />
              <div className="kapp-welcome-veil" />
              <div className="kapp-welcome-top">
                <div className="kapp-welcome-handle" aria-hidden="true" />
                <span className="kapp-welcome-eyebrow">
                  <Sparkles size={12} /> App Oficial • @receitasdabenelga
                </span>
              </div>
              <div className="kapp-welcome-body">
                <h1 className="kapp-welcome-title">
                  Cozinhar. Criar.
                  <br />
                  <em>Explorar.</em>
                </h1>
                <p className="kapp-welcome-sub">
                  Receitas autênticas e utensílios inteligentes para o dia a dia e ocasiões especiais.
                </p>

                <div className="kapp-slide-track">
                  <button
                    type="button"
                    className="kapp-slide-btn"
                    onClick={() => featuredWritten && openRecipePlayer(featuredWritten)}
                  >
                    <span>Começar</span>
                    <ArrowRight size={16} />
                  </button>
                  <span className="kapp-slide-chevrons" aria-hidden="true">
                    &gt;&gt;&gt;
                  </span>
                  <button
                    type="button"
                    className="kapp-slide-check"
                    onClick={() =>
                      isOwner ? onOpenLab() : featuredWritten && openRecipePlayer(featuredWritten)
                    }
                    title={isOwner ? 'Abrir Laboratório' : 'Começar a cozinhar'}
                    aria-label={isOwner ? 'Abrir Laboratório' : 'Começar a cozinhar'}
                  >
                    <Check size={18} />
                  </button>
                </div>
              </div>
            </section>

            {/* Screen 2 — "Descobrir Receitas" Hub with Stacked Coral + Tilted Mint Card */}
            <section className="kapp-discover-hub">
              <div className="kapp-hub-header">
                <h2 className="kapp-hub-title">
                  Descobrir
                  <br />
                  Receitas
                </h2>
                <button
                  type="button"
                  className="kapp-circle-btn"
                  onClick={() => (isOwner ? onOpenLab() : onTabChange('tools'))}
                  title={isOwner ? 'Abrir Laboratório' : 'Utensílios de Cozinha'}
                  aria-label={isOwner ? 'Abrir Laboratório' : 'Abrir Utensílios de Cozinha'}
                >
                  <CookingPot size={18} />
                </button>
              </div>

              <div className="kapp-hub-tabs" role="tablist" aria-label="Filtros rápidos">
                {(
                  [
                    ['all', 'Tudo'],
                    ['recipes', 'Receitas'],
                    ['tools', 'Utensílios'],
                    ['collections', 'Coleções'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={discoverFilter === id}
                    className={`kapp-hub-tab ${discoverFilter === id ? 'is-active' : ''}`}
                    onClick={() => setDiscoverFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="kapp-stacked-cards">
                {featuredWritten && (discoverFilter === 'all' || discoverFilter === 'recipes') && (
                  <div
                    className="kapp-pastel-card is-coral"
                    onClick={() => openRecipePlayer(featuredWritten)}
                  >
                    <div className="kapp-pastel-head">
                      <div>
                        <h3 className="kapp-pastel-title">{featuredWritten.shortTitle}</h3>
                        <span className="kapp-pastel-meta">
                          {writtenCount} escritas • {featuredWritten.datePosted}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={`kapp-circle-btn ${
                          savedIds.includes(featuredWritten.id) ? 'is-saved' : ''
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(featuredWritten.id);
                        }}
                        aria-label="Guardar receita destaque"
                      >
                        <Bookmark
                          size={17}
                          fill={savedIds.includes(featuredWritten.id) ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                    <div className="kapp-pastel-media-row">
                      <span className="kapp-mini-pill">
                        <Play size={12} fill="currentColor" color="#f06449" />
                        Modo Passo a Passo
                      </span>
                      <img
                        src={toThumb(featuredWritten.images[0])}
                        alt={featuredWritten.shortTitle}
                        className="kapp-pastel-thumb"
                      />
                    </div>
                  </div>
                )}

                {(discoverFilter === 'all' || discoverFilter === 'tools') && (
                  <div
                    className="kapp-pastel-card is-mint"
                    style={discoverFilter === 'tools' ? { marginTop: 0, transform: 'none' } : undefined}
                    onClick={() => onTabChange('tools')}
                  >
                    <div className="kapp-pastel-head">
                      <div>
                        <h3 className="kapp-pastel-title">Utensílios de Cozinha</h3>
                        <span className="kapp-pastel-meta">
                          Temporizadores, conversor e doses
                        </span>
                      </div>
                      <span className="kapp-circle-btn is-mint">
                        <CookingPot size={18} />
                      </span>
                    </div>
                    <div className="kapp-mint-tools-badges">
                      <span className="kapp-mini-pill">
                        <Timer size={12} color="#f06449" /> Multi-Timer
                      </span>
                      <span className="kapp-mini-pill">
                        <Sparkles size={12} color="#3e9e78" /> Conversor g/ml
                      </span>
                      <span className="kapp-mini-pill">
                        <Check size={12} color="#3e9e78" /> Lista Compras
                      </span>
                    </div>
                  </div>
                )}

                {discoverFilter === 'collections' && (
                  <div className="kapp-chip-row">
                    {CATEGORY_OPTIONS.filter((c) => c.id !== 'todas').map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className="kapp-chip is-active"
                        onClick={() => {
                          setCategoryFilter(cat.id);
                          onTabChange('search');
                        }}
                      >
                        <span>{cat.label}</span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="kapp-section-head">
            <h2>
              {discoverFilter === 'recipes' ? 'Receitas Escritas & Publicações' : 'Catálogo da App'}
            </h2>
            <span>{recipes.length} publicações ativas</span>
          </div>
          <div className="kapp-cards-grid">
            {(discoverFilter === 'recipes'
              ? recipes.filter((r) => r.format === 'escrita')
              : recipes
            ).map(renderCard)}
          </div>
        </>
      )}

      {/* SEARCH / PANTRY TAB */}
      {activeTab === 'search' && (
        <>
          <div className="kapp-section-head" style={{ marginTop: 0 }}>
            <h2>Procurar por prato ou despensa</h2>
            <span>{filteredRecipes.length} resultado(s)</span>
          </div>

          <div className="kapp-search-bar">
            <Search size={18} color="#7e7770" />
            <input
              type="text"
              inputMode="search"
              placeholder="Ex: rabanadas, dourada, polvo, alho..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="kapp-chip-row">
            {CATEGORY_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`kapp-chip ${categoryFilter === c.id ? 'is-active' : ''}`}
                onClick={() => setCategoryFilter(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="kapp-chip-row" style={{ marginTop: '0.55rem' }}>
            <span
              style={{
                fontFamily: 'var(--font-compact)',
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: 'var(--kapp-ink-muted)',
                alignSelf: 'center',
                marginRight: '0.25rem',
              }}
            >
              Na despensa:
            </span>
            {PANTRY_CHIPS.map((ing) => (
              <button
                key={ing}
                type="button"
                className={`kapp-chip is-pantry ${pantryTag === ing ? 'is-active' : ''}`}
                onClick={() => setPantryTag((prev) => (prev === ing ? null : ing))}
              >
                {ing}
              </button>
            ))}
          </div>

          <div className="kapp-cards-grid" style={{ marginTop: '1.35rem' }}>
            {filteredRecipes.map(renderCard)}
          </div>
        </>
      )}

      {/* KITCHEN TOOLS TAB */}
      {activeTab === 'tools' && (
        <>
          <div className="kapp-section-head" style={{ marginTop: 0 }}>
            <h2>Utensílios de Cozinha</h2>
            <span>{timers.length} timer(s) ativo(s)</span>
          </div>
          <KitchenToolsPanel
            recipes={recipes}
            timers={timers}
            onAddTimer={onAddTimer}
            onToggleTimer={onToggleTimer}
            onAdjustTimer={onAdjustTimer}
            onRemoveTimer={onRemoveTimer}
          />
        </>
      )}

      {/* SAVED COOKBOOK TAB */}
      {activeTab === 'saved' && (
        <>
          <div className="kapp-section-head" style={{ marginTop: 0 }}>
            <h2>Meu Caderno Guardado</h2>
            <span>{filteredRecipes.length} receita(s)</span>
          </div>
          {filteredRecipes.length === 0 ? (
            <div className="kapp-tool-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
              <Heart size={32} color="#f06449" style={{ margin: '0 auto' }} />
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>
                O seu caderno ainda está vazio
              </h3>
              <p style={{ margin: 0, color: 'var(--kapp-ink-soft)', fontSize: '0.9rem' }}>
                Toque no ícone de marcador em qualquer receita para a guardar aqui e cozinhar offline.
              </p>
              <button
                type="button"
                className="kapp-btn-coral"
                style={{ width: 'fit-content', margin: '0.5rem auto 0' }}
                onClick={() => onTabChange('discover')}
              >
                Descobrir Receitas
              </button>
            </div>
          ) : (
            <div className="kapp-cards-grid">{filteredRecipes.map(renderCard)}</div>
          )}
        </>
      )}
    </div>
  );
};
