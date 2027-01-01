import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SiteAdsSettings } from './catalogStore';
import { recordCloudRecipeCounter, recordCloudSiteCounter } from './firebaseCloud';

export const UTM_STORAGE_KEY = 'benelga_utm_attribution_v1';
export const METRICS_LEDGER_KEY = 'benelga_metrics_ledger_v1';
export const COOKIE_CONSENT_KEY = 'benelga_cookie_consent_v1';
const METRICS_BC_NAME = 'benelga_metrics_sync_v1';
const METRICS_EVENT_NAME = 'benelga-metrics-updated';
const CONSENT_EVENT_NAME = 'benelga-consent-updated';
const MAX_LEDGER_EVENTS = 1500;

export type CookieConsentChoice = 'granted' | 'essential';

export type MetricChannel = 'whatsapp' | 'form' | 'email' | 'facebook' | 'youtube';
export type MetricKind = 'contact' | 'recipe_view' | 'recipe_save' | 'search' | 'share';

export interface UtmTouch {
  utm_source: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  fbclid?: string;
  gclid?: string;
  landingPath: string;
  referrer: string;
  ts: string;
}

export interface UtmAttribution {
  firstTouch: UtmTouch;
  lastTouch: UtmTouch;
}

export interface MetricEvent {
  id: string;
  ts: number;
  isoDate: string;
  isoWeek: string;
  kind: MetricKind;
  channel?: MetricChannel;
  intent?: string;
  recipeId?: string;
  recipeTitle?: string;
  query?: string;
  utmSource: string;
  isTest?: boolean;
}

export interface ChartBarPoint {
  label: string;
  key: string;
  contacts: number;
  views: number;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      loaded?: boolean;
      version?: string;
    };
    _fbq?: unknown;
  }
}

const META_PIXEL_RE = /^\d{10,20}$/;
const GA4_ID_RE = /^G-[A-Z0-9]{5,18}$/i;
const GADS_ID_RE = /^AW-\d{5,18}$/i;
const ADSENSE_ID_RE = /^ca-pub-\d{10,22}$/i;

let injectedMetaPixelId: string | null = null;
let injectedGtagScript = false;
let injectedAdSenseClientId: string | null = null;
let configuredGa4Id: string | null = null;
let configuredGadsId: string | null = null;
let activeAdsRuntime: {
  metaPixelId: string;
  ga4Id: string;
  googleAdsId: string;
  googleAdsConversionLabel: string;
} = {
  metaPixelId: '',
  ga4Id: '',
  googleAdsId: '',
  googleAdsConversionLabel: '',
};

// ---------------- Date & ISO Week Helpers ----------------

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getIsoWeekKey(date: Date): string {
  const copy = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((copy.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${copy.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getIsoWeekLabel(weekKey: string): string {
  const parts = weekKey.split('-W');
  return parts[1] ? `Sem ${parts[1]}` : weekKey;
}

const DAY_LABELS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// ---------------- Storage Helpers ----------------

function readStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

// ---------------- UTM & Click-ID Attribution ----------------

function inferFallbackSource(params: URLSearchParams): string {
  if (params.get('fbclid')) return 'facebook_ads';
  if (params.get('gclid')) return 'google_ads';
  if (typeof document === 'undefined' || !document.referrer) return 'direto';
  try {
    const host = new URL(document.referrer).hostname.toLowerCase();
    if (host.includes('facebook.') || host.includes('fb.')) return 'facebook';
    if (host.includes('instagram.')) return 'instagram';
    if (host.includes('google.')) return 'google_organic';
    if (host.includes('youtube.') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('whatsapp.') || host.includes('wa.me')) return 'whatsapp';
    if (host.includes('receitasdabenelga.com') || host === '127.0.0.1' || host === 'localhost') {
      return 'direto';
    }
    return host.replace(/^www\./, '');
  } catch {
    return 'direto';
  }
}

export function captureUtmAttribution(): UtmAttribution | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const explicitSource = params.get('utm_source')?.trim();
  const hasCampaignParams = Boolean(
    explicitSource ||
      params.get('utm_medium') ||
      params.get('utm_campaign') ||
      params.get('fbclid') ||
      params.get('gclid')
  );

  const existing = readStorage<UtmAttribution>(UTM_STORAGE_KEY);
  const source = explicitSource || inferFallbackSource(params);

  const touch: UtmTouch = {
    utm_source: source,
    utm_medium: params.get('utm_medium')?.trim() || undefined,
    utm_campaign: params.get('utm_campaign')?.trim() || undefined,
    utm_term: params.get('utm_term')?.trim() || undefined,
    utm_content: params.get('utm_content')?.trim() || undefined,
    fbclid: params.get('fbclid')?.trim() || undefined,
    gclid: params.get('gclid')?.trim() || undefined,
    landingPath: window.location.pathname + window.location.hash,
    referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
    ts: new Date().toISOString(),
  };

  if (!existing) {
    const next: UtmAttribution = { firstTouch: touch, lastTouch: touch };
    writeStorage(UTM_STORAGE_KEY, next);
    return next;
  }

  if (hasCampaignParams) {
    const next: UtmAttribution = {
      firstTouch: existing.firstTouch,
      lastTouch: touch,
    };
    writeStorage(UTM_STORAGE_KEY, next);
    return next;
  }

  return existing;
}

export function getCurrentAttribution(): UtmAttribution | null {
  if (typeof window === 'undefined') return null;
  return readStorage<UtmAttribution>(UTM_STORAGE_KEY);
}

// ---------------- Google Consent Mode v2 (EU / RGPD) ----------------

export function getStoredCookieConsent(): CookieConsentChoice | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    return raw === 'granted' || raw === 'essential' ? raw : null;
  } catch {
    return null;
  }
}

function ensureGtagShim(): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
}

