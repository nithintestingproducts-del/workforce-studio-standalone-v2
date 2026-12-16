// The rubric: standards under five questions, each made of checks. Pure functions on a plain object so the
// builder can draft, preview and publish. Scores are the share of tickets that met a standard (example data).
import { HOWTXT, LINES, QUESTIONS, TEMPLATES, type How, type QId, type Spec, type TplId } from './data'
import { JOBS, RAW } from './raw'

export interface Check {
  id: string; job: string; q: QId; kind: 'auto' | 'review' | 'gate'; p0: boolean; name: string; passes: string
  base: number | string | null; on: boolean; line: string; custom?: boolean; types?: string[]
  how?: How; detail?: Partial<Pick<Spec, 'field' | 'ai' | 'record' | 'survey'>>; cond?: { f: string; v: string }; newProcess?: boolean
}
export interface Line { id: string; n: string; p: string; q: QId; types: string[]; tpl: TplId[]; rule: boolean; on: boolean; custom: boolean; aiOnly?: boolean }
export interface Group { mode: 'team' | 'better' | 'bar' | 'watch' | 'rule'; bar: number | null }
export interface Step { id: string; name: string; who: string; types: string[]; desc: string; custom: boolean }
export interface Version { v: number; date: string; by: string; changes: string[] }
export interface Rubric {
  types: string[]; tpl: TplId; plus: number; seq: number
  steps: Step[]; checks: Check[]; lines: Line[]; groups: Record<string, Group>
  version: number; history: Version[]; changes: string[]
  /** Level picked for one worker, when it differs from `tpl`. Workers you have looked over. Both optional for saved drafts. */
  wtpl?: Record<string, TplId>; reviewed?: string[]; setupDone?: boolean
  /** The live snapshot. Results use this until the draft is published. */
  published: Omit<Rubric, 'history' | 'changes' | 'published' | 'version'> | null
}
export const TODAY_LABEL = '26 Oct 2026'

// ---------- helpers ----------
export const hash = (s: string) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 10000) / 10000 }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const plural = (n: number, s: string, p?: string) => `${n} ${n === 1 ? s : p ?? s + 's'}`
const GATE_IDS = RAW.filter((r) => r[3] === 'gate').map((r) => r[0])
const LINE_OF: Record<string, string> = {}
LINES.forEach((l) => (l.rule ? GATE_IDS : l.ids).forEach((id) => { LINE_OF[id] = l.id }))

export const lineOf = (r: Rubric, id: string) => r.lines.find((l) => l.id === id)
export const stepOf = (r: Rubric, id: string) => r.steps.find((s) => s.id === id)
export const ctypes = (r: Rubric, c: Check) => (c.types ?? stepOf(r, c.job)?.types ?? []).filter((t) => r.types.includes(t))
export const groupIds = (r: Rubric) => r.lines.filter((l) => l.types.some((t) => r.types.includes(t))).map((l) => l.id)
export const isRule = (r: Rubric, g: string) => !!lineOf(r, g)?.rule
export const checksIn = (r: Rubric, g: string, onlyOn = true) => r.checks.filter((c) => c.line === g && (!onlyOn || c.on) && ctypes(r, c).length)
export const activeLines = (r: Rubric) => groupIds(r).filter((g) => !!lineOf(r, g)?.on)
export const activeCount = (r: Rubric) => activeLines(r).reduce((a, g) => a + checksIn(r, g).length, 0)
export const byQuestion = (r: Rubric) => QUESTIONS.map((q) => ({ q, ids: groupIds(r).filter((g) => lineOf(r, g)!.q === q.id) }))

