import { Outlet } from 'react-router-dom';
import { OnboardingFormProvider } from './OnboardingFormContext';
import { useApplyDemoMotion } from './workspace/useApplyDemoMotion';
// V23's main.tsx loaded these two globally; here they ride with the V23 layout route.
import '@/styles/v23/index.css';
import '@/styles/v23/onboarding-ext.css';

/**
 * Layout route for every V23 onboarding screen. Sits above the step routes so
 * the form state survives navigation, scopes V23's demo-motion attribute to
 * these routes, and carries `v23-root` (the height ancestor the step roots'
 * `min-height: 100%` resolves against).
 */
function V23Frame() {
  useApplyDemoMotion();
  return (
    <div className="v23-root">
      <Outlet />
    </div>
  );
}

export default function V23Root() {
  return (
    <OnboardingFormProvider>
      <V23Frame />
    </OnboardingFormProvider>
  );
}