export function initGoogleConsentMode(): CookieConsentChoice | null {
  if (typeof window === 'undefined') return null;
  ensureGtagShim();
  const choice = getStoredCookieConsent();
  const granted = choice === 'granted';
  window.gtag?.('consent', 'default', {
    ad_storage: granted ? 'granted' : 'denied',
    ad_user_data: granted ? 'granted' : 'denied',
    ad_personalization: granted ? 'granted' : 'denied',
    analytics_storage: granted ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500,
  });
  return choice;
}

export function saveCookieConsent(choice: CookieConsentChoice): void {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, choice);
  } catch {
    // ignore storage errors
  }
  ensureGtagShim();
  const granted = choice === 'granted';
  window.gtag?.('consent', 'update', {
    ad_storage: granted ? 'granted' : 'denied',
    ad_user_data: granted ? 'granted' : 'denied',
    ad_personalization: granted ? 'granted' : 'denied',
    analytics_storage: granted ? 'granted' : 'denied',
  });
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: choice }));
  } catch {
    // ignore
  }
}

// ---------------- Dynamic Pixel / gtag / AdSense Loader ----------------

function resolveAdsIds(ads: SiteAdsSettings) {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};
  const metaPixelId = (ads.metaPixelId || env.VITE_META_PIXEL_ID || '').trim();
  const ga4Id = (ads.ga4Id || env.VITE_GA4_ID || '').trim().toUpperCase();
  const googleAdsId = (ads.googleAdsId || env.VITE_GOOGLE_ADS_ID || '').trim().toUpperCase();
  const googleAdsConversionLabel = (
    ads.googleAdsConversionLabel ||
    env.VITE_GOOGLE_ADS_LABEL ||
    ''
  ).trim();
  const adsenseClientId = (ads.adsenseClientId || env.VITE_ADSENSE_CLIENT_ID || '').trim();

  return {
    metaPixelId: META_PIXEL_RE.test(metaPixelId) ? metaPixelId : '',
    ga4Id: GA4_ID_RE.test(ga4Id) ? ga4Id : '',
    googleAdsId: GADS_ID_RE.test(googleAdsId) ? googleAdsId : '',
    googleAdsConversionLabel,
    adsenseClientId: ADSENSE_ID_RE.test(adsenseClientId) ? adsenseClientId : '',
  };
}

export function isAdsIdValid(kind: 'meta' | 'ga4' | 'gads', raw: string): boolean {
  const val = raw.trim();
  if (!val) return false;
  if (kind === 'meta') return META_PIXEL_RE.test(val);
  if (kind === 'ga4') return GA4_ID_RE.test(val);
  return GADS_ID_RE.test(val);
}

