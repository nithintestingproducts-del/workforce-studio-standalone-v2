import { useSyncExternalStore } from 'react';

/*
  DW Opt-in / Opt-out: how a Freshservice account comes to Workforce Studio before it launches. A demo scenario, picked on the demo card:
  which cohort the account is in, where it is on the timeline, and what the admin decided. From those, everything else follows: whether the
  account may use Studio (entitled), which page Studio opens on (the "Meet Workforce Studio" landing or Setup), the calls to action, what is
  locked and why, and the AI Preferences in Settings. Ported from the optinoptout_v3 build; every value is example data.
*/

export type Cohort = 'c1' | 'c2' | 'c3' | 'c4';
export type Timeline = 'window' | 'after60' | 'renewal';
export type Decision = 'none' | 'optedIn' | 'optedOut' | 'callback' | 'upgraded';
export type Hero = 'v1' | 'v2';
export type Learning = 'shared' | 'account';
export type AdoptPrefs = { studioOn: boolean; training: boolean; learning: Learning; synthetic: boolean };
export type AdoptLogEntry = { id: number; by: string; at: string; ip: string; previous: boolean; next: boolean };
export type AdoptState = { on: boolean; hero: Hero; cohort: Cohort; timeline: Timeline; decision: Decision; prefs: AdoptPrefs; log: AdoptLogEntry[] };
export type Cta = 'earlyAccess' | 'callback' | 'optOut' | 'seeHow';

export const COHORT_LABEL: Record<Cohort, string> = {
  c1: 'C1 · No Copilot',
  c2: 'C2 · Copilot',
  c3: 'C3 · EU, default opted out',
  c4: 'C4 · No-AI (regulatory)',
};
export const TIMELINE_LABEL: Record<Timeline, string> = { window: 'Within 60 days', after60: 'After 60 days', renewal: 'At renewal' };
/** The decisions each cohort can come to. */
export const DECISIONS: Record<Cohort, Decision[]> = {
  c1: ['none', 'optedIn', 'optedOut'],
  c2: ['none', 'callback', 'upgraded'],
  c3: ['none', 'optedIn'],
  c4: ['none'],
};
export const decisionLabel = (cohort: Cohort, decision: Decision): string =>
  decision === 'none'
    ? cohort === 'c3' ? 'No response / default opted out' : cohort === 'c4' ? 'Restricted / no access' : 'No response'
    : ({ optedIn: 'Opted in', optedOut: 'Opted out', callback: 'Callback requested', upgraded: 'Upgraded to new SKU' } as const)[decision];
const validDecision = (cohort: Cohort, decision: Decision): Decision => (DECISIONS[cohort].includes(decision) ? decision : 'none');

export const SUPPORT_EMAIL = 'support@freshworks.com';
/** What deploying says while Workforce Studio is switched off for an account that may use it. */
export const DEPLOY_OPT_IN_TIP = 'You need to turn on or opt in to deploy. Turn on Workforce Studio in Settings, under AI preferences.';
/** What a locked control says, by cohort. */
const LOCK_TIP: Record<Cohort, string> = {
  c1: 'Try early access to unlock this.',
  c3: 'Try early access to unlock this.',
  c2: 'Request a callback to unlock this.',
  c4: `Contact ${SUPPORT_EMAIL} to unlock this.`,
};
/** What the Workforce Studio switch in AI Preferences says when the account may not turn it on. */
export const STUDIO_LOCK_TIP: Record<Cohort, string> = {
  c1: 'Start early access to turn this on.',
  c3: 'Start early access to turn this on.',
  c2: 'Request a callback to turn this on.',
  c4: `Email ${SUPPORT_EMAIL} to ask about access.`,
};

const entitledFor = ({ cohort, timeline, decision }: Pick<AdoptState, 'cohort' | 'timeline' | 'decision'>): boolean => {
  if (cohort === 'c4') return false;
  if (timeline === 'renewal' || decision === 'optedIn' || decision === 'upgraded') return true;
  return cohort === 'c1' && decision === 'none' && timeline === 'after60';
};
const skuFor = (s: Pick<AdoptState, 'cohort' | 'timeline' | 'decision'>): 'new' | 'existing' =>
  s.cohort !== 'c4' && (s.decision === 'upgraded' || s.timeline === 'renewal') ? 'new' : 'existing';

export type Adoption = {
  /** The demo scenario is switched on. Off, Studio behaves as it always has. */
  on: boolean;
  entitled: boolean;
  sku: 'new' | 'existing';
  /** Where Studio opens: the "Meet Workforce Studio" landing, or Setup. */
  landing: 'overview' | 'setup';
  /** The "until renewal" banner on Setup, for an entitled account still on its current offering. */
  banner: boolean;
  /** Freshservice's rail offers "AI Studio" beside Workforce Studio. */
  aiStudio: boolean;
  /** Digital workers can run (test, deploy, go live). */
  runtime: boolean;
  cta: Cta[];
  /** An admin skipped early access: the landing says so. */
  noted: boolean;
  callbackSent: boolean;
  tip: string;
  cohort: Cohort;
  timeline: Timeline;
  decision: Decision;
  hero: Hero;
  prefs: AdoptPrefs;
  log: AdoptLogEntry[];
};