// ---------- scores ----------
const teamOf = (c: Check): number | null => typeof c.base === 'number' ? c.base : c.custom && !c.newProcess && c.kind !== 'gate' ? Math.round(72 + hash(c.id + 't') * 22) : null
const comparable = (c: Check) => c.kind !== 'gate' && typeof teamOf(c) === 'number'
/** The weakest check sets the ceiling, and every extra check adds a little more risk, so a score only goes down as checks are added. */
export function rollup(rs: number[]): number | null {
  if (!rs.length) return null
  const miss = rs.map((v) => 100 - v), worst = Math.max(...miss), sum = miss.reduce((a, b) => a + b, 0)
  return Math.round(clamp(100 - (0.4 * worst + 0.055 * sum), 35, 99.5))
}
export function gTeam(r: Rubric, g: string): number | null {
  if (isRule(r, g)) return checksIn(r, g).length ? 99.2 : null
  if (lineOf(r, g)?.aiOnly) return null
  return rollup(checksIn(r, g).map(teamOf).filter((v): v is number => v != null))
}
export function gTarget(r: Rubric, g: string): number | null {
  const m = r.groups[g] ?? { mode: 'watch', bar: null }, t = gTeam(r, g)
  if (isRule(r, g)) return null
  if (m.mode === 'team') return t
  if (m.mode === 'better') return t == null ? null : Math.min(99, t + 3)
  if (m.mode === 'bar') return m.bar
  return null
}
export function qRoll(r: Rubric, qid: QId): number | null {
  const ls = groupIds(r).filter((g) => lineOf(r, g)!.on && lineOf(r, g)!.q === qid)
  if (ls.some((g) => isRule(r, g))) return ls.flatMap((g) => checksIn(r, g)).length ? 99.2 : null
  return rollup(ls.flatMap((g) => checksIn(r, g)).filter(comparable).map((c) => teamOf(c) as number))
}
export function headline(r: Rubric): number | null {
  const vals = QUESTIONS.map((q) => qRoll(r, q.id)).filter((v): v is number => v != null)
  return vals.length ? Math.round(clamp(100 * vals.reduce((a, v) => a * Math.pow(v / 100, 0.45), 1), 20, 99)) : null
}
export const barOf = (t: number | null, plus: number) => (t == null ? null : Math.min(99, Math.round(t + plus)))
export function barHeadline(r: Rubric, plus: number): number | null {
  const vals = QUESTIONS.map((q) => { const t = qRoll(r, q.id); return t == null ? null : q.rule ? 100 : barOf(t, plus) }).filter((v): v is number => v != null)
  return vals.length ? Math.round(clamp(100 * vals.reduce((a, v) => a * Math.pow(v / 100, 0.45), 1), 20, 99)) : null
}
export const plusWords = (p: number) => (p === 0 ? 'level with your team' : `${Math.abs(p)} ${Math.abs(p) === 1 ? 'point' : 'points'} ${p > 0 ? 'above' : 'below'} your team`)
export function targetLabel(r: Rubric, g: string): string {
  if (isRule(r, g)) return 'Must always be met'
  const m = r.groups[g], t = gTarget(r, g)
  if (!m || m.mode === 'watch' || t == null) return 'Watching, no target yet'
  return `At least ${t}%${m.mode === 'team' ? ' (your team)' : m.mode === 'better' ? ' (team + 3)' : ''}`
}
export { HOWTXT }

// ---------- changing the rubric (all mutate a copy the caller made) ----------
export function setDefTarget(r: Rubric, g: string, def: 'team' | 'better' | 'watch') {
  if (isRule(r, g)) { r.groups[g] = { mode: 'rule', bar: null }; return }
  const t = gTeam(r, g)
  r.groups[g] = t == null || def === 'watch' ? { mode: 'watch', bar: null } : { mode: def === 'better' ? 'better' : 'team', bar: null }
}
export function applyTemplate(r: Rubric, tpl: TplId, def: 'team' | 'better' | 'watch' = 'team') {
  r.tpl = tpl
  r.checks.forEach((c) => { if (!c.custom) c.on = tpl === 'strict' ? true : c.p0 })
  r.lines.forEach((l) => { if (!l.custom) l.on = l.rule || l.tpl.includes(tpl) })
  groupIds(r).forEach((g) => setDefTarget(r, g, tpl === 'strict' ? 'better' : def))
}
/** Sets every standard's bar from one choice: your team plus N points. Rules stay at 100%; standards with no team history stay on watch. */
export function applyBar(r: Rubric, plus: number) {
  r.plus = plus
  groupIds(r).forEach((g) => {
    if (isRule(r, g)) { r.groups[g] = { mode: 'rule', bar: null }; return }
    const t = gTeam(r, g)
    if (t == null) r.groups[g] = { mode: 'watch', bar: null }
    else if (plus === 0) r.groups[g] = { mode: 'team', bar: null }
    else if (plus === 3) r.groups[g] = { mode: 'better', bar: null }
    else r.groups[g] = { mode: 'bar', bar: Math.min(99, Math.round(t + plus)) }
  })
}

export const snapshot = (r: Rubric): NonNullable<Rubric['published']> => {
  const { history: _h, changes: _c, published: _p, version: _v, ...rest } = r
  return JSON.parse(JSON.stringify(rest))
}

export function freshRubric(types: string[] = ['incident', 'request', 'knowledge']): Rubric {
  const r: Rubric = {
    types, tpl: 'std', plus: 3, seq: 1, steps: JOBS.map((j) => ({ id: j.id, name: j.name, who: j.who, types: j.types.slice(), desc: j.d, custom: false })),
    checks: RAW.map(([id, job, q, kind, p0, name, passes, , base]) => ({ id, job, q: q as QId, kind: kind as Check['kind'], p0: !!p0, name, passes, base, on: !!p0, line: LINE_OF[id] ?? 's2' })),
    lines: LINES.map((l) => ({ id: l.id, n: l.n, p: l.p, q: l.q, types: l.types.slice(), tpl: l.tpl.slice(), rule: !!l.rule, on: l.tpl.includes('std') || !!l.rule, custom: false, aiOnly: l.aiOnly })),
    groups: {}, version: 1, history: [{ v: 1, date: TODAY_LABEL, by: 'You', changes: ['Set up Performance with Standard checking'] }], changes: [], published: null,
  }
  applyTemplate(r, 'std', 'team'); applyBar(r, 3)
  r.published = snapshot(r)
  return r
}

