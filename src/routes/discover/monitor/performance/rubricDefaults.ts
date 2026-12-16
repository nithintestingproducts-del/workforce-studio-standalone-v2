import { FIELDS, HANDLING, PERIODS_META } from './data';

/* The default rubric (`ip`) and the saved-rubric store shape, ported from the build. The Rubric builder page writes the same
   localStorage key (perf:rubric.qa.v1); this copy is only the fallback and the normaliser. */

export interface RubricItem { id: string; name: string; def: string; weight: number; meet: string[]; fail: string[] }
export interface RubricCategory { id: string; name: string; q: string; rubrics: RubricItem[] }
export interface RubricScope {
  mode: string; join?: string; handling: string[]; statuses: string[]; period: string; from: string; to: string; pct: number; cap: number;
  filters: { id: string; field: string; op: string; value: string }[];
}
export interface RubricConfig { pass: number; areas: { tickets: RubricCategory[]; knowledge: RubricCategory[] }; scope: RubricScope }
export interface RubricStore { v: 2; draft: RubricConfig; saved: RubricConfig; used: number; wk?: number; savedAt?: string }

export const RUBRIC_STORE_KEY = 'rubric.qa.v1';

const rb = (id: string, name: string, def: string, weight: number, meet: string[], fail: string[]): RubricItem => ({ id, name, def, weight, meet, fail });

export const DEFAULT_RUBRIC: RubricConfig = { pass: 3.5, areas: { tickets: [{ id: "c-res", name: "Resolution quality", q: "Did the fix solve the problem, and is it written down?", rubrics: [rb("r-correct", "Correct resolution", "The fix solves the actual problem, not only the symptom.", 25, ["Steps match a knowledge article or known fix", "Employee confirms it works"], ["A workaround is given as the fix", "Reopened within 7 days"]), rb("r-note", "Resolution note completeness", "Anyone can understand what was wrong and what was done.", 15, ["Root cause recorded", "Steps listed in order"], ["Note is empty or one line"])] }, { id: "c-conv", name: "Conversation quality", q: "Was the employee kept informed, clearly and kindly?", rubrics: [rb("r-clear", "Clear communication", "Easy to follow, with a clear next step.", 15, ["Plain language, no jargon", "Next step stated"], ["Asks the employee to repeat details"]), rb("r-tone", "Empathy and tone", "Acknowledges the impact on the employee.", 10, ["Acknowledges the impact"], ["Blames the employee"])] }, { id: "c-eff", name: "Efficiency", q: "Was it quick, without bouncing between teams?", rubrics: [rb("r-first", "First response time", "The employee hears back quickly.", 10, ["Replied within 15 minutes"], ["No reply within business hours"]), rb("r-sla", "Resolved within SLA", "Closed before the SLA is due.", 15, ["Closed before the SLA due time"], ["SLA breached"]), rb("r-hand", "Minimal handoffs", "Reaches the right team without bouncing around.", 10, ["Two or fewer reassignments"], ["Sent back to the same group twice"])] }], knowledge: [{ id: "c-acc", name: "Accuracy", q: "Is everything in the article still true?", rubrics: [rb("r-policy", "Facts match current policy", "Nothing in the article is out of date.", 30, ["Links to the current policy"], ["States a retired process"]), rb("r-steps", "Steps work", "Following the steps solves the issue.", 20, ["Each step has an expected result"], ["Missing a required step"])] }, { id: "c-cla", name: "Clarity", q: "Can an employee follow it alone?", rubrics: [rb("r-follow", "Easy to follow", "An employee can use it without help.", 25, ["Short steps with screenshots"], ["Written for IT staff only"])] }, { id: "c-fre", name: "Freshness", q: "Has someone checked it recently?", rubrics: [rb("r-review", "Recently reviewed", "An owner checked it in the last 6 months.", 25, ["Owner and review date shown"], ["No owner"])] }] }, scope: { mode: "all", handling: Object.keys(HANDLING), statuses: ["Resolved", "Closed"], period: "1w", from: "", to: "", pct: 100, cap: 500, filters: [{ id: "f1", field: "urgency", op: "is", value: "High" }] } };


const cloneJson = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const PASS_STEPS = [3, 3.5, 4];
const STATUSES = ['Resolved', 'Closed'];

function isConfig(e: unknown): e is RubricConfig {
  const c = e as RubricConfig | null;
  return (
    !!c &&
    typeof c.pass === 'number' &&
    !!c.scope &&
    Array.isArray(c.scope.filters) &&
    Array.isArray(c.scope.handling) &&
    Array.isArray(c.scope.statuses) &&
    c.scope.filters.every((t) => t.field in FIELDS) &&
    (['tickets', 'knowledge'] as const).every(
      (k) => Array.isArray(c.areas?.[k]) && c.areas[k].every((r) => Array.isArray(r.rubrics) && r.rubrics.every((o) => Array.isArray(o.meet) && Array.isArray(o.fail))),
    )
  );
}

function fixScope(c: RubricConfig) {
  const t = c.scope;
  t.statuses = [...STATUSES];
  t.handling = [...new Set(t.handling.flatMap((s) => (s === 'assist' ? ['human-handled'] : [s])))].filter((s) => s in HANDLING);
  if (t.period !== 'custom' && !(t.period in PERIODS_META)) t.period = '1w';
}

/** The build's `v0`: validate and upgrade a stored rubric. Returns null when the store is empty or unusable. */
export function normaliseRubric(raw: unknown): RubricStore | null {
  const e = raw as RubricStore | null;
  if (!!e && (e as { v?: number }).v === 2 && isConfig(e.draft) && isConfig(e.saved) && typeof e.used === 'number') {
    const s = cloneJson(e);
    fixScope(s.draft);
    fixScope(s.saved);
    if (!s.wk) {
      s.draft.scope.period = '1w';
      s.saved.scope.period = '1w';
      s.wk = 1;
    }
    return s;
  }
  const t = raw as { v?: number; used?: number; draft?: RubricConfig; saved?: RubricConfig } | null;
  if (!t || t.v !== 1 || typeof t.used !== 'number') return null;
  const up = (i: RubricConfig | undefined): RubricConfig | null => {
    if (!isConfig(i)) return null;
    const a = i.pass > 5 ? i.pass / 20 : i.pass;
    return { pass: PASS_STEPS.includes(a) ? a : DEFAULT_RUBRIC.pass, areas: i.areas, scope: i.scope };
  };
  const r = up(t.draft);
  const o = up(t.saved);
  if (r && o) {
    r.scope.period = '1w';
    o.scope.period = '1w';
    return { ...(t as object), v: 2, draft: r, saved: o, used: t.used, wk: 1 } as RubricStore;
  }
  return null;
}