export function syncMarketingPixels(ads: SiteAdsSettings): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const resolved = resolveAdsIds(ads);
  activeAdsRuntime = resolved;

  // 1. Google Analytics 4 / Google Ads (gtag.js) — ONLY injected when valid ID exists
  const primaryGtagId = resolved.ga4Id || resolved.googleAdsId;
  if (primaryGtagId) {
    if (!injectedGtagScript) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag('js', new Date());
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryGtagId)}`;
      script.dataset.benelgaGtag = '1';
      document.head.appendChild(script);
      injectedGtagScript = true;
    }

    if (resolved.ga4Id && configuredGa4Id !== resolved.ga4Id && window.gtag) {
      window.gtag('config', resolved.ga4Id, { send_page_view: false });
      configuredGa4Id = resolved.ga4Id;
    }

    if (resolved.googleAdsId && configuredGadsId !== resolved.googleAdsId && window.gtag) {
      window.gtag('config', resolved.googleAdsId);
      configuredGadsId = resolved.googleAdsId;
    }
  }

  // 2. Meta Pixel (fbq) — ONLY injected when valid numeric ID exists
  if (resolved.metaPixelId && injectedMetaPixelId !== resolved.metaPixelId) {
    if (!window.fbq) {
      const fbqFn = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
          fbqFn.callMethod(...args);
        } else {
          fbqFn.queue?.push(args);
        }
      } as NonNullable<Window['fbq']>;
      fbqFn.queue = [];
      fbqFn.loaded = true;
      fbqFn.version = '2.0';
      window.fbq = fbqFn;
      window._fbq = fbqFn;

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      script.dataset.benelgaMetaPixel = '1';
      document.head.appendChild(script);
    }

    window.fbq('init', resolved.metaPixelId);
    window.fbq('track', 'PageView');
    injectedMetaPixelId = resolved.metaPixelId;
  }

  // 3. Google AdSense — ONLY injected when valid ca-pub-... exists & not already in HTML
  if (
    resolved.adsenseClientId &&
    injectedAdSenseClientId !== resolved.adsenseClientId &&
    !document.querySelector('script[src*="adsbygoogle.js"]')
  ) {
    const adScript = document.createElement('script');
    adScript.async = true;
    adScript.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(resolved.adsenseClientId)}`;
    adScript.crossOrigin = 'anonymous';
    adScript.dataset.benelgaAdsense = '1';
    document.head.appendChild(adScript);
    injectedAdSenseClientId = resolved.adsenseClientId;
  }
}

// ---------------- Local Event Ledger ----------------

function loadLedger(): MetricEvent[] {
  const raw = readStorage<MetricEvent[]>(METRICS_LEDGER_KEY);
  return Array.isArray(raw) ? raw : [];
}

function broadcastLedger(): void {
  try {
    window.dispatchEvent(new CustomEvent(METRICS_EVENT_NAME));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(METRICS_BC_NAME);
      bc.postMessage({ type: 'updated' });
      bc.close();
    }
  } catch {
    // ignore
  }
}

