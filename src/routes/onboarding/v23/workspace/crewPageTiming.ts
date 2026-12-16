/** Demo pacing — scale below 1 speeds the crew-at-work sequence. */
export const CREW_PAGE_TIME_SCALE = 0.55;

export function crewMs(baseMs: number): number {
  return Math.max(0, Math.round(baseMs * CREW_PAGE_TIME_SCALE));
}

/** “While your crew works” section — after main crew steps have had time to run. */
export const CREW_WAIT_SECTION_DELAY_MS = crewMs(12_000);

/** Knowledge manager starts in parallel after Sys Admin begins. */
export const KM_PARALLEL_START_DELAY_MS = crewMs(2_000);

export const CREW_LOADING_ELLIPSIS_MS = crewMs(420);

/** Per-step load duration before next crew step / Insights unlock. */
export const CREW_STEP_LOAD_MS = crewMs(4_800);
export const CREW_STEP_GAP_MS = crewMs(700);

/** In-step progress bars (draft / churn). */
export const CREW_DRAFT_PROGRESS_MS = crewMs(5_500);
export const CREW_CHURN_PROGRESS_MS = crewMs(5_500);
