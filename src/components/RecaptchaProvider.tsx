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
  const loadStartedRef = useRef(false);
  const isReadyRef = useRef(false);
  const readyWaitersRef = useRef<Array<(ready: boolean) => void>>([]);
  const [isReady, setIsReady] = useState(false);

  const markReady = useCallback((ready: boolean) => {
    isReadyRef.current = ready;
    setIsReady(ready);
    if (readyWaitersRef.current.length > 0) {
      const waiters = readyWaitersRef.current.splice(0);
      waiters.forEach((fn) => fn(ready));
    }
  }, []);

  const ensureLoaded = useCallback(() => {
    if (loadStartedRef.current) return;
    loadStartedRef.current = true;

    const initInvisibleWidget = () => {
      if (!window.grecaptcha || !mountRef.current) return;
      if (widgetIdRef.current !== null) {
        markReady(true);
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
        markReady(true);
      } catch {
        // Ignore duplicate render errors during HMR
      }
    };

    const handleLoaded = () => {
      if (!window.grecaptcha) return;
      if (config.mode === 'v3') {
        window.grecaptcha.ready(() => markReady(true));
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
        loadStartedRef.current = false;
        markReady(false);
      };
      document.head.appendChild(script);
    }
  }, [config, markReady]);

  // Defer loading until idle, user scrolls near #contacto, or interacts with #contacto
  useEffect(() => {
    let cancelled = false;
    let idleTimer: number | undefined;
    let io: IntersectionObserver | undefined;

    const trigger = () => {
      if (!cancelled) ensureLoaded();
    };

    const scheduleIdle = () => {
      idleTimer = window.setTimeout(() => {
        const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback;
        if (typeof ric === 'function') {
          ric(trigger, { timeout: 2000 });
        } else {
          trigger();
        }
      }, 3500);
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    const contactEl = document.getElementById('contacto');
    if (contactEl) {
      if (typeof IntersectionObserver !== 'undefined') {
        io = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              trigger();
              io?.disconnect();
            }
          },
          { rootMargin: '700px' }
        );
        io.observe(contactEl);
      }
      contactEl.addEventListener('focusin', trigger, { once: true, passive: true });
      contactEl.addEventListener('pointerdown', trigger, { once: true, passive: true });
    }

    return () => {
      cancelled = true;
      if (idleTimer !== undefined) window.clearTimeout(idleTimer);
      window.removeEventListener('load', scheduleIdle);
      io?.disconnect();
      if (contactEl) {
        contactEl.removeEventListener('focusin', trigger);
        contactEl.removeEventListener('pointerdown', trigger);
      }
    };
  }, [ensureLoaded]);

  const requestToken = useCallback(
    async (action = 'contact_claudia'): Promise<string | null> => {
      if (!isReadyRef.current) {
        ensureLoaded();
        const becameReady = await new Promise<boolean>((resolve) => {
          const timeoutId = window.setTimeout(() => resolve(false), 6000);
          readyWaitersRef.current.push((ok) => {
            window.clearTimeout(timeoutId);
            resolve(ok);
          });
        });
        if (!becameReady) return null;
      }

      if (!window.grecaptcha) return null;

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
    [config.mode, config.siteKey, ensureLoaded]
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
