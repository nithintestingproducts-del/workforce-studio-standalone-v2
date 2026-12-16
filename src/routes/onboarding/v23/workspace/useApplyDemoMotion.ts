import { useLayoutEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  applyDemoMotionDocumentAttribute,
  clearDemoMotionDocumentAttribute,
} from './motionPreference';

/**
 * Studio port: V23 applied `data-demo-motion` once at module load in main.tsx
 * and again here. In Studio it must not leak past the V23 routes, so the
 * onboarding root calls this hook: the attribute is set on mount (and when the
 * query string changes, so `?accessibility=1` / `?motion=demo` stay live) and
 * removed on unmount.
 */
export function useApplyDemoMotion() {
  const [searchParams] = useSearchParams();
  useLayoutEffect(() => {
    applyDemoMotionDocumentAttribute();
    return clearDemoMotionDocumentAttribute;
  }, [searchParams]);
}
