import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight, ArrowRight, Sparkles, UtensilsCrossed } from 'lucide-react';
import { PAGE_INFO, RecipeCategory } from '../data/benelgaData';
import { toThumb } from '../utils/media';

interface HeroProps {
  onNavigate: (sectionId: string) => void;
  onOpenCatalog: (category: RecipeCategory) => void;
}

interface CatalogDirectoryItem {
  code: string;
  title: string;
  count: string;
  image: string;
  accent: string;
  action: { type: 'catalog'; category: RecipeCategory } | { type: 'section'; sectionId: string };
}

const CATALOG_DIRECTORY: CatalogDirectoryItem[] = [
  {
    code: 'CAT 01',
    title: 'Receitas Escritas',
    count: '03 pratos',
    image: 'images/benelga/rabanadas-editorial.webp',
    accent: 'var(--rose)',
    action: { type: 'catalog', category: 'escritas' },
  },
  {
    code: 'CAT 02',
    title: 'Raízes de Angola',
    count: '04 pratos',
    image: 'images/benelga/peixe-funge-reel-editorial.webp',
    accent: 'var(--saffron)',
    action: { type: 'catalog', category: 'angola' },
  },
  {
    code: 'CAT 03',
    title: 'Peixe & Marisco',
    count: '06 pratos',
    image: 'images/benelga/polvo-editorial.webp',
    accent: 'var(--ceramic-teal)',
    action: { type: 'catalog', category: 'peixe' },
  },
  {
    code: 'CAT 04',
    title: 'Carnes & Tacho',
    count: '04 pratos',
    image: 'images/benelga/francesinha-editorial.webp',
    accent: 'var(--terracotta)',
    action: { type: 'catalog', category: 'carnes' },
  },
  {
    code: 'CAT 05',
    title: 'Petiscos & Molhos',
    count: '06 pratos',
    image: 'images/benelga/tabua-petiscos-editorial.webp',
    accent: 'var(--louro-green)',
    action: { type: 'catalog', category: 'petiscos' },
  },
  {
    code: 'CAT 06',
    title: 'Vídeos & Álbum',
    count: '27 itens',
    image: 'images/benelga/camembert-reel-editorial.webp',
    accent: 'var(--rose-deep)',
    action: { type: 'section', sectionId: 'videos' },
  },
];

