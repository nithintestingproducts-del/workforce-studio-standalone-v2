import { useSyncExternalStore } from 'react';

/**
 * How the top of a live Overview is laid out. There is one way now: the combined card ("Capacity created" with the numbers inside it),
 * the same for every digit. The older "separate cards" layout is no longer offered, and an old choice saved in a browser is ignored.
 */
export type HeroStyle = 'combined' | 'split';
export const HERO_STYLE_LABEL: Record<HeroStyle, string> = { combined: 'One card', split: 'Separate cards' };

const subscribe = (onChange: () => void) => { void onChange; return () => undefined; };

/** Always the combined card. */
export function useHeroStyle(): [HeroStyle] {
  const style = useSyncExternalStore(subscribe, () => 'combined' as HeroStyle, () => 'combined' as HeroStyle);
  return [style];
}
