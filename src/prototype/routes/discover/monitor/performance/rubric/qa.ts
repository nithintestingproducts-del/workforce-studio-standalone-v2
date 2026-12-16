// Quality rubrics for Tickets and Knowledge: categories group weighted rubrics, each rubric has "Looks good when"
// lines (meet) and "Falls short when" lines (fail), and the data scope picks which tickets are scored. Everything scores out of 5: a rubric
// scores 1 to 5, a category and the total are weighted averages. Scoring of sample tickets is example data.

export type Area = 'tickets' | 'knowledge'
/** One real ticket the author scored, and why in their own words. */
export interface Example { id: string; score: number; why: string }
/** Examples a custom rubric was checked against. key is the description and criteria at the time, so an edit shows it needs a new check. */
export interface Grounding { examples: Example[]; at: string; agree: number; key: string }
/** meet holds the "Looks good when" lines, fail the "Falls short when" lines. custom is a rubric the team added; only those are grounded. */
export interface QRubric { id: string; name: string; def: string; weight: number; meet: string[]; fail: string[]; custom?: boolean; ground?: Grounding }
export interface QCategory { id: string; name: string; q: string; rubrics: QRubric[] }
export type FieldId = keyof typeof FIELDS
/** One filter row. `value` holds every value picked: "priority is High, Medium" matches a ticket with either. */
export interface QFilter { id: string; field: FieldId; op: 'is' | 'is not'; value: string[] }
export type PeriodId = keyof typeof PERIODS
export type RunState = 'running' | 'paused'
export type HandlingId = keyof typeof HANDLING
export type StatusId = (typeof STATUSES)[number]
export interface Scope {
  mode: 'all' | 'custom'; handling: HandlingId[]; statuses: StatusId[]; period: PeriodId; from: string; to: string
  /** Whether scheduled runs happen. Paused skips them and can be resumed. Missing means running. */
  run?: RunState
  /** A frequency change that waits for the next cycle, so no tickets are skipped. `on` is the day it starts (YYYY-MM-DD). */
  next?: { period: PeriodId; on: string }
  pct: number; cap: number; filters: QFilter[]
  /** how the custom filter rows combine: every row (and) or at least one (or); missing means and */
  join?: 'and' | 'or'
}
export interface QaConfig { pass: number; areas: Record<Area, QCategory[]>; scope: Scope }
/** wk marks a state moved to the weekly default; one stored before it is set to weekly once. */
export interface QaState { v: 2; draft: QaConfig; saved: QaConfig; savedAt?: string; used: number; mapHidden?: boolean; wk?: 1; log?: ScopeLog[] }

export const AREAS: { id: Area; n: string; item: string }[] = [{ id: 'tickets', n: 'Tickets', item: 'ticket' }, { id: 'knowledge', n: 'Knowledge', item: 'article' }]
export const FIELDS = {
  urgency: { n: 'Urgency', v: ['High', 'Medium', 'Low'] },
  priority: { n: 'Priority', v: ['Urgent', 'High', 'Medium', 'Low'] },
  type: { n: 'Ticket type', v: ['Incident', 'Service request'] },
  source: { n: 'Source', v: ['Portal', 'Email', 'Chat', 'Phone'] },
  group: { n: 'Group', v: ['Service Desk', 'Network', 'Desktop Support', 'Field Services'] },
} as const
/** How often scoring repeats; vol is the example number of tickets in one cycle. */
export const PERIODS = { '1d': { n: 'Every day', vol: 41, at: 'every day', of: 'the past day' }, '1w': { n: 'Every week', vol: 290, at: 'every week', of: 'the past week' }, '1m': { n: 'Every month', vol: 1240, at: 'every month', of: 'the past month' } } as const
/** When each frequency runs, as it reads in the Frequency choice. All of them start at midnight. */
export const PERIOD_RULE = { '1d': '12:00 AM', '1w': 'Sun 12:00 AM', '1m': '1st 12:00 AM' } as const

/** The schedule in a sentence, shown under the Frequency choice. */
export const PERIOD_SAY = { '1d': 'Runs every day at 12:00 AM (midnight).', '1w': 'Runs every Sunday at 12:00 AM (midnight).', '1m': 'Runs on the 1st of every month at 12:00 AM, the midnight after the last day of the month.' } as const

