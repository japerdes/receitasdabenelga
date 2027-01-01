import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IngredientGroup,
  IngredientItem,
  PAGE_INFO,
  Recipe,
  RECIPES as BASE_RECIPES,
  StepGroup,
} from '../data/benelgaData';
import {
  isFirebaseConfigured,
  publishCloudCatalog,
  saveOwnerDraftsCloud,
  subscribeCloudCatalog,
  subscribeCloudMedia,
  subscribeOwnerDrafts,
} from './firebaseCloud';

export interface SiteBrandSettings {
  siteName: string;
  creatorName: string;
  motto: string;
  coverQuote: string;
  bio: string;
  logoImage: string;
  primaryColor: string;
  secondaryColor: string;
  warmColor: string;
  canvasColor: string;
}

export interface SiteWhatsAppSettings {
  enabledFloating: boolean;
  publicPhoneOptIn?: boolean;
  phoneDigits: string;
  phoneDisplay: string;
  welcomeGreeting: string;
  recipeQuestionTemplate: string;
  suggestionTemplate: string;
  partnershipTemplate: string;
  agentReplyPreview: string;
}

export interface SiteAdsSettings {
  metaPixelId: string;
  ga4Id: string;
  googleAdsId: string;
  googleAdsConversionLabel: string;
  adsenseClientId?: string;
}

export interface SiteSeoSettings {
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
}

