import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SignatureHorizontalShowcase } from './components/SignatureHorizontalShowcase';
import { RecipeExplorer } from './components/RecipeExplorer';
import { ClaudiaStorySection } from './components/ClaudiaStorySection';
import { PhotoArchiveGallery } from './components/PhotoArchiveGallery';
import { ReelsVideoSection } from './components/ReelsVideoSection';
import { FooterContact } from './components/FooterContact';
import { RecaptchaProvider } from './components/RecaptchaProvider';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { LegalPrivacyModal } from './components/LegalPrivacyModal';
import { PHOTO_ARCHIVE, Recipe, RecipeCategory } from './data/benelgaData';
import {
  captureUtmAttribution,
  CookieConsentChoice,
  initGoogleConsentMode,
  saveCookieConsent,
  syncMarketingPixels,
  trackPageView,
  trackRecipeSave,
  trackRecipeView,
  trackSearch,
} from './utils/analyticsEngine';
import { applyBrandThemeTokens, useLiveCatalog } from './utils/catalogStore';
import {
  isFirebaseConfigured,
  saveUserFavoritesCloud,
  subscribeUserFavorites,
  useGoogleAuth,
} from './utils/firebaseCloud';
import { initMotionEngine } from './utils/motionEngine';
import { syncDocumentSeo } from './utils/seoEngine';

const loadRecipeModal = () =>
  import('./components/RecipeModal').then((m) => ({ default: m.RecipeModal }));
const LazyRecipeModal = lazy(loadRecipeModal);

const loadBenelgaAppShell = () =>
  import('./components/app/BenelgaAppShell').then((m) => ({ default: m.BenelgaAppShell }));
const LazyBenelgaAppShell = lazy(loadBenelgaAppShell);

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });

const STORAGE_KEY = 'benelga_saved_recipes_v1';

type RouteMode = 'site' | 'app' | 'lab';

function readRouteModeFromHash(): RouteMode {
  const hash = (window.location.hash || '').toLowerCase();
  if (hash === '#laboratorio' || hash === '#/laboratorio' || hash === '#lab') {
    return 'lab';
  }
  if (hash === '#app' || hash === '#/app') {
    return 'app';
  }
  return 'site';
}

