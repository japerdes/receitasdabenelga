import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Camera, ChevronLeft, ChevronRight, ExternalLink, Maximize2, X } from 'lucide-react';
import { GalleryPhoto, PAGE_INFO } from '../data/benelgaData';
import { toThumb } from '../utils/media';

interface PhotoArchiveGalleryProps {
  photos: GalleryPhoto[];
  lightboxIndex: number | null;
  onOpenLightbox: (index: number) => void;
  onCloseLightbox: () => void;
  onStepLightbox: (delta: number) => void;
}

type ArchiveFilter = 'todos' | 'peixe' | 'carnes' | 'petiscos' | 'doces-angola';

const ARCHIVE_FILTERS: Array<{ id: ArchiveFilter; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'peixe', label: 'Peixe & Polvo' },
  { id: 'carnes', label: 'Carnes' },
  { id: 'petiscos', label: 'Petiscos & Entradas' },
  { id: 'doces-angola', label: 'Doces & Angola' },
];

function matchesArchiveFilter(photo: GalleryPhoto, filter: ArchiveFilter): boolean {
  if (filter === 'todos') return true;
  if (filter === 'peixe') return photo.category === 'Peixe & Polvo';
  if (filter === 'carnes') return photo.category === 'Carnes';
  if (filter === 'petiscos') {
    return photo.category === 'Petiscos' || photo.category === 'Entradas';
  }
  return photo.category === 'Doces' || photo.category === 'Angola';
}