export const levelName = (t: TplId) => TEMPLATES.find((x) => x.id === t)!.n
/** The plain-language reason the numbers moved when the level changes. */
export function levelNote(prev: Rubric | null, r: Rubric): string {
  const name = levelName(r.tpl), t = headline(r), b = barHeadline(r, r.plus), n = activeCount(r)
  if (prev && prev.tpl !== r.tpl) {
    const was = activeLines(prev), now = activeLines(r), pn = activeCount(prev), pt = headline(prev)
    const add = now.filter((g) => !was.includes(g)).map((g) => lineOf(r, g)!.n), drop = was.filter((g) => !now.includes(g)).map((g) => lineOf(prev, g)!.n)
    const list = (a: string[]) => (a.length > 3 ? [...a.slice(0, 3), `${a.length - 3} more`] : a).map((x) => (/^\d+ more$/.test(x) ? x : `“${x}”`)).join(', ')
    const parts: string[] = []
    if (add.length) parts.push(`adds ${plural(add.length, 'standard')} (${list(add)})`)
    if (drop.length) parts.push(`drops ${plural(drop.length, 'standard')} (${list(drop)})`)
    if (!parts.length) parts.push(`${n >= pn ? 'adds' : 'drops'} ${plural(Math.abs(n - pn), 'optional check')}`)
    const move = t! < pt! ? `drops from ${pt}% to ${t}%` : t! > pt! ? `rises from ${pt}% to ${t}%` : `stays at ${t}%`
    return `${name} ${parts.join(' and ')}, so a ticket now has to pass ${n} checks instead of ${pn}. ${n > pn ? 'More checks means more chances to miss one' : 'Fewer checks means fewer chances to miss one'}, so your people's score ${move}. Your Digit Workers are checked exactly the same way, so your bar moves with it (now ${b}%) and the comparison stays fair.`
  }
  return `With ${name}, a ticket counts when it passes all ${n} checks that apply to it. Your people manage that on ${t}% of tickets today. With your bar (${plusWords(r.plus)}), Digit Workers should reach ${b}%.`
}

