import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SignatureHorizontalShowcase } from './components/SignatureHorizontalShowcase';
import { RecipeExplorer } from './components/RecipeExplorer';
import { RecipeModal } from './components/RecipeModal';
import { ClaudiaStorySection } from './components/ClaudiaStorySection';
import { PhotoArchiveGallery } from './components/PhotoArchiveGallery';
import { ReelsVideoSection } from './components/ReelsVideoSection';
import { FooterContact } from './components/FooterContact';
import { RecaptchaProvider } from './components/RecaptchaProvider';
import { PHOTO_ARCHIVE, Recipe, RECIPES, RecipeCategory } from './data/benelgaData';

gsap.registerPlugin(ScrollTrigger);

const STORAGE_KEY = 'benelga_saved_recipes_v1';

export default function App() {
  const lenisRef = useRef<Lenis | null>(null);

  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeCategory, setActiveCategory] = useState<RecipeCategory>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [progressTick, setProgressTick] = useState(0);

  // Lock official theme (01 · Atelier Rosa & Porcelana) and clear any preview residue
  useEffect(() => {
    delete document.documentElement.dataset.template;
    try {
      localStorage.removeItem('benelga_site_template_v1');
    } catch {
      // ignore storage restrictions
    }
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

  // Initialize smooth inertial scroll synced with GSAP ScrollTrigger
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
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

    return () => {
      window.removeEventListener('load', onLoad);
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis cleanly while modal or lightbox is open
  useEffect(() => {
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
  }, [selectedRecipe, lightboxIndex]);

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

  const handleToggleSave = useCallback((id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [activeCategory, showSavedOnly, searchQuery]);

  const showcaseRecipes = useMemo(
    () => RECIPES.filter((r) => r.featuredInShowcase),
    []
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

  return (
    <RecaptchaProvider>
      <div className="app-root">
        <Navbar
          savedCount={savedIds.length}
          onOpenSaved={handleOpenSaved}
          onNavigate={handleNavigate}
        />

        <main>
          <Hero onNavigate={handleNavigate} onOpenCatalog={handleOpenCatalog} />

          <SignatureHorizontalShowcase
            recipes={showcaseRecipes}
            onSelectRecipe={setSelectedRecipe}
          />

          <RecipeExplorer
            recipes={RECIPES}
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

        <FooterContact />

        <RecipeModal
          recipe={selectedRecipe}
          recipes={RECIPES}
          isSaved={selectedRecipe ? savedIds.includes(selectedRecipe.id) : false}
          onToggleSave={handleToggleSave}
          onSelectRecipe={setSelectedRecipe}
          onClose={() => setSelectedRecipe(null)}
          onProgressUpdate={handleProgressUpdate}
        />
      </div>
    </RecaptchaProvider>
  );
}
