import { useSyncExternalStore } from 'react';
import type { DigitId, HelpdeskId } from './data';

export type StepId = 'helpdesk' | 'knowledge' | 'digits' | 'test';
export const STEP_ORDER: StepId[] = ['helpdesk', 'knowledge', 'digits', 'test'];
/** The test run is shown as coming soon, so setup is ready after the first three. */
export const REQUIRED: StepId[] = ['helpdesk', 'knowledge', 'digits', 'test'];
export const COMING_SOON: StepId[] = [];

export type KnowledgeState = 'idle' | 'declined' | 'allowed';

export interface SetupState {
  helpdesk: HelpdeskId | null;
  /** The 100 articles found after the helpdesk is connected. Studio reads them only once the person allows it. */
  knowledge: KnowledgeState;
  digits: DigitId[];
  test: 'idle' | 'done';
}

export const INITIAL: SetupState = { helpdesk: null, knowledge: 'idle', digits: [], test: 'idle' };

const HELPDESKS: HelpdeskId[] = ['freshservice', 'zendesk', 'freshdesk', 'jsm', 'servicenow'];
const DIGITS: DigitId[] = ['concierge', 'resolver', 'curator'];

/** A step is done when its result is in. Declining the articles is not done. */
export function isDone(s: SetupState, id: StepId): boolean {
  if (id === 'helpdesk') return s.helpdesk !== null;
  if (id === 'knowledge') return s.knowledge === 'allowed';
  if (id === 'digits') return s.digits.length > 0;
  return s.test === 'done';
}

export const doneCount = (s: SetupState) => REQUIRED.filter((id) => isDone(s, id)).length;

/** Why a step cannot be opened yet, or null when it can. Said once, in the step's own line. */
export function lockedReason(s: SetupState, id: StepId): string | null {
  if (id === 'helpdesk') return null;
  if (!isDone(s, 'helpdesk')) return 'Set up your helpdesk first.';
  if (id === 'test' && !isDone(s, 'knowledge')) return 'Connect your knowledge sources so Digits replay your tickets with every answer.';
  if (id === 'test' && !isDone(s, 'digits')) return 'Hire the Digits that fit your tickets, then see what they resolve on a test run.';
  return null;
}

/** The first step that is not done and can be opened. Articles the person said "Not now" to are skipped, so the page moves on. */
export function currentStep(s: SetupState): StepId | null {
  return REQUIRED.find((id) => !isDone(s, id) && lockedReason(s, id) === null && !(id === 'knowledge' && s.knowledge === 'declined')) ?? null;
}

/** Undoing a step also undoes what was built on it. */
export function undo(s: SetupState, id: StepId): SetupState {
  if (id === 'helpdesk') return INITIAL;
  if (id === 'knowledge') return { ...s, knowledge: 'idle', test: 'idle' };
  if (id === 'digits') return { ...s, digits: [], test: 'idle' };
  return { ...s, test: 'idle' };
}

export function parse(raw: string | null): SetupState {
  if (!raw) return INITIAL;
  try {
    const v = JSON.parse(raw) as Partial<SetupState>;
    const helpdesk = HELPDESKS.includes(v.helpdesk as HelpdeskId) ? (v.helpdesk as HelpdeskId) : null;
    if (!helpdesk) return INITIAL;
    const knowledge: KnowledgeState = v.knowledge === 'allowed' || v.knowledge === 'declined' ? v.knowledge : 'idle';
    const digits = Array.isArray(v.digits) ? v.digits.filter((d): d is DigitId => DIGITS.includes(d as DigitId)) : [];
    const test = v.test === 'done' && knowledge === 'allowed' && digits.length > 0 ? 'done' : 'idle';
    return { helpdesk, knowledge, digits, test };
  } catch {
    return INITIAL;
  }
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
export const STORAGE_KEY = 'studio-standalone-setup-v1';

/** The setup state, kept in the browser. A bad or missing value falls back to a fresh start. */
export function createSetupStore(storage?: Storage) {
  const read = () => {
    try {
      return parse(storage?.getItem(STORAGE_KEY) ?? null);
    } catch {
      return INITIAL;
    }
  };
  let state = read();
  const listeners = new Set<() => void>();
  const set = (next: SetupState) => {
    state = next;
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* private mode: the state still works for this visit */
    }
    listeners.forEach((l) => l());
  };
  return {
    get: () => state,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    connectHelpdesk: (id: HelpdeskId) => set({ ...INITIAL, helpdesk: id }),
    allowKnowledge: () => set({ ...state, knowledge: 'allowed' }),
    declineKnowledge: () => set({ ...state, knowledge: 'declined', test: 'idle' }),
    hire: (ids: DigitId[]) => set({ ...state, digits: ids, test: 'idle' }),
    finishTest: () => set({ ...state, test: 'done' }),
    undo: (id: StepId) => set(undo(state, id)),
    reset: () => set(INITIAL),
  };
}

const browserStorage = (): Storage | undefined => {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
};

export const setupStore = createSetupStore(browserStorage());

export function useSetup() {
  const state = useSyncExternalStore(setupStore.subscribe, setupStore.get, () => INITIAL);
  return { state, actions: setupStore };
}
