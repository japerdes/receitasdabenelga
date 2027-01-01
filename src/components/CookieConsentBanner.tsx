import React from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import type { CookieConsentChoice } from '../utils/analyticsEngine';

interface CookieConsentBannerProps {
  visible: boolean;
  onChoose: (choice: CookieConsentChoice) => void;
  onOpenPrivacy: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  visible,
  onChoose,
  onOpenPrivacy,
}) => {
  if (!visible) return null;

  return (
    <aside
      className="cookie-consent-card"
      role="dialog"
      aria-live="polite"
      aria-label="Cookies e Privacidade"
    >
      <div className="cookie-consent-head">
        <span className="cookie-consent-icon" aria-hidden="true">
          <Cookie size={16} />
        </span>
        <strong>Cookies &amp; Privacidade (RGPD)</strong>
      </div>
      <p className="cookie-consent-text">
        Usamos cookies próprios e da Google (Analytics e AdSense) para melhorar a experiência e
        apoiar as receitas gratuitas da Cláudia.
      </p>
      <div className="cookie-consent-actions">
        <button
          type="button"
          className="cookie-btn-accept"
          onClick={() => onChoose('granted')}
        >
          <ShieldCheck size={14} />
          <span>Aceitar</span>
        </button>
        <button
          type="button"
          className="cookie-btn-essential"
          onClick={() => onChoose('essential')}
        >
          Apenas essenciais
        </button>
        <button type="button" className="cookie-btn-policy" onClick={onOpenPrivacy}>
          Ler Política
        </button>
      </div>
    </aside>
  );
};
