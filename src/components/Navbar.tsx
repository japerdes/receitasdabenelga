import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  CookingPot,
  Facebook,
  Film,
  FlaskConical,
  Heart,
  HeartHandshake,
  Home,
  Mail,
  Menu,
  MessageCircle,
  Smartphone,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import { PAGE_INFO } from '../data/benelgaData';
import type { SiteBrandSettings, SiteWhatsAppSettings } from '../utils/catalogStore';
import { trackLeadConversion } from '../utils/analyticsEngine';
import { toThumb } from '../utils/media';
import { buildWhatsAppUrl, hasConfiguredWhatsApp } from '../utils/whatsappHelper';

interface NavbarProps {
  savedCount: number;
  onOpenSaved: () => void;
  onNavigate: (sectionId: string) => void;
  onOpenApp?: () => void;
  onOpenLab?: () => void;
  brand?: SiteBrandSettings;
  whatsapp?: SiteWhatsAppSettings;
  isOwner?: boolean;
}

const NAV_ITEMS = [
  { id: 'inicio', label: 'Início', Icon: Home },
  { id: 'destaques', label: 'Destaques', Icon: Sparkles },
  { id: 'receitas', label: 'Receitas', Icon: BookOpen },
  { id: 'historia', label: 'A Cláudia', Icon: HeartHandshake },
  { id: 'album', label: 'Álbum', Icon: Camera },
  { id: 'videos', label: 'Vídeos', Icon: Film },
  { id: 'contacto', label: 'Contacto', Icon: Mail },
];