/** What each plan allows in the data scope. Enterprise has every option; Pro scores autonomous work only, weekly or monthly, on a smaller sample. */
export type PlanId = 'pro' | 'enterprise'
export const PLAN_LIMITS = {
  pro: { handling: ['autonomous'] as HandlingId[], periods: ['1w', '1m'] as PeriodId[], pcts: [10, 25], caps: [500] },
  enterprise: { handling: ['autonomous', 'human-handled', 'human-only'] as HandlingId[], periods: ['1d', '1w', '1m'] as PeriodId[], pcts: [10, 25, 50, 100], caps: [50, 100, 250, 500, 1000, 2500] },
}
/** The scope the plan lets through. Edits stay in the draft, so moving back to Enterprise brings the choices back. */
export function clampScope(s: Scope, plan: PlanId): Scope {
  const lim = PLAN_LIMITS[plan]
  const handling = s.handling.filter((h) => lim.handling.includes(h))
  const nearest = (xs: number[], v: number) => xs.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))
  return {
    ...s, handling: handling.length ? handling : [lim.handling[0]],
    period: lim.periods.includes(s.period) ? s.period : '1w',
    pct: lim.pcts.includes(s.pct) ? s.pct : nearest(lim.pcts, s.pct),
    cap: lim.caps.includes(s.cap) ? s.cap : nearest(lim.caps, s.cap),
  }
}

/** Who worked the ticket. "Human Handled" covers both human buckets (assisted and human only); the shares below are example splits. */
export const HANDLING = {
  autonomous: { n: 'Autonomous', hint: 'AI resolved it with no human involved', buckets: ['A'] },
  'human-handled': { n: 'Human Handled', hint: 'A human worked it, with or without AI help', buckets: ['S', 'H'] },
  'human-only': { n: 'Human Only', hint: 'A human resolved it with no AI help', buckets: ['H'] },
} as const
const BUCKET_SHARE: Record<string, number> = { A: 0.35, S: 0.25, H: 0.4 }
export const STATUSES = ['Resolved', 'Closed'] as const
const STATUS_SHARE: Record<StatusId, number> = { Resolved: 0.7, Closed: 0.3 }
export const PCTS = [10, 25, 50, 100]
export const CAPS = [50, 100, 250, 500, 1000, 2500]
/** Pass marks, out of 5. */
export const PASSES = [3, 3.5, 4]
/** A "Falls short when" line found caps its rubric at this score. */
export const FLAG_CAP = 2
/** Fewest tickets a run can score and still be a representative sample. Below it a run is not worth its tickets. */
export const MIN_TICKETS = 30
export const MSG_SCOPE_SMALL = `This is below the minimum of ${MIN_TICKETS} tickets. Eval runs may fail until more tickets qualify.`
export const MSG_BALANCE_LOW = 'Your balance count of tickets is too low for a representative sample size. Add more balance'
export const BALANCE = 25000
export const USED_BEFORE = 6820
export const MAX_NAME = 80
export const MAX_CRIT = 140

