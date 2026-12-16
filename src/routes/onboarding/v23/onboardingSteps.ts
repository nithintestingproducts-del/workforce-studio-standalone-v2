/**
 * Figma CX digital workers flow — 208 series artboards.
 */
export type OnboardingStepId =
  | 'sign-up'
  | 'questionnaire'
  | 'zendesk-connect'
  | 'zendesk-auth'
  | 'workspace';

export type OnboardingStepDef = {
  id: OnboardingStepId;
  path: string;
  figmaNodeId: string;
  title: string;
};

export const ONBOARDING_STEPS: readonly OnboardingStepDef[] = [
  {
    id: 'sign-up',
    path: 'sign-up',
    figmaNodeId: '208:26071',
    title: 'Sign up',
  },
  {
    id: 'questionnaire',
    path: 'questionnaire',
    figmaNodeId: '208:23634',
    title: 'Company questionnaire',
  },
  {
    id: 'zendesk-connect',
    path: 'zendesk-connect',
    figmaNodeId: '379:52833',
    title: 'Zendesk migration value',
  },
  {
    id: 'zendesk-auth',
    path: 'zendesk-auth',
    figmaNodeId: '208:26287',
    title: 'Zendesk sign in',
  },
  {
    id: 'workspace',
    path: 'workspace',
    figmaNodeId: '379:51693',
    title: 'Digital workers workspace',
  },
] as const;

export function stepByPath(path: string | undefined): OnboardingStepDef | undefined {
  return ONBOARDING_STEPS.find((s) => s.path === path);
}

export function nextStepId(current: OnboardingStepId): OnboardingStepId | null {
  const idx = ONBOARDING_STEPS.findIndex((s) => s.id === current);
  if (idx < 0 || idx >= ONBOARDING_STEPS.length - 1) return null;
  return ONBOARDING_STEPS[idx + 1]!.id;
}

export function prevStepId(current: OnboardingStepId): OnboardingStepId | null {
  const idx = ONBOARDING_STEPS.findIndex((s) => s.id === current);
  if (idx <= 0) return null;
  return ONBOARDING_STEPS[idx - 1]!.id;
}