export const PhotoArchiveGallery: React.FC<PhotoArchiveGalleryProps> = ({
  photos,
  lightboxIndex,
  onOpenLightbox,
  onCloseLightbox,
  onStepLightbox,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeFilter, setActiveFilter] = useState<ArchiveFilter>('todos');

  const indexedPhotos = useMemo(
    () => photos.map((photo, originalIndex) => ({ photo, originalIndex })),
    [photos]
  );

  const visiblePhotos = useMemo(
    () => indexedPhotos.filter((entry) => matchesArchiveFilter(entry.photo, activeFilter)),
    [indexedPhotos, activeFilter]
  );

  // Signature #5 — Masthead split + Filter pill wave (once)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.album-masthead > div:first-child', {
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

        gsap.from('.album-summary-card', {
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

        gsap.from('.archive-filter-pill', {
          y: 14,
          opacity: 0,
          stagger: 0.05,
          duration: 0.5,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.archive-filter-bar',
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

  // Camera Shutter Iris reveal + counter-drift parallax on mosaic
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const frames = section.querySelectorAll<HTMLElement>('.album-frame');
        if (frames.length > 0) {
          gsap.set(frames, {
            clipPath: 'inset(12% 9% 12% 9% round 24px)',
            opacity: 0,
            y: 24,
          });
          ScrollTrigger.batch(frames, {
            start: 'top 90%',
            once: true,
            onEnter: (batch) => {
              gsap.to(batch, {
                clipPath: 'inset(0% 0% 0% 0% round 24px)',
                opacity: 1,
                y: 0,
                duration: 0.72,
                stagger: 0.055,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'clipPath,opacity,transform',
              });
              const imgs = batch
                .map((el) => el.querySelector('img'))
                .filter((img): img is HTMLImageElement => Boolean(img));
              if (imgs.length > 0) {
                gsap.fromTo(
                  imgs,
                  { scale: 1.14 },
                  {
                    scale: 1,
                    duration: 0.85,
                    stagger: 0.055,
                    ease: 'power3.out',
                    clearProps: 'transform',
                  }
                );
              }
            },
          });
          ScrollTrigger.refresh();
          frames.forEach((frame) => {
            if (frame.getBoundingClientRect().top < window.innerHeight * 0.94) {
              gsap.to(frame, {
                clipPath: 'inset(0% 0% 0% 0% round 24px)',
                opacity: 1,
                y: 0,
                duration: 0.56,
                ease: 'power3.out',
                overwrite: true,
                clearProps: 'clipPath,opacity,transform',
              });
            }
          });
        }
      });

      if (activeFilter === 'todos') {
        mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
          const frames = section.querySelectorAll<HTMLElement>('.album-frame');
          frames.forEach((frame, idx) => {
            const drift = idx % 2 === 0 ? -12 : 12;
            gsap.fromTo(
              frame,
              { '--album-drift': `${-drift}px` },
              {
                '--album-drift': `${drift}px`,
                ease: 'none',
                scrollTrigger: {
                  trigger: frame,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            );
          });
        });
      }
    }, section);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [activeFilter]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseLightbox();
      if (e.key === 'ArrowRight') onStepLightbox(1);
      if (e.key === 'ArrowLeft') onStepLightbox(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, onCloseLightbox, onStepLightbox]);

  const currentPhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;
  const isMosaicMode = activeFilter === 'todos';

  return (
    <section id="album" className="archive-section" ref={sectionRef}>
      <div className="container">
        {/* Balanced 2-Column Exhibition Masthead */}
        <div className="album-masthead">
          <div>
            <span className="eyebrow">
              <Camera size={13} />
              Catálogo Fotográfico • +1.076 Memórias
            </span>
            <h2 className="section-heading">
              Galeria original
              <br />
              <em>direta da página</em>
            </h2>
            <p className="section-lead">
              Uma exposição fotográfica de pratos reais preparados pela Cláudia Marinela — clique
              em qualquer moldura para ampliar em tela cheia e percorrer o filme.
            </p>
          </div>

          <aside className="album-summary-card" aria-label="Resumo do arquivo fotográfico">
            <div className="album-summary-stats">
              <div>
                <strong>1.076</strong>
                <small>Uploads</small>
              </div>
              <div>
                <strong>100</strong>
                <small>Pratos</small>
              </div>
              <div>
                <strong>28</strong>
                <small>Capas &amp; Retratos</small>
              </div>
            </div>
            <a
              href={`${PAGE_INFO.facebookUrl}/photos`}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary album-summary-btn"
            >
              <span>Abrir Álbum Completo no Facebook</span>
              <ExternalLink size={15} />
            </a>
          </aside>
        </div>

        <div className="archive-filter-bar" role="tablist" aria-label="Filtrar galeria de fotos">
          {ARCHIVE_FILTERS.map((f) => {
            const count = indexedPhotos.filter((e) => matchesArchiveFilter(e.photo, f.id)).length;
            const isActive = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`archive-filter-pill ${isActive ? 'active' : ''}`}
                onClick={() => setActiveFilter(f.id)}
              >
                <span>{f.label}</span>
                <span className="archive-filter-count">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Fine-Art Asymmetric Exhibition Mosaic */}
        <div
          key={activeFilter}
          className={isMosaicMode ? 'album-mosaic' : 'album-filtered-grid'}
        >
          {visiblePhotos.map(({ photo, originalIndex }) => (
            <figure
              key={photo.id}
              className="album-frame"
              onClick={() => onOpenLightbox(originalIndex)}
            >
              <div className="album-frame-canvas">
                <img src={photo.image} alt={photo.title} loading="lazy" decoding="async" />
                <div className="album-frame-shade" aria-hidden="true" />
                <span className="album-frame-cat">{photo.category}</span>
                <span className="album-frame-zoom" aria-hidden="true">
                  <Maximize2 size={15} />
                </span>
                <figcaption className="album-plaque">
                  <div className="album-plaque-meta">
                    <span className="album-plaque-num">
                      #{String(originalIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="album-plaque-date">{photo.date}</span>
                  </div>
                  <strong className="album-plaque-title">{photo.title}</strong>
                  <p className="album-plaque-note">{photo.note}</p>
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>

      {/* Upgraded Cinema Lightbox with Interactive Filmstrip */}
      {currentPhoto && lightboxIndex !== null && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={currentPhoto.title}
          onClick={onCloseLightbox}
        >
          <div className="lightbox-card" data-lenis-prevent onClick={(e) => e.stopPropagation()}>
            <span className="lightbox-counter">
              {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
              {String(photos.length).padStart(2, '0')}
            </span>

            <button
              type="button"
              className="modal-close"
              style={{ position: 'absolute', top: '0.8rem', right: '0.8rem', margin: 0 }}
              onClick={onCloseLightbox}
              aria-label="Fechar imagem"
            >
              <X size={20} />
            </button>

            <div className="lightbox-img-wrap">
              <button
                type="button"
                className="lightbox-nav-btn prev"
                onClick={() => onStepLightbox(-1)}
                aria-label="Foto anterior"
              >
                <ChevronLeft size={22} />
              </button>
              <img src={currentPhoto.image} alt={currentPhoto.title} />
              <button
                type="button"
                className="lightbox-nav-btn next"
                onClick={() => onStepLightbox(1)}
                aria-label="Próxima foto"
              >
                <ChevronRight size={22} />
              </button>
            </div>

            <div className="lightbox-footer">
              <div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--accent-on-dark)',
                    fontWeight: 700,
                  }}
                >
                  {currentPhoto.category} • {currentPhoto.date}
                </div>
                <div className="display-font" style={{ fontSize: '1.25rem', marginTop: '0.2rem' }}>
                  {currentPhoto.title}
                </div>
                <div
                  style={{
                    fontSize: '0.86rem',
                    color: 'rgba(251,246,239,0.72)',
                    marginTop: '0.2rem',
                  }}
                >
                  {currentPhoto.note}
                </div>
              </div>
              <a
                href={currentPhoto.fbUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
                style={{ padding: '0.6rem 1.15rem', fontSize: '0.85rem' }}
              >
                <span>Ver no Facebook</span>
                <ExternalLink size={14} />
              </a>
            </div>

            <div className="lightbox-filmstrip" aria-label="Miniaturas do álbum">
              {photos.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  className={`lightbox-strip-thumb ${idx === lightboxIndex ? 'active' : ''}`}
                  onClick={() => onOpenLightbox(idx)}
                  aria-label={`Ver foto ${idx + 1}: ${p.title}`}
                >
                  <img src={toThumb(p.image)} alt={p.title} loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