function appendLedgerEvent(
  partial: Omit<MetricEvent, 'id' | 'ts' | 'isoDate' | 'isoWeek' | 'utmSource'>
): MetricEvent {
  const now = new Date();
  const attr = getCurrentAttribution();
  const event: MetricEvent = {
    id: `ev-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ts: now.getTime(),
    isoDate: toIsoDate(now),
    isoWeek: getIsoWeekKey(now),
    utmSource: attr?.lastTouch?.utm_source || 'direto',
    ...partial,
  };
  const next = [...loadLedger(), event].slice(-MAX_LEDGER_EVENTS);
  writeStorage(METRICS_LEDGER_KEY, next);
  broadcastLedger();
  return event;
}

// ---------------- Public Tracking API ----------------

const SESSION_VISIT_KEY = 'benelga_session_visit_v1';
const SESSION_SITE_KEY = 'benelga_session_site_v1';
const SESSION_APP_KEY = 'benelga_session_app_v1';
const SESSION_VIEWED_IDS_KEY = 'benelga_viewed_ids_v1';
const LOCAL_LIKED_ONCE_KEY = 'benelga_liked_once_v1';

let lastPageViewPath = '';
let lastPageViewTs = 0;
const shareCooldownMap = new Map<string, number>();

function readStringSet(storage: Storage | undefined, key: string): Set<string> {
  if (!storage) return new Set();
  try {
    const raw = storage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeStringSet(storage: Storage | undefined, key: string, set: Set<string>): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(Array.from(set).slice(-300)));
  } catch {
    // ignore
  }
}

export function trackPageView(path: string, title: string): void {
  if (typeof window === 'undefined') return;
  // Never inflate visitor counts with owner admin/lab navigation
  if (path.toLowerCase().includes('laboratorio')) return;

  const nowMs = Date.now();
  const isStrictDup = lastPageViewPath === path && nowMs - lastPageViewTs < 1500;
  lastPageViewPath = path;
  lastPageViewTs = nowMs;

  if (!isStrictDup) {
    const deltas: Partial<{
      visits: number;
      pageViews: number;
      siteVisits: number;
      appVisits: number;
    }> = { pageViews: 1 };

    try {
      if (!sessionStorage.getItem(SESSION_VISIT_KEY)) {
        sessionStorage.setItem(SESSION_VISIT_KEY, '1');
        deltas.visits = 1;
      }
      if (path === '/' && !sessionStorage.getItem(SESSION_SITE_KEY)) {
        sessionStorage.setItem(SESSION_SITE_KEY, '1');
        deltas.siteVisits = 1;
      }
      if (path === '/#app' && !sessionStorage.getItem(SESSION_APP_KEY)) {
        sessionStorage.setItem(SESSION_APP_KEY, '1');
        deltas.appVisits = 1;
      }
    } catch {
      // ignore sessionStorage restrictions
    }

    void recordCloudSiteCounter(deltas, toIsoDate(new Date()));
  }

  try {
    if (window.gtag && activeAdsRuntime.ga4Id) {
      window.gtag('event', 'page_view', {
        page_path: path,
        page_title: title,
      });
    }
    if (window.fbq && activeAdsRuntime.metaPixelId) {
      window.fbq('track', 'PageView');
    }
  } catch {
    // ignore tracking failures
  }
}

export function trackRecipeView(recipe: { id: string; title: string; category: string }): void {
  if (typeof window === 'undefined' || !recipe.id) return;

  let isNewInSession = true;
  try {
    const viewed = readStringSet(window.sessionStorage, SESSION_VIEWED_IDS_KEY);
    if (viewed.has(recipe.id)) {
      isNewInSession = false;
    } else {
      viewed.add(recipe.id);
      writeStringSet(window.sessionStorage, SESSION_VIEWED_IDS_KEY, viewed);
    }
  } catch {
    // fallback: count
  }

  if (isNewInSession) {
    appendLedgerEvent({
      kind: 'recipe_view',
      recipeId: recipe.id,
      recipeTitle: recipe.title,
    });
    void recordCloudSiteCounter({ postViews: 1 }, toIsoDate(new Date()));
    void recordCloudRecipeCounter(recipe, 'views');
  }

  try {
    if (window.gtag && activeAdsRuntime.ga4Id) {
      window.gtag('event', 'view_item', {
        items: [
          {
            item_id: recipe.id,
            item_name: recipe.title,
            item_category: recipe.category,
          },
        ],
      });
    }
    if (window.fbq && activeAdsRuntime.metaPixelId) {
      window.fbq('track', 'ViewContent', {
        content_ids: [recipe.id],
        content_name: recipe.title,
        content_category: recipe.category,
        content_type: 'recipe',
      });
    }
  } catch {
    // ignore
  }
}

export function trackRecipeSave(
  recipe: { id: string; title: string; category?: string },
  saved: boolean
): void {
  if (typeof window === 'undefined' || !saved || !recipe.id) return;

  let firstLikeOnDevice = true;
  try {
    const liked = readStringSet(window.localStorage, LOCAL_LIKED_ONCE_KEY);
    if (liked.has(recipe.id)) {
      firstLikeOnDevice = false;
    } else {
      liked.add(recipe.id);
      writeStringSet(window.localStorage, LOCAL_LIKED_ONCE_KEY, liked);
    }
  } catch {
    // fallback: count
  }

  if (firstLikeOnDevice) {
    appendLedgerEvent({
      kind: 'recipe_save',
      recipeId: recipe.id,
      recipeTitle: recipe.title,
    });
    void recordCloudSiteCounter({ likes: 1 }, toIsoDate(new Date()));
    void recordCloudRecipeCounter(recipe, 'likes');
  }

  try {
    if (window.gtag && activeAdsRuntime.ga4Id) {
      window.gtag('event', 'add_to_wishlist', {
        items: [{ item_id: recipe.id, item_name: recipe.title }],
      });
    }
    if (window.fbq && activeAdsRuntime.metaPixelId) {
      window.fbq('track', 'AddToWishlist', {
        content_ids: [recipe.id],
        content_name: recipe.title,
      });
    }
  } catch {
    // ignore
  }
}

export function trackRecipeShare(
  recipe: { id: string; title: string; category?: string },
  method = 'share'
): void {
  if (typeof window === 'undefined' || !recipe.id) return;

  const nowMs = Date.now();
  const prev = shareCooldownMap.get(recipe.id) ?? 0;
  if (nowMs - prev < 3000) return;
  shareCooldownMap.set(recipe.id, nowMs);

  appendLedgerEvent({
    kind: 'share',
    recipeId: recipe.id,
    recipeTitle: recipe.title,
    intent: method,
  });
  void recordCloudSiteCounter({ shares: 1 }, toIsoDate(new Date()));
  void recordCloudRecipeCounter(recipe, 'shares');

  try {
    if (window.gtag && activeAdsRuntime.ga4Id) {
      window.gtag('event', 'share', {
        content_type: 'recipe',
        item_id: recipe.id,
        method,
      });
    }
  } catch {
    // ignore
  }
}

export function trackSearch(query: string): void {
  const clean = query.trim();
  if (typeof window === 'undefined' || clean.length < 3) return;
  appendLedgerEvent({ kind: 'search', query: clean });
  try {
    if (window.gtag && activeAdsRuntime.ga4Id) {
      window.gtag('event', 'search', { search_term: clean });
    }
    if (window.fbq && activeAdsRuntime.metaPixelId) {
      window.fbq('track', 'Search', { search_string: clean });
    }
  } catch {
    // ignore
  }
}

export function trackLeadConversion(payload: {
  channel: MetricChannel;
  intent: string;
  recipeId?: string;
  recipeTitle?: string;
  isTest?: boolean;
}): void {
  if (typeof window === 'undefined') return;
  const event = appendLedgerEvent({
    kind: 'contact',
    channel: payload.channel,
    intent: payload.intent,
    recipeId: payload.recipeId,
    recipeTitle: payload.recipeTitle,
    isTest: payload.isTest,
  });

  if (payload.isTest) return;

  void recordCloudSiteCounter({ contacts: 1 }, toIsoDate(new Date()));

  try {
    if (window.fbq && activeAdsRuntime.metaPixelId) {
      window.fbq('track', 'Contact', {
        content_name: payload.recipeTitle || payload.intent,
        content_category: payload.channel,
      });
      window.fbq('track', 'Lead', {
        content_name: payload.intent,
        content_category: payload.channel,
      });
    }
    if (window.gtag && activeAdsRuntime.ga4Id) {
      window.gtag('event', 'generate_lead', {
        method: payload.channel,
        intent: payload.intent,
        recipe_id: payload.recipeId,
        utm_source: event.utmSource,
      });
    }
    if (
      window.gtag &&
      activeAdsRuntime.googleAdsId &&
      activeAdsRuntime.googleAdsConversionLabel
    ) {
      window.gtag('event', 'conversion', {
        send_to: `${activeAdsRuntime.googleAdsId}/${activeAdsRuntime.googleAdsConversionLabel}`,
      });
    }
  } catch {
    // ignore
  }
}

// ---------------- React Hook: Weekly Results & Analytics ----------------

export function useMeasuredResults(includeTests = true) {
  const [events, setEvents] = useState<MetricEvent[]>(() => loadLedger());

  useEffect(() => {
    const refresh = () => setEvents(loadLedger());
    window.addEventListener(METRICS_EVENT_NAME, refresh);
    window.addEventListener('storage', refresh);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(METRICS_BC_NAME);
      bc.onmessage = refresh;
    }
    return () => {
      window.removeEventListener(METRICS_EVENT_NAME, refresh);
      window.removeEventListener('storage', refresh);
      bc?.close();
    };
  }, []);

  const clearTestEvents = useCallback(() => {
    const realOnly = loadLedger().filter((e) => !e.isTest);
    writeStorage(METRICS_LEDGER_KEY, realOnly);
    setEvents(realOnly);
    broadcastLedger();
  }, []);

  const exportCsv = useCallback(() => {
    const rows = [
      ['Data', 'Semana ISO', 'Tipo', 'Canal', 'Intenção', 'Receita', 'Origem UTM', 'Teste'].join(','),
      ...events.map((e) =>
        [
          new Date(e.ts).toISOString(),
          e.isoWeek,
          e.kind,
          e.channel || '',
          `"${(e.intent || '').replace(/"/g, '""')}"`,
          `"${(e.recipeTitle || '').replace(/"/g, '""')}"`,
          `"${(e.utmSource || 'direto').replace(/"/g, '""')}"`,
          e.isTest ? 'sim' : 'nao',
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `benelga-resultados-contactos-${toIsoDate(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [events]);

  return useMemo(() => {
    const testEventsCount = events.filter((e) => e.isTest).length;
    const filtered = includeTests ? events : events.filter((e) => !e.isTest);

    const now = new Date();
    const thisWeekKey = getIsoWeekKey(now);
    const prevWeekDate = new Date(now);
    prevWeekDate.setDate(now.getDate() - 7);
    const prevWeekKey = getIsoWeekKey(prevWeekDate);

    const contacts = filtered.filter((e) => e.kind === 'contact');
    const views = filtered.filter((e) => e.kind === 'recipe_view');

    const thisWeekContacts = contacts.filter((e) => e.isoWeek === thisWeekKey).length;
    const prevWeekContacts = contacts.filter((e) => e.isoWeek === prevWeekKey).length;
    const wowDeltaPct =
      prevWeekContacts === 0
        ? null
        : Math.round(((thisWeekContacts - prevWeekContacts) / prevWeekContacts) * 100);

    // Last 7 days bar points
    const dailyBars: ChartBarPoint[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = toIsoDate(d);
      dailyBars.push({
        label: DAY_LABELS_PT[d.getDay()],
        key,
        contacts: contacts.filter((e) => e.isoDate === key).length,
        views: views.filter((e) => e.isoDate === key).length,
      });
    }

    // Last 7 ISO weeks bar points
    const weeklyBars: ChartBarPoint[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i * 7);
      const key = getIsoWeekKey(d);
      weeklyBars.push({
        label: getIsoWeekLabel(key),
        key,
        contacts: contacts.filter((e) => e.isoWeek === key).length,
        views: views.filter((e) => e.isoWeek === key).length,
      });
    }

    const byChannel: Record<MetricChannel, number> = {
      whatsapp: 0,
      form: 0,
      email: 0,
      facebook: 0,
      youtube: 0,
    };
    contacts.forEach((e) => {
      if (e.channel) byChannel[e.channel] = (byChannel[e.channel] || 0) + 1;
    });

    const sourceMap = new Map<string, number>();
    filtered.forEach((e) => {
      const src = e.utmSource || 'direto';
      sourceMap.set(src, (sourceMap.get(src) || 0) + 1);
    });
    const bySource = Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const recipeMap = new Map<string, { recipeId: string; title: string; count: number }>();
    views.forEach((e) => {
      if (!e.recipeId) return;
      const cur = recipeMap.get(e.recipeId) ?? {
        recipeId: e.recipeId,
        title: e.recipeTitle || e.recipeId,
        count: 0,
      };
      cur.count += 1;
      recipeMap.set(e.recipeId, cur);
    });
    const topRecipes = Array.from(recipeMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      thisWeekContacts,
      prevWeekContacts,
      wowDeltaPct,
      totalContacts: contacts.length,
      totalRecipeViews: views.length,
      testEventsCount,
      dailyBars,
      weeklyBars,
      byChannel,
      bySource,
      topRecipes,
      exportCsv,
      clearTestEvents,
    };
  }, [events, includeTests, exportCsv, clearTestEvents]);
}
