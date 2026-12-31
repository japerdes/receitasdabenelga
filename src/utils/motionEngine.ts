const RIPPLE_SELECTOR = [
  '.btn-primary',
  '.btn-secondary',
  '.btn-ghost',
  '.lead-primary-cta',
  '.lead-save-cta',
  '.open-recipe-pill',
  '.showcase-open-btn',
  '.explorer-open-btn',
  '.catalog-shelf-btn',
  '.saved-notebook-btn',
  '.filter-pill',
  '.smart-seg-btn',
  '.archive-filter-pill',
  '.topic-pill',
  '.channel-btn',
  '.vstudio-watch-btn',
].join(', ');

const MAGNETIC_SELECTOR = [
  '.btn-primary',
  '.btn-secondary',
  '.lead-primary-cta',
  '.showcase-open-btn',
  '.explorer-open-btn',
  '.explorer-shuffle-btn',
  '.vnav-btn',
  '.vnav-brand',
  '.vstudio-watch-btn',
].join(', ');

const TILT_SELECTOR = [
  '.recipe-card',
  '.channel-card',
  '.vstudio-ep-card',
  '.timeline-card',
  '.hero-bento-dish',
  '.hero-metric-tile',
  '.author-profile-card',
  '.album-summary-card',
].join(', ');

export function initMotionEngine(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return () => {};

  const canHoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rippleTimers = new WeakMap<HTMLElement, number>();
  const rectCache = new WeakMap<HTMLElement, DOMRect>();

  let activeMagnetic: HTMLElement | null = null;
  let activeTilt: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;
  let moveRaf = 0;

  // 1. Tactile Click Ripple Burst (mouse & touch)
  const onPointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>(RIPPLE_SELECTOR);
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    btn.style.setProperty('--tap-x', `${x.toFixed(0)}px`);
    btn.style.setProperty('--tap-y', `${y.toFixed(0)}px`);

    const prevTimer = rippleTimers.get(btn);
    if (prevTimer) window.clearTimeout(prevTimer);

    btn.classList.remove('is-rippling');
    void btn.offsetWidth;
    btn.classList.add('is-rippling');

    const timer = window.setTimeout(() => {
      btn.classList.remove('is-rippling');
      rippleTimers.delete(btn);
    }, 560);
    rippleTimers.set(btn, timer);
  };

  // 2 & 3. Magnetic Buttons + 3D VisionOS Card Tilt & Specular Sheen (fine pointers only)
  const applyHoverMotion = () => {
    moveRaf = 0;

    if (activeMagnetic) {
      const rect = rectCache.get(activeMagnetic) ?? activeMagnetic.getBoundingClientRect();
      const dx = pendingX - (rect.left + rect.width * 0.5);
      const dy = pendingY - (rect.top + rect.height * 0.5);
      const magX = Math.max(-5, Math.min(5, dx * 0.22));
      const magY = Math.max(-5, Math.min(5, dy * 0.22));
      activeMagnetic.style.setProperty('--mag-x', `${magX.toFixed(2)}px`);
      activeMagnetic.style.setProperty('--mag-y', `${magY.toFixed(2)}px`);
    }

    if (activeTilt) {
      const rect = rectCache.get(activeTilt) ?? activeTilt.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (pendingX - rect.left) / Math.max(1, rect.width)));
      const py = Math.min(1, Math.max(0, (pendingY - rect.top) / Math.max(1, rect.height)));
      const rx = (0.5 - py) * 6.4;
      const ry = (px - 0.5) * 6.4;
      activeTilt.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      activeTilt.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      activeTilt.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
      activeTilt.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);
    }
  };

  const resetMagnetic = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.setProperty('--mag-x', '0px');
    el.style.setProperty('--mag-y', '0px');
  };

  const resetTilt = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  const onPointerOver = (e: PointerEvent) => {
    if (!canHoverFine || e.pointerType === 'touch') return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const mag = target.closest<HTMLElement>(MAGNETIC_SELECTOR);
    if (mag !== activeMagnetic) {
      resetMagnetic(activeMagnetic);
      activeMagnetic = mag;
      if (mag) rectCache.set(mag, mag.getBoundingClientRect());
    }

    const tilt = target.closest<HTMLElement>(TILT_SELECTOR);
    if (tilt !== activeTilt) {
      resetTilt(activeTilt);
      activeTilt = tilt;
      if (tilt) rectCache.set(tilt, tilt.getBoundingClientRect());
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!canHoverFine || e.pointerType === 'touch') return;
    if (!activeMagnetic && !activeTilt) return;
    pendingX = e.clientX;
    pendingY = e.clientY;
    if (!moveRaf) {
      moveRaf = window.requestAnimationFrame(applyHoverMotion);
    }
  };

  const onPointerOut = (e: PointerEvent) => {
    if (!canHoverFine || e.pointerType === 'touch') return;
    const related = e.relatedTarget as HTMLElement | null;

    if (activeMagnetic && (!related || !activeMagnetic.contains(related))) {
      resetMagnetic(activeMagnetic);
      activeMagnetic = null;
    }
    if (activeTilt && (!related || !activeTilt.contains(related))) {
      resetTilt(activeTilt);
      activeTilt = null;
    }
  };

  const onScroll = () => {
    if (activeMagnetic) {
      rectCache.set(activeMagnetic, activeMagnetic.getBoundingClientRect());
    }
    if (activeTilt) {
      rectCache.set(activeTilt, activeTilt.getBoundingClientRect());
    }
  };

  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  if (canHoverFine) {
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  return () => {
    if (moveRaf) window.cancelAnimationFrame(moveRaf);
    resetMagnetic(activeMagnetic);
    resetTilt(activeTilt);
    document.removeEventListener('pointerdown', onPointerDown);
    if (canHoverFine) {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('scroll', onScroll);
    }
  };
}
