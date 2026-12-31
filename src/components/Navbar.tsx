import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Camera,
  Facebook,
  Film,
  Heart,
  HeartHandshake,
  Home,
  Mail,
  Menu,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import { PAGE_INFO } from '../data/benelgaData';

interface NavbarProps {
  savedCount: number;
  onOpenSaved: () => void;
  onNavigate: (sectionId: string) => void;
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

export const Navbar: React.FC<NavbarProps> = ({ savedCount, onOpenSaved, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('inicio');

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0);

      // Determine active section based on viewport midpoint
      const probe = window.innerHeight * 0.36;
      let current = 'inicio';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probe) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleLink = (id: string) => {
    setMobileOpen(false);
    setActiveSection(id);
    onNavigate(id);
  };

  const dashOffset = RING_CIRCUMFERENCE * (1 - progress / 100);

  return (
    <>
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
              cx="27"
              cy="27"
              r={RING_RADIUS}
              className="vnav-ring-fill"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <img src={PAGE_INFO.avatar} alt={PAGE_INFO.creator} className="vnav-avatar" />
          <span className="vnav-tooltip">
            Receitas da Benelga • {Math.round(progress)}%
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
            <img src={PAGE_INFO.avatar} alt={PAGE_INFO.creator} className="brand-avatar" />
            <span>
              Receitas da Benelga
              <span className="brand-sub">Ourém • Desde 2019</span>
            </span>
          </a>

          <div className="nav-actions">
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
            <div className="mnav-progress-fill" style={{ width: `${progress}%` }} />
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
