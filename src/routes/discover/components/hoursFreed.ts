/** Hours-freed modal types. The numbers come from `lib/roi/legacy.ts`; nothing is calculated here. */

export type HoursFreedCategory = {
  id: string;
  name: string;
  hours: number;
  caption: string;
  /** Fill + track colors for the proportional bar */
  bar: string;
  track: string;
};

export type HoursFreedModalData = {
  heroHours: number;
  /** Omit when unverified (Concierge 12% is flagged in content). */
  deltaPct?: number;
  fteLabel: string;
  cumulativeHours?: number;
  cumulativeSince?: string;
  hourlyDefault: number;
  runCost: number;
  footnote: string;
  /** One-line flow under the icon strip. Unused in UI; kept optional for data continuity. */
  flowCaption?: string;
  /** Right-column header. Default "By job type". */
  breakdownTitle?: string;
  categories: HoursFreedCategory[];
};

const MAX_CATEGORY_ROWS = 5;

/** Render at most 5 rows; never pad with duplicates. */
export function categoriesForModal(data: HoursFreedModalData): HoursFreedCategory[] {
  if (import.meta.env?.DEV && data.categories.length > MAX_CATEGORY_ROWS) {
    console.warn(
      `[hoursFreed] ${data.categories.length} categories exceeds layout max ${MAX_CATEGORY_ROWS}; truncating`,
    );
  }
  return data.categories.slice(0, MAX_CATEGORY_ROWS);
}
