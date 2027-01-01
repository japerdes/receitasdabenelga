import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight, ArrowRight, CookingPot, Sparkles, UtensilsCrossed } from 'lucide-react';
import { PAGE_INFO, RecipeCategory } from '../data/benelgaData';
import type { SiteBrandSettings } from '../utils/catalogStore';
import { toThumb } from '../utils/media';

interface HeroProps {
  onNavigate: (sectionId: string) => void;
  onOpenCatalog: (category: RecipeCategory) => void;
  onOpenApp?: () => void;
  brand?: SiteBrandSettings;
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
    count: '03 receitas',
    image: 'images/benelga/rabanadas-1.webp',
    accent: 'var(--rose)',
    action: { type: 'catalog', category: 'escritas' },
  },
  {
    code: 'CAT 02',
    title: 'Raízes de Angola',
    count: '04 registos',
    image: 'images/benelga/gallery-nov20.webp',
    accent: 'var(--saffron)',
    action: { type: 'catalog', category: 'angola' },
  },
  {
    code: 'CAT 03',
    title: 'Peixe & Marisco',
    count: '07 registos',
    image: 'images/benelga/polvo-batata.webp',
    accent: 'var(--ceramic-teal)',
    action: { type: 'catalog', category: 'peixe' },
  },
  {
    code: 'CAT 04',
    title: 'Carnes & Tacho',
    count: '04 registos',
    image: 'images/benelga/gallery-feb23.webp',
    accent: 'var(--terracotta)',
    action: { type: 'catalog', category: 'carnes' },
  },
  {
    code: 'CAT 05',
    title: 'Petiscos & Molhos',
    count: '08 registos',
    image: 'images/benelga/gallery-nov24.webp',
    accent: 'var(--louro-green)',
    action: { type: 'catalog', category: 'petiscos' },
  },
  {
    code: 'CAT 06',
    title: 'Vídeos & Álbum',
    count: '11 vídeos',
    image: 'images/benelga/gallery-jun23.webp',
    accent: 'var(--rose-deep)',
    action: { type: 'section', sectionId: 'videos' },
  },
];

export const Hero: React.FC<HeroProps> = ({ onNavigate, onOpenCatalog, onOpenApp, brand }) => {
  const heroRef = useRef<HTMLElement | null>(null);
  const coverQuote = brand?.coverQuote || PAGE_INFO.coverQuote;
  const creatorName = brand?.creatorName || PAGE_INFO.creator;
  const portraitSrc =
    brand?.logoImage && brand.logoImage !== PAGE_INFO.avatar
      ? brand.logoImage
      : 'images/benelga/tempero-caseiro.webp';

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

            <p className="hero-rounded-motto hero-fade">“{coverQuote}”</p>

            <p className="hero-bio hero-fade">
              Da simplicidade ao sabor sofisticado — o receituário autêntico de{' '}
              <strong>{creatorName}</strong>, organizado nos seus devidos catálogos onde as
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
              {onOpenApp && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{
                    background: 'linear-gradient(135deg, #fde1db 0%, #d3f1e2 100%)',
                    borderColor: 'rgba(240, 100, 73, 0.28)',
                    color: '#161514',
                  }}
                  onClick={onOpenApp}
                >
                  <CookingPot size={17} color="#f06449" />
                  <span>Abrir App da Cozinha</span>
                </button>
              )}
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
                src={portraitSrc}
                alt={`Retrato original de ${creatorName}`}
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
                <strong className="hero-plaque-name">{creatorName}</strong>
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
                src="images/benelga/dourada-banana-2.webp"
                alt="Fotografia original de banana frita com dourada frita e puré de abacate"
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
                src="images/benelga/rabanadas-1.webp"
                alt="Fotografia original de rabanadas recheadas com leite condensado cozido"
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