export interface SiteSettingsPayload {
  brand: SiteBrandSettings;
  whatsapp: SiteWhatsAppSettings;
  ads: SiteAdsSettings;
  seo: SiteSeoSettings;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsPayload = {
  brand: {
    siteName: PAGE_INFO.name,
    creatorName: PAGE_INFO.creator,
    motto: PAGE_INFO.motto,
    coverQuote: PAGE_INFO.coverQuote,
    bio: PAGE_INFO.bio,
    logoImage: PAGE_INFO.avatar,
    primaryColor: '#c83e6b',
    secondaryColor: '#215558',
    warmColor: '#d8973c',
    canvasColor: '#fbf6ef',
  },
  whatsapp: {
    enabledFloating: false,
    publicPhoneOptIn: false,
    phoneDigits: '',
    phoneDisplay: '',
    welcomeGreeting:
      'Olá! Vi o site Receitas da Benelga e gostaria de falar com a Cláudia.',
    recipeQuestionTemplate:
      'Olá Cláudia! Estava a ver a receita «{receita}» no site Receitas da Benelga e queria tirar uma dúvida.',
    suggestionTemplate:
      'Olá Cláudia! Gostaria de sugerir um prato para o blogue Receitas da Benelga:',
    partnershipTemplate:
      'Olá Cláudia! Vi o site Receitas da Benelga e gostaria de falar sobre uma parceria / evento.',
    agentReplyPreview:
      'Com todo o carinho! Conte-me a sua dúvida ou sugestão culinária.',
  },
  ads: {
    metaPixelId: '',
    ga4Id: 'G-HEJFLR6ZVT',
    googleAdsId: '',
    googleAdsConversionLabel: '',
    adsenseClientId: 'ca-pub-4136848443231712',
  },
  seo: {
    metaTitle: 'Receitas da Benelga — Cozinha com Amor por Cláudia Marinela',
    metaDescription:
      'Blogue oficial Receitas da Benelga por Cláudia Marinela. Receitas fáceis e irresistíveis da cozinha portuguesa com raízes angolanas, feitas em Ourém com sabor, carinho e tradição.',
    ogImage: 'https://receitasdabenelga.com/images/benelga/tempero-caseiro.jpg',
  },
};

export interface LabCatalogPayload {
  version: 1;
  updatedAt: string;
  customRecipes: Recipe[];
  overrides: Record<string, Partial<Recipe>>;
  hiddenIds: string[];
  siteSettings?: Partial<SiteSettingsPayload>;
}

export interface PendingLabImage {
  relPath: string;
  thumbRelPath: string;
  base64Full: string;
  base64Thumb: string;
  previewDataUrl: string;
  thumbDataUrl: string;
}

export interface GitHubPublishConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'local-only' | 'error';

export const LAB_PIN_KEY = 'benelga_lab_pin_v1';
export const LAB_GH_CFG_KEY = 'benelga_lab_gh_cfg_v1';
export const LAB_CATALOG_FALLBACK_KEY = 'benelga_lab_catalog_v1';
export const LAB_DRAFTS_FALLBACK_KEY = 'benelga_lab_drafts_v1';
export const LAB_DEFAULT_PIN = '2019';

const IDB_NAME = 'benelga_lab_db_v1';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';
const BC_CHANNEL_NAME = 'benelga_lab_sync_v1';
const CATALOG_EVENT_NAME = 'benelga-catalog-updated';

export const DEFAULT_GH_CONFIG: GitHubPublishConfig = {
  token: '',
  owner: '',
  repo: '',
  branch: 'gh-pages',
};

export const EMPTY_CATALOG: LabCatalogPayload = {
  version: 1,
  updatedAt: '2027-01-01T00:00:00.000Z',
  customRecipes: [],
  overrides: {},
  hiddenIds: [],
};

// ---------------- IndexedDB Helpers ----------------

function openLabDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openLabDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openLabDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function safeLocalGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeLocalSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadGitHubConfig(): GitHubPublishConfig {
  const saved = safeLocalGet<Partial<GitHubPublishConfig>>(LAB_GH_CFG_KEY);
  return {
    ...DEFAULT_GH_CONFIG,
    ...(saved ?? {}),
  };
}

export function saveGitHubConfig(cfg: GitHubPublishConfig): void {
  safeLocalSet(LAB_GH_CFG_KEY, cfg);
}

export function loadLabPin(): string {
  try {
    return localStorage.getItem(LAB_PIN_KEY) || LAB_DEFAULT_PIN;
  } catch {
    return LAB_DEFAULT_PIN;
  }
}

export function saveLabPin(nextPin: string): void {
  try {
    localStorage.setItem(LAB_PIN_KEY, nextPin.trim() || LAB_DEFAULT_PIN);
  } catch {
    // ignore
  }
}

// ---------------- Slug & Image Utilities ----------------

export function slugifyPortuguese(input: string): string {
  const clean = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return clean || `receita-${Date.now().toString(36)}`;
}

export function resolveRecipeImage(
  src: string,
  imageMap: Record<string, string>
): string {
  if (!src) return src;
  if (imageMap[src]) return imageMap[src];
  return src;
}

export function resolveRecipeImages(
  recipe: Recipe,
  imageMap: Record<string, string>
): Recipe {
  if (!recipe.images || recipe.images.length === 0) return recipe;
  let changed = false;
  const nextImages = recipe.images.map((img) => {
    const resolved = imageMap[img];
    if (resolved && resolved !== img) {
      changed = true;
      return resolved;
    }
    return img;
  });
  return changed ? { ...recipe, images: nextImages } : recipe;
}

function stripDataPrefix(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

function drawScaledCanvas(
  img: HTMLImageElement,
  maxSide: number,
  quality: number
): string {
  const naturalW = img.naturalWidth || img.width || 800;
  const naturalH = img.naturalHeight || img.height || 600;
  const scale = Math.min(1, maxSide / Math.max(naturalW, naturalH));
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/webp', quality);
}

export async function compressFileToLabWebp(
  file: File,
  slug: string,
  idx: number
): Promise<PendingLabImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler esta imagem.'));
      el.src = objectUrl;
    });

    const stamp = Date.now().toString(36).slice(-5);
    const safeSlug = slugifyPortuguese(slug).replace(/-/g, '_');
    const relPath = `images/lab/${safeSlug}_${idx}_${stamp}.webp`;
    const thumbRelPath = `images/lab/${safeSlug}_${idx}_${stamp}.thumb.webp`;

    let previewDataUrl = drawScaledCanvas(img, 1280, 0.82);
    if (previewDataUrl.length > 680_000) {
      previewDataUrl = drawScaledCanvas(img, 1200, 0.68);
    }
    if (previewDataUrl.length > 680_000) {
      previewDataUrl = drawScaledCanvas(img, 1024, 0.54);
    }
    const thumbDataUrl = drawScaledCanvas(img, 192, 0.78);

    return {
      relPath,
      thumbRelPath,
      base64Full: stripDataPrefix(previewDataUrl),
      base64Thumb: stripDataPrefix(thumbDataUrl),
      previewDataUrl,
      thumbDataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// ---------------- Smart Free-Text Recipe Parser ----------------

export interface ParsedRecipeResult {
  title?: string;
  subtitle?: string;
  ingredientGroups: IngredientGroup[];
  stepGroups: StepGroup[];
  servingTip?: string;
  hashtags: string[];
}

const FRACTION_CHAR_MAP: Record<string, number> = {
  '½': 0.5,
  '¼': 0.25,
  '¾': 0.75,
  '⅓': 0.33,
  '⅔': 0.67,
};

function parseAmountToken(token: string): number | undefined {
  const trimmed = token.trim();
  if (FRACTION_CHAR_MAP[trimmed] !== undefined) return FRACTION_CHAR_MAP[trimmed];
  if (trimmed.includes('/')) {
    const [a, b] = trimmed.split('/').map((n) => Number(n.replace(',', '.')));
    if (Number.isFinite(a) && Number.isFinite(b) && b > 0) return a / b;
  }
  const num = Number(trimmed.replace(',', '.'));
  return Number.isFinite(num) ? num : undefined;
}

const ING_LINE_RE =
  /^[-•*▪]\s*(.*)$|^(\d+(?:[.,/]\d+)?|[½¼¾⅓⅔])\s+(kg|g|ml|l|L|fatias?|un\.?|unidades?|dentes?|folhas?|paus?|colher(?:es)? de (?:sopa|chá|sobremesa)|chávenas?|xícaras?|pitadas?)?\s*(?:de\s+)?(.+)$/i;

function parseIngredientLine(line: string): IngredientItem {
  const cleaned = line.replace(/^[-•*▪]\s*/, '').trim();
  const match = cleaned.match(
    /^(\d+(?:[.,/]\d+)?|[½¼¾⅓⅔])\s*(kg|g|ml|l|L|fatias?|un\.?|unidades?|dentes?|folhas?|paus?|colher(?:es)? de (?:sopa|chá|sobremesa)|chávenas?|xícaras?|pitadas?)?\s*(?:de\s+)?(.+)$/i
  );
  if (match) {
    const amount = parseAmountToken(match[1]);
    const unit = match[2] ? match[2].trim() : undefined;
    const item = match[3].trim();
    if (amount !== undefined && item) {
      return { amount, unit, item };
    }
  }
  return { item: cleaned };
}

export function parseRawRecipeText(raw: string): ParsedRecipeResult {
  const hashtagMatches = raw.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const hashtags = Array.from(new Set(hashtagMatches));

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/#[\p{L}\p{N}_]+/gu, '').trim())
    .filter(Boolean);

  let mode: 'intro' | 'ingredients' | 'steps' | 'tip' = 'intro';
  let title: string | undefined;
  let subtitle: string | undefined;
  const ingredientGroups: IngredientGroup[] = [];
  const stepGroups: StepGroup[] = [];
  const tipLines: string[] = [];

  const ensureIngGroup = (groupTitle: string) => {
    const existing = ingredientGroups.find(
      (g) => g.title.toLowerCase() === groupTitle.toLowerCase()
    );
    if (existing) return existing;
    const next: IngredientGroup = { title: groupTitle, items: [] };
    ingredientGroups.push(next);
    return next;
  };

  const ensureStepGroup = (groupTitle: string) => {
    const existing = stepGroups.find(
      (g) => (g.title || '').toLowerCase() === groupTitle.toLowerCase()
    );
    if (existing) return existing;
    const next: StepGroup = { title: groupTitle, steps: [] };
    stepGroups.push(next);
    return next;
  };

  let curIngTitle = 'Ingredientes';
  let curStepTitle = 'Modo de Preparo';

  for (const line of lines) {
    const norm = line
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[:\-–—]+$/g, '')
      .trim();

    if (/^(ingredientes?|para a |para o |para os |para as )/.test(norm) && line.length <= 55) {
      mode = 'ingredients';
      if (norm === 'ingredientes' || norm === 'ingrediente') {
        curIngTitle = 'Ingredientes';
      } else {
        curIngTitle = line.replace(/:$/, '').trim();
      }
      continue;
    }

    if (
      /^(modo de preparo|modo de preparacao|preparacao|preparo|passo a passo|como fazer|como preparar)/.test(
        norm
      ) &&
      line.length <= 55
    ) {
      mode = 'steps';
      curStepTitle = line.replace(/:$/, '').trim();
      continue;
    }

    if (/^(empratamento|sugestao de apresentacao|dica|nota)/.test(norm) && line.length <= 45) {
      mode = 'tip';
      continue;
    }

    if (mode === 'intro') {
      if (!title) {
        title = line;
      } else if (!subtitle && !ING_LINE_RE.test(line)) {
        subtitle = line;
      } else {
        mode = 'ingredients';
        ensureIngGroup(curIngTitle).items.push(parseIngredientLine(line));
      }
      continue;
    }

    if (mode === 'ingredients') {
      if (/^\d+[.)]\s+\S{15,}/.test(line)) {
        mode = 'steps';
        ensureStepGroup(curStepTitle).steps.push(line.replace(/^\d+[.)]\s*/, '').trim());
      } else if (line.endsWith(':') && line.length < 48) {
        curIngTitle = line.replace(/:$/, '').trim();
      } else {
        ensureIngGroup(curIngTitle).items.push(parseIngredientLine(line));
      }
      continue;
    }

    if (mode === 'steps') {
      if (/^\d+[.)]\s*[^a-z]{0,4}[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(line) && line.length < 40 && !line.endsWith('.')) {
        curStepTitle = line.trim();
      } else {
        ensureStepGroup(curStepTitle).steps.push(line.replace(/^\d+[.)]\s*/, '').trim());
      }
      continue;
    }

    if (mode === 'tip') {
      tipLines.push(line);
    }
  }

  return {
    title,
    subtitle,
    ingredientGroups: ingredientGroups.filter((g) => g.items.length > 0),
    stepGroups: stepGroups.filter((g) => g.steps.length > 0),
    servingTip: tipLines.length > 0 ? tipLines.join(' ') : undefined,
    hashtags,
  };
}

