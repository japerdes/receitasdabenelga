/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RECAPTCHA_SITE_KEY?: string;
  readonly VITE_RECAPTCHA_MODE?: 'invisible' | 'v3';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
