import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Film,
  Heart,
  Images,
  Search,
  Shuffle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_OPTIONS, Recipe, RecipeCategory } from '../data/benelgaData';
import { toThumb } from '../utils/media';
import {
  getRecipeCompletionInfo,
  loadAllProgress,
} from '../utils/smartKitchen';

interface RecipeExplorerProps {
  recipes: Recipe[];
  activeCategory: RecipeCategory;
  onCategoryChange: (cat: RecipeCategory) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  savedIds: string[];
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  onToggleSave: (id: string) => void;
  onSelectRecipe: (recipe: Recipe) => void;
  progressTick?: number;
}

const CATEGORY_LABELS: Record<Recipe['category'], string> = {
  doces: 'Doces & Bebidas',
  petiscos: 'Petiscos',
  peixe: 'Peixe & Polvo',
  carnes: 'Carnes & Tacho',
  angola: 'Raízes de Angola',
};

const CATEGORY_THUMBS: Record<RecipeCategory, string> = {
  todas: 'images/benelga/tempero-caseiro.webp',
  escritas: 'images/benelga/rabanadas-1.webp',
  angola: 'images/benelga/dourada-banana-2.webp',
  peixe: 'images/benelga/polvo-batata.webp',
  carnes: 'images/benelga/asas-frango-1.webp',
  petiscos: 'images/benelga/gallery-nov24.webp',
  doces: 'images/benelga/video-dec10.webp',
};

interface CulinaryCatalog {
  id: Exclude<RecipeCategory, 'todas' | 'escritas'>;
  code: string;
  title: string;
  desc: string;
  accent: string;
}

const CULINARY_CATALOGS: CulinaryCatalog[] = [
  {
    id: 'angola',
    code: 'CATÁLOGO 01',
    title: 'Raízes de Angola & Fusão',
    desc: 'Sabores afetivos de Angola recriados em Ourém — banana frita dourada, funge macio e peixe grelhado.',
    accent: 'var(--ceramic-teal)',
  },
  {
    id: 'peixe',
    code: 'CATÁLOGO 02',
    title: 'Peixe, Polvo & Marisco',
    desc: 'Tradição atlântica de polvo tenro à galega, escabeches perfumados com alho e marisco em molho caseiro.',
    accent: 'var(--rose-deep)',
  },
  {
    id: 'carnes',
    code: 'CATÁLOGO 03',
    title: 'Carnes & Comida de Tacho',
    desc: 'Clássicos reconfortantes de família — das asas crocantes com molho de picles à francesinha e aos estufados.',
    accent: 'var(--terracotta)',
  },
  {
    id: 'petiscos',
    code: 'CATÁLOGO 04',
    title: 'Petiscos, Tábuas & Temperos',
    desc: 'Entradas luminosas para partilhar, tábuas festivas com frutas e o célebre tempero caseiro da Cláudia.',
    accent: 'var(--louro-green)',
  },
  {
    id: 'doces',
    code: 'CATÁLOGO 05',
    title: 'Doces de Festa & Bebidas',
    desc: 'O perfume da canela e do leite condensado cozido no Natal junto à frescura das frutas tropicais.',
    accent: 'var(--rose)',
  },
];