// ---------------- Catalog Merge Logic ----------------

function hexToRgbTriplet(hex: string): string | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function resolveSiteSettings(
  raw?: Partial<SiteSettingsPayload>,
  imageMap?: Record<string, string>
): SiteSettingsPayload {
  const brand: SiteBrandSettings = {
    ...DEFAULT_SITE_SETTINGS.brand,
    ...(raw?.brand ?? {}),
  };
  if (imageMap && imageMap[brand.logoImage]) {
    brand.logoImage = imageMap[brand.logoImage];
  }
  const whatsapp: SiteWhatsAppSettings = {
    ...DEFAULT_SITE_SETTINGS.whatsapp,
    ...(raw?.whatsapp ?? {}),
  };
  if (raw?.whatsapp?.publicPhoneOptIn !== true) {
    whatsapp.phoneDigits = '';
    whatsapp.phoneDisplay = '';
    whatsapp.enabledFloating = false;
    whatsapp.publicPhoneOptIn = false;
  }
  return {
    brand,
    whatsapp,
    ads: {
      ...DEFAULT_SITE_SETTINGS.ads,
      ...(raw?.ads ?? {}),
    },
    seo: {
      ...DEFAULT_SITE_SETTINGS.seo,
      ...(raw?.seo ?? {}),
    },
  };
}