export const Hero: React.FC<HeroProps> = ({ onNavigate, onOpenCatalog }) => {
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReduced) {
        gsap.from('.hero-line-inner', {
          yPercent: 115,
          rotate: 2,
          opacity: 0,
          duration: 0.96,
          stagger: 0.11,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
        });

        gsap.from('.hero-fade', {
          y: 22,
          opacity: 0,
          duration: 0.78,
          stagger: 0.08,
          delay: 0.18,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.from('.hero-metric-tile', {
          scale: 0.88,
          y: 20,
          opacity: 0,
          duration: 0.65,
          stagger: 0.06,
          delay: 0.28,
          ease: 'back.out(1.4)',
          clearProps: 'transform,opacity',
        });

        gsap.from('.hero-catalog-tile', {
          y: 18,
          scale: 0.94,
          opacity: 0,
          duration: 0.62,
          stagger: 0.055,
          delay: 0.36,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.from('.hero-bento-card', {
          y: 30,
          scale: 0.96,
          opacity: 0,
          duration: 0.9,
          stagger: 0.11,
          delay: 0.14,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.to('.hero-copy-col', {
          y: -16,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        gsap.to('.hero-bento-portrait', {
          y: -34,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        const dishCards = heroRef.current?.querySelectorAll('.hero-bento-dish');
        if (dishCards && dishCards[0]) {
          gsap.to(dishCards[0], {
            y: -14,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
        if (dishCards && dishCards[1]) {
          gsap.to(dishCards[1], {
            y: -26,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
      }

      const followersEl = heroRef.current?.querySelector('[data-count="58"]');
      if (followersEl) {
        const obj = { val: 0 };
        gsap.to(obj, {
          val: 58,
          duration: 1.3,
          delay: 0.35,
          ease: 'power2.out',
          onUpdate: () => {
            followersEl.textContent = `${Math.round(obj.val)} mil`;
          },
        });
      }

      const photosEl = heroRef.current?.querySelector('[data-count="1076"]');
      if (photosEl) {
        const obj = { val: 0 };
        gsap.to(obj, {
          val: 1076,
          duration: 1.45,
          delay: 0.45,
          ease: 'power2.out',
          onUpdate: () => {
            photosEl.textContent = `+${Math.round(obj.val).toLocaleString('pt-PT')}`;
          },
        });
      }
    }, heroRef);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  const handleCatalogClick = (item: CatalogDirectoryItem) => {
    if (item.action.type === 'catalog') {
      onOpenCatalog(item.action.category);
    } else {
      onNavigate(item.action.sectionId);
    }
  };

  return (
    <section id="inicio" className="hero" ref={heroRef}>
      <div className="hero-azulejo-orb" aria-hidden="true" />

      <div className="container hero-shell">
        {/* Top 2-Column Asymmetric Apple Editorial Bento */}
        <div className="hero-grid">
          <div className="hero-copy-col">
            <div className="hero-eyebrow-row hero-fade">
              <span className="eyebrow">
                <Sparkles size={13} />
                Atelier Culinário • Angola &amp; Ourém
              </span>
            </div>

            <h1 className="hero-title">
              <span className="hero-line-mask">
                <span className="hero-line-inner">Receitas da</span>
              </span>
              <span className="hero-line-mask">
                <span className="hero-line-inner">
                  <em>Benelga</em>
                </span>
              </span>
            </h1>

            <p className="hero-rounded-motto hero-fade">“{PAGE_INFO.coverQuote}”</p>

            <p className="hero-bio hero-fade">
              Da simplicidade ao sabor sofisticado — o receituário autêntico de{' '}
              <strong>{PAGE_INFO.creator}</strong>, organizado nos seus devidos catálogos onde as
              raízes de <strong>Angola</strong> se abraçam à mesa portuguesa de{' '}
              <strong>Ourém</strong>.
            </p>

            <div className="hero-cta-row hero-fade">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onOpenCatalog('todas')}
              >
                <UtensilsCrossed size={17} />
                <span>Explorar Catálogos</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onNavigate('historia')}
              >
                <span>Conhecer a Cláudia</span>
                <ArrowDownRight size={17} />
              </button>
            </div>

            <div className="hero-metrics-bento hero-fade">
              <div className="hero-metric-tile">
                <div className="stat-value accent" data-count="58">
                  58 mil
                </div>
                <div className="stat-label">Seguidores</div>
              </div>
              <div className="hero-metric-tile">
                <div className="stat-value" data-count="1076">
                  +1.076
                </div>
                <div className="stat-label">Memórias</div>
              </div>
              <div className="hero-metric-tile">
                <div className="stat-value">2019</div>
                <div className="stat-label">Desde 7 Abr</div>
              </div>
              <div className="hero-metric-tile">
                <div className="stat-value">Ourém</div>
                <div className="stat-label">Portugal • Angola</div>
              </div>
            </div>
          </div>

          {/* Right Column — Non-Overlapping Apple Bento Stage */}
          <div className="hero-bento-stage" aria-label="Destaques visuais da cozinha">
            <figure className="hero-bento-card hero-bento-portrait">
              <img
                src="images/benelga/claudia-hero-editorial.webp"
                alt="Cláudia Marinela sorrindo na sua cozinha luminosa com o frasco de tempero caseiro"
                decoding="async"
                {...({ fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>)}
              />
              <div className="hero-bento-shade" aria-hidden="true" />
              <span className="hero-bento-pill">
                <span className="hero-bento-dot" aria-hidden="true" />
                DESDE 2019 • OURÉM
              </span>
              <figcaption className="hero-portrait-plaque">
                <span className="hero-plaque-kicker">Autora &amp; Criadora</span>
                <strong className="hero-plaque-name">{PAGE_INFO.creator}</strong>
                <span className="hero-plaque-greeting">
                  “{PAGE_INFO.greeting}” • {PAGE_INFO.handle}
                </span>
              </figcaption>
            </figure>

            <button
              type="button"
              className="hero-bento-card hero-bento-dish"
              style={{ '--bento-accent': 'var(--ceramic-teal)' } as React.CSSProperties}
              onClick={() => onOpenCatalog('angola')}
            >
              <img
                src="images/benelga/dourada-banana-editorial.webp"
                alt="Banana frita com dourada frita e puré de abacate"
                decoding="async"
              />
              <div className="hero-bento-shade is-dish" aria-hidden="true" />
              <div className="hero-bento-top-row">
                <span className="hero-bento-pill">
                  <span
                    className="hero-bento-dot"
                    style={{ backgroundColor: 'var(--ceramic-teal)' }}
                    aria-hidden="true"
                  />
                  CAT · ANGOLA
                </span>
                <span className="hero-bento-count">04</span>
              </div>
              <div className="hero-bento-dish-bar">
                <strong>Dourada &amp; Banana Frita</strong>
                <span>
                  Raízes de Angola <ArrowRight size={13} />
                </span>
              </div>
            </button>

            <button
              type="button"
              className="hero-bento-card hero-bento-dish"
              style={{ '--bento-accent': 'var(--rose)' } as React.CSSProperties}
              onClick={() => onOpenCatalog('escritas')}
            >
              <img
                src="images/benelga/rabanadas-editorial.webp"
                alt="Rabanadas recheadas com leite condensado cozido"
                decoding="async"
              />
              <div className="hero-bento-shade is-dish" aria-hidden="true" />
              <div className="hero-bento-top-row">
                <span className="hero-bento-pill">
                  <span
                    className="hero-bento-dot"
                    style={{ backgroundColor: 'var(--rose)' }}
                    aria-hidden="true"
                  />
                  CAT · ESCRITAS
                </span>
                <span className="hero-bento-count">03</span>
              </div>
              <div className="hero-bento-dish-bar">
                <strong>Rabanadas Recheadas</strong>
                <span>
                  Passo a Passo <ArrowRight size={13} />
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Bottom 6-Card Interactive "Catálogos da Casa" Visual Directory */}
        <div className="hero-catalogs-bar hero-fade">
          <div className="hero-catalogs-head">
            <div className="hero-catalogs-heading">
              <span className="hero-catalogs-kicker">Diretório de Catálogos</span>
              <span className="hero-catalogs-sub">Tudo organizado por coleção culinária</span>
            </div>
            <button
              type="button"
              className="hero-catalogs-all"
              onClick={() => onOpenCatalog('todas')}
            >
              <span>Ver os 5 catálogos</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="hero-catalogs-grid">
            {CATALOG_DIRECTORY.map((item) => (
              <button
                key={item.code}
                type="button"
                className="hero-catalog-tile"
                style={{ '--cat-accent': item.accent } as React.CSSProperties}
                onClick={() => handleCatalogClick(item)}
              >
                <div className="hero-catalog-thumb">
                  <img
                    src={toThumb(item.image)}
                    alt={item.title}
                    width={44}
                    height={44}
                    decoding="async"
                  />
                </div>
                <div className="hero-catalog-info">
                  <div className="hero-catalog-top">
                    <span className="hero-catalog-code">{item.code}</span>
                    <span className="hero-catalog-count">{item.count}</span>
                  </div>
                  <strong>{item.title}</strong>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