export default function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const auth = useGoogleAuth();
  const authContext = useMemo(
    () => (auth.user ? { uid: auth.user.uid, isOwner: auth.isOwner } : null),
    [auth.user?.uid, auth.isOwner]
  );
  const live = useLiveCatalog(authContext);

  const [routeMode, setRouteMode] = useState<RouteMode>(() => readRouteModeFromHash());
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<RecipeCategory>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [progressTick, setProgressTick] = useState(0);
  const [privacyOpen, setPrivacyOpen] = useState(() => {
    const h = (window.location.hash || '').toLowerCase();
    const p = new URLSearchParams(window.location.search);
    return h === '#privacidade' || p.get('privacidade') === '1';
  });
  const [cookieChoice, setCookieChoice] = useState<CookieConsentChoice | null>(() =>
    initGoogleConsentMode()
  );
  const [cookieBannerForced, setCookieBannerForced] = useState(false);

  const handleChooseCookies = useCallback((choice: CookieConsentChoice) => {
    saveCookieConsent(choice);
    setCookieChoice(choice);
    setCookieBannerForced(false);
  }, []);

  // Sync hash changes (#app, #laboratorio, #site / blog sections)
  useEffect(() => {
    const onHash = () => setRouteMode(readRouteModeFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleModeChange = useCallback((next: RouteMode) => {
    setSelectedRecipe(null);
    setLightboxIndex(null);
    setRouteMode(next);
    if (next === 'lab') {
      window.location.hash = 'laboratorio';
    } else if (next === 'app') {
      window.location.hash = 'app';
    } else {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Sync brand identity theme tokens, marketing pixels (only when IDs exist), and technical SEO/Schema
  useEffect(() => {
    captureUtmAttribution();
  }, []);

  useEffect(() => {
    applyBrandThemeTokens(live.siteSettings.brand);
  }, [live.siteSettings.brand]);

  useEffect(() => {
    syncMarketingPixels(live.siteSettings.ads);
  }, [live.siteSettings.ads]);

  useEffect(() => {
    syncDocumentSeo({
      routeMode,
      selectedRecipe,
      siteSettings: live.siteSettings,
    });
  }, [routeMode, selectedRecipe, live.siteSettings]);

  useEffect(() => {
    trackPageView(
      routeMode === 'site' ? '/' : routeMode === 'app' ? '/#app' : '/#laboratorio',
      document.title
    );
  }, [routeMode]);

  useEffect(() => {
    if (!selectedRecipe) return;
    trackRecipeView({
      id: selectedRecipe.id,
      title: selectedRecipe.title,
      category: selectedRecipe.category,
    });
  }, [selectedRecipe?.id]);

  // Track album photo publication views when opened in lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const photo = PHOTO_ARCHIVE[lightboxIndex];
    if (!photo) return;
    trackRecipeView({
      id: `foto-${photo.id}`,
      title: photo.title,
      category: 'album',
    });
  }, [lightboxIndex]);

  // Debounced search event tracking
  useEffect(() => {
    if (searchQuery.trim().length < 3) return;
    const id = window.setTimeout(() => trackSearch(searchQuery), 900);
    return () => window.clearTimeout(id);
  }, [searchQuery]);

  // Hydrate deep links (?receita=<slug> and ?q=<search>) from Google Search / Sitemap
  const deepLinkDoneRef = useRef(false);
  useEffect(() => {
    if (deepLinkDoneRef.current || live.recipes.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    const recipeParam = params.get('receita');
    if (qParam) {
      setSearchQuery(qParam);
      window.setTimeout(() => {
        document.getElementById('receitas')?.scrollIntoView({ behavior: 'smooth' });
      }, 350);
    }
    if (recipeParam) {
      const match = live.recipes.find((r) => r.id === recipeParam);
      if (match) {
        setRouteMode('site');
        setSelectedRecipe(match);
      }
    }
    deepLinkDoneRef.current = true;
  }, [live.recipes]);

  // Lock official theme (01 · Atelier Rosa & Porcelana) and clear any preview residue
  useEffect(() => {
    delete document.documentElement.dataset.template;
    try {
      localStorage.removeItem('benelga_site_template_v1');
    } catch {
      // ignore storage restrictions
    }
  }, []);

  // Global delegated micro-interactions (ripples, magnetic buttons, 3D card tilt)
  useEffect(() => {
    if (routeMode !== 'site') return;
    return initMotionEngine();
  }, [routeMode]);

  // Preload RecipeModal & AppShell chunks during idle time
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === 'function') {
        ric(() => {
          void loadRecipeModal();
          void loadBenelgaAppShell();
        }, { timeout: 2500 });
      } else {
        void loadRecipeModal();
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['rabanadas-recheadas', 'banana-dourada-abacate'];
    } catch {
      return ['rabanadas-recheadas', 'banana-dourada-abacate'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore quota errors
    }
  }, [savedIds]);

  // Sync signed-in Gmail user's saved favorites ("Meu Caderno") across devices via Firestore
  const remoteFavoritesHydratedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isFirebaseConfigured() || !auth.user?.uid) {
      remoteFavoritesHydratedRef.current = null;
      return;
    }
    const uid = auth.user.uid;
    return subscribeUserFavorites(uid, (cloudIds) => {
      remoteFavoritesHydratedRef.current = uid;
      setSavedIds(cloudIds);
    });
  }, [auth.user?.uid]);

  const handleToggleSave = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const adding = !prev.includes(id);
        const found = live.recipes.find((r) => r.id === id);
        if (found) {
          trackRecipeSave(
            { id: found.id, title: found.title, category: found.category },
            adding
          );
        }
        const next = adding ? [...prev, id] : prev.filter((item) => item !== id);
        if (isFirebaseConfigured() && auth.user?.uid) {
          void saveUserFavoritesCloud(auth.user.uid, next).catch(() => undefined);
        }
        return next;
      });
    },
    [live.recipes, auth.user?.uid]
  );

  // Initialize smooth inertial scroll only on the Editorial Blog view
  useEffect(() => {
    if (routeMode !== 'site') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);
    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 200);

    return () => {
      window.clearTimeout(refreshId);
      window.removeEventListener('load', onLoad);
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [routeMode]);

  // Pause Lenis cleanly while modal or lightbox is open
  useEffect(() => {
    if (routeMode !== 'site') {
      document.body.style.overflow = '';
      return;
    }
    const isOverlayOpen = Boolean(selectedRecipe) || lightboxIndex !== null;
    if (isOverlayOpen) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [routeMode, selectedRecipe, lightboxIndex]);

  const handleNavigate = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const offset = window.innerWidth >= 960 ? -20 : -76;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset, duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleScrollToY = useCallback((y: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(y, { duration: 0.85 });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }, []);

  const handleOpenSaved = useCallback(() => {
    setShowSavedOnly(true);
    handleNavigate('receitas');
  }, [handleNavigate]);

  const handleOpenCatalog = useCallback(
    (category: RecipeCategory) => {
      setShowSavedOnly(false);
      setSearchQuery('');
      setActiveCategory(category);
      handleNavigate('receitas');
    },
    [handleNavigate]
  );

  useEffect(() => {
    if (routeMode !== 'site') return;
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [routeMode, activeCategory, showSavedOnly, searchQuery, live.recipes.length]);

  const showcaseRecipes = useMemo(
    () => live.recipes.filter((r) => r.featuredInShowcase),
    [live.recipes]
  );

  const handleStepLightbox = useCallback((delta: number) => {
    setLightboxIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + PHOTO_ARCHIVE.length) % PHOTO_ARCHIVE.length;
    });
  }, []);

  const handleProgressUpdate = useCallback(() => {
    setProgressTick((t) => t + 1);
  }, []);

  // Dedicated Kitchen Tools App & Owner Laboratory Mode
  if (routeMode === 'app' || routeMode === 'lab') {
    return (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#FAF3EA',
              fontFamily: 'var(--font-rounded)',
              fontWeight: 600,
              color: '#5F5953',
            }}
          >
            A abrir Receitas da Benelga App…
          </div>
        }
      >
        <LazyBenelgaAppShell
          mode={routeMode}
          onModeChange={handleModeChange}
          recipes={live.recipes}
          allRecipes={live.allRecipes}
          hiddenIds={live.hiddenIds}
          drafts={live.drafts}
          savedIds={savedIds}
          onToggleSave={handleToggleSave}
          syncStatus={live.syncStatus}
          onPublishRecipe={live.publishRecipe}
          onToggleHideRecipe={live.toggleHideRecipe}
          onToggleFeaturedRecipe={live.toggleFeaturedRecipe}
          onDeleteCustomRecipe={live.deleteCustomRecipe}
          onSaveDraft={live.saveDraft}
          onDeleteDraft={live.deleteDraft}
          onExportJson={live.exportCatalogJson}
          onImportJson={live.importCatalogJson}
          isBaseRecipe={live.isBaseRecipe}
          siteSettings={live.siteSettings}
          onPublishSiteSettings={live.publishSiteSettings}
          auth={auth}
        />
      </Suspense>
    );
  }

  return (
    <RecaptchaProvider>
      <div className="app-root">
        <Navbar
          savedCount={savedIds.length}
          onOpenSaved={handleOpenSaved}
          onNavigate={handleNavigate}
          onOpenApp={() => handleModeChange('app')}
          onOpenLab={() => handleModeChange('lab')}
          brand={live.siteSettings.brand}
          whatsapp={live.siteSettings.whatsapp}
          isOwner={auth.isOwner}
        />

        <main>
          <Hero
            onNavigate={handleNavigate}
            onOpenCatalog={handleOpenCatalog}
            onOpenApp={() => handleModeChange('app')}
            brand={live.siteSettings.brand}
          />

          <SignatureHorizontalShowcase
            recipes={showcaseRecipes}
            onSelectRecipe={setSelectedRecipe}
            onScrollToY={handleScrollToY}
          />

          <RecipeExplorer
            recipes={live.recipes}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            savedIds={savedIds}
            showSavedOnly={showSavedOnly}
            onToggleSavedOnly={() => setShowSavedOnly((prev) => !prev)}
            onToggleSave={handleToggleSave}
            onSelectRecipe={setSelectedRecipe}
            progressTick={progressTick}
          />

          <ClaudiaStorySection />

          <PhotoArchiveGallery
            photos={PHOTO_ARCHIVE}
            lightboxIndex={lightboxIndex}
            onOpenLightbox={setLightboxIndex}
            onCloseLightbox={() => setLightboxIndex(null)}
            onStepLightbox={handleStepLightbox}
          />

          <ReelsVideoSection />
        </main>

        <FooterContact
          whatsapp={live.siteSettings.whatsapp}
          onOpenPrivacy={() => setPrivacyOpen(true)}
          onManageCookies={() => setCookieBannerForced(true)}
        />

        <CookieConsentBanner
          visible={cookieChoice === null || cookieBannerForced}
          onChoose={handleChooseCookies}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />

        <LegalPrivacyModal
          open={privacyOpen}
          onClose={() => setPrivacyOpen(false)}
          onManageCookies={() => setCookieBannerForced(true)}
        />

        {selectedRecipe && (
          <Suspense fallback={null}>
            <LazyRecipeModal
              recipe={selectedRecipe}
              recipes={live.recipes}
              isSaved={savedIds.includes(selectedRecipe.id)}
              onToggleSave={handleToggleSave}
              onSelectRecipe={setSelectedRecipe}
              onClose={() => setSelectedRecipe(null)}
              onProgressUpdate={handleProgressUpdate}
              whatsapp={live.siteSettings.whatsapp}
            />
          </Suspense>
        )}
      </div>
    </RecaptchaProvider>
  );
}
