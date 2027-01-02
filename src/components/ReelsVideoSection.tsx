import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Heart,
  Music2,
  Pause,
  Play,
  Youtube,
} from 'lucide-react';
import { LONG_VIDEOS, PAGE_INFO, REELS_SHOWCASE } from '../data/benelgaData';
import { trackRecipeView } from '../utils/analyticsEngine';
import { toThumb } from '../utils/media';

const STORY_DURATION_MS = 5500;

export const ReelsVideoSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);

  const activeReel = REELS_SHOWCASE[activeIdx] ?? REELS_SHOWCASE[0];

  // Track viewport & tab visibility so timers/animations sleep when offscreen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setIsInView(entries.some((entry) => entry.isIntersecting));
      },
      { rootMargin: '120px' }
    );
    io.observe(el);

    const onVisibility = () => setIsPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Auto-advance the vertical story player only when visible, unpaused & not hovered
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !isInView || !isPageVisible || isPaused || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % REELS_SHOWCASE.length);
    }, STORY_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isInView, isPageVisible, isPaused, isHovered, activeIdx]);

  // Signature #6 — Split masthead + 3D Phone Stage + Diagonal Playlist Wave + Episode Lift
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.vstudio-masthead > div:first-child', {
          x: -28,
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

        gsap.from('.vstudio-channels', {
          x: 28,
          scale: 0.96,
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

        gsap.from('.vstudio-phone', {
          y: 56,
          rotate: -4.5,
          scale: 0.92,
          opacity: 0,
          duration: 0.85,
          ease: 'back.out(1.3)',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.vstudio-theater',
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.vstudio-active-card', {
          y: 26,
          opacity: 0,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.vstudio-theater',
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.vstudio-track-item', {
          x: 28,
          y: 12,
          opacity: 0,
          stagger: 0.05,
          duration: 0.56,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.vstudio-track-grid',
            start: 'top 88%',
            once: true,
          },
        });

        gsap.from('.vstudio-ep-card', {
          y: 34,
          scale: 0.95,
          opacity: 0,
          stagger: 0.1,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.vstudio-longform-grid',
            start: 'top 88%',
            once: true,
          },
        });
      });
    }, section);

    return () => {
      mm.revert();
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  const handleStep = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + REELS_SHOWCASE.length) % REELS_SHOWCASE.length);
  };

  return (
    <section id="videos" className="reels-section" ref={sectionRef}>
      <div className="container">
        {/* Part 1 — Balanced Sunlit Editorial Masthead */}
        <div className="vstudio-masthead vstudio-reveal">
          <div>
            <span className="eyebrow">
              <Film size={13} />
              Catálogo em Vídeo • Reels &amp; Episódios
            </span>
            <h2 className="section-heading">
              Reels &amp; canal
              <br />
              <em>Receitas da Benelga</em>
            </h2>
            <p className="section-lead">
              Acompanhe os pratos em movimento no Teatro de Reels e subscreva o canal no YouTube (
              <strong>@receitasdabenelga1</strong>) para episódios completos passo a passo.
            </p>
          </div>

          <aside className="vstudio-channels" aria-label="Canais oficiais de vídeo">
            <div className="vstudio-channels-head">
              <img
                src={toThumb(PAGE_INFO.avatar)}
                alt={PAGE_INFO.creator}
                className="vstudio-channels-avatar"
                loading="lazy"
                decoding="async"
              />
              <div>
                <small>Canais Oficiais</small>
                <strong>{PAGE_INFO.name}</strong>
                <span>
                  {PAGE_INFO.handle} • @receitasdabenelga1
                </span>
              </div>
            </div>
            <div className="vstudio-channels-actions">
              <a
                href={`${PAGE_INFO.facebookUrl}/reels`}
                target="_blank"
                rel="noreferrer"
                className="btn-primary vstudio-cta-sm"
              >
                <span>Facebook Reels</span>
                <ExternalLink size={14} />
              </a>
              <a
                href={PAGE_INFO.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary vstudio-cta-sm"
              >
                <Youtube size={15} />
                <span>Canal YouTube</span>
              </a>
            </div>
          </aside>
        </div>

        {/* Part 2 — Interactive 2-Column Vertical Story Theater + 2x4 Playlist */}
        <div className="vstudio-theater vstudio-reveal">
          {/* Left: Vertical Story / Phone Frame */}
          <div
            className={`vstudio-phone ${isPaused || isHovered || !isInView || !isPageVisible ? 'is-paused' : ''}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div className="vstudio-phone-screen">
              <div className="vstudio-island" aria-hidden="true" />

              {/* 8 Segmented Auto-Advancing Progress Bars */}
              <div className="vstudio-progress-bars" role="tablist" aria-label="Progresso dos Reels">
                {REELS_SHOWCASE.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIdx}
                    aria-label={`Ver Reel ${idx + 1}: ${item.title}`}
                    className={`vstudio-seg ${
                      idx < activeIdx ? 'is-done' : idx === activeIdx ? 'is-active' : ''
                    }`}
                    onClick={() => setActiveIdx(idx)}
                  >
                    <span
                      key={`${item.id}-${idx === activeIdx ? activeIdx : 'idle'}`}
                      className="vstudio-seg-fill"
                    />
                  </button>
                ))}
              </div>

              {/* Creator Story Header */}
              <div className="vstudio-story-top">
                <div className="vstudio-story-author">
                  <img
                    src={toThumb('images/benelga/tempero-caseiro.webp')}
                    alt={PAGE_INFO.creator}
                    loading="lazy"
                    decoding="async"
                  />
                  <div>
                    <strong>{PAGE_INFO.creator}</strong>
                    <span>{PAGE_INFO.handle}</span>
                  </div>
                </div>

                <div className="vstudio-top-actions">
                  <span className="vstudio-count-pill">
                    {String(activeIdx + 1).padStart(2, '0')}/{String(REELS_SHOWCASE.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className="vstudio-pause-btn"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? 'Retomar reprodução automática' : 'Pausar reprodução automática'}
                  >
                    {isPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} />}
                  </button>
                </div>
              </div>

              {/* Subtle Quick-Step Frosted Chevrons */}
              <button
                type="button"
                className="vstudio-screen-nav is-prev"
                onClick={() => handleStep(-1)}
                aria-label="Reel anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="vstudio-screen-nav is-next"
                onClick={() => handleStep(1)}
                aria-label="Próximo Reel"
              >
                <ChevronRight size={16} />
              </button>

              {/* Active Dish Image with Subtle Ken Burns Motion */}
              <img
                key={activeReel.id}
                src={activeReel.image}
                alt={activeReel.title}
                className="vstudio-phone-img"
                loading="lazy"
                decoding="async"
              />
              <div className="vstudio-phone-shade" aria-hidden="true" />

              {/* Bottom Frosted-Glass Story Dock */}
              <div className="vstudio-phone-bottom">
                <div className="vstudio-phone-dock">
                  <div className="vstudio-phone-chips">
                    <span className="vstudio-chip-dark vstudio-chip-accent">{activeReel.tag}</span>
                    <span className="vstudio-chip-dark vstudio-chip-glass">
                      <Eye size={12} /> {activeReel.views}
                    </span>
                    {activeReel.duration && activeReel.duration !== 'Reel' && (
                      <span className="vstudio-chip-dark vstudio-chip-glass">
                        <Clock size={11} /> {activeReel.duration}
                      </span>
                    )}
                  </div>

                  <h4 className="vstudio-phone-title">{activeReel.title}</h4>

                  {activeReel.audio && (
                    <div className="vstudio-phone-audio">
                      <span className="vstudio-audio-eq" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <Music2 size={12} className="vstudio-audio-icon" />
                      <span className="vstudio-audio-text">{activeReel.audio}</span>
                    </div>
                  )}

                  <a
                    href={activeReel.url}
                    target="_blank"
                    rel="noreferrer"
                    className="vstudio-watch-btn"
                    onClick={() =>
                      trackRecipeView({
                        id: `video-${activeReel.id}`,
                        title: activeReel.title,
                        category: 'video',
                      })
                    }
                  >
                    <span className="vstudio-watch-play" aria-hidden="true">
                      <Play size={12} fill="currentColor" style={{ marginLeft: 1 }} />
                    </span>
                    <span>Assistir Reel Original</span>
                    <ExternalLink size={13} className="vstudio-watch-ext" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Active Reel Editorial Summary + 2x4 Interactive Playlist */}
          <div className="vstudio-playlist-side">
            <div className="vstudio-active-card">
              <div className="vstudio-active-top">
                <span className="vstudio-episode-pill">
                  Reel #{String(activeIdx + 1).padStart(2, '0')} de{' '}
                  {String(REELS_SHOWCASE.length).padStart(2, '0')} • {activeReel.tag}
                </span>
                <div className="vstudio-step-btns">
                  <button
                    type="button"
                    className="vstudio-step-btn"
                    onClick={() => handleStep(-1)}
                    aria-label="Reel anterior"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    type="button"
                    className="vstudio-step-btn"
                    onClick={() => handleStep(1)}
                    aria-label="Próximo Reel"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>

              <h3 className="vstudio-active-title">{activeReel.title}</h3>
              <p className="vstudio-active-caption">{activeReel.caption}</p>

              <div className="vstudio-active-footer">
                <span className="vstudio-active-meta">
                  <Eye size={14} /> {activeReel.views}
                  {activeReel.duration ? ` • ${activeReel.duration}` : ''}
                </span>
                <a
                  href={activeReel.url}
                  target="_blank"
                  rel="noreferrer"
                  className="open-recipe-pill"
                  onClick={() =>
                    trackRecipeView({
                      id: `video-${activeReel.id}`,
                      title: activeReel.title,
                      category: 'video',
                    })
                  }
                >
                  <span>Abrir no Facebook</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>

            <div className="vstudio-playlist-label">
              <span>Lista de Reels</span>
              <small>Clique num vídeo para ver no palco</small>
            </div>

            <div className="vstudio-track-grid" role="list" aria-label="Lista de Reels">
              {REELS_SHOWCASE.map((reel, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={reel.id}
                    type="button"
                    role="listitem"
                    className={`vstudio-track-item ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveIdx(idx)}
                  >
                    <div className="vstudio-track-thumb">
                      <img
                        src={toThumb(reel.image)}
                        alt={reel.title}
                        loading="lazy"
                        decoding="async"
                      />
                      {isActive && (
                        <span className="vstudio-eq" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                      )}
                    </div>
                    <div className="vstudio-track-info">
                      <div className="vstudio-track-top">
                        <span>#{String(idx + 1).padStart(2, '0')}</span>
                        <small>{reel.tag}</small>
                      </div>
                      <strong>{reel.title}</strong>
                      <span className="vstudio-track-views">{reel.views}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Part 3 — Widescreen Long-Form Episodes Row */}
        <div className="vstudio-longform vstudio-reveal">
          <div className="vstudio-longform-head">
            <span className="timeline-rule" aria-hidden="true" />
            <div>
              <span className="timeline-kicker">Vídeos Completos (3–4 min)</span>
              <h3 className="timeline-heading">Episódios em Destaque</h3>
            </div>
            <span className="timeline-rule" aria-hidden="true" />
          </div>

          <div className="vstudio-longform-grid">
            {LONG_VIDEOS.map((vid) => (
              <a
                key={vid.id}
                href={vid.url}
                target="_blank"
                rel="noreferrer"
                className="vstudio-ep-card"
                onClick={() =>
                  trackRecipeView({
                    id: `video-${vid.id}`,
                    title: vid.title,
                    category: 'video',
                  })
                }
              >
                <div className="vstudio-ep-media">
                  <img src={vid.image} alt={vid.title} loading="lazy" decoding="async" />
                  <span className="vstudio-ep-duration">
                    <Clock size={12} /> {vid.duration}
                  </span>
                  <span className="vstudio-ep-play" aria-hidden="true">
                    <Play size={17} fill="currentColor" style={{ marginLeft: '2px' }} />
                  </span>
                </div>
                <div className="vstudio-ep-body">
                  <div className="vstudio-ep-meta">
                    <span>{vid.platform}</span>
                    <span>
                      <Eye size={12} /> {vid.views} · <Heart size={12} /> {vid.reactions}
                    </span>
                  </div>
                  <h4>{vid.title}</h4>
                  <p>{vid.description}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