export function applyBrandThemeTokens(brand: SiteBrandSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const d = DEFAULT_SITE_SETTINGS.brand;

  const setOrClearHex = (varName: string, rgbVarName: string | null, val: string, def: string) => {
    if (!val || val.toLowerCase() === def.toLowerCase()) {
      root.style.removeProperty(varName);
      if (rgbVarName) root.style.removeProperty(rgbVarName);
      return;
    }
    root.style.setProperty(varName, val);
    if (rgbVarName) {
      const rgb = hexToRgbTriplet(val);
      if (rgb) root.style.setProperty(rgbVarName, rgb);
    }
  };

  setOrClearHex('--rose', '--accent-rgb', brand.primaryColor, d.primaryColor);
  setOrClearHex('--ceramic-teal', null, brand.secondaryColor, d.secondaryColor);
  setOrClearHex('--saffron', null, brand.warmColor, d.warmColor);
  setOrClearHex('--bg-canvas', '--canvas-rgb', brand.canvasColor, d.canvasColor);
}

function normalizeCatalogPayload(raw: unknown): LabCatalogPayload {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_CATALOG };
  const obj = raw as Partial<LabCatalogPayload>;
  const out: LabCatalogPayload = {
    version: 1,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : EMPTY_CATALOG.updatedAt,
    customRecipes: Array.isArray(obj.customRecipes) ? obj.customRecipes : [],
    overrides: obj.overrides && typeof obj.overrides === 'object' ? obj.overrides : {},
    hiddenIds: Array.isArray(obj.hiddenIds) ? obj.hiddenIds : [],
  };
  if (obj.siteSettings && typeof obj.siteSettings === 'object') {
    out.siteSettings = obj.siteSettings;
  }
  return out;
}

function mergeCatalogRecords(
  catalog: LabCatalogPayload,
  imageMap: Record<string, string>
): { allRecipes: Recipe[]; visibleRecipes: Recipe[] } {
  const hiddenSet = new Set(catalog.hiddenIds);

  const mergedBase = BASE_RECIPES.map((r) => {
    const ov = catalog.overrides[r.id];
    const next = ov ? ({ ...r, ...ov, id: r.id } as Recipe) : r;
    return resolveRecipeImages(next, imageMap);
  });

  const baseIds = new Set(BASE_RECIPES.map((r) => r.id));
  const customClean = catalog.customRecipes
    .filter((r) => r && r.id && !baseIds.has(r.id))
    .map((r) => resolveRecipeImages(r, imageMap));

  // Newest custom recipes appear first so owners see their published creations right away
  const allRecipes = [...customClean, ...mergedBase];
  const visibleRecipes = allRecipes.filter((r) => !hiddenSet.has(r.id));

  return { allRecipes, visibleRecipes };
}

// ---------------- Publishing Transports ----------------