const RING_RADIUS = 23;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const Navbar: React.FC<NavbarProps> = ({
  savedCount,
  onOpenSaved,
  onNavigate,
  onOpenApp,
  onOpenLab,
  brand,
  whatsapp,
  isOwner = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('inicio');

  const ringFillRef = React.useRef<SVGCircleElement | null>(null);
  const tooltipPctRef = React.useRef<HTMLSpanElement | null>(null);
  const mobileFillRef = React.useRef<HTMLDivElement | null>(null);
  const desktopFillRef = React.useRef<HTMLDivElement | null>(null);
  const activeSectionRef = React.useRef('inicio');

  useEffect(() => {
    let sectionOffsets: Array<{ id: string; top: number }> = [];
    let maxScroll = 1;
    let ticking = false;
    let measureRaf = 0;

    const measure = () => {
      const scrollY = window.scrollY;
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      sectionOffsets = NAV_ITEMS.map(({ id }) => {
        const el = document.getElementById(id);
        return {
          id,
          top: el ? el.getBoundingClientRect().top + scrollY : Number.POSITIVE_INFINITY,
        };
      });
    };

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const pct = Math.min(100, Math.max(0, (y / maxScroll) * 100));

      if (ringFillRef.current) {
        ringFillRef.current.style.strokeDashoffset = String(
          RING_CIRCUMFERENCE * (1 - pct / 100)
        );
      }
      if (tooltipPctRef.current) {
        tooltipPctRef.current.textContent = `Receitas da Benelga • ${Math.round(pct)}%`;
      }
      if (mobileFillRef.current) {
        mobileFillRef.current.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
      }
      if (desktopFillRef.current) {
        desktopFillRef.current.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
      }

      const probeY = y + window.innerHeight * 0.36;
      let current = 'inicio';
      for (const s of sectionOffsets) {
        if (s.top <= probeY) {
          current = s.id;
        }
      }
      if (current !== activeSectionRef.current) {
        activeSectionRef.current = current;
        setActiveSection(current);
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    const scheduleMeasure = () => {
      if (measureRaf) return;
      measureRaf = window.requestAnimationFrame(() => {
        measureRaf = 0;
        measure();
        update();
      });
    };

    measure();
    update();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null;
    resizeObserver?.observe(document.body);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    window.addEventListener('load', scheduleMeasure);
    return () => {
      if (measureRaf) window.cancelAnimationFrame(measureRaf);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('load', scheduleMeasure);
    };
  }, []);

  const handleLink = (id: string) => {
    setMobileOpen(false);
    activeSectionRef.current = id;
    setActiveSection(id);
    onNavigate(id);
  };

  const avatarThumb = toThumb(brand?.logoImage || PAGE_INFO.avatar);
  const siteName = brand?.siteName || PAGE_INFO.name;
  const creatorName = brand?.creatorName || PAGE_INFO.creator;
  const hasWa = hasConfiguredWhatsApp(whatsapp);
  const waHref = hasWa && whatsapp ? buildWhatsAppUrl(whatsapp, 'general') : '';

  return (
    <>
      <div className="global-scroll-rail" aria-hidden="true">
        <div ref={desktopFillRef} className="global-scroll-fill" />
      </div>

      {/* Desktop Vertical Floating Left Dock */}
      <aside className="vnav-dock" aria-label="Navegação principal">
        <a
          href="#inicio"
          className="vnav-brand"
          aria-label="Receitas da Benelga — voltar ao topo"
          onClick={(e) => {
            e.preventDefault();
            handleLink('inicio');
          }}
        >
          <svg className="vnav-ring" viewBox="0 0 54 54" aria-hidden="true">
            <circle cx="27" cy="27" r={RING_RADIUS} className="vnav-ring-track" />
            <circle
              ref={ringFillRef}
              cx="27"
              cy="27"
              r={RING_RADIUS}
              className="vnav-ring-fill"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE}
            />
          </svg>
          <img
            src={avatarThumb}
            alt={creatorName}
            className="vnav-avatar"
            width={42}
            height={42}
            decoding="async"
          />
          <span ref={tooltipPctRef} className="vnav-tooltip">
            {siteName} • 0%
          </span>
        </a>

        <div className="vnav-divider" aria-hidden="true" />

        <nav className="vnav-links" aria-label="Secções do blogue">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeSection === id;
            return (
              <a
                key={id}
                href={`#${id}`}
                className={`vnav-btn ${isActive ? 'active' : ''}`}
                aria-label={label}
                aria-current={isActive ? 'true' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(id);
                }}
              >
                <Icon size={18} strokeWidth={isActive ? 2.2 : 1.9} />
                <span className="vnav-tooltip">{label}</span>
              </a>
            );
          })}
        </nav>

        <div className="vnav-divider" aria-hidden="true" />

        <div className="vnav-actions">
          {onOpenApp && (
            <button
              type="button"
              className="vnav-btn"
              style={{
                background: 'linear-gradient(135deg, #f9afa2 0%, #c8eedc 100%)',
                color: '#161514',
              }}
              aria-label="Abrir App da Cozinha"
              onClick={onOpenApp}
            >
              <CookingPot size={18} />
              <span className="vnav-tooltip">App da Cozinha</span>
            </button>
          )}

          <button
            type="button"
            className="vnav-btn vnav-saved-btn"
            aria-label={`Meu Caderno (${savedCount} receitas guardadas)`}
            onClick={onOpenSaved}
          >
            <Heart size={18} fill={savedCount > 0 ? 'currentColor' : 'none'} />
            <span className="vnav-badge">{savedCount}</span>
            <span className="vnav-tooltip">Meu Caderno ({savedCount})</span>
          </button>

          {hasWa && waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="vnav-btn vnav-social"
              style={{ color: '#1f8b4c' }}
              aria-label="WhatsApp direto Receitas da Benelga"
              onClick={() => trackLeadConversion({ channel: 'whatsapp', intent: 'navbar_dock' })}
            >
              <MessageCircle size={16} />
              <span className="vnav-tooltip">WhatsApp</span>
            </a>
          ) : (
            <a
              href={`mailto:${PAGE_INFO.email}`}
              className="vnav-btn vnav-social"
              style={{ color: '#b95838' }}
              aria-label="Email Oficial Receitas da Benelga"
              onClick={() => trackLeadConversion({ channel: 'email', intent: 'navbar_dock' })}
            >
              <Mail size={16} />
              <span className="vnav-tooltip">Email</span>
            </a>
          )}

          <a
            href={PAGE_INFO.facebookUrl}
            target="_blank"
            rel="noreferrer"
            className="vnav-btn vnav-social"
            aria-label="Página do Facebook Receitas da Benelga"
          >
            <Facebook size={16} />
            <span className="vnav-tooltip">Facebook</span>
          </a>

          <a
            href={PAGE_INFO.youtubeUrl}
            target="_blank"
            rel="noreferrer"
            className="vnav-btn vnav-social"
            aria-label="Canal YouTube Receitas da Benelga"
          >
            <Youtube size={16} />
            <span className="vnav-tooltip">YouTube</span>
          </a>
        </div>
      </aside>

      {/* Mobile Compact Top Floating Pill */}
      <header className="mnav-shell">
        <nav className="mnav-bar" aria-label="Navegação mobile">
          <a
            href="#inicio"
            className="brand-lockup"
            onClick={(e) => {
              e.preventDefault();
              handleLink('inicio');
            }}
          >
            <img
              src={avatarThumb}
              alt={creatorName}
              className="brand-avatar"
              width={42}
              height={42}
              decoding="async"
            />
            <span>
              {siteName}
              <span className="brand-sub">Ourém • Desde 2019</span>
            </span>
          </a>

          <div className="nav-actions">
            {onOpenApp && (
              <button
                type="button"
                className="saved-pill"
                style={{
                  background: '#fde1db',
                  color: '#c9432a',
                  borderColor: 'rgba(240, 100, 73, 0.35)',
                }}
                onClick={onOpenApp}
                title="Abrir App da Cozinha"
              >
                <CookingPot size={14} />
                <span>App</span>
              </button>
            )}
            <button
              type="button"
              className="saved-pill"
              onClick={onOpenSaved}
              title="Ver receitas guardadas no Meu Caderno"
            >
              <Heart size={14} fill={savedCount > 0 ? 'currentColor' : 'none'} />
              <span>({savedCount})</span>
            </button>
            <button
              type="button"
              className="nav-icon-btn"
              aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
          <div className="mnav-progress" aria-hidden="true">
            <div ref={mobileFillRef} className="mnav-progress-fill" />
          </div>
        </nav>
      </header>

      {mobileOpen && (
        <div
          className="mnav-drawer-backdrop"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="mnav-drawer"
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
          >
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeSection === id;
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  className={`mnav-drawer-link ${isActive ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(id);
                  }}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </a>
              );
            })}

            <div className="mnav-drawer-footer">
              {onOpenApp && (
                <button
                  type="button"
                  className="btn-primary mnav-drawer-saved"
                  style={{ background: '#f06449' }}
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenApp();
                  }}
                >
                  <CookingPot size={15} />
                  <span>Abrir App da Cozinha</span>
                </button>
              )}
              {isOwner && onOpenLab && (
                <button
                  type="button"
                  className="btn-secondary mnav-drawer-saved"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenLab();
                  }}
                >
                  <FlaskConical size={15} />
                  <span>Laboratório</span>
                </button>
              )}
              <a
                href="./downloads/Receitas-da-Benelga.apk"
                download="Receitas-da-Benelga.apk"
                className="btn-secondary mnav-drawer-saved"
                style={{ justifyContent: 'center' }}
              >
                <Smartphone size={15} />
                <span>Descarregar APK Android</span>
              </a>
              <button
                type="button"
                className="btn-primary mnav-drawer-saved"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSaved();
                }}
              >
                <Heart size={15} fill={savedCount > 0 ? 'currentColor' : 'none'} />
                <span>Meu Caderno ({savedCount})</span>
              </button>
              <div className="mnav-drawer-socials">
                {hasWa && waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="nav-icon-btn"
                    style={{ color: '#1f8b4c' }}
                    aria-label="WhatsApp Receitas da Benelga"
                    onClick={() =>
                      trackLeadConversion({ channel: 'whatsapp', intent: 'navbar_mobile' })
                    }
                  >
                    <MessageCircle size={16} />
                  </a>
                ) : (
                  <a
                    href={`mailto:${PAGE_INFO.email}`}
                    className="nav-icon-btn"
                    style={{ color: '#b95838' }}
                    aria-label="Email Oficial Receitas da Benelga"
                    onClick={() =>
                      trackLeadConversion({ channel: 'email', intent: 'navbar_mobile' })
                    }
                  >
                    <Mail size={16} />
                  </a>
                )}
                <a
                  href={PAGE_INFO.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="nav-icon-btn"
                  aria-label="Facebook Receitas da Benelga"
                >
                  <Facebook size={16} />
                </a>
                <a
                  href={PAGE_INFO.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="nav-icon-btn"
                  aria-label="YouTube Receitas da Benelga"
                >
                  <Youtube size={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
