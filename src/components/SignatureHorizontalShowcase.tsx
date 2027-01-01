import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { Recipe } from '../data/benelgaData';
import { toThumb } from '../utils/media';

interface SignatureHorizontalShowcaseProps {
  recipes: Recipe[];
  onSelectRecipe: (recipe: Recipe) => void;
  onScrollToY?: (y: number) => void;
}

const CATEGORY_LABELS: Record<Recipe['category'], string> = {
  doces: 'Doces & Bebidas',
  petiscos: 'Petiscos',
  peixe: 'Peixe & Polvo',
  carnes: 'Carnes & Tacho',
  angola: 'Raízes de Angola',
};

export const SignatureHorizontalShowcase: React.FC<SignatureHorizontalShowcaseProps> = ({
  recipes,
  onSelectRecipe,
  onScrollToY,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const activeIndexRef = useRef(0);
  const cardRectCacheRef = useRef<WeakMap<HTMLElement, DOMRect>>(new WeakMap());
  const pointerRafRef = useRef<number>(0);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const viewport = viewportRef.current;
    if (!section || !track || !viewport || recipes.length === 0) return;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // Signature #2 — Opposite-split masthead + viewport reveal
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.showcase-masthead-copy', {
          x: -36,
          opacity: 0,
          duration: 0.82,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.showcase-console-card', {
          x: 36,
          scale: 0.95,
          opacity: 0,
          duration: 0.84,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.showcase-viewport.showcase-reveal, .showcase-progress-rail.showcase-reveal', {
          y: 26,
          opacity: 0,
          duration: 0.78,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 78%',
            once: true,
          },
        });
      });

      // Desktop pinned horizontal scrollytelling with velocity skew & dual-layer parallax
      mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
        const getScrollAmount = () => {
          if (!trackRef.current || !viewportRef.current) return 0;
          return Math.max(0, trackRef.current.scrollWidth - viewportRef.current.clientWidth);
        };

        const skewTo = gsap.quickTo(track, 'skewX', { duration: 0.35, ease: 'power3.out' });
        let resetSkewCall: gsap.core.Tween | null = null;

        const tween = gsap.to(track, {
          x: () => -getScrollAmount(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.max(getScrollAmount(), 1)}`,
            pin: true,
            scrub: 0.75,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const targetSkew = gsap.utils.clamp(-2.2, 2.2, self.getVelocity() / -1400);
              skewTo(targetSkew);
              resetSkewCall?.kill();
              resetSkewCall = gsap.delayedCall(0.14, () => skewTo(0));

              if (progressFillRef.current) {
                const minScale = recipes.length > 0 ? 1 / recipes.length : 0.16;
                const scale = minScale + self.progress * (1 - minScale);
                progressFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
              }
              const nextIdx = Math.min(
                recipes.length - 1,
                Math.max(0, Math.round(self.progress * Math.max(1, recipes.length - 1)))
              );
              if (nextIdx !== activeIndexRef.current) {
                activeIndexRef.current = nextIdx;
                setActiveIndex(nextIdx);
              }
            },
          },
        });

        scrollTriggerRef.current = tween.scrollTrigger ?? null;

        // Conflict-free photo window parallax layer
        const parallaxLayers = track.querySelectorAll<HTMLElement>('.showcase-parallax-layer');
        parallaxLayers.forEach((layer) => {
          const card = layer.closest('.showcase-card');
          if (!card) return;
          gsap.fromTo(
            layer,
            { xPercent: -8 },
            {
              xPercent: 8,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                containerAnimation: tween,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          );
        });

        // Counter-parallax oversized watermark numerals
        const watermarks = track.querySelectorAll<HTMLElement>('.showcase-watermark-num');
        watermarks.forEach((num) => {
          const card = num.closest('.showcase-card');
          if (!card) return;
          gsap.fromTo(
            num,
            { xPercent: 22 },
            {
              xPercent: -22,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                containerAnimation: tween,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          );
        });

        return () => {
          scrollTriggerRef.current = null;
        };
      });
    }, section);

    return () => {
      scrollTriggerRef.current = null;
      mm.revert();
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [recipes.length]);

  const handleGoToIndex = useCallback(
    (targetIdx: number) => {
      if (recipes.length === 0) return;
      const idx = (targetIdx + recipes.length) % recipes.length;

      // Desktop pinned ScrollTrigger glide synced with Lenis
      if (window.innerWidth >= 960 && scrollTriggerRef.current) {
        const st = scrollTriggerRef.current;
        const ratio = recipes.length > 1 ? idx / (recipes.length - 1) : 0;
        const targetY = st.start + ratio * (st.end - st.start);
        if (onScrollToY) {
          onScrollToY(targetY);
        } else {
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
        return;
      }

      // Tablet/mobile horizontal scroll-snap carousel or reduced motion
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (viewport && track) {
        const cards = track.querySelectorAll<HTMLElement>('.showcase-card');
        const targetCard = cards[idx];
        if (targetCard) {
          const padLeft = parseFloat(window.getComputedStyle(track).paddingLeft) || 0;
          viewport.scrollTo({
            left: Math.max(0, targetCard.offsetLeft - padLeft),
            behavior: 'smooth',
          });
        }
      }

      activeIndexRef.current = idx;
      setActiveIndex(idx);
      if (progressFillRef.current) {
        const minScale = 1 / recipes.length;
        const ratio = recipes.length > 1 ? idx / (recipes.length - 1) : 1;
        const scale = minScale + ratio * (1 - minScale);
        progressFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      }
    },
    [recipes.length, onScrollToY]
  );

  const handleViewportScroll = useCallback(() => {
    if (scrollTriggerRef.current) return;
    const viewport = viewportRef.current;
    if (!viewport || recipes.length === 0) return;
    const maxScroll = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
    const progress = Math.min(1, Math.max(0, viewport.scrollLeft / maxScroll));

    if (progressFillRef.current) {
      const minScale = 1 / recipes.length;
      const scale = minScale + progress * (1 - minScale);
      progressFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
    }

    const nextIdx = Math.min(
      recipes.length - 1,
      Math.max(0, Math.round(progress * Math.max(1, recipes.length - 1)))
    );
    if (nextIdx !== activeIndexRef.current) {
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
    }
  }, [recipes.length]);

  const handleCardPointerEnter = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    cardRectCacheRef.current.set(e.currentTarget, e.currentTarget.getBoundingClientRect());
  }, []);

  const handleCardPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const card = e.currentTarget;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (pointerRafRef.current) return;
    pointerRafRef.current = window.requestAnimationFrame(() => {
      pointerRafRef.current = 0;
      const rect = cardRectCacheRef.current.get(card) ?? card.getBoundingClientRect();
      card.style.setProperty('--pointer-x', `${(clientX - rect.left).toFixed(0)}px`);
      card.style.setProperty('--pointer-y', `${(clientY - rect.top).toFixed(0)}px`);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (pointerRafRef.current) window.cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  const activeRecipe = recipes[activeIndex] ?? recipes[0];
  const activeNum = String(activeIndex + 1).padStart(2, '0');
  const totalNum = String(recipes.length).padStart(2, '0');

  if (!activeRecipe) return null;

  return (
    <section id="destaques" className="showcase-section" ref={sectionRef}>
      <div className="container showcase-masthead">
        <div className="showcase-masthead-copy showcase-reveal">
          <span className="eyebrow">
            <Sparkles size={13} />
            Catálogo de Assinatura • {recipes.length} Pratos Ícone
          </span>
          <h2 className="section-heading">
            Seis pratos que
            <br />
            <em>contam a casa</em>
          </h2>
          <p className="section-lead">
            Deslize devagar ou escolha um prato para saborear as criações mais queridas da Cláudia
            Marinela — das rabanadas recheadas de Natal à dourada com banana frita e ao polvo à
            galega.
          </p>
        </div>

        <aside
          className="showcase-console-card showcase-reveal"
          style={{ '--active-accent': activeRecipe.accentColor } as React.CSSProperties}
          aria-label="Navegação pelos pratos de assinatura"
        >
          <div className="showcase-console-spotlight">
            <button
              type="button"
              className="showcase-console-cover"
              onClick={() => onSelectRecipe(activeRecipe)}
              title={`Abrir ${activeRecipe.title}`}
            >
              <img
                key={activeRecipe.id}
                src={toThumb(activeRecipe.images[0])}
                alt={activeRecipe.shortTitle}
                loading="lazy"
                decoding="async"
              />
              <span className="showcase-cover-num">{activeNum}</span>
            </button>

            <div className="showcase-console-info">
              <div className="showcase-console-eyebrow">
                <span className="showcase-live-dot" aria-hidden="true" />
                <span>Em Destaque</span>
                <span className="showcase-console-ratio">
                  {activeNum} / {totalNum}
                </span>
              </div>
              <button
                type="button"
                className="showcase-console-title-btn"
                onClick={() => onSelectRecipe(activeRecipe)}
                title={`Abrir ${activeRecipe.title}`}
              >
                {activeRecipe.shortTitle}
              </button>
              <span className="showcase-console-sub">
                {CATEGORY_LABELS[activeRecipe.category]} • {activeRecipe.datePosted}
              </span>
            </div>

            <div className="showcase-console-controls">
              <div className="showcase-stepper-capsule">
                <button
                  type="button"
                  className="showcase-nav-btn"
                  onClick={() => handleGoToIndex(activeIndex - 1)}
                  aria-label="Prato anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="showcase-stepper-div" aria-hidden="true" />
                <button
                  type="button"
                  className="showcase-nav-btn"
                  onClick={() => handleGoToIndex(activeIndex + 1)}
                  aria-label="Próximo prato"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

          <div
            className="showcase-filmstrip"
            role="tablist"
            aria-label="Escolher prato de assinatura"
          >
            {recipes.map((r, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`showcase-film-thumb ${isActive ? 'active' : ''}`}
                  style={{ '--pill-accent': r.accentColor } as React.CSSProperties}
                  onClick={() => handleGoToIndex(idx)}
                  title={`${String(idx + 1).padStart(2, '0')} · ${r.shortTitle}`}
                >
                  <img
                    src={toThumb(r.images[0])}
                    alt={r.shortTitle}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="showcase-film-shade" aria-hidden="true" />
                  <span className="showcase-film-num">{String(idx + 1).padStart(2, '0')}</span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      <div
        className="showcase-viewport showcase-reveal"
        ref={viewportRef}
        onScroll={handleViewportScroll}
      >
        <div className="showcase-track" ref={trackRef}>
          {recipes.map((recipe, idx) => {
            const totalIngredients = recipe.ingredientGroups.reduce(
              (sum, g) => sum + g.items.length,
              0
            );
            const totalSteps = recipe.stepGroups.reduce((sum, g) => sum + g.steps.length, 0);
            const isWritten = recipe.format === 'escrita';
            const isActive = idx === activeIndex;

            return (
              <article
                key={recipe.id}
                className={`showcase-card${isActive ? ' is-active' : ''}`}
                style={{ '--card-accent': recipe.accentColor } as React.CSSProperties}
                onPointerEnter={handleCardPointerEnter}
                onPointerMove={handleCardPointerMove}
              >
                <div className="showcase-card-sheen" aria-hidden="true" />

                <div className="showcase-media-wrap">
                  <div className="showcase-media" onClick={() => onSelectRecipe(recipe)}>
                    <div className="showcase-parallax-layer">
                      <img
                        src={recipe.images[0]}
                        alt={recipe.alt}
                        className="showcase-img"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="showcase-media-vignette" aria-hidden="true" />

                    <span className="showcase-number-pill">
                      <span className="showcase-number-dot" aria-hidden="true" />
                      Nº {recipe.number}
                    </span>

                    <div className="showcase-media-plaque">
                      <Sparkles size={11} aria-hidden="true" />
                      {isWritten ? (
                        <>
                          <span>{totalIngredients} ingr.</span>
                          <span className="showcase-plaque-dot" aria-hidden="true">
                            •
                          </span>
                          <span>{totalSteps} passos</span>
                        </>
                      ) : (
                        <span>{recipe.views ?? recipe.datePosted}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="showcase-body">
                  <span className="showcase-watermark-num" aria-hidden="true">
                    {recipe.number}
                  </span>

                  <div className="showcase-body-top">
                    <div className="showcase-tag-row">
                      <span className="showcase-tag">{recipe.formatLabel}</span>
                      <span className="showcase-cat-pill">{CATEGORY_LABELS[recipe.category]}</span>
                    </div>

                    <h3 className="showcase-title" onClick={() => onSelectRecipe(recipe)}>
                      {recipe.title}
                    </h3>

                    <p className="showcase-subtitle">{recipe.subtitle}</p>
                  </div>

                  {recipe.verbatimQuote && (
                    <blockquote className="showcase-quote-box">
                      <span className="showcase-quote-text">“{recipe.verbatimQuote}”</span>
                    </blockquote>
                  )}

                  <div className="showcase-card-footer">
                    <div className="showcase-meta">
                      <span>
                        <Calendar size={14} /> {recipe.datePosted}
                      </span>
                      <span>
                        <Users size={14} />{' '}
                        {isWritten && recipe.servingsBase
                          ? `${recipe.servingsBase} ${recipe.servingsLabel}`
                          : (recipe.views ?? '@receitasdabenelga')}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="showcase-open-btn"
                      onClick={() => onSelectRecipe(recipe)}
                    >
                      <span>{isWritten ? 'Abrir Receita' : 'Ver Publicação'}</span>
                      <ArrowRight size={15} className="showcase-open-arrow" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="container">
        <div className="showcase-progress-rail showcase-reveal">
          <div className="showcase-progress-current">
            <strong>{activeNum}</strong>
            <span>{activeRecipe.shortTitle}</span>
          </div>
          <div className="showcase-progress-track" aria-hidden="true">
            <div className="showcase-progress-fill" ref={progressFillRef} />
          </div>
          <div className="showcase-progress-hint">
            <MoveHorizontal size={15} className="showcase-hint-icon" />
            <span>Deslize para explorar</span>
          </div>
        </div>
      </div>
    </section>
  );
};