let seq = 0
export const newId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`
const R = (id: string, name: string, def: string, weight: number, meet: string[], fail: string[]): QRubric => ({ id, name, def, weight, meet, fail })

export const DEFAULT: QaConfig = {
  pass: 3.5,
  areas: {
    tickets: [
      { id: 'c-res', name: 'Resolution quality', q: 'Did the fix solve the problem, and is it written down?', rubrics: [
        R('r-correct', 'Correct resolution', 'The fix solves the actual problem, not only the symptom.', 25, ['Steps match a knowledge article or known fix', 'Employee confirms it works'], ['A workaround is given as the fix', 'Reopened within 7 days']),
        R('r-note', 'Resolution note completeness', 'Anyone can understand what was wrong and what was done.', 15, ['Root cause recorded', 'Steps listed in order'], ['Note is empty or one line'])] },
      { id: 'c-conv', name: 'Conversation quality', q: 'Was the employee kept informed, clearly and kindly?', rubrics: [
        R('r-clear', 'Clear communication', 'Easy to follow, with a clear next step.', 15, ['Plain language, no jargon', 'Next step stated'], ['Asks the employee to repeat details']),
        R('r-tone', 'Empathy and tone', 'Acknowledges the impact on the employee.', 10, ['Acknowledges the impact'], ['Blames the employee'])] },
      { id: 'c-eff', name: 'Efficiency', q: 'Was it quick, without bouncing between teams?', rubrics: [
        R('r-first', 'First response time', 'The employee hears back quickly.', 10, ['Replied within 15 minutes'], ['No reply within business hours']),
        R('r-sla', 'Resolved within SLA', 'Closed before the SLA is due.', 15, ['Closed before the SLA due time'], ['SLA breached']),
        R('r-hand', 'Minimal handoffs', 'Reaches the right team without bouncing around.', 10, ['Two or fewer reassignments'], ['Sent back to the same group twice'])] },
    ],
    knowledge: [
      { id: 'c-acc', name: 'Accuracy', q: 'Is everything in the article still true?', rubrics: [
        R('r-policy', 'Facts match current policy', 'Nothing in the article is out of date.', 30, ['Links to the current policy'], ['States a retired process']),
        R('r-steps', 'Steps work', 'Following the steps solves the issue.', 20, ['Each step has an expected result'], ['Missing a required step'])] },
      { id: 'c-cla', name: 'Clarity', q: 'Can an employee follow it alone?', rubrics: [
        R('r-follow', 'Easy to follow', 'An employee can use it without help.', 25, ['Short steps with screenshots'], ['Written for IT staff only'])] },
      { id: 'c-fre', name: 'Freshness', q: 'Has someone checked it recently?', rubrics: [
        R('r-review', 'Recently reviewed', 'An owner checked it in the last 6 months.', 25, ['Owner and review date shown'], ['No owner'])] },
    ],
  },
  scope: { mode: 'all', handling: Object.keys(HANDLING) as HandlingId[], statuses: ['Resolved', 'Closed'], period: '1w', from: '', to: '', pct: 100, cap: 500, filters: [{ id: 'f1', field: 'urgency', op: 'is', value: ['High'] }] },
}
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
export const initialState = (): QaState => ({ v: 2, draft: clone(DEFAULT), saved: clone(DEFAULT), used: 0, wk: 1 })

const okCfg = (c: QaConfig | undefined) => !!c && typeof c.pass === 'number' && !!c.scope && Array.isArray(c.scope.filters) && Array.isArray(c.scope.handling) && Array.isArray(c.scope.statuses) && c.scope.filters.every((f) => f.field in FIELDS)
  && AREAS.every((a) => Array.isArray(c.areas?.[a.id]) && c.areas[a.id].every((k) => Array.isArray(k.rubrics) && k.rubrics.every((r) => Array.isArray(r.meet) && Array.isArray(r.fail))))
/** A saved scope from before: status is always Resolved and Closed, the removed "Assist human" type and 3 month period are mapped to what is left. */
function fixScope(c: QaConfig) {
  const sc = c.scope as Scope & { period: string }
  sc.statuses = [...STATUSES]
  sc.handling = [...new Set(sc.handling.flatMap((h) => ((h as string) === 'assist' ? ['human-handled'] : [h])))].filter((h) => h in HANDLING) as HandlingId[]
  // Every 6 months and Custom dates are gone: a scope saved with either runs weekly now.
  if (!(sc.period in PERIODS)) sc.period = '1w'
  if (sc.run !== 'paused') sc.run = 'running'
  // A filter used to hold one value; it holds a list now.
  sc.filters.forEach((f) => { const v = f.value as unknown; f.value = Array.isArray(v) ? (v as string[]) : v ? [String(v)] : [] })
}
export function isQaState(x: unknown): x is QaState {
  const s = x as QaState
  return !!s && s.v === 2 && okCfg(s.draft) && okCfg(s.saved) && typeof s.used === 'number'
}
/** The stored rubric. A version 1 one (pass mark out of 100) is moved to out of 5, keeping its rubrics and scope.
 *  Anything else, from an older build or edited by hand, gives null so the page uses the defaults. */
export function readQa(x: unknown): QaState | null {
  if (isQaState(x)) {
    fixScope(x.draft); fixScope(x.saved)
    // weekly is the default run: a state saved before that starts on weekly once
    if (!x.wk) { x.draft.scope.period = '1w'; x.saved.scope.period = '1w'; x.wk = 1 }
    return x
  }
  const o = x as { v?: number; draft?: QaConfig & { scale?: number }; saved?: QaConfig & { scale?: number }; used?: number } | null
  if (!o || o.v !== 1 || typeof o.used !== 'number') return null
  const up = (c: (QaConfig & { scale?: number }) | undefined): QaConfig | null => {
    if (!okCfg(c)) return null
    const p = c!.pass > 5 ? c!.pass / 20 : c!.pass
    return { pass: PASSES.includes(p) ? p : DEFAULT.pass, areas: c!.areas, scope: c!.scope }
  }
  const draft = up(o.draft), saved = up(o.saved)
  if (draft && saved) { draft.scope.period = '1w'; saved.scope.period = '1w' }
  return draft && saved ? { ...(o as unknown as QaState), v: 2, draft, saved, wk: 1 } : null
}

/* ---------- weights ---------- */
export const catWeight = (c: QCategory) => c.rubrics.reduce((a, r) => a + (r.weight || 0), 0)
export const areaWeight = (cs: QCategory[]) => cs.reduce((a, c) => a + catWeight(c), 0)
export const rubricCount = (cs: QCategory[]) => cs.reduce((a, c) => a + c.rubrics.length, 0)
export const clampWeight = (v: unknown) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0 }
/** Scales every rubric so the area adds up to exactly 100, keeping their proportions (largest remainder).
 *  When every weight is 0 the 100 is shared evenly. */
export function balance(cs: QCategory[]) {
  const all = cs.flatMap((c) => c.rubrics)
  if (!all.length) return
  const total = areaWeight(cs)
  const raw = all.map((r) => (total ? (r.weight / total) * 100 : 100 / all.length))
  const floor = raw.map(Math.floor)
  let left = 100 - floor.reduce((a, b) => a + b, 0)
  raw.map((v, i) => ({ i, f: v - floor[i] })).sort((a, b) => b.f - a.f).forEach(({ i }) => { if (left > 0) { floor[i]++; left-- } })
  all.forEach((r, i) => { r.weight = floor[i] })
}

/* ---------- checks before saving ---------- */
export interface Issue { area?: Area; scope?: true; msg: string }
export function issues(c: QaConfig): Issue[] {
  const out: Issue[] = []
  AREAS.forEach((a) => {
    const cs = c.areas[a.id]
    if (!rubricCount(cs)) return
    const w = areaWeight(cs)
    if (w !== 100) out.push({ area: a.id, msg: `${a.n} weights add up to ${w}%. Make them 100% to save.` })
    cs.forEach((k) => k.rubrics.forEach((r) => { if (!r.meet.length && !r.fail.length) out.push({ area: a.id, msg: `"${r.name}" needs at least one line under Looks good when or Falls short when.` }) }))
  })
  if (!c.scope.handling.length) out.push({ scope: true, msg: 'Pick at least one handling type in the data scope.' })
  const per = estimate(c.scope)
  if (c.scope.mode === 'custom' && per === 0) out.push({ scope: true, msg: 'No tickets match the data scope filters. Change the filters to save.' })
  // Fewer than MIN_TICKETS can still be saved: the page asks for a confirmation first, it does not block.
  if (c.scope.mode === 'custom' && c.scope.filters.some((f) => !f.value.length)) out.push({ scope: true, msg: 'Pick at least one value for every filter in the data scope.' })
  return out
}

/* ---------- data scope ---------- */
/** Another "is" filter on the same field with no value in common with this one: together they can match no ticket. */
const disjoint = (s: Scope, f: QFilter) => f.op === 'is' && s.filters.some((g) => g !== f && g.field === f.field && g.op === 'is' && !g.value.some((v) => f.value.includes(v)))
/** Tickets scored per period: matching tickets, sampled, capped. Each different filter narrows the set (example rates). */
export function estimate(s: Scope) {
  let vol: number = PERIODS[s.period].vol
  const buckets = new Set<string>(s.handling.flatMap((h) => HANDLING[h].buckets))
  vol *= [...buckets].reduce((a, b) => a + BUCKET_SHARE[b], 0)
  vol *= s.statuses.reduce((a, x) => a + STATUS_SHARE[x], 0)
  if (s.mode === 'custom' && s.join === 'or') {
    // a ticket counts if any row matches: 1 minus the share that misses every row
    const share = (f: QFilter) => { const n = FIELDS[f.field].v.length, k = f.value.length; return f.op === 'is' ? Math.min(1, (1.6 * k) / n) : Math.max(0, 1 - k / n) }
    vol *= 1 - s.filters.reduce((a, f) => a * (1 - share(f)), 1)
  } else if (s.mode === 'custom') {
    const fields = new Set<string>()
    s.filters.forEach((f) => {
      const n = FIELDS[f.field].v.length, k = f.value.length
      // a second "is" filter on the same field that shares no value with this one matches nothing
      if (disjoint(s, f)) vol = 0
      vol *= f.op === 'is' ? (fields.has(f.field) ? 1 : Math.min(1, (1.6 * k) / n)) : Math.max(0, 1 - k / n)
      fields.add(f.field)
    })
  }
  return Math.min(Math.round((vol * s.pct) / 100), s.cap)
}
/** The ticket balance covers one plan year; what is left on the end date does not carry over (example dates). */
export const PLAN = { from: new Date(2026, 3, 1), to: new Date(2027, 2, 31) }
/** The scheduled runs after today, up to the plan end: daily every day, weekly on Sundays, monthly on the 1st. */
export function runDates(period: PeriodId, now = new Date(), end = PLAN.to) {
  const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out: Date[] = []
  const add = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
  if (period === '1d' || period === '1w') {
    for (let d = period === '1d' ? add(d0, 1) : add(d0, 7 - d0.getDay()); d <= end; d = add(d, period === '1d' ? 1 : 7)) out.push(d)
    return out
  }
  for (let i = 1; ; i++) {
    const d = new Date(d0.getFullYear(), d0.getMonth() + i, 1)
    if (d > end) return out
    out.push(d)
  }
}
/** How far the balance goes at this many tickets per run: runs until the plan ends, what they use, what is left on the end
 *  date, and the last run the balance can pay for when it runs out early. */
export function runway(period: PeriodId, per: number, left: number, now = new Date()) {
  const ds = runDates(period, now), can = per > 0 ? Math.floor(Math.max(0, left) / per) : ds.length
  const runs = Math.min(ds.length, can), use = runs * per
  return { per, runs, planned: ds.length, use, rest: left - use, short: can < ds.length, lastRun: runs ? ds[runs - 1] : null, missed: ds.length - runs, outOn: can < ds.length ? ds[can] : null }
}
export type Runway = ReturnType<typeof runway>

export const conflicts = (s: Scope) => s.mode === 'custom' && s.join !== 'or' && s.filters.some((f) => disjoint(s, f))

/* ---------- previewing a sample ---------- */
export interface Sample { id: string; title: string; body: string; by: string }
export const SAMPLES: Record<Area, Sample[]> = {
  tickets: [
    { id: 'INC-89241', title: 'Okta SAML Single Sign-On failing for 40 EMEA users after certificate update', by: 'AI Agent', body: 'We just updated our IdP signing certificate in Okta, and now our London and Berlin offices (around 40 users) get "SAML StatusCode: Responder" when signing in.' },
    { id: 'INC-89198', title: 'Laptop will not connect to VPN from home', by: 'AI Agent', body: 'Since this morning the VPN client says "authentication failed". I have restarted twice and it still does not work.' },
    { id: 'INC-89155', title: 'Outlook crashes when opening a shared calendar', by: 'Human agent', body: 'Every time I open the team calendar Outlook freezes and closes. It started after the update on Monday.' },
    { id: 'REQ-41022', title: 'Access to the Finance shared drive', by: 'AI Agent', body: 'I moved to the FP&A team and need access to the Finance shared drive for the month-end close.' },
    { id: 'INC-89102', title: 'Printer on floor 3 shows offline', by: 'Human agent', body: 'The printer near the kitchen on floor 3 shows offline for everyone. Nothing prints.' },
  ],
  knowledge: [
    { id: 'KB-1204', title: 'Reset your VPN profile on macOS', by: 'Knowledge Curator', body: 'Steps to remove and re-add the VPN profile when the client reports "authentication failed".' },
    { id: 'KB-1180', title: 'Request access to a shared drive', by: 'Human author', body: 'How to ask for access to a team drive, and who approves it.' },
    { id: 'KB-1092', title: 'Set up a new laptop on day one', by: 'Knowledge Curator', body: 'Sign in, enrol the device, install the standard apps and connect to Wi-Fi.' },
  ],
}
const hash = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 1000) / 1000 }

export interface RubricResult { r: QRubric; score: number; meet: { t: string; ok: boolean }[]; fail: { t: string; hit: boolean }[] }
export interface CatResult { c: QCategory; score: number | null; rs: RubricResult[] }
export interface Result { score: number | null; pass: boolean; cats: CatResult[]; why: string }
/** How a sample would score with this rubric, out of 5 (example: lines found come from a stable hash).
 *  A rubric scores 1 plus 4 times the share of "Looks good" lines found; a "Falls short" line found caps it at 2. */
export function scoreSample(cs: QCategory[], sample: string, passMark: number): Result {
  const rub = (r: QRubric): RubricResult => {
    const meet = r.meet.map((t, i) => ({ t, ok: hash(sample + r.name + t + i) > 0.22 }))
    const fail = r.fail.map((t, i) => ({ t, hit: hash(sample + t + r.name + i) < 0.14 }))
    let s = meet.length ? 1 + Math.round((4 * meet.filter((m) => m.ok).length) / meet.length) : 5
    if (fail.some((f) => f.hit)) s = Math.min(s, FLAG_CAP)
    return { r, score: s, meet, fail }
  }
  const avg = (xs: RubricResult[]) => { const w = xs.reduce((a, x) => a + x.r.weight, 0); return xs.length ? Math.round(10 * (w ? xs.reduce((a, x) => a + x.score * x.r.weight, 0) / w : xs.reduce((a, x) => a + x.score, 0) / xs.length)) / 10 : null }
  const cats = cs.map((c) => { const rs = c.rubrics.map(rub); return { c, rs, score: avg(rs) } })
  const all = cats.flatMap((c) => c.rs), counted = all.filter((x) => x.r.weight > 0)
  // weights that do not add up to 100 are scaled, so the preview still reads out of 5
  const score = counted.length ? avg(counted) : null
  const low = [...counted].sort((a, b) => a.score - b.score)[0], high = [...counted].sort((a, b) => b.score - a.score)[0]
  const hit = low?.fail.find((f) => f.hit), miss = low?.meet.find((m) => !m.ok)
  const why = !low ? '' : low.score === 5 ? 'Every rubric looked good on every line, and nothing fell short.'
    : `Strongest: ${high.r.name}. Lowest: ${low.r.name}, ${hit ? `fell short: "${hit.t}"` : miss ? `not found: "${miss.t}"` : 'partly there'}.`
  return { score, pass: score != null && score >= passMark, cats, why }
}
export const fmtScore = (s: number | null) => (s == null ? '–' : s.toFixed(1))

/* ---------- when the next run happens ---------- */
/** A scheduled run's cadence in words, and its next date. Weekly runs go on Sunday, monthly on the 1st, both at midnight. */
export function runPlan(s: Scope, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const at = (y: number, m: number, day: number) => new Date(y, m, day)
  const run = s.run ?? 'running'
  if (s.period === '1d') return { every: 'Daily', when: 'every day', next: at(d.getFullYear(), d.getMonth(), d.getDate() + 1), run }
  if (s.period === '1w') return { every: 'Weekly', when: 'every Sunday', next: at(d.getFullYear(), d.getMonth(), d.getDate() + (7 - d.getDay())), run }
  // monthly runs on the 1st, at midnight
  return { every: 'Monthly', when: 'on the 1st of every month', next: at(d.getFullYear(), d.getMonth() + 1, 1), run }
}
const LEN: Record<PeriodId, number> = { '1d': 1, '1w': 2, '1m': 3 }
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Where the period that holds `d` began: today, the Sunday before, or the 1st. */
const periodStart = (p: PeriodId, d: Date) => p === '1d' ? d : p === '1w' ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()) : new Date(d.getFullYear(), d.getMonth(), 1)
/**
 * Tickets that no run would score if the frequency changed to `to` right now.
 * The old schedule would have scored the whole current period at its next run; the new one scores only
 * the last period before its own next run. Only a shorter frequency leaves a gap. Returns null when there is none.
 */
export function freqGap(from: PeriodId, to: PeriodId, now = new Date()) {
  if (LEN[to] >= LEN[from]) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const first = new Date(runPlan({ period: to } as Scope, today).next); first.setDate(first.getDate() - (to === '1d' ? 1 : 7))
  const start = periodStart(from, today), end = new Date(first.getFullYear(), first.getMonth(), first.getDate() - 1)
  if (start > end) return null
  return { from: start, to: end, days: Math.round((end.getTime() - start.getTime()) / 864e5) + 1, nextCycle: runPlan({ period: from } as Scope, today).next, nextCycleIso: iso(runPlan({ period: from } as Scope, today).next) }
}
export const fmtDay = (d: Date) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
export const fmtRange = (a: Date, b: Date) => (a.getTime() === b.getTime() ? fmtDay(a) : `${fmtDay(a)} to ${fmtDay(b)}`)
export const fmtRunDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })
/** Every run starts at midnight: Sunday for weekly runs, the 1st for monthly ones (the midnight that closes the last day of the month). */
export const RUN_TIME = '12:00 AM'

/* ---------- version log of the data scope ---------- */
/** One line of a change: what moved, from what, to what. */
export interface LogChange { what: string; from: string; to: string }
/** One entry in the version log: who changed the data scope, when, what moved, and the run period it set. Read only. */
export interface ScopeLog { id: string; at: string; by: string; role: string; title: string; changes: LogChange[]; period: PeriodId; note?: string }

const handlingText = (h: HandlingId[]) => (h.length ? h.map((x) => HANDLING[x].n).join(', ') : 'None')
const filterText = (s: Scope) => (s.mode === 'all' ? 'All tickets' : s.filters.map((f) => `${FIELDS[f.field].n} ${f.op} ${f.value.join(', ') || 'nothing'}`).join(s.join === 'or' ? ' or ' : ' and ') || 'None')

/** What differs between two scopes, in the words the page uses. The run switch is not a setting, so it is left out. */
export function scopeChanges(a: Scope, b: Scope): LogChange[] {
  const out: LogChange[] = []
  if (handlingText(a.handling) !== handlingText(b.handling)) out.push({ what: 'Handled by', from: handlingText(a.handling), to: handlingText(b.handling) })
  if (filterText(a) !== filterText(b)) out.push({ what: 'Which tickets', from: filterText(a), to: filterText(b) })
  if (a.period !== b.period) out.push({ what: 'Frequency', from: PERIODS[a.period].n, to: PERIODS[b.period].n })
  if (a.pct !== b.pct) out.push({ what: 'Sample size', from: `${a.pct}%`, to: `${b.pct}%` })
  if (a.cap !== b.cap) out.push({ what: 'Max tickets per run', from: a.cap.toLocaleString(), to: b.cap.toLocaleString() })
  return out
}

const daysAgo = (n: number, h: number, m: number) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, m, 0, 0); return d.toISOString() }
/** Example history shown until the first real save. Newest first. */
export const SEED_LOG: ScopeLog[] = [
  { id: 'l4', at: daysAgo(6, 15, 42), by: 'Sam Ortiz', role: 'Director, IT Services', title: 'Human Only tickets added to scoring', period: '1w',
    changes: [{ what: 'Handled by', from: 'Autonomous, Human Handled', to: 'Autonomous, Human Handled, Human Only' }], note: 'Applies from the next run.' },
  { id: 'l3', at: daysAgo(19, 11, 5), by: 'Maya Chen', role: 'Functional manager, IT Support', title: 'Wider sample, human-worked tickets included', period: '1w',
    changes: [{ what: 'Handled by', from: 'Autonomous', to: 'Autonomous, Human Handled' }, { what: 'Sample size', from: '25%', to: '100%' }] },
  { id: 'l2', at: daysAgo(41, 9, 30), by: 'Sam Ortiz', role: 'Director, IT Services', title: 'Moved to weekly runs', period: '1w',
    changes: [{ what: 'Frequency', from: 'Every month', to: 'Every week' }, { what: 'Max tickets per run', from: '250', to: '500' }], note: 'The new frequency started with the next cycle, so no tickets were skipped.' },
  { id: 'l1', at: daysAgo(62, 14, 10), by: 'Ravi Menon', role: 'Worker builder / admin', title: 'Data scope set up', period: '1m',
    changes: [{ what: 'Handled by', from: 'Not set', to: 'Autonomous' }, { what: 'Frequency', from: 'Not set', to: 'Every month' }, { what: 'Sample size', from: 'Not set', to: '25%' }, { what: 'Max tickets per run', from: 'Not set', to: '250' }] },
]
