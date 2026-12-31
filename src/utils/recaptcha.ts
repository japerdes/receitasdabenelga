// Google's official public test key for local development / localhost testing.
// Replace in production via VITE_RECAPTCHA_SITE_KEY in .env (see .env.example).
export const DEFAULT_TEST_SITE_KEY = '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI';

export type RecaptchaMode = 'invisible' | 'v3';

export interface RecaptchaConfig {
  siteKey: string;
  mode: RecaptchaMode;
  isTestKey: boolean;
}

export function getRecaptchaConfig(): RecaptchaConfig {
  const envKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim();
  const envMode = import.meta.env.VITE_RECAPTCHA_MODE;
  const siteKey = envKey || DEFAULT_TEST_SITE_KEY;
  const mode: RecaptchaMode = envMode === 'v3' ? 'v3' : 'invisible';
  return {
    siteKey,
    mode,
    isTestKey: siteKey === DEFAULT_TEST_SITE_KEY,
  };
}

export function getRecaptchaScriptUrl(config: RecaptchaConfig): string {
  const base = 'https://www.google.com/recaptcha/api.js';
  if (config.mode === 'v3') {
    return `${base}?render=${encodeURIComponent(config.siteKey)}&hl=pt-PT`;
  }
  return `${base}?onload=__onBenelgaRecaptchaLoad&render=explicit&hl=pt-PT`;
}