// ---------- adding things from plain words ----------
export interface Draft {
  name: string; passes: string; types: string[]; step: string; newStep: { name: string; who: string } | null
  how: How; field: NonNullable<Spec['field']>; ai: { q: string }; survey: { q: string; min: number }; record: { r: string; cond: string }
  cond: { f: string; v: string }; rule: boolean; group: string; guess: boolean
}
export function makeDraft(r: Rubric, spec: Spec, preset: { line?: string; q?: QId; job?: string } = {}): Draft {
  const measured = r.types.filter((t) => t !== 'knowledge')
  let types = (spec.types ?? measured).filter((t) => r.types.includes(t))
  if (!types.length) types = measured.length ? measured : r.types.slice()
  const named = spec.step ? r.steps.find((s) => s.name === spec.step) : undefined
  const exNew = spec.newStep ? r.steps.find((s) => s.name === spec.newStep!.name) : undefined
  const def = r.steps.find((s) => s.name === (types.includes('request') && !types.includes('incident') ? 'Fulfil' : 'Resolve')) ?? r.steps[0]
  const step = (preset.job && stepOf(r, preset.job) ? preset.job : null) ?? (named ?? exNew)?.id ?? (spec.newStep ? '' : def.id)
  let group = spec.group ?? 's2'
  if (preset.line && lineOf(r, preset.line) && (!lineOf(r, preset.line)!.rule || spec.rule)) group = preset.line
  if (spec.rule) group = 's8'
  if (!lineOf(r, group)) group = activeLines(r).find((g) => !isRule(r, g)) ?? 's2'
  return {
    name: spec.name, passes: spec.passes, types, step, newStep: spec.newStep && !exNew ? { ...spec.newStep } : null, how: spec.how,
    field: { f: 'Asset tag', op: 'is filled in', v: '', when: 'before the ticket closes', ...spec.field }, ai: { q: '', ...spec.ai }, survey: { q: '', min: 4, ...spec.survey },
    record: { r: 'An approval or verification', cond: '', ...spec.record }, cond: spec.cond ? { ...spec.cond } : { f: 'Any ticket', v: '' }, rule: !!spec.rule, group, guess: !!spec.guess,
  }
}
export const draftMet = (d: Draft) => Math.round(72 + hash(d.name + 'p') * 22)
export const draftBreaches = (d: Draft) => Math.round(hash(d.name + 'r') * 3)
export function draftHow(d: Draft) {
  if (d.how === 'field') return `Ticket field: ${d.field.f} ${d.field.op}${d.field.v ? ' ' + d.field.v : ''}, ${d.field.when}`
  if (d.how === 'ai') return `AI review: “${d.ai.q || '…'}”`
  if (d.how === 'survey') return `Asks the employee: “${d.survey.q || '…'}” (passes at ${d.survey.min}+ of 5)`
  return `${d.record.r}${d.record.cond ? ': ' + d.record.cond : ''}`
}
export function draftProblems(d: Draft): string[] {
  const p: string[] = []
  if (!d.name.trim()) p.push('Give the check a name.')
  if (!d.passes.trim()) p.push('Say in a sentence when it passes.')
  if (!d.types.length) p.push('Pick at least one ticket type.')
  if (!d.step && !(d.newStep && d.newStep.name.trim() && d.newStep.who.trim())) p.push('Pick the step, or name the new one and say who does it.')
  if (d.how === 'ai' && !d.ai.q.trim()) p.push('Write the question for the AI reviewer.')
  if (d.how === 'survey' && !d.survey.q.trim()) p.push('Write the question to ask the employee.')
  if (d.how === 'field' && (d.field.op === 'equals' || d.field.op === 'is within (minutes)') && !String(d.field.v).trim()) p.push('Add the value the field is compared with.')
  return p
}
/** Adds a check from a draft. With `asStandard` it also creates a new standard for it under the chosen question. Returns a log line. */
export function commitDraft(r: Rubric, d: Draft, opts: { asStandard?: { q: QId } } = {}): { line: string; message: string } {
  let stepId = d.step
  if (d.newStep) {
    stepId = 'S' + r.seq++
    r.steps.push({ id: stepId, name: d.newStep.name.trim(), who: d.newStep.who.trim(), types: d.types.slice(), desc: `Added with your check “${d.name.trim()}”`, custom: true })
    r.changes.push(`Added your step “${d.newStep.name.trim()}” (${d.newStep.who.trim()})`)
  }
  let g = d.rule ? 's8' : d.group
  if (opts.asStandard) {
    g = 'X' + r.seq++
    r.lines.push({ id: g, n: d.name.trim(), p: d.passes.trim(), q: d.rule ? 'Trust' : opts.asStandard.q, types: d.types.slice(), tpl: [], rule: false, on: true, custom: true })
  }
  const line = lineOf(r, g)!
  r.checks.push({
    id: 'C' + r.seq++, custom: true, on: true, p0: true, name: d.name.trim(), passes: d.passes.trim(), job: stepId, types: d.types.slice(), cond: { ...d.cond }, how: d.how,
    detail: { field: d.field, ai: d.ai, survey: d.survey, record: d.record }, kind: d.rule ? 'gate' : d.how === 'ai' ? 'review' : 'auto', q: line.q, line: g,
    base: d.rule || d.newStep ? null : draftMet(d), newProcess: !!d.newStep,
  })
  line.on = true
  if (!r.groups[g]) setDefTarget(r, g, 'team')
  const msg = opts.asStandard ? `Added your standard “${line.n}”` : `Added your check “${d.name.trim()}” to “${line.n}”`
  r.changes.push(msg + (d.newStep ? ` (with the new step “${d.newStep.name.trim()}”)` : ''))
  return { line: g, message: opts.asStandard ? `Standard added under “${QUESTIONS.find((q) => q.id === line.q)!.n}”. Publish when you're ready.` : `Check added to “${line.n}”. Publish when you're ready.` }
}

export function howText(c: Check): string {
  if (!c.custom) return c.kind === 'gate' ? 'Rule · checked from ticket records' : c.kind === 'review' ? 'AI review · a sample is checked by a person' : 'Automatic · computed from ticket data'
  const d = c.detail ?? {}
  if (c.how === 'field') return `Ticket field · ${d.field?.f} ${d.field?.op}${d.field?.v ? ' ' + d.field.v : ''}, ${d.field?.when}`
  if (c.how === 'ai') return `AI review · “${d.ai?.q}”`
  if (c.how === 'survey') return `Asks the employee · “${d.survey?.q}” (passes at ${d.survey?.min}+ of 5)`
  return `${d.record?.r}${d.record?.cond ? ' · ' + d.record.cond : ''}`
}
export const condText = (c: Check) => (c.cond && c.cond.f && c.cond.f !== 'Any ticket' ? `${c.cond.f}${c.cond.v ? ' ' + c.cond.v : ''}` : '')
