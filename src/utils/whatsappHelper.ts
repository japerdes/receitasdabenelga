import type { SiteWhatsAppSettings } from './catalogStore';

export type WhatsAppIntent = 'general' | 'recipe' | 'suggestion' | 'partnership' | 'custom';

export function sanitizePhoneDigits(input: string): string {
  const digits = (input || '').replace(/\D+/g, '');
  return digits.length >= 9 ? digits : '351910994908';
}

export function buildWhatsAppMessage(
  settings: SiteWhatsAppSettings,
  intent: WhatsAppIntent,
  opts?: { recipeTitle?: string; customText?: string }
): string {
  const recipeTitle = (opts?.recipeTitle || '').trim() || 'Receitas da Benelga';
  switch (intent) {
    case 'recipe':
      return (settings.recipeQuestionTemplate || '').replace(/\{receita\}/g, recipeTitle);
    case 'suggestion':
      return settings.suggestionTemplate;
    case 'partnership':
      return settings.partnershipTemplate;
    case 'custom':
      return (opts?.customText || '').trim() || settings.welcomeGreeting;
    case 'general':
    default:
      return settings.welcomeGreeting;
  }
}

export function buildWhatsAppUrl(
  settings: SiteWhatsAppSettings,
  intent: WhatsAppIntent,
  opts?: { recipeTitle?: string; customText?: string }
): string {
  const digits = sanitizePhoneDigits(settings.phoneDigits || settings.phoneDisplay);
  const message = buildWhatsAppMessage(settings, intent, opts);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