async function tryPublishToLocalDevDisk(
  catalog: LabCatalogPayload,
  images: PendingLabImage[]
): Promise<{ ok: boolean; writtenImages?: number } | null> {
  try {
    const ping = await fetch('/__benelga_lab/ping', { cache: 'no-store' });
    if (!ping.ok) return null;
    const pingJson = (await ping.json()) as { ok?: boolean };
    if (!pingJson.ok) return null;

    const payloadImages = images.flatMap((img) => [
      { relPath: img.relPath, base64: img.base64Full },
      { relPath: img.thumbRelPath, base64: img.base64Thumb },
    ]);

    const res = await fetch('/__benelga_lab/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ catalog, images: payloadImages }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as { ok: boolean; writtenImages?: number };
  } catch {
    return null;
  }
}

export async function testGitHubConnection(
  cfg: GitHubPublishConfig
): Promise<{ ok: boolean; message: string }> {
  if (!cfg.token.trim()) {
    return { ok: false, message: 'Indique um token GitHub Fine-Grained com permissão Contents (Write).' };
  }
  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/git/ref/heads/${encodeURIComponent(cfg.branch)}`,
      {
        headers: {
          Authorization: `Bearer ${cfg.token.trim()}`,
          Accept: 'application/vnd.github+json',
        },
      }
    );
    if (!res.ok) {
      return { ok: false, message: `GitHub respondeu HTTP ${res.status}. Verifique o token e o repositório.` };
    }
    return { ok: true, message: `Ligação confirmada com ${cfg.owner}/${cfg.repo} (${cfg.branch}).` };
  } catch {
    return { ok: false, message: 'Falha de rede ao contactar a API do GitHub.' };
  }
}

export async function publishToGitHubPages(
  cfg: GitHubPublishConfig,
  catalog: LabCatalogPayload,
  images: PendingLabImage[],
  onStatus?: (msg: string) => void
): Promise<{ ok: boolean; commitSha?: string; error?: string }> {
  const token = cfg.token.trim();
  if (!token) return { ok: false, error: 'Token GitHub não configurado.' };

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/git`;

  try {
    onStatus?.('A ligar ao GitHub Pages…');
    const refRes = await fetch(`${apiBase}/ref/heads/${encodeURIComponent(cfg.branch)}`, { headers });
    if (!refRes.ok) {
      return { ok: false, error: `Erro ao ler branch ${cfg.branch} (HTTP ${refRes.status}).` };
    }
    const refJson = (await refRes.json()) as { object: { sha: string } };
    const parentSha = refJson.object.sha;

    const commitRes = await fetch(`${apiBase}/commits/${parentSha}`, { headers });
    if (!commitRes.ok) {
      return { ok: false, error: `Erro ao ler commit base (HTTP ${commitRes.status}).` };
    }
    const commitJson = (await commitRes.json()) as { tree: { sha: string } };
    const baseTreeSha = commitJson.tree.sha;

    const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

    // 1. Upload new WebP images & thumbnails as blobs
    for (let i = 0; i < images.length; i += 1) {
      const img = images[i];
      onStatus?.(`A enviar imagem ${i + 1}/${images.length}…`);
      for (const [relPath, b64] of [
        [img.relPath, img.base64Full],
        [img.thumbRelPath, img.base64Thumb],
      ] as const) {
        const blobRes = await fetch(`${apiBase}/blobs`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ content: b64, encoding: 'base64' }),
        });
        if (!blobRes.ok) {
          return { ok: false, error: `Falha ao enviar ${relPath} (HTTP ${blobRes.status}).` };
        }
        const blobJson = (await blobRes.json()) as { sha: string };
        treeItems.push({ path: relPath, mode: '100644', type: 'blob', sha: blobJson.sha });
      }
    }

    // 2. Upload updated data/lab-catalog.json blob (UTF-8 -> base64 safely)
    onStatus?.('A atualizar catálogo JSON…');
    const jsonText = JSON.stringify(catalog, null, 2) + '\n';
    const utf8Bytes = new TextEncoder().encode(jsonText);
    let binary = '';
    utf8Bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    const catalogB64 = btoa(binary);

    const catBlobRes = await fetch(`${apiBase}/blobs`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ content: catalogB64, encoding: 'base64' }),
    });
    if (!catBlobRes.ok) {
      return { ok: false, error: `Falha ao enviar catálogo JSON (HTTP ${catBlobRes.status}).` };
    }
    const catBlobJson = (await catBlobRes.json()) as { sha: string };
    treeItems.push({
      path: 'data/lab-catalog.json',
      mode: '100644',
      type: 'blob',
      sha: catBlobJson.sha,
    });

    // 3. Create tree & commit
    onStatus?.('A publicar versão em receitasdabenelga.com…');
    const treeRes = await fetch(`${apiBase}/trees`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });
    if (!treeRes.ok) {
      return { ok: false, error: `Erro ao criar tree (HTTP ${treeRes.status}).` };
    }
    const treeJson = (await treeRes.json()) as { sha: string };

    const newCommitRes = await fetch(`${apiBase}/commits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: `Lab publish: ${catalog.customRecipes.length} receitas personalizadas`,
        tree: treeJson.sha,
        parents: [parentSha],
      }),
    });
    if (!newCommitRes.ok) {
      return { ok: false, error: `Erro ao criar commit (HTTP ${newCommitRes.status}).` };
    }
    const newCommitJson = (await newCommitRes.json()) as { sha: string };

    const patchRefRes = await fetch(`${apiBase}/refs/heads/${encodeURIComponent(cfg.branch)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ sha: newCommitJson.sha, force: false }),
    });
    if (!patchRefRes.ok) {
      return { ok: false, error: `Erro ao atualizar branch (HTTP ${patchRefRes.status}).` };
    }

    return { ok: true, commitSha: newCommitJson.sha };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro inesperado ao publicar.' };
  }
}

function broadcastCatalogChange(catalog: LabCatalogPayload): void {
  try {
    window.dispatchEvent(new CustomEvent(CATALOG_EVENT_NAME, { detail: catalog }));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(BC_CHANNEL_NAME);
      ch.postMessage({ type: 'catalog', catalog });
      ch.close();
    }
  } catch {
    // ignore
  }
}

