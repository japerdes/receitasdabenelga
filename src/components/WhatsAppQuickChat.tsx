import React, { useMemo, useState } from 'react';
import { LucideIcon, MessageCircle, Send, Sparkles, UtensilsCrossed, Star, X } from 'lucide-react';
import type { Recipe } from '../data/benelgaData';
import type { SiteBrandSettings, SiteWhatsAppSettings } from '../utils/catalogStore';
import { trackLeadConversion } from '../utils/analyticsEngine';
import { toThumb } from '../utils/media';
import { buildWhatsAppUrl, WhatsAppIntent } from '../utils/whatsappHelper';

interface WhatsAppQuickChatProps {
  brand: SiteBrandSettings;
  whatsapp: SiteWhatsAppSettings;
  activeRecipe?: Recipe | null;
  hidden?: boolean;
}

const STARTER_OPTIONS: Array<{
  intent: WhatsAppIntent;
  label: string;
  Icon: LucideIcon;
}> = [
  { intent: 'recipe', label: 'Tirar dúvida de uma receita', Icon: UtensilsCrossed },
  { intent: 'suggestion', label: 'Sugerir prato para o blogue', Icon: Sparkles },
  { intent: 'partnership', label: 'Parceria ou encomenda', Icon: Star },
];

export const WhatsAppQuickChat: React.FC<WhatsAppQuickChatProps> = ({
  brand,
  whatsapp,
  activeRecipe,
  hidden = false,
}) => {
  const [open, setOpen] = useState(false);
  const [customMsg, setCustomMsg] = useState('');

  const timeLabel = useMemo(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }, [open]);

  if (!whatsapp.enabledFloating || hidden) return null;

  const openChatWithIntent = (intent: WhatsAppIntent, textOverride?: string) => {
    const url = buildWhatsAppUrl(whatsapp, intent, {
      recipeTitle: activeRecipe?.title,
      customText: textOverride,
    });
    trackLeadConversion({
      channel: 'whatsapp',
      intent: `floating_${intent}`,
      recipeId: activeRecipe?.id,
      recipeTitle: activeRecipe?.title,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpen(false);
    setCustomMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openChatWithIntent(customMsg.trim() ? 'custom' : 'general', customMsg.trim());
  };

  return (
    <div className="wa-quick-floating">
      {open && (
        <section
          className="wa-quick-panel"
          role="dialog"
          aria-label={`Conversar no WhatsApp com ${brand.creatorName}`}
        >
          <header className="wa-quick-header">
            <img
              src={toThumb(brand.logoImage)}
              alt={brand.creatorName}
              className="wa-quick-avatar"
              width={40}
              height={40}
            />
            <div className="wa-quick-head-info">
              <strong>{brand.creatorName}</strong>
              <span>
                <i className="wa-online-dot" aria-hidden="true" />
                Online • Resposta direta no WhatsApp
              </span>
            </div>
            <button
              type="button"
              className="wa-quick-close"
              onClick={() => setOpen(false)}
              aria-label="Fechar janela de WhatsApp"
            >
              <X size={16} />
            </button>
          </header>

          <div className="wa-quick-body">
            <div className="wa-bubble-in">
              <p>{whatsapp.agentReplyPreview}</p>
              <small>{timeLabel}</small>
            </div>

            <div className="wa-starter-list">
              {STARTER_OPTIONS.map(({ intent, label, Icon }) => (
                <button
                  key={intent}
                  type="button"
                  className="wa-starter-chip"
                  onClick={() => openChatWithIntent(intent)}
                >
                  <Icon size={14} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <form className="wa-quick-form" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Ou escreva a sua mensagem…"
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
              maxLength={280}
              aria-label="Mensagem para WhatsApp"
            />
            <button
              type="submit"
              className="wa-quick-send"
              aria-label="Iniciar conversa no WhatsApp"
              title="Iniciar conversa no WhatsApp"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`wa-quick-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Abrir conversa rápida no WhatsApp"
      >
        {open ? (
          <X size={18} />
        ) : (
          <>
            <span className="wa-trigger-dot" aria-hidden="true" />
            <MessageCircle size={19} fill="currentColor" />
            <span className="wa-trigger-label">WhatsApp</span>
          </>
        )}
      </button>
    </div>
  );
};