export const RecipeExplorer: React.FC<RecipeExplorerProps> = ({
  recipes,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  savedIds,
  showSavedOnly,
  onToggleSavedOnly,
  onToggleSave,
  onSelectRecipe,
  progressTick = 0,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [onlyWritten, setOnlyWritten] = useState(false);
  const [onlyWithVideo, setOnlyWithVideo] = useState(false);
  const [onlyMultiPhoto, setOnlyMultiPhoto] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(1);

  const progressMap = useMemo(() => {
    void progressTick;
    return loadAllProgress();
  }, [progressTick, recipes]);

  const writtenCount = useMemo(
    () => recipes.filter((r) => r.format === 'escrita').length,
    [recipes]
  );

  const savedRecipes = useMemo(
    () => recipes.filter((r) => savedIds.includes(r.id)),
    [recipes, savedIds]
  );

  const spotlightRecipe = recipes[spotlightIdx % Math.max(1, recipes.length)] ?? recipes[0];
  const spotIngCount = spotlightRecipe
    ? spotlightRecipe.ingredientGroups.reduce((sum, g) => sum + g.items.length, 0)
    : 0;

  const handleShuffleSpotlight = () => {
    if (recipes.length <= 1) return;
    setSpotlightIdx((prev) => (prev + 1) % recipes.length);
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<RecipeCategory, number> = {
      todas: recipes.length,
      escritas: 0,
      angola: 0,
      peixe: 0,
      carnes: 0,
      petiscos: 0,
      doces: 0,
    };

    for (const r of recipes) {
      if (r.format === 'escrita') counts.escritas += 1;
      counts[r.category] += 1;
      for (const sec of r.secondaryCategories || []) {
        if (sec !== r.category) {
          counts[sec] += 1;
        }
      }
    }

    return counts;
  }, [recipes]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = recipes.filter((r) => {
      if (showSavedOnly && !savedIds.includes(r.id)) return false;

      if (activeCategory === 'escritas' && r.format !== 'escrita') return false;
      if (
        activeCategory !== 'todas' &&
        activeCategory !== 'escritas' &&
        r.category !== activeCategory &&
        !(r.secondaryCategories || []).includes(activeCategory)
      ) {
        return false;
      }

      if (onlyWritten && r.format !== 'escrita') return false;
      if (onlyWithVideo && !(Boolean(r.reelUrl) || r.format === 'video-reel')) return false;
      if (onlyMultiPhoto && r.images.length <= 1) return false;

      if (!q) return true;
      const haystack = [
        r.title,
        r.subtitle,
        r.intro,
        r.verbatimQuote ?? '',
        r.hashtags.join(' '),
        ...r.ingredientGroups.flatMap((g) => g.items.map((i) => i.item)),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    return list;
  }, [
    recipes,
    activeCategory,
    searchQuery,
    showSavedOnly,
    savedIds,
    onlyWritten,
    onlyWithVideo,
    onlyMultiPhoto,
  ]);

  const isFiltered =
    activeCategory !== 'todas' ||
    showSavedOnly ||
    searchQuery.trim().length > 0 ||
    onlyWritten ||
    onlyWithVideo ||
    onlyMultiPhoto;
  const isCatalogView = !isFiltered;

  const activeFilterLabel = useMemo(() => {
    if (showSavedOnly) return 'Meu Caderno';
    if (activeCategory !== 'todas') {
      return CATEGORY_OPTIONS.find((c) => c.id === activeCategory)?.label ?? 'Catálogo';
    }
    if (searchQuery.trim().length > 0) return `Pesquisa: “${searchQuery.trim()}”`;
    if (onlyWritten) return 'Receitas Escritas';
    if (onlyWithVideo) return 'Com Vídeo / Reel';
    if (onlyMultiPhoto) return 'Várias Fotos Originais';
    return 'Todos os Catálogos';
  }, [showSavedOnly, activeCategory, searchQuery, onlyWritten, onlyWithVideo, onlyMultiPhoto]);

  const handleResetFilters = () => {
    onSearchChange('');
    onCategoryChange('todas');
    setOnlyWritten(false);
    setOnlyWithVideo(false);
    setOnlyMultiPhoto(false);
    if (showSavedOnly) onToggleSavedOnly();
  };

  // Signature #3 — Masthead split + Spotlight Dock landing (once)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.explorer-masthead-copy', {
          x: -32,
          opacity: 0,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        });
        gsap.from('.explorer-spotlight-widget', {
          x: 32,
          scale: 0.95,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        });
        gsap.from('.explorer-toolbar', {
          y: 24,
          scale: 0.98,
          opacity: 0,
          duration: 0.72,
          ease: 'back.out(1.25)',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.explorer-toolbar',
            start: 'top 90%',
            once: true,
          },
        });
      });
    }, section);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  // Re-bind shelf unfurl & 3D card-deal batch whenever filters change
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const shelves = section.querySelectorAll<HTMLElement>('.catalog-shelf-header');
        shelves.forEach((header) => {
          gsap.from(header, {
            x: -28,
            opacity: 0,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: header,
              start: 'top 90%',
              once: true,
            },
          });
          const thumb = header.querySelector('.catalog-shelf-thumb');
          if (thumb) {
            gsap.from(thumb, {
              scale: 0.7,
              rotate: -8,
              duration: 0.62,
              ease: 'back.out(1.8)',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: header,
                start: 'top 90%',
                once: true,
              },
            });
          }
        });

        const cards = section.querySelectorAll<HTMLElement>('.recipe-card');
        if (cards.length > 0) {
          gsap.set(cards, {
            opacity: 0,
            y: 42,
            rotateX: 10,
            scale: 0.95,
            transformPerspective: 1000,
          });
          ScrollTrigger.batch(cards, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) => {
              gsap.to(batch, {
                opacity: 1,
                y: 0,
                rotateX: 0,
                scale: 1,
                duration: 0.62,
                stagger: 0.065,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'transform,opacity',
              });
            },
          });
          // Safety reveal for cards already inside or above the viewport on filter switch
          ScrollTrigger.refresh();
          cards.forEach((card) => {
            if (card.getBoundingClientRect().top < window.innerHeight * 0.94) {
              gsap.to(card, {
                opacity: 1,
                y: 0,
                rotateX: 0,
                scale: 1,
                duration: 0.52,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'transform,opacity',
              });
            }
          });
        }
      });
    }, section);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [activeCategory, showSavedOnly, onlyWritten, onlyWithVideo, onlyMultiPhoto, searchQuery]);

  const renderRecipeGrid = (items: Recipe[]) => {
    const hasLeadCard = items.length % 3 === 1;
    const hasPairRow = items.length % 3 === 2;

    return (
      <div className="recipe-grid">
        {items.map((recipe, idx) => {
          const isSaved = savedIds.includes(recipe.id);
          const isLead = idx === 0 && hasLeadCard;
          const isPair = (idx === 0 || idx === 1) && hasPairRow;
          const totalIngredients = recipe.ingredientGroups.reduce(
            (sum, g) => sum + g.items.length,
            0
          );
          const isWritten = recipe.format === 'escrita';
          const badgeText =
            recipe.format === 'escrita'
              ? 'Receita Escrita'
              : recipe.format === 'video-reel'
                ? 'Vídeo & Reel'
                : 'Foto Original';
          const totalSteps = recipe.stepGroups.reduce((sum, g) => sum + g.steps.length, 0);
          const progInfo = getRecipeCompletionInfo(recipe, progressMap[recipe.id]);

          return (
            <article
              key={recipe.id}
              className={`recipe-card${isLead ? ' is-lead' : ''}${isPair ? ' is-pair' : ''}`}
              style={
                {
                  animationDelay: `${Math.min(idx * 36, 260)}ms`,
                  '--card-accent': recipe.accentColor,
                } as React.CSSProperties
              }
            >
              <div className="recipe-card-media-wrap">
                <div className="recipe-card-media" onClick={() => onSelectRecipe(recipe)}>
                  <img src={recipe.images[0]} alt={recipe.alt} loading="lazy" decoding="async" />
                  <div className="recipe-media-vignette" aria-hidden="true" />
                  <div className="recipe-badge-row">
                    <span
                      className={`badge ${isWritten ? 'badge-written' : 'badge-special'}`}
                    >
                      <span className="badge-dot" aria-hidden="true" />
                      <span>{badgeText}</span>
                    </span>
                    {recipe.images.length > 1 && (
                      <span className="badge badge-photos">
                        <Images
                          size={11}
                          style={{ display: 'inline', verticalAlign: '-1px' }}
                        />{' '}
                        {recipe.images.length}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`fav-btn ${isSaved ? 'saved' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(recipe.id);
                    }}
                    aria-label={isSaved ? 'Remover das guardadas' : 'Guardar receita no caderno'}
                    title={isSaved ? 'Guardada no Meu Caderno' : 'Guardar no Meu Caderno'}
                  >
                    <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>

                  <div className="recipe-media-plaque">
                    <Sparkles size={11} aria-hidden="true" />
                    {isWritten ? (
                      <>
                        <span>{totalIngredients} ingr.</span>
                        <span className="recipe-plaque-dot" aria-hidden="true">
                          •
                        </span>
                        <span>{totalSteps} passos</span>
                      </>
                    ) : (
                      <span>{recipe.views ?? recipe.datePosted}</span>
                    )}
                  </div>

                  {isWritten && progInfo.pct > 0 && (
                    <span
                      className={`recipe-smart-status ${progInfo.pct === 100 ? 'is-done' : ''}`}
                    >
                      {progInfo.pct === 100
                        ? 'Preparada ✓'
                        : `Em preparo • ${progInfo.pct}%`}
                    </span>
                  )}
                </div>
              </div>

              <div className="recipe-card-body">
                <div className="recipe-card-meta">
                  <span className="recipe-meta-num">Nº {recipe.number}</span>
                  <span className="recipe-meta-cat">{CATEGORY_LABELS[recipe.category]}</span>
                  <span className="recipe-meta-date">{recipe.datePosted}</span>
                </div>

                <h3 className="recipe-card-title" onClick={() => onSelectRecipe(recipe)}>
                  {recipe.title}
                </h3>

                <p className="recipe-card-desc">{recipe.subtitle}</p>

                {isLead && (
                  <div className="recipe-lead-extra">
                    {recipe.verbatimQuote && (
                      <blockquote className="recipe-lead-quote">
                        “{recipe.verbatimQuote}”
                      </blockquote>
                    )}
                    <div className="recipe-lead-specs" aria-label="Resumo da publicação original">
                      {isWritten ? (
                        <>
                          <div className="recipe-lead-spec">
                            <span>Formato</span>
                            <strong>Receita Escrita</strong>
                          </div>
                          <div className="recipe-lead-spec">
                            <span>Base Original</span>
                            <strong>
                              {recipe.servingsBase} {recipe.servingsLabel}
                            </strong>
                          </div>
                          <div className="recipe-lead-spec">
                            <span>Ingredientes</span>
                            <strong>{totalIngredients} itens</strong>
                          </div>
                          <div className="recipe-lead-spec">
                            <span>Preparo</span>
                            <strong>{totalSteps} passos</strong>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="recipe-lead-spec">
                            <span>Formato</span>
                            <strong>{recipe.formatLabel}</strong>
                          </div>
                          <div className="recipe-lead-spec">
                            <span>Publicação</span>
                            <strong>{recipe.datePosted}</strong>
                          </div>
                          <div className="recipe-lead-spec">
                            <span>Registo</span>
                            <strong>{recipe.views ?? 'Álbum Oficial'}</strong>
                          </div>
                          <div className="recipe-lead-spec">
                            <span>Página</span>
                            <strong>@receitasdabenelga</strong>
                          </div>
                        </>
                      )}
                    </div>
                    <div className="recipe-lead-actions">
                      <button
                        type="button"
                        className="lead-primary-cta"
                        onClick={() => onSelectRecipe(recipe)}
                      >
                        <span>
                          {isWritten ? 'Abrir em Modo Cozinha' : 'Ver Publicação Original'}
                        </span>
                        <ArrowRight size={15} />
                      </button>
                      <button
                        type="button"
                        className={`lead-save-cta ${isSaved ? 'is-saved' : ''}`}
                        onClick={() => onToggleSave(recipe.id)}
                        aria-pressed={isSaved}
                      >
                        <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} />
                        <span>{isSaved ? 'Guardada' : 'Guardar'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="recipe-card-footer">
                  <div className="recipe-card-stats">
                    {isWritten ? (
                      <>
                        <span className="recipe-card-stat">
                          <BookOpen size={13} /> {totalIngredients} ingr.
                        </span>
                        <span className="recipe-card-stat">
                          <Users size={13} /> {totalSteps} passos
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="recipe-card-stat">
                          <Calendar size={13} /> {recipe.datePosted}
                        </span>
                        <span className="recipe-card-stat">
                          <Film size={13} /> {recipe.views ?? 'Original Facebook'}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    className="open-recipe-pill"
                    onClick={() => onSelectRecipe(recipe)}
                  >
                    <span>
                      {isWritten ? (isLead ? 'Modo Cozinha' : 'Ver receita') : 'Ver publicação'}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <section id="receitas" className="explorer-section" ref={sectionRef}>
      <div className="container">
        {/* Balanced 2-Column Editorial Masthead */}
        <div className="explorer-masthead">
          <div className="explorer-masthead-copy">
            <div className="explorer-kicker-pill">
              <span className="explorer-kicker-icon" aria-hidden="true">
                <BookOpen size={12} />
              </span>
              <span className="explorer-kicker-text">Catálogos da Cozinha</span>
              <span className="explorer-kicker-badge">
                {CULINARY_CATALOGS.length} coleções • {recipes.length} pratos
              </span>
            </div>
            <h2 className="section-heading">
              Receitas organizadas
              <br />
              <em>nos seus catálogos</em>
            </h2>
            <p className="section-lead">
              Cada prato da Cláudia Marinela arrumado na sua coleção — explore os cinco catálogos
              culinários da casa ou filtre por ingrediente, receitas escritas e favoritos guardados.
            </p>
          </div>

          {spotlightRecipe && (
            <aside
              className="explorer-spotlight-widget"
              style={{ '--spot-accent': spotlightRecipe.accentColor } as React.CSSProperties}
              aria-label="Sugestão inteligente e atalhos do caderno"
            >
              <div className="explorer-spot-main">
                <button
                  type="button"
                  className="explorer-spot-cover"
                  onClick={() => onSelectRecipe(spotlightRecipe)}
                  title={`Abrir ${spotlightRecipe.title}`}
                >
                  <img
                    key={spotlightRecipe.id}
                    src={toThumb(spotlightRecipe.images[0])}
                    alt={spotlightRecipe.shortTitle}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="explorer-spot-num">Nº {spotlightRecipe.number}</span>
                </button>

                <div className="explorer-spot-info">
                  <div className="explorer-spot-eyebrow">
                    <span className="explorer-spot-dot" aria-hidden="true" />
                    <span>Sugestão da Cozinha</span>
                    <span className="explorer-spot-time">{spotlightRecipe.datePosted}</span>
                  </div>
                  <button
                    type="button"
                    className="explorer-spot-title"
                    onClick={() => onSelectRecipe(spotlightRecipe)}
                    title={spotlightRecipe.title}
                  >
                    {spotlightRecipe.shortTitle}
                  </button>
                  <span className="explorer-spot-sub">
                    {CATEGORY_LABELS[spotlightRecipe.category]} •{' '}
                    {spotlightRecipe.format === 'escrita'
                      ? `${spotIngCount} ingredientes`
                      : (spotlightRecipe.views ?? spotlightRecipe.formatLabel)}
                  </span>
                </div>

                <div className="explorer-spot-actions">
                  <button
                    type="button"
                    className="explorer-shuffle-btn"
                    onClick={handleShuffleSpotlight}
                    aria-label="Sortear outro prato"
                    title="Sortear outro prato"
                  >
                    <Shuffle size={15} />
                  </button>
                  <button
                    type="button"
                    className="explorer-open-btn"
                    onClick={() => onSelectRecipe(spotlightRecipe)}
                  >
                    <span>Abrir</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              <div className="explorer-spot-shelf">
                <button
                  type="button"
                  className={`explorer-shelf-pill ${isCatalogView ? 'active' : ''}`}
                  onClick={handleResetFilters}
                >
                  <span className="explorer-avatar-stack" aria-hidden="true">
                    {recipes.slice(0, 3).map((r) => (
                      <img key={r.id} src={toThumb(r.images[0])} alt="" loading="lazy" decoding="async" />
                    ))}
                  </span>
                  <span className="explorer-shelf-copy">
                    <strong>{recipes.length} Pratos</strong>
                    <small>{CULINARY_CATALOGS.length} catálogos</small>
                  </span>
                </button>

                <button
                  type="button"
                  className={`explorer-shelf-pill ${
                    !showSavedOnly && activeCategory === 'escritas' ? 'active' : ''
                  }`}
                  onClick={() => {
                    if (showSavedOnly) onToggleSavedOnly();
                    onCategoryChange('escritas');
                  }}
                >
                  <span className="explorer-avatar-stack is-single" aria-hidden="true">
                    <img
                      src={toThumb(
                        recipes.find((r) => r.format === 'escrita')?.images[0] ?? recipes[0].images[0]
                      )}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="explorer-shelf-copy">
                    <strong>{writtenCount} Escritas</strong>
                    <small>Passo a passo</small>
                  </span>
                </button>

                <button
                  type="button"
                  className={`explorer-shelf-pill is-saved ${showSavedOnly ? 'active' : ''}`}
                  onClick={onToggleSavedOnly}
                >
                  <span
                    className={`explorer-avatar-stack ${
                      savedRecipes.length === 0 ? 'is-heart' : savedRecipes.length === 1 ? 'is-single' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {savedRecipes.length === 0 ? (
                      <span className="explorer-heart-badge">
                        <Heart size={12} fill="currentColor" />
                      </span>
                    ) : (
                      savedRecipes.slice(0, 3).map((r) => (
                        <img key={r.id} src={toThumb(r.images[0])} alt="" loading="lazy" decoding="async" />
                      ))
                    )}
                  </span>
                  <span className="explorer-shelf-copy">
                    <strong>{savedIds.length} Guardadas</strong>
                    <small>Meu Caderno</small>
                  </span>
                </button>
              </div>
            </aside>
          )}
        </div>

        {/* 2-Tier Apple Spotlight Search & Filter Dock */}
        <div className="explorer-toolbar">
          <div className="explorer-toolbar-top">
            <div className="search-box">
              <Search size={17} className="search-icon" aria-hidden="true" />
              <input
                type="text"
                inputMode="search"
                placeholder="Pesquisar prato ou ingrediente (ex: polvo, banana, canela)..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label="Procurar receita ou ingrediente"
              />
              <div className="search-inline-end">
                <span className="search-inline-count" aria-live="polite">
                  {isFiltered ? `${filtered.length}/${recipes.length}` : `${filtered.length} pratos`}
                </span>
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => onSearchChange('')}
                    aria-label="Limpar pesquisa"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="explorer-toolbar-actions">
              <div className="explorer-smart-capsule" role="group" aria-label="Filtros por formato original">
                <button
                  type="button"
                  className={`smart-seg-btn ${onlyWritten ? 'active' : ''}`}
                  aria-pressed={onlyWritten}
                  onClick={() => setOnlyWritten((v) => !v)}
                >
                  <BookOpen size={13} />
                  <span>Escritas ({writtenCount})</span>
                </button>
                <button
                  type="button"
                  className={`smart-seg-btn ${onlyWithVideo ? 'active' : ''}`}
                  aria-pressed={onlyWithVideo}
                  onClick={() => setOnlyWithVideo((v) => !v)}
                >
                  <Film size={13} />
                  <span>Com Vídeo</span>
                </button>
                <button
                  type="button"
                  className={`smart-seg-btn ${onlyMultiPhoto ? 'active' : ''}`}
                  aria-pressed={onlyMultiPhoto}
                  onClick={() => setOnlyMultiPhoto((v) => !v)}
                >
                  <Images size={13} />
                  <span>Várias Fotos</span>
                </button>
              </div>

              {isFiltered && (
                <button
                  type="button"
                  className="explorer-reset-btn"
                  onClick={handleResetFilters}
                  title="Limpar todos os filtros"
                >
                  <X size={13} />
                  <span>Limpar</span>
                </button>
              )}

              <button
                type="button"
                className={`saved-notebook-btn ${showSavedOnly ? 'active' : ''}`}
                onClick={onToggleSavedOnly}
                aria-pressed={showSavedOnly}
              >
                <Heart size={15} fill={showSavedOnly ? 'currentColor' : 'none'} />
                <span>Meu Caderno</span>
                <span className="saved-notebook-count">{savedIds.length}</span>
              </button>
            </div>
          </div>

          <div className="filter-bar" role="tablist" aria-label="Categorias de receitas">
            {CATEGORY_OPTIONS.map((cat) => {
              const isActive = !showSavedOnly && activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`filter-pill ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (showSavedOnly) onToggleSavedOnly();
                    onCategoryChange(cat.id);
                  }}
                >
                  <img
                    src={toThumb(CATEGORY_THUMBS[cat.id])}
                    alt=""
                    className="filter-pill-avatar"
                    loading="lazy"
                    decoding="async"
                  />
                  <span>{cat.id === 'todas' ? 'Todas' : cat.label}</span>
                  <span className="filter-pill-count">{categoryCounts[cat.id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Organized 5-Catalog Shelves or Filtered Grid */}
        {filtered.length === 0 ? (
          <div className="empty-state">
            <p className="script-note" style={{ fontSize: '1.35rem', margin: 0 }}>
              Oops, não encontrámos essa receita!
            </p>
            <p style={{ color: 'var(--ink-muted)', marginTop: '0.5rem' }}>
              Experimente limpar a pesquisa ou selecionar outra categoria do caderno.
            </p>
            <button
              type="button"
              className="btn-secondary"
              style={{ marginTop: '1rem' }}
              onClick={handleResetFilters}
            >
              <X size={16} />
              <span>Ver todos os 5 catálogos</span>
            </button>
          </div>
        ) : isCatalogView ? (
          <div className="catalog-shelves">
            {CULINARY_CATALOGS.map((catalog) => {
              const items = recipes.filter((r) => r.category === catalog.id);
              if (items.length === 0) return null;
              return (
                <div
                  key={catalog.id}
                  className="catalog-shelf"
                  style={{ '--shelf-accent': catalog.accent } as React.CSSProperties}
                >
                  <div className="catalog-shelf-header">
                    <div className="catalog-shelf-lead">
                      <img
                        src={toThumb(items[0].images[0])}
                        alt={catalog.title}
                        className="catalog-shelf-thumb"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="catalog-shelf-copy">
                        <div className="catalog-shelf-meta">
                          <span className="catalog-shelf-code">{catalog.code}</span>
                          <span className="catalog-shelf-count">
                            {items.length} {items.length === 1 ? 'prato' : 'pratos'}
                          </span>
                        </div>
                        <h3 className="catalog-shelf-title">{catalog.title}</h3>
                        <p className="catalog-shelf-desc">{catalog.desc}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="catalog-shelf-btn"
                      onClick={() => onCategoryChange(catalog.id)}
                    >
                      <span>Abrir catálogo ({categoryCounts[catalog.id]})</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                  {renderRecipeGrid(items)}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="catalog-filtered-wrap">
            <div className="active-catalog-banner">
              <div className="active-catalog-banner-info">
                <strong>{activeFilterLabel}</strong>
                <span className="catalog-shelf-count">
                  {filtered.length} {filtered.length === 1 ? 'receita' : 'receitas'}
                </span>
              </div>
              <button
                type="button"
                className="active-catalog-back"
                onClick={handleResetFilters}
              >
                ← Ver todos os 5 catálogos
              </button>
            </div>
            {renderRecipeGrid(filtered)}
          </div>
        )}
      </div>
    </section>
  );
};
