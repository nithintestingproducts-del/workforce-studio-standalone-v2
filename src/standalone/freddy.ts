import { useSyncExternalStore } from 'react';
import type { DigitId } from './data';

/** What the Freddy conversation pane shows when opened from Get started. null = the plain Try view. */
export type FreddyView = 'about' | 'enabled' | 'ticket' | 'run' | 'resolved' | 'chat';
export type FreddyScript = { digit: DigitId; view: FreddyView; key: number; included: boolean; okta: boolean } | null;

let script: FreddyScript = null;
let key = 0;
let said: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const freddy = {
  get: () => script,
  set: (next: Omit<NonNullable<FreddyScript>, 'key'> | null) => { script = next ? { ...next, key: ++key } : null; said = []; emit(); },
  /** A question typed in the pane's own composer while a Get started conversation is open. */
  say: (text: string) => { said = [...said, text]; emit(); },
  said: () => said,
  subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
};
export function useFreddy() {
  return useSyncExternalStore(freddy.subscribe, freddy.get, freddy.get);
}
const NO_SAID: string[] = [];
export function useFreddySaid() {
  return useSyncExternalStore(freddy.subscribe, freddy.said, () => NO_SAID);
}

export const WORKER_OF: Record<DigitId, 'wc' | 'tr' | 'kc'> = { concierge: 'wc', resolver: 'tr', curator: 'kc' } as Record<DigitId, 'wc' | 'tr' | 'kc'>;
