import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getRecaptchaConfig, getRecaptchaScriptUrl } from '../utils/recaptcha';

interface GrecaptchaInstance {
  ready: (cb: () => void) => void;
  render: (
    container: HTMLElement,
    parameters: {
      sitekey: string;
      size: 'invisible';
      badge: 'bottomright' | 'bottomleft' | 'inline';
      callback?: (token: string) => void;
      'error-callback'?: () => void;
      'expired-callback'?: () => void;
    }
  ) => number;
  execute: (widgetIdOrSiteKey?: number | string, options?: { action?: string }) => Promise<string> | void;
  reset: (widgetId?: number) => void;
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaInstance;
    __onBenelgaRecaptchaLoad?: () => void;
  }
}

interface RecaptchaContextValue {
  isReady: boolean;
  isTestKey: boolean;
  mode: 'invisible' | 'v3';
  requestToken: (action?: string) => Promise<string | null>;
}

const RecaptchaContext = createContext<RecaptchaContextValue>({
  isReady: false,
  isTestKey: true,
  mode: 'invisible',
  requestToken: async () => null,
});

export const useRecaptcha = () => useContext(RecaptchaContext);

export const RecaptchaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const config = useMemo(() => getRecaptchaConfig(), []);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const pendingResolveRef = useRef<((token: string | null) => void) | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const initInvisibleWidget = () => {
      if (cancelled || !window.grecaptcha || !mountRef.current) return;
      if (widgetIdRef.current !== null) {
        setIsReady(true);
        return;
      }
      try {
        widgetIdRef.current = window.grecaptcha.render(mountRef.current, {
          sitekey: config.siteKey,
          size: 'invisible',
          badge: 'bottomright',
          callback: (token: string) => {
            pendingResolveRef.current?.(token);
            pendingResolveRef.current = null;
          },
          'error-callback': () => {
            pendingResolveRef.current?.(null);
            pendingResolveRef.current = null;
          },
          'expired-callback': () => {
            pendingResolveRef.current?.(null);
            pendingResolveRef.current = null;
          },
        });
        setIsReady(true);
      } catch {
        // Ignore duplicate render errors during HMR
      }
    };

    const handleLoaded = () => {
      if (cancelled || !window.grecaptcha) return;
      if (config.mode === 'v3') {
        window.grecaptcha.ready(() => {
          if (!cancelled) setIsReady(true);
        });
      } else {
        initInvisibleWidget();
      }
    };

    window.__onBenelgaRecaptchaLoad = handleLoaded;

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-benelga-recaptcha="true"]'
    );

    if (window.grecaptcha && (config.mode === 'v3' || typeof window.grecaptcha.render === 'function')) {
      handleLoaded();
    } else if (!existingScript) {
      const script = document.createElement('script');
      script.src = getRecaptchaScriptUrl(config);
      script.async = true;
      script.defer = true;
      script.setAttribute('data-benelga-recaptcha', 'true');
      script.onload = () => {
        if (config.mode === 'v3') handleLoaded();
      };
      script.onerror = () => {
        if (!cancelled) setIsReady(false);
      };
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [config]);

  const requestToken = useCallback(
    async (action = 'contact_claudia'): Promise<string | null> => {
      if (!window.grecaptcha || !isReady) return null;

      if (config.mode === 'v3') {
        try {
          const token = await window.grecaptcha.execute(config.siteKey, { action });
          return typeof token === 'string' ? token : null;
        } catch {
          return null;
        }
      }

      if (widgetIdRef.current === null) return null;

      return new Promise<string | null>((resolve) => {
        pendingResolveRef.current = resolve;
        try {
          window.grecaptcha?.reset(widgetIdRef.current ?? undefined);
          window.grecaptcha?.execute(widgetIdRef.current ?? undefined);
        } catch {
          pendingResolveRef.current = null;
          resolve(null);
        }
      });
    },
    [config.mode, config.siteKey, isReady]
  );

  const value = useMemo<RecaptchaContextValue>(
    () => ({
      isReady,
      isTestKey: config.isTestKey,
      mode: config.mode,
      requestToken,
    }),
    [isReady, config.isTestKey, config.mode, requestToken]
  );

  return (
    <RecaptchaContext.Provider value={value}>
      {children}
      {config.mode === 'invisible' && (
        <div ref={mountRef} className="recaptcha-mount" aria-hidden="true" />
      )}
    </RecaptchaContext.Provider>
  );
};
