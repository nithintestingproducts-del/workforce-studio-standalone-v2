import type { OnboardingFormState } from './OnboardingFormContext';
import { ONBOARDING_STEPS, type OnboardingStepId } from './onboardingSteps';

export function stepPath(id: OnboardingStepId): string {
  const def = ONBOARDING_STEPS.find((s) => s.id === id);
  if (!def) throw new Error(`Unknown step: ${id}`);
  return `/onboarding/${def.path}`;
}

export function getNextStepId(current: OnboardingStepId, form: OnboardingFormState): OnboardingStepId {
  switch (current) {
    case 'sign-up':
      return 'questionnaire';
    case 'questionnaire':
      return form.currentHelpdesk === 'Zendesk' ? 'zendesk-connect' : 'workspace';
    case 'zendesk-connect':
      return form.zendeskSkipped ? 'workspace' : 'zendesk-auth';
    case 'zendesk-auth':
      return 'workspace';
    default:
      return 'workspace';
  }
}

export function getPrevStepId(current: OnboardingStepId): OnboardingStepId | null {
  const idx = ONBOARDING_STEPS.findIndex((s) => s.id === current);
  if (idx <= 0) return null;
  return ONBOARDING_STEPS[idx - 1]!.id;
}