// ---------------- React Hook: useLiveCatalog ----------------

export interface PublishOutcome {
  ok: boolean;
  mode: 'firebase-cloud' | 'local-disk' | 'cloud-github' | 'browser-local' | 'error';
  message: string;
}

export function useLiveCatalog(authContext?: { uid: string; isOwner: boolean } | null) {
  const [catalog, setCatalog] = useState<LabCatalogPayload>(() => {
    const cached = safeLocalGet<LabCatalogPayload>(LAB_CATALOG_FALLBACK_KEY);
    return cached ? normalizeCatalogPayload(cached) : { ...EMPTY_CATALOG };
  });
  const [drafts, setDrafts] = useState<Recipe[]>(() => {
    return safeLocalGet<Recipe[]>(LAB_DRAFTS_FALLBACK_KEY) ?? [];
  });
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  // Real-time Cloud Firestore catalog & media listeners (instant updates on Website, PWA & APK)
  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    const unsubCatalog = subscribeCloudCatalog(
      (cloudCat) => {
        const norm = normalizeCatalogPayload(cloudCat);
        setCatalog(norm);
        safeLocalSet(LAB_CATALOG_FALLBACK_KEY, norm);
        void idbSet('published_catalog', norm);
        setLastSyncedAt(norm.updatedAt);
        setSyncStatus('synced');
      },
      () => undefined
    );
    const unsubMedia = subscribeCloudMedia((cloudMedia) => {
      if (Object.keys(cloudMedia).length === 0) return;
      setImageMap((prev) => {
        const merged = { ...prev, ...cloudMedia };
        void idbSet('local_image_blobs', merged);
        return merged;
      });
    });
    return () => {
      unsubCatalog();
      unsubMedia();
    };
  }, []);

  // Sync owner's private drafts in Cloud Firestore when signed in as owner
  useEffect(() => {
    if (!isFirebaseConfigured() || !authContext?.isOwner || !authContext.uid) return;
    return subscribeOwnerDrafts(authContext.uid, (cloudDrafts) => {
      setDrafts(cloudDrafts);
      safeLocalSet(LAB_DRAFTS_FALLBACK_KEY, cloudDrafts);
      void idbSet('draft_recipes', cloudDrafts);
    });
  }, [authContext?.uid, authContext?.isOwner]);

  // Hydrate IndexedDB + pull latest cloud/local JSON on mount
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const [idbCat, idbDrafts, idbImgs] = await Promise.all([
        idbGet<LabCatalogPayload>('published_catalog'),
        idbGet<Recipe[]>('draft_recipes'),
        idbGet<Record<string, string>>('local_image_blobs'),
      ]);

      if (!active) return;
      if (idbImgs) setImageMap(idbImgs);
      if (idbDrafts) setDrafts(idbDrafts);

      let newest = idbCat ? normalizeCatalogPayload(idbCat) : catalog;
      const localFallback = safeLocalGet<LabCatalogPayload>(LAB_CATALOG_FALLBACK_KEY);
      if (localFallback) {
        const fbNorm = normalizeCatalogPayload(localFallback);
        if (Date.parse(fbNorm.updatedAt) > Date.parse(newest.updatedAt)) {
          newest = fbNorm;
        }
      }
      setCatalog(newest);

      // Fetch live published catalog JSON from the site itself
      const candidates = [`./data/lab-catalog.json?t=${Date.now()}`];
      for (const url of candidates) {
        try {
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) continue;
          const remote = normalizeCatalogPayload(await res.json());
          if (Date.parse(remote.updatedAt) > Date.parse(newest.updatedAt)) {
            newest = remote;
            if (active) {
              setCatalog(remote);
              safeLocalSet(LAB_CATALOG_FALLBACK_KEY, remote);
              void idbSet('published_catalog', remote);
            }
          }
          if (active) {
            setLastSyncedAt(newest.updatedAt);
            setSyncStatus('synced');
          }
          break;
        } catch {
          // try next candidate
        }
      }
      hydratedRef.current = true;
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Cross-tab & same-window instant synchronization
  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<LabCatalogPayload>).detail;
      if (detail) {
        setCatalog(normalizeCatalogPayload(detail));
        void idbGet<Record<string, string>>('local_image_blobs').then((imgs) => {
          if (imgs) setImageMap(imgs);
        });
      }
    };
    window.addEventListener(CATALOG_EVENT_NAME, onCustom);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(BC_CHANNEL_NAME);
      bc.onmessage = (msg) => {
        if (msg.data?.type === 'catalog' && msg.data?.catalog) {
          setCatalog(normalizeCatalogPayload(msg.data.catalog));
          void idbGet<Record<string, string>>('local_image_blobs').then((imgs) => {
            if (imgs) setImageMap(imgs);
          });
        }
      };
    }

    return () => {
      window.removeEventListener(CATALOG_EVENT_NAME, onCustom);
      bc?.close();
    };
  }, []);

  const persistCatalog = useCallback(
    async (
      nextCatalog: LabCatalogPayload,
      pendingImages: PendingLabImage[] = [],
      onProgress?: (msg: string) => void
    ): Promise<PublishOutcome> => {
      setSyncStatus('syncing');

      // Store local image data URLs immediately for zero-flicker preview
      let nextImageMap = { ...imageMap };
      if (pendingImages.length > 0) {
        for (const img of pendingImages) {
          nextImageMap[img.relPath] = img.previewDataUrl;
          nextImageMap[img.thumbRelPath] = img.thumbDataUrl;
        }
        setImageMap(nextImageMap);
        await idbSet('local_image_blobs', nextImageMap);
      }

      setCatalog(nextCatalog);
      safeLocalSet(LAB_CATALOG_FALLBACK_KEY, nextCatalog);
      await idbSet('published_catalog', nextCatalog);
      broadcastCatalogChange(nextCatalog);

      // 1. Primary Cloud Transport: Real-Time Firebase Firestore (when owner is signed in with Gmail)
      if (isFirebaseConfigured() && authContext?.isOwner) {
        const cloudRes = await publishCloudCatalog(nextCatalog, pendingImages, onProgress);
        // Also mirror to Vite dev disk when developing locally
        void tryPublishToLocalDevDisk(nextCatalog, pendingImages);
        if (cloudRes.ok) {
          setLastSyncedAt(nextCatalog.updatedAt);
          setSyncStatus('synced');
          return {
            ok: true,
            mode: 'firebase-cloud',
            message: 'Sincronizado automaticamente com receitasdabenelga.com, App e APK!',
          };
        }
        setSyncStatus('error');
        return {
          ok: false,
          mode: 'error',
          message: `Erro ao sincronizar na cloud: ${cloudRes.error}`,
        };
      }

      // 2. Local Vite dev middleware disk write (fallback during local offline dev)
      const devResult = await tryPublishToLocalDevDisk(nextCatalog, pendingImages);
      if (devResult?.ok) {
        setLastSyncedAt(nextCatalog.updatedAt);
        setSyncStatus('synced');
        return {
          ok: true,
          mode: 'local-disk',
          message: `Publicado localmente (${devResult.writtenImages ?? 0} foto(s) gravada(s)).`,
        };
      }

      setLastSyncedAt(nextCatalog.updatedAt);
      setSyncStatus('local-only');
      return {
        ok: true,
        mode: 'browser-local',
        message:
          'Guardado neste dispositivo. Inicie sessão com o Gmail da proprietária para sincronizar automaticamente online.',
      };
    },
    [imageMap, authContext?.isOwner]
  );

  const publishRecipe = useCallback(
    async (
      recipe: Recipe,
      pendingImages: PendingLabImage[] = [],
      onProgress?: (msg: string) => void
    ): Promise<PublishOutcome> => {
      const baseIds = new Set(BASE_RECIPES.map((r) => r.id));
      const now = new Date().toISOString();

      let nextCustom = [...catalog.customRecipes];
      let nextOverrides = { ...catalog.overrides };
      const nextHidden = catalog.hiddenIds.filter((id) => id !== recipe.id);

      if (baseIds.has(recipe.id)) {
        nextOverrides[recipe.id] = { ...recipe };
      } else {
        const idx = nextCustom.findIndex((r) => r.id === recipe.id);
        if (idx >= 0) {
          nextCustom[idx] = recipe;
        } else {
          nextCustom = [recipe, ...nextCustom];
        }
      }

      const nextCatalog: LabCatalogPayload = {
        ...catalog,
        version: 1,
        updatedAt: now,
        customRecipes: nextCustom,
        overrides: nextOverrides,
        hiddenIds: nextHidden,
      };

      // Clear matching draft if it existed
      const nextDrafts = drafts.filter((d) => d.id !== recipe.id);
      setDrafts(nextDrafts);
      safeLocalSet(LAB_DRAFTS_FALLBACK_KEY, nextDrafts);
      await idbSet('draft_recipes', nextDrafts);
      if (isFirebaseConfigured() && authContext?.isOwner && authContext.uid) {
        void saveOwnerDraftsCloud(authContext.uid, nextDrafts).catch(() => undefined);
      }

      return persistCatalog(nextCatalog, pendingImages, onProgress);
    },
    [catalog, drafts, persistCatalog, authContext?.uid, authContext?.isOwner]
  );

  const toggleHideRecipe = useCallback(
    async (recipeId: string): Promise<PublishOutcome> => {
      const isHidden = catalog.hiddenIds.includes(recipeId);
      const nextHidden = isHidden
        ? catalog.hiddenIds.filter((id) => id !== recipeId)
        : [...catalog.hiddenIds, recipeId];
      const nextCatalog: LabCatalogPayload = {
        ...catalog,
        updatedAt: new Date().toISOString(),
        hiddenIds: nextHidden,
      };
      return persistCatalog(nextCatalog);
    },
    [catalog, persistCatalog]
  );

  const toggleFeaturedRecipe = useCallback(
    async (recipe: Recipe): Promise<PublishOutcome> => {
      const nextVal = !recipe.featuredInShowcase;
      const baseIds = new Set(BASE_RECIPES.map((r) => r.id));
      let nextCustom = [...catalog.customRecipes];
      let nextOverrides = { ...catalog.overrides };

      if (baseIds.has(recipe.id)) {
        nextOverrides[recipe.id] = {
          ...(nextOverrides[recipe.id] ?? {}),
          featuredInShowcase: nextVal,
        };
      } else {
        nextCustom = nextCustom.map((r) =>
          r.id === recipe.id ? { ...r, featuredInShowcase: nextVal } : r
        );
      }

      return persistCatalog({
        ...catalog,
        updatedAt: new Date().toISOString(),
        customRecipes: nextCustom,
        overrides: nextOverrides,
      });
    },
    [catalog, persistCatalog]
  );

  const deleteCustomRecipe = useCallback(
    async (recipeId: string): Promise<PublishOutcome> => {
      const nextCatalog: LabCatalogPayload = {
        ...catalog,
        updatedAt: new Date().toISOString(),
        customRecipes: catalog.customRecipes.filter((r) => r.id !== recipeId),
        hiddenIds: catalog.hiddenIds.filter((id) => id !== recipeId),
      };
      return persistCatalog(nextCatalog);
    },
    [catalog, persistCatalog]
  );

  const saveDraft = useCallback(
    async (draft: Recipe): Promise<void> => {
      const idx = drafts.findIndex((d) => d.id === draft.id);
      const nextDrafts =
        idx >= 0 ? drafts.map((d, i) => (i === idx ? draft : d)) : [draft, ...drafts];
      setDrafts(nextDrafts);
      safeLocalSet(LAB_DRAFTS_FALLBACK_KEY, nextDrafts);
      await idbSet('draft_recipes', nextDrafts);
      if (isFirebaseConfigured() && authContext?.isOwner && authContext.uid) {
        void saveOwnerDraftsCloud(authContext.uid, nextDrafts).catch(() => undefined);
      }
    },
    [drafts, authContext?.uid, authContext?.isOwner]
  );

  const deleteDraft = useCallback(
    async (draftId: string): Promise<void> => {
      const nextDrafts = drafts.filter((d) => d.id !== draftId);
      setDrafts(nextDrafts);
      safeLocalSet(LAB_DRAFTS_FALLBACK_KEY, nextDrafts);
      await idbSet('draft_recipes', nextDrafts);
      if (isFirebaseConfigured() && authContext?.isOwner && authContext.uid) {
        void saveOwnerDraftsCloud(authContext.uid, nextDrafts).catch(() => undefined);
      }
    },
    [drafts, authContext?.uid, authContext?.isOwner]
  );

  const exportCatalogJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `benelga-lab-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [catalog]);

  const importCatalogJson = useCallback(
    async (jsonText: string): Promise<PublishOutcome> => {
      try {
        const parsed = normalizeCatalogPayload(JSON.parse(jsonText));
        parsed.updatedAt = new Date().toISOString();
        return await persistCatalog(parsed);
      } catch {
        return {
          ok: false,
          mode: 'error',
          message: 'Ficheiro JSON inválido. Verifique se exportou a partir do Laboratório.',
        };
      }
    },
    [persistCatalog]
  );

  const publishSiteSettings = useCallback(
    async (
      nextSettings: SiteSettingsPayload,
      pendingImages: PendingLabImage[] = [],
      onProgress?: (msg: string) => void
    ): Promise<PublishOutcome> => {
      const nextCatalog: LabCatalogPayload = {
        ...catalog,
        updatedAt: new Date().toISOString(),
        siteSettings: nextSettings,
      };
      return persistCatalog(nextCatalog, pendingImages, onProgress);
    },
    [catalog, persistCatalog]
  );

  const { allRecipes, visibleRecipes } = useMemo(
    () => mergeCatalogRecords(catalog, imageMap),
    [catalog, imageMap]
  );

  const siteSettings = useMemo(
    () => resolveSiteSettings(catalog.siteSettings, imageMap),
    [catalog.siteSettings, imageMap]
  );

  return {
    recipes: visibleRecipes,
    allRecipes,
    hiddenIds: catalog.hiddenIds,
    drafts,
    catalog,
    siteSettings,
    imageMap,
    syncStatus,
    lastSyncedAt,
    publishRecipe,
    publishSiteSettings,
    toggleHideRecipe,
    toggleFeaturedRecipe,
    deleteCustomRecipe,
    saveDraft,
    deleteDraft,
    exportCatalogJson,
    importCatalogJson,
    isBaseRecipe: (id: string) => BASE_RECIPES.some((r) => r.id === id),
  };
}
