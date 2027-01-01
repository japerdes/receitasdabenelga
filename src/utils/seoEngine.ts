import type { Recipe } from '../data/benelgaData';
import type { SiteSettingsPayload } from './catalogStore';

const SITE_ORIGIN = 'https://receitasdabenelga.com';
const ROBOTS_INDEX = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const ROBOTS_NOINDEX = 'noindex, nofollow';

const CATEGORY_SCHEMA_MAP: Record<Recipe['category'], string> = {
  doces: 'Sobremesa',
  petiscos: 'Petiscos e Entradas',
  peixe: 'Peixe e Marisco',
  carnes: 'Prato Principal',
  angola: 'Cozinha Angolana',
};

function setMetaContent(selector: string, content: string, attrName = 'content'): void {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attrName, content);
}

function toAbsoluteUrl(src: string): string {
  if (!src) return `${SITE_ORIGIN}/images/benelga/tempero-caseiro.jpg`;
  if (/^https?:\/\//i.test(src) || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }
  const clean = src.replace(/^\.?\//, '');
  return `${SITE_ORIGIN}/${clean}`;
}

export function buildRecipeSchemaGraph(recipe: Recipe, siteSettings: SiteSettingsPayload) {
  const canonicalUrl = `${SITE_ORIGIN}/?receita=${encodeURIComponent(recipe.id)}`;
  const ingredients = recipe.ingredientGroups.flatMap((g) =>
    g.items.map((it) => {
      const parts = [
        it.amount !== undefined ? String(it.amount) : '',
        it.unit || '',
        it.item,
      ].filter(Boolean);
      return parts.join(' ').trim();
    })
  );

  const instructions = recipe.stepGroups.flatMap((g) =>
    g.steps
      .filter((s) => s.trim().length > 0)
      .map((text) => ({
        '@type': 'HowToStep',
        ...(g.title ? { name: g.title } : {}),
        text: text.trim(),
      }))
  );

  const recipeNode: Record<string, unknown> = {
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.intro || recipe.subtitle,
    image: recipe.images.map(toAbsoluteUrl),
    author: {
      '@type': 'Person',
      name: siteSettings.brand.creatorName,
    },
    publisher: {
      '@type': 'Organization',
      name: siteSettings.brand.siteName,
      url: `${SITE_ORIGIN}/`,
    },
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    inLanguage: 'pt-PT',
    recipeCategory: CATEGORY_SCHEMA_MAP[recipe.category] || 'Cozinha Caseira',
    recipeCuisine:
      recipe.category === 'angola' ? 'Angolana e Portuguesa' : 'Portuguesa e Angolana',
  };

  if (recipe.servingsBase) {
    recipeNode.recipeYield = `${recipe.servingsBase} ${recipe.servingsLabel || 'doses'}`;
  }
  if (recipe.hashtags.length > 0) {
    recipeNode.keywords = recipe.hashtags.map((h) => h.replace(/^#/, '')).join(', ');
  }
  if (ingredients.length > 0) {
    recipeNode.recipeIngredient = ingredients;
  }
  if (instructions.length > 0) {
    recipeNode.recipeInstructions = instructions;
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      recipeNode,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: siteSettings.brand.siteName,
            item: `${SITE_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: CATEGORY_SCHEMA_MAP[recipe.category] || 'Receitas',
            item: `${SITE_ORIGIN}/#receitas`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: recipe.shortTitle || recipe.title,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };
}

export function syncDocumentSeo(opts: {
  routeMode: 'site' | 'app' | 'lab';
  selectedRecipe: Recipe | null;
  siteSettings: SiteSettingsPayload;
}): void {
  if (typeof document === 'undefined') return;
  const { routeMode, selectedRecipe, siteSettings } = opts;

  let title = siteSettings.seo.metaTitle;
  let description = siteSettings.seo.metaDescription;
  let ogImage = siteSettings.seo.ogImage;
  let canonical = `${SITE_ORIGIN}/`;

  if (routeMode === 'lab') {
    title = `Área Reservada • ${siteSettings.brand.siteName}`;
  } else if (routeMode === 'app') {
    title = `App da Cozinha • ${siteSettings.brand.siteName}`;
    canonical = `${SITE_ORIGIN}/#app`;
  } else if (selectedRecipe) {
    title = `${selectedRecipe.title} — ${siteSettings.brand.siteName}`;
    description = selectedRecipe.subtitle || selectedRecipe.intro || description;
    ogImage = toAbsoluteUrl(selectedRecipe.images[0]);
    canonical = `${SITE_ORIGIN}/?receita=${encodeURIComponent(selectedRecipe.id)}`;
  }

  document.title = title;
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[property="og:image"]', ogImage);
  setMetaContent('meta[property="og:url"]', canonical);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  setMetaContent('meta[name="twitter:image"]', ogImage);
  setMetaContent('link[rel="canonical"]', canonical, 'href');
  setMetaContent('meta[name="robots"]', routeMode === 'lab' ? ROBOTS_NOINDEX : ROBOTS_INDEX);

  const schemaId = 'benelga-schema-dynamic';
  const existing = document.getElementById(schemaId);
  if (selectedRecipe && routeMode === 'site') {
    const script =
      existing instanceof HTMLScriptElement
        ? existing
        : (() => {
            const el = document.createElement('script');
            el.id = schemaId;
            el.type = 'application/ld+json';
            document.head.appendChild(el);
            return el;
          })();
    script.textContent = JSON.stringify(buildRecipeSchemaGraph(selectedRecipe, siteSettings));
  } else if (existing) {
    existing.remove();
  }
}
