import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { normalizeWorkspacePhase, type WorkspacePhase } from './workspace/workspaceState';

export type ExperienceOption = 'used-before' | 'first-time';

export type OnboardingFormState = {
  firstName: string;
  lastName: string;
  companyDisplayName: string;
  industry: string;
  teamSize: string;
  experience: ExperienceOption;
  currentHelpdesk: string;
  zendeskSubdomain: string;
  zendeskSkipped: boolean;
  zendeskAuthStarted: boolean;
  workEmail: string;
  phone: string;
  termsAccepted: boolean;
  marketingAccepted: boolean;
  dataCenter: string;
  workspacePhase: WorkspacePhase;
  selectedInsightId: string | null;
  curatorTopicAnswer: string;
};

const STORAGE_KEY = 'dw-onboarding-form-v2';

const defaultState: OnboardingFormState = {
  firstName: 'Andrew',
  lastName: 'Gladstone',
  companyDisplayName: 'Modemax',
  industry: 'Travel',
  teamSize: '51-100',
  experience: 'used-before',
  currentHelpdesk: 'Zendesk',
  zendeskSubdomain: 'modemax',
  zendeskSkipped: false,
  zendeskAuthStarted: false,
  workEmail: 'horacegladstone@modemax.inc',
  phone: '',
  termsAccepted: true,
  marketingAccepted: true,
  dataCenter: 'United States',
  workspacePhase: 'crewAtWork',
  selectedInsightId: null,
  curatorTopicAnswer: '',
};

function loadState(): OnboardingFormState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<OnboardingFormState>;
    if (parsed.workspacePhase) {
      parsed.workspacePhase = normalizeWorkspacePhase(parsed.workspacePhase);
    }
    return { ...defaultState, ...parsed };
  } catch {
    return defaultState;
  }
}

type OnboardingFormContextValue = {
  form: OnboardingFormState;
  patch: (partial: Partial<OnboardingFormState>) => void;
  reset: () => void;
};

const OnboardingFormContext = createContext<OnboardingFormContextValue | null>(null);

export function OnboardingFormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<OnboardingFormState>(() => loadState());

  const patch = useCallback((partial: Partial<OnboardingFormState>) => {
    setForm((prev) => {
      const next = { ...prev, ...partial };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setForm(defaultState);
  }, []);

  const value = useMemo(() => ({ form, patch, reset }), [form, patch, reset]);

  return <OnboardingFormContext.Provider value={value}>{children}</OnboardingFormContext.Provider>;
}

export function useOnboardingForm() {
  const ctx = useContext(OnboardingFormContext);
  if (!ctx) throw new Error('useOnboardingForm must be used within OnboardingFormProvider');
  return ctx;
}
