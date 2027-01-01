import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HeartHandshake,
  MapPin,
  Quote,
  Users,
} from 'lucide-react';
import { PAGE_INFO, STORY_NOTES, TIMELINE } from '../data/benelgaData';
import { toThumb } from '../utils/media';

const AUTHOR_PORTRAIT_ORIGINAL = 'images/benelga/tempero-caseiro.webp';

export const ClaudiaStorySection: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeNoteIdx, setActiveNoteIdx] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // Signature #4 — Split masthead + 3D Book Unfold + Scrubbed Timeline Line
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.story-masthead-copy', {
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

        gsap.from('.author-profile-card', {
          x: 28,
          scale: 0.96,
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

        gsap.from('.memoir-left', {
          rotateY: 11,
          x: -24,
          opacity: 0,
          transformPerspective: 1200,
          transformOrigin: 'right center',
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.memoir-spread',
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.memoir-right', {
          rotateY: -11,
          x: 24,
          opacity: 0,
          transformPerspective: 1200,
          transformOrigin: 'left center',
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.memoir-spread',
            start: 'top 84%',
            once: true,
          },
        });

        gsap.from('.timeline-rule', {
          scaleX: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '.timeline-block',
            start: 'top 88%',
            once: true,
          },
        });

        const connector = section.querySelector('.timeline-connector-line');
        if (connector) {
          gsap.fromTo(
            connector,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '.timeline-strip',
                start: 'top 84%',
                end: 'bottom 68%',
                scrub: 0.5,
              },
            }
          );
        }

        gsap.from('.timeline-card', {
          y: 28,
          opacity: 0,
          stagger: 0.09,
          duration: 0.68,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.timeline-strip',
            start: 'top 88%',
            once: true,
          },
        });

        gsap.from('.timeline-node', {
          scale: 0.5,
          duration: 0.55,
          stagger: 0.09,
          ease: 'back.out(2)',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '.timeline-strip',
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

  const totalChapters = STORY_NOTES.length;
  const currentNote = STORY_NOTES[activeNoteIdx] ?? STORY_NOTES[0];
  const chapterLabel = String(activeNoteIdx + 1).padStart(2, '0');
  const totalLabel = String(totalChapters).padStart(2, '0');

  const handlePrev = () => {
    setActiveNoteIdx((prev) => (prev - 1 + totalChapters) % totalChapters);
  };

  const handleNext = () => {
    setActiveNoteIdx((prev) => (prev + 1) % totalChapters);
  };

  return (
    <section id="historia" className="story-section" ref={sectionRef}>
      <div className="container">
        {/* Balanced 2-Column Editorial Masthead */}
        <div className="story-masthead">
          <div className="story-masthead-copy">
            <span className="eyebrow">
              <HeartHandshake size={14} />
              Catálogo Biográfico • De Angola a Ourém
            </span>
            <h2 className="section-heading">
              A história e o carinho de
              <br />
              <em>Cláudia Marinela</em>
            </h2>
            <p className="section-lead">
              Mais do que ingredientes e medidas, a página Receitas da Benelga cresceu através de
              mensagens verdadeiras, resiliência e gratidão partilhada com 58 mil seguidores.
            </p>
          </div>

          <aside className="author-profile-card" aria-label="Perfil da autora Cláudia Marinela">
            <div className="author-profile-head">
              <img
                src={toThumb(AUTHOR_PORTRAIT_ORIGINAL)}
                alt={PAGE_INFO.creator}
                loading="lazy"
                decoding="async"
                className="author-profile-avatar"
              />
              <div>
                <span className="author-profile-kicker">Perfil da Autora</span>
                <strong className="author-profile-name">{PAGE_INFO.creator}</strong>
                <span className="author-profile-signature script-note">
                  Com carinho, da nossa cozinha para a sua!
                </span>
              </div>
            </div>

            <div className="author-profile-facts">
              <div className="author-fact">
                <MapPin size={14} className="author-fact-icon" />
                <small>Origem</small>
                <strong>Angola → Ourém</strong>
              </div>
              <div className="author-fact">
                <Calendar size={14} className="author-fact-icon" />
                <small>Fundação</small>
                <strong>7 Abr 2019</strong>
              </div>
              <div className="author-fact">
                <Users size={14} className="author-fact-icon" />
                <small>Comunidade</small>
                <strong>{PAGE_INFO.followersDisplay}</strong>
              </div>
            </div>
          </aside>
        </div>

        {/* 2-Page Open Culinary Memoir Spread */}
        <div className="memoir-spread" role="region" aria-label="Diário de memórias de Cláudia Marinela">
          {/* Left Page — Portrait & Mini Thumbnails */}
          <div className="memoir-left">
            <div className="memoir-portrait-frame">
              <span className="memoir-chapter-badge">
                Capítulo {chapterLabel} / {totalLabel}
              </span>
              {STORY_NOTES.map((note, idx) => (
                <img
                  key={note.id}
                  src={note.portrait}
                  alt={note.portraitAlt}
                  loading="lazy"
                  decoding="async"
                  className={`memoir-portrait-img ${idx === activeNoteIdx ? 'active' : ''}`}
                />
              ))}
              <div className="memoir-portrait-plaque">
                <span>{currentNote.tag}</span>
                <small>{currentNote.date}</small>
              </div>
            </div>

            <div className="memoir-thumbs" role="tablist" aria-label="Selecionar retrato do capítulo">
              {STORY_NOTES.map((note, idx) => {
                const isActive = idx === activeNoteIdx;
                return (
                  <button
                    key={note.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`memoir-thumb ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveNoteIdx(idx)}
                    aria-label={`Ver capítulo ${String(idx + 1).padStart(2, '0')}: ${note.tag}`}
                    title={`${note.tag} (${note.date})`}
                  >
                    <img
                      src={toThumb(note.portrait)}
                      alt={note.tag}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="memoir-thumb-num">{String(idx + 1).padStart(2, '0')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Page — Verbatim Letter & 2x2 Chapter Index */}
          <div className="memoir-right">
            <div className="memoir-top-bar">
              <div className="memoir-active-meta">
                <span className="memoir-tag">{currentNote.tag}</span>
                <span className="memoir-date">{currentNote.date}</span>
              </div>

              <div className="memoir-nav-controls">
                <button
                  type="button"
                  className="memoir-nav-btn"
                  onClick={handlePrev}
                  aria-label="Capítulo anterior"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="memoir-nav-count">
                  {chapterLabel} / {totalLabel}
                </span>
                <button
                  type="button"
                  className="memoir-nav-btn"
                  onClick={handleNext}
                  aria-label="Próximo capítulo"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div key={currentNote.id} className="memoir-chapter-body">
              <h3 className="memoir-title">{currentNote.title}</h3>

              <div className="memoir-letter-box">
                <Quote size={28} className="memoir-quote-watermark" aria-hidden="true" />
                <blockquote className="memoir-quote">{currentNote.verbatim}</blockquote>
                <span className="memoir-signature script-note">— Cláudia Marinela</span>
              </div>

              <div className="memoir-footer">
                {currentNote.stats && <span className="memoir-stats-pill">{currentNote.stats}</span>}
                <a
                  href={currentNote.permalink}
                  target="_blank"
                  rel="noreferrer"
                  className="memoir-fb-link"
                >
                  <span>Ver publicação no Facebook</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>

            {/* 2x2 Interactive Chapter Index */}
            <div className="memoir-index-wrap">
              <span className="memoir-index-kicker">Capítulos da História</span>
              <div className="memoir-chapters-grid" role="tablist" aria-label="Índice dos capítulos">
                {STORY_NOTES.map((note, idx) => {
                  const isActive = idx === activeNoteIdx;
                  const num = String(idx + 1).padStart(2, '0');
                  return (
                    <button
                      key={note.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`memoir-chapter-card ${isActive ? 'active' : ''}`}
                      onClick={() => setActiveNoteIdx(idx)}
                    >
                      <span className="memoir-chapter-card-num">{num}</span>
                      <span className="memoir-chapter-card-copy">
                        <strong>{note.tag}</strong>
                        <small>{note.date}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Connected Journey Timeline Sub-Section */}
        <div className="timeline-block">
          <div className="timeline-header">
            <span className="timeline-rule" aria-hidden="true" />
            <div className="timeline-header-copy">
              <span className="timeline-kicker">Marcos da Nossa Caminhada</span>
              <h3 className="timeline-heading">2019 a Hoje</h3>
            </div>
            <span className="timeline-rule" aria-hidden="true" />
          </div>

          <div className="timeline-strip">
            <div className="timeline-connector-line" aria-hidden="true" />
            {TIMELINE.map((item, idx) => (
              <article key={item.year} className="timeline-card">
                <div className="timeline-node-row">
                  <span className="timeline-node">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="timeline-year">{item.year}</span>
                </div>
                <div className="timeline-date">{item.date}</div>
                <h4>{item.title}</h4>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