function derive(state: AdoptState): Adoption {
  const decision = validDecision(state.cohort, state.decision);
  const base = { ...state, decision };
  if (!state.on) {
    return { ...base, on: false, entitled: true, sku: 'new', landing: 'setup', banner: false, aiStudio: false, runtime: state.prefs.studioOn, cta: [], noted: false, callbackSent: false, tip: '' };
  }
  const entitled = entitledFor(base);
  const sku = skuFor(base);
  const cta: Cta[] = [];
  if (!entitled) {
    if (state.cohort === 'c1' || state.cohort === 'c3') cta.push('earlyAccess');
    if (state.cohort === 'c2' && decision === 'none') cta.push('callback');
    if (state.cohort === 'c1' && decision === 'none') cta.push('optOut');
    if (state.cohort !== 'c4') cta.push('seeHow');
  }
  return {
    ...base,
    on: true,
    entitled,
    sku,
    landing: entitled ? 'setup' : 'overview',
    banner: entitled && sku === 'existing',
    aiStudio: !entitled,
    runtime: entitled && state.prefs.studioOn,
    cta,
    noted: state.cohort === 'c1' && decision === 'optedOut' && !entitled,
    callbackSent: state.cohort === 'c2' && decision === 'callback',
    tip: LOCK_TIP[state.cohort],
  };
}

/* ---- The store: one demo scenario, kept in this browser ---------------------------------------------------------------------------- */

const KEY = 'studio.adoption';
const DEFAULT_PREFS: AdoptPrefs = { studioOn: true, training: true, learning: 'shared', synthetic: true };
const INITIAL: AdoptState = { on: false, hero: 'v2', cohort: 'c1', timeline: 'window', decision: 'none', prefs: DEFAULT_PREFS, log: [] };
const listeners = new Set<() => void>();

const read = (): AdoptState => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return INITIAL;
    const saved = JSON.parse(raw) as Partial<AdoptState>;
    const cohort: Cohort = saved.cohort && saved.cohort in DECISIONS ? saved.cohort : 'c1';
    return {
      ...INITIAL,
      ...saved,
      hero: saved.hero === 'v1' ? 'v1' : 'v2',
      cohort,
      decision: validDecision(cohort, saved.decision ?? 'none'),
      prefs: { ...DEFAULT_PREFS, ...saved.prefs },
      log: saved.log ?? [],
    };
  } catch {
    return INITIAL;
  }
};
let current: AdoptState = typeof window === 'undefined' ? INITIAL : read();
let derived: Adoption = derive(current);

const write = (next: AdoptState) => {
  current = next;
  derived = derive(next);
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* the demo just is not remembered */ }
  listeners.forEach((listener) => listener());
};

export const setAdoptOn = (on: boolean) => write({ ...current, on });
export const setCohort = (cohort: Cohort) => write({ ...current, cohort, decision: 'none', prefs: DEFAULT_PREFS, log: [] });
export const setHero = (hero: Hero) => write({ ...current, hero });
export const setTimeline = (timeline: Timeline) => write({ ...current, timeline });
export const setDecision = (decision: Decision) => write({ ...current, decision: validDecision(current.cohort, decision) });
export const resetAdoption = () => write({ ...INITIAL, on: current.on, cohort: current.cohort, hero: current.hero });
export const setPrefs = (patch: Partial<AdoptPrefs>) => write({ ...current, prefs: { ...current.prefs, ...patch } });
const stamp = () => new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', ' at');
/** Every change to synthetic data is written to the activity log. */
export const logSynthetic = (next: boolean) => write({ ...current, log: [{ id: Date.now(), by: 'You', at: stamp(), ip: '10.0.0.12', previous: !next, next }, ...current.log] });

export const optIn = () => setDecision('optedIn');
export const optOut = () => setDecision('optedOut');
export const requestCallback = () => setDecision('callback');

const subscribe = (onChange: () => void) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; };

/** The scenario as it stands, with everything that follows from it. */
export function useAdoption(): Adoption {
  return useSyncExternalStore(subscribe, () => derived, () => derived);
}

/**
 * Whether running digital workers (Test, Preview, Deploy) is locked, and what the lock says. `deployTip` is what anything that sends changes
 * live says: with Workforce Studio switched off, that you need to turn on or opt in, and where; otherwise the cohort's own way in.
 */
export function useAdoptLock(): { locked: boolean; tip: string; deployTip: string } {
  const a = useAdoption();
  // The Workforce Studio switch in Settings holds on its own: it does not need the demo scenario to be on.
  if (a.runtime) return { locked: false, tip: '', deployTip: '' };
  return {
    locked: true,
    tip: a.entitled ? 'Workforce Studio is turned off. Turn it on in Settings, under AI preferences, to use this.' : a.tip,
    deployTip: a.entitled ? DEPLOY_OPT_IN_TIP : a.tip,
  };
}
