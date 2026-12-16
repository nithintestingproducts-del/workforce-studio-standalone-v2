import { useSyncExternalStore } from 'react';

/**
 * How the summary at the top of an overview looks. Banner: one sentence in a tinted strip. Headline: the sentence as the page's
 * opening line, no box. Brief: a small card with a Summary label. The sentence is the same in all three.
 */
export type SummaryStyle = 'banner' | 'headline' | 'brief';
export const SUMMARY_STYLE_LABEL: Record<SummaryStyle, string> = { banner: 'Banner', headline: 'Headline', brief: 'Brief' };
const KEY = 'studio-o9-summary';
const listeners = new Set<() => void>();
/** Always the banner: the demo card no longer offers Headline or Brief. */
const read = (): SummaryStyle => 'banner';
let current: SummaryStyle = typeof window === 'undefined' ? 'banner' : read();

export const setSummaryStyle = (next: SummaryStyle) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* not remembered */ }
  listeners.forEach((listener) => listener());
};

export function useSummaryStyle(): [SummaryStyle, (next: SummaryStyle) => void] {
  const style = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [style, setSummaryStyle];
}
