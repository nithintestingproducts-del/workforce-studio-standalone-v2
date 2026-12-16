import type { NavigateFunction } from 'react-router-dom';

/** Studio welcome with the two Digits, shown after Zendesk sign-in. */
export const STUDIO_WELCOME_PATH = '/onboarding/studio';

/**
 * Studio port: V23 used `window.location.assign(STUDIO_WELCOME_PATH)` (a full
 * reload). Studio keeps its router state, so this takes the router's `navigate`.
 * Callers get it from `useNavigate()`.
 */
export function goToStudioWelcome(navigate: NavigateFunction): void {
  navigate(STUDIO_WELCOME_PATH);
}
