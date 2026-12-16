function readSearchParams(): URLSearchParams | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search);
}

/** When true, OS “reduce motion” disables demo timers and CSS motion. */
export function honorReducedMotion(): boolean {
  if (import.meta.env.VITE_HONOR_REDUCED_MOTION === '1') return true;
  return readSearchParams()?.get('accessibility') === '1';
}

/** QA override: always run motion even when honoring accessibility. */
export function forceDemoMotion(): boolean {
  return readSearchParams()?.get('motion') === 'demo';
}

/** Used by JS sequences — prototype default ignores OS unless accessibility mode. */
export function prefersReducedMotionForDemo(): boolean {
  if (typeof window === 'undefined') return false;
  if (forceDemoMotion()) return false;
  if (!honorReducedMotion()) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shouldForceDemoMotionOnDocument(): boolean {
  if (forceDemoMotion()) return true;
  return !honorReducedMotion();
}

export function applyDemoMotionDocumentAttribute(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (shouldForceDemoMotionOnDocument()) {
    root.dataset.demoMotion = 'force';
  } else {
    delete root.dataset.demoMotion;
  }
}

/**
 * Studio port: undoes `applyDemoMotionDocumentAttribute` so the V23 override of
 * `prefers-reduced-motion` cannot outlive the V23 routes.
 */
export function clearDemoMotionDocumentAttribute(): void {
  if (typeof document === 'undefined') return;
  delete document.documentElement.dataset.demoMotion;
}
