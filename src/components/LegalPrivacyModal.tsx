import React, { useEffect } from 'react';
import { Cookie, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { PAGE_INFO } from '../data/benelgaData';

interface LegalPrivacyModalProps {
  open: boolean;
  onClose: () => void;
  onManageCookies: () => void;
}

export const LegalPrivacyModal: React.FC<LegalPrivacyModalProps> = ({
  open,
  onClose,
  onManageCookies,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="legal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div className="legal-modal-sheet" onClick={(e) => e.stopPropagation()} data-lenis-prevent>
        <header className="legal-modal-head">
          <div>
            <span className="legal-modal-eyebrow">
              <ShieldCheck size={13} /> Transparência &amp; RGPD
            </span>
            <h2 id="legal-modal-title">Política de Privacidade, Cookies &amp; Termos</h2>
          </div>
          <button
            type="button"
            className="rmodal-icon-btn"
            onClick={onClose}
            aria-label="Fechar política de privacidade"
          >
            <X size={18} />
          </button>
        </header>

        <div className="legal-modal-body">
          <section>
            <h3>1. Responsável pelo Tratamento</h3>
            <p>
              O website oficial <strong>{PAGE_INFO.name}</strong> ({PAGE_INFO.legacyDomain}) é
              gerido por <strong>{PAGE_INFO.creator}</strong>, em {PAGE_INFO.address}. Contacto de
              privacidade: <a href={`mailto:${PAGE_INFO.email}`}>{PAGE_INFO.email}</a>.
            </p>
          </section>

          <section>
            <h3>2. Google AdSense e Cookies de Publicidade</h3>
            <p>
              Este site pode apresentar anúncios através do <strong>Google AdSense</strong> para
              manter o conteúdo culinário gratuito. Fornecedores terceiros, incluindo a{' '}
              <strong>Google</strong>, utilizam cookies para apresentar anúncios com base em
              visitas anteriores a este ou a outros websites. Pode desativar a publicidade
              personalizada em{' '}
              <a href="https://adssettings.google.com/" target="_blank" rel="noreferrer">
                adssettings.google.com
              </a>{' '}
              ou em{' '}
              <a href="https://www.aboutads.info/choices/" target="_blank" rel="noreferrer">
                aboutads.info
              </a>
              .
            </p>
          </section>

          <section>
            <h3>3. Google Analytics 4 &amp; Modo de Consentimento (RGPD)</h3>
            <p>
              Utilizamos o <strong>Google Analytics 4</strong> (<code>G-HEJFLR6ZVT</code>) para
              estatísticas agregadas de utilização e o <strong>Google Consent Mode v2</strong> para
              respeitar a sua escolha entre <em>Aceitar</em> e <em>Apenas essenciais</em>.
            </p>
          </section>

          <section>
            <h3>4. Google reCAPTCHA &amp; Armazenamento Local</h3>
            <p>
              O formulário de contacto é protegido por Google reCAPTCHA (sujeito à{' '}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
                Privacidade
              </a>{' '}
              e aos{' '}
              <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">
                Termos
              </a>{' '}
              da Google). Preferências como favoritos do <em>Meu Caderno</em> e lista de compras
              ficam guardadas apenas no seu dispositivo.
            </p>
          </section>

          <section>
            <h3>5. Direitos RGPD &amp; Termos</h3>
            <p>
              Pode solicitar acesso, retificação ou eliminação de dados, ou revogar o consentimento
              de cookies a qualquer momento. Todas as receitas e fotografias originais pertencem a{' '}
              <strong>{PAGE_INFO.creator}</strong>.
            </p>
          </section>
        </div>

        <footer className="legal-modal-foot">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onClose();
              onManageCookies();
            }}
          >
            <Cookie size={15} />
            <span>Gerir Cookies</span>
          </button>
          <a href="./privacidade.html" className="btn-primary">
            <ExternalLink size={14} />
            <span>Abrir página completa</span>
          </a>
        </footer>
      </div>
    </div>
  );
};
