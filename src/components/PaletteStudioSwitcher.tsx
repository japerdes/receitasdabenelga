import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Palette, X } from 'lucide-react';
import { SITE_TEMPLATES, SiteTemplateId } from '../data/paletteTemplates';

interface PaletteStudioSwitcherProps {
  activeTemplate: SiteTemplateId;
  onSelectTemplate: (id: SiteTemplateId) => void;
  hidden?: boolean;
}

export const PaletteStudioSwitcher: React.FC<PaletteStudioSwitcherProps> = ({
  activeTemplate,
  onSelectTemplate,
  hidden = false,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const current = SITE_TEMPLATES.find((t) => t.id === activeTemplate) ?? SITE_TEMPLATES[0];

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  useEffect(() => {
    if (hidden) setSheetOpen(false);
  }, [hidden]);

  if (hidden) return null;

  return (
    <>
      {sheetOpen && (
        <div
          className="pstudio-backdrop"
          onClick={() => setSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Comparador de 6 templates e paletas"
        >
          <div
            className="pstudio-sheet"
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pstudio-sheet-head">
              <div>
                <span className="pstudio-sheet-kicker">
                  <Palette size={13} />
                  Estúdio de Paletas &amp; Templates
                </span>
                <h3 className="pstudio-sheet-title">
                  Escolha a Paleta &amp; Template do Blogue
                </h3>
                <p className="pstudio-sheet-sub">
                  Clique num cartão ou prima as teclas 1–6 no teclado para alternar ao vivo.
                </p>
              </div>
              <button
                type="button"
                className="pstudio-sheet-close"
                onClick={() => setSheetOpen(false)}
                aria-label="Fechar comparador de templates"
              >
                <X size={16} />
              </button>
            </div>

            <div className="pstudio-grid">
              {SITE_TEMPLATES.map((tpl) => {
                const isActive = tpl.id === activeTemplate;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`pstudio-card ${isActive ? 'active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => onSelectTemplate(tpl.id)}
                  >
                    <div className="pstudio-card-top">
                      <span className="pstudio-code">{tpl.code}</span>
                      <span className="pstudio-tag">{tpl.tag}</span>
                    </div>
                    <h4 className="pstudio-name">{tpl.name}</h4>
                    <p className="pstudio-desc">{tpl.description}</p>
                    <div className="pstudio-swatches" aria-label={`Amostras ${tpl.name}`}>
                      {tpl.swatches.map((hex) => (
                        <div key={hex} className="pstudio-swatch">
                          <span
                            className="pstudio-swatch-bar"
                            style={{ backgroundColor: hex }}
                          />
                          <small>{hex}</small>
                        </div>
                      ))}
                    </div>
                    <div className="pstudio-card-foot">
                      <span>{isActive ? 'Selecionado' : 'Aplicar agora'}</span>
                      {isActive ? <Check size={14} /> : <span>→</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {collapsed ? (
        <button
          type="button"
          className="pstudio-fab"
          onClick={() => setCollapsed(false)}
          aria-label="Mostrar seletor de 6 templates"
        >
          <span className="pstudio-triad" aria-hidden="true">
            <i style={{ backgroundColor: current.swatches[0] }} />
            <i style={{ backgroundColor: current.swatches[2] }} />
            <i style={{ backgroundColor: current.swatches[3] }} />
          </span>
          <span>Paletas • {current.id}</span>
        </button>
      ) : (
        <div className="pstudio-dock" role="region" aria-label="Seletor rápido de 6 templates">
          <button
            type="button"
            className="pstudio-gallery-btn"
            onClick={() => setSheetOpen((prev) => !prev)}
            aria-expanded={sheetOpen}
            title="Comparar os 6 templates lado a lado"
          >
            <Palette size={14} />
            <span>6 Templates</span>
          </button>

          <div className="pstudio-rail" role="group" aria-label="Paletas rápidas">
            {SITE_TEMPLATES.map((tpl) => {
              const isActive = tpl.id === activeTemplate;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  className={`pstudio-pill ${isActive ? 'active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onSelectTemplate(tpl.id)}
                  title={`${tpl.code} — ${tpl.name} (${tpl.tag})`}
                >
                  <span className="pstudio-triad" aria-hidden="true">
                    <i style={{ backgroundColor: tpl.swatches[0] }} />
                    <i style={{ backgroundColor: tpl.swatches[2] }} />
                    <i style={{ backgroundColor: tpl.swatches[3] }} />
                  </span>
                  <span>
                    {tpl.id} {tpl.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="pstudio-collapse-btn"
            onClick={() => {
              setSheetOpen(false);
              setCollapsed(true);
            }}
            aria-label="Minimizar barra de paletas"
            title="Minimizar barra"
          >
            <ChevronDown size={15} />
          </button>
        </div>
      )}
    </>
  );
};
