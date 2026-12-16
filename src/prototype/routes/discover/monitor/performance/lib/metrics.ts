import { MON } from './paths'
import { AGENTS, DAY, GROUPS, START, TODAY, WORKERS, agentName, jobName, workerName } from '../data/registry'
import { ITEMS, RUBRICS, round1 } from '../data/seed'
import type { Filters, Item, PathId, PersonaId, RecordType, RubricVersion, Step } from '../data/types'
import { MANAGER_FUNCTION, SUPERVISOR_GROUPS } from './permissions'
import { load } from './store'

export const bandOf = (s: number) => (s < 3 ? 'Needs attention' : s < 4 ? 'On track' : 'Strong')
export const mean = (a: number[]) => (a.length ? round1(a.reduce((x, y) => x + y, 0) / a.length) : NaN)
export const isDW = (s: Step) => s.actor !== 'human'

// published versions (stored locally) extend the seeded history
export function versionsOf(t: RecordType): RubricVersion[] {
  const seeded = RUBRICS.find((r) => r.recordType === t)!.versions
  return [...seeded, ...load<RubricVersion[]>('published:' + t, [])]
}
export const liveOf = (t: RecordType) => versionsOf(t).slice(-1)[0]

export function inScope(i: Item, p: PersonaId) {
  if (p === 'manager') return true // the service desk manager also reviews the Knowledge Curator (view only)
  if (p === 'supervisor') return SUPERVISOR_GROUPS.includes(i.group)
  return p === 'director'
}
export function workersInScope(p: PersonaId) {
  if (p === 'manager') return WORKERS.filter((w) => w.function === MANAGER_FUNCTION || w.id === 'knowledge-curator')
  if (p === 'supervisor') return WORKERS.filter((w) => w.groups.some((g) => SUPERVISOR_GROUPS.includes(g)))
  return p === 'director' ? WORKERS : []
}

export function rangeOf(f: Filters): { from: number; to: number } {
  const to = TODAY.getTime()
  // A picked range is in real dates; the example data is dated to its own today, so the range is moved onto that timeline, by whole days.
  const shift = Math.round((TODAY.getTime() - Date.now()) / DAY) * DAY
  if (f.range === 'custom' && f.from && f.to) return { from: new Date(f.from).getTime() + shift, to: new Date(f.to).getTime() + DAY + shift }
  const days = f.range === '8w' ? 56 : Number(/^(\d+)d$/.exec(f.range)?.[1] ?? 30)
  return { from: to - days * DAY, to }
}
export const prevRangeOf = (f: Filters) => { const r = rangeOf(f); const len = r.to - r.from; return { from: r.from - len, to: r.from } }
const t = (i: Item) => new Date(i.date).getTime()

export function scoped(p: PersonaId, f: Filters, opts: { range?: 'cur' | 'prev' | 'none' } = {}): Item[] {
  const r = opts.range === 'prev' ? prevRangeOf(f) : opts.range === 'none' ? null : rangeOf(f)
  return ITEMS.filter((i) => inScope(i, p) && (f.ws === 'all' || i.workspaceId === f.ws) && (f.type === 'all' || i.type === f.type) && (!f.topic || i.topic === f.topic || (f.topic === 'Other')) && (!r || (t(i) >= r.from && t(i) < r.to)))
}
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)

export interface WorkerSummary {
  id: string; name: string; status: 'active' | 'paused'; score: number; change: number | null; volume: number; gates: number; lowConf: number
  state: 'On track' | 'Needs attention' | 'Gate breached'; spark: number[]; mix: { autonomous: number; assistive: number }
}
const weekIdx = (i: Item) => Math.min(7, Math.floor((t(i) - START.getTime()) / (7 * DAY)))

export function workerSummaries(p: PersonaId, f: Filters): WorkerSummary[] {
  const cur = scoped(p, f)
  const prev = scoped(p, f, { range: 'prev' })
  const all = scoped(p, f, { range: 'none' })
  return workersInScope(p).map((w) => {
    const pick = (items: Item[]) => items.flatMap((i) => i.steps.filter((s) => s.workerId === w.id).map((s) => ({ s, i })))
    const c = pick(cur)
    if (!c.length && !pick(all).length) return null
    const pv = pick(prev)
    const score = mean(c.map((x) => x.s.score))
    const pscore = mean(pv.map((x) => x.s.score))
    const gates = c.filter((x) => x.i.gate && x.i.steps[x.i.gate.stepIdx] === x.s).length
    const spark = Array.from({ length: 8 }, (_, k) => mean(pick(all).filter((x) => weekIdx(x.i) === k).map((x) => x.s.score)))
    const a = c.filter((x) => x.i.path === 'autonomous').length
    return {
      id: w.id, name: w.name, status: w.status, score, change: isNaN(pscore) || isNaN(score) ? null : round1(score - pscore), volume: new Set(c.map((x) => x.i.id)).size, gates,
      lowConf: new Set(c.filter((x) => x.i.lowConf).map((x) => x.i.id)).size, state: gates ? 'Gate breached' : score < 3 ? 'Needs attention' : 'On track', spark,
      mix: { autonomous: a, assistive: c.length - a },
    } as WorkerSummary
  }).filter(Boolean) as WorkerSummary[]
}

export interface Attention { kind: 'gate' | 'drop' | 'lowconf'; title: string; detail: string; to: string }
export function overview(p: PersonaId, f: Filters) {
  const workers = workerSummaries(p, f)
  const cur = scoped(p, f)
  const dwSteps = (items: Item[]) => items.flatMap((i) => i.steps.filter(isDW))
  const score = mean(dwSteps(cur).map((s) => s.score))
  const pscore = mean(dwSteps(scoped(p, f, { range: 'prev' })).map((s) => s.score))
  const all = scoped(p, f, { range: 'none' })
  const wk = (items: Item[], k: number, humanOnly: boolean) => mean(items.filter((i) => weekIdx(i) === k && (humanOnly ? i.path === 'human' : i.path !== 'human')).flatMap((i) => (humanOnly ? i.steps : i.steps.filter(isDW))).map((s) => s.score))
  const weeks = Array.from({ length: 8 }, (_, k) => new Date(START.getTime() + k * 7 * DAY).toISOString().slice(0, 10))
  const trend = { weeks, dw: weeks.map((_, k) => wk(all, k, false)), baseline: weeks.map((_, k) => wk(all, k, true)), counts: weeks.map((_, k) => all.filter((i) => weekIdx(i) === k && i.path !== 'human').length) }
  const types = (f.type === 'all' ? ['incident', 'request', 'knowledge'] : [f.type]).filter((ty) => all.some((i) => i.type === ty)) as RecordType[]
  const markers = types.flatMap((ty) => versionsOf(ty).slice(1).filter((v) => v.date > weeks[0]).map((v) => {
    const prev = versionsOf(ty).find((x) => x.version === v.version - 1)
    return { date: v.date, label: `${types.length > 1 ? ty[0].toUpperCase() + ty.slice(1) + ': ' : ''}Rubric changed v${prev?.version ?? v.version - 1} → v${v.version}`, note: v.note, author: v.author, week: (new Date(v.date).getTime() - START.getTime()) / (7 * DAY) }
  }))
  // topics, ticket-based Workers only
  const tix = cur.filter((i) => i.type !== 'knowledge' && i.path !== 'human')
  const prevTix = scoped(p, f, { range: 'prev' }).filter((i) => i.type !== 'knowledge' && i.path !== 'human')
  const by = (items: Item[]) => { const m = new Map<string, number[]>(); items.forEach((i) => m.set(i.topic, [...(m.get(i.topic) ?? []), mean(i.steps.filter(isDW).map((s) => s.score))])); return m }
  const tm = by(tix), pm = by(prevTix)
  let topics = [...tm.entries()].map(([name, a]) => ({ name, volume: a.length, score: mean(a), change: pm.has(name) ? round1(mean(a) - mean(pm.get(name)!)) : null }))
  const total = topics.reduce((s, x) => s + x.volume, 0)
  const small = topics.filter((x) => x.volume / total < 0.04)
  if (small.length > 1) {
    const vol = small.reduce((s, x) => s + x.volume, 0)
    topics = [...topics.filter((x) => !small.includes(x)), { name: 'Other', volume: vol, score: round1(small.reduce((s, x) => s + x.score * x.volume, 0) / vol), change: null }]
  }
  // attention strip: gate breaches first, max 3
  const q = (extra: string) => extra
  const attention: Attention[] = []
  all.filter((i) => i.gate).forEach((i) => attention.push({ kind: 'gate', title: `${i.id}: trust gate breached`, detail: `${workerName(i.steps[i.gate!.stepIdx].workerId)} failed “${i.steps[i.gate!.stepIdx].crits.find((c) => !c.passed)?.criterionId ? gateName(i, i.gate!.criterionId) : 'a gate'}”`, to: q(`?ticket=${i.id}`) }))
  workers.filter((w) => w.change !== null && w.change <= -0.2).sort((a, b) => a.change! - b.change!).forEach((w) => attention.push({ kind: 'drop', title: `${w.name} dropped ${Math.abs(w.change!).toFixed(1)}`, detail: `From ${(w.score - w.change!).toFixed(1)} to ${w.score.toFixed(1)} vs the prior period`, to: `${MON}/explore/${w.id === 'knowledge-curator' ? 'knowledge' : 'incident'}/autonomous?pivot=worker&key=${w.id}` }))
  const lc = [...workers].sort((a, b) => b.lowConf - a.lowConf)[0]
  if (lc && lc.lowConf >= 3) attention.push({ kind: 'lowconf', title: `${lc.name}: ${lc.lowConf} low-confidence scores`, detail: 'Review recommended: a sample check will firm these up', to: `${MON}/explore/${lc.id === 'knowledge-curator' ? 'knowledge' : 'incident'}/autonomous?pivot=worker&key=${lc.id}` })
  // plain sentence
  const onTrack = workers.filter((w) => w.state === 'On track').length
  const drop = [...workers].filter((w) => w.change !== null).sort((a, b) => a.change! - b.change!)[0]
  const sinceOf = (w: WorkerSummary) => { const k = w.spark.findIndex((v, i) => i > 0 && !isNaN(v) && !isNaN(w.spark[i - 1]) && v <= w.spark[i - 1] - 0.25); return new Date(START.getTime() + (k > 0 ? k : 0) * 7 * DAY).toLocaleDateString('en', { month: 'short', day: 'numeric' }) }
  const sentence = workers.length
    ? `${onTrack} of ${workers.length} Workers on track${drop && drop.change! <= -0.2 ? `; ${drop.name} dropped ${Math.abs(drop.change!).toFixed(1)} since ${sinceOf(drop)}` : ''}.`
    : 'No Worker activity in this selection.'
  return {
    score, change: isNaN(pscore) || isNaN(score) ? null : round1(score - pscore), workers, attention: attention.slice(0, 3), sentence, trend, markers, topics,
    lowConf: new Set(cur.filter((i) => i.lowConf).map((i) => i.id)).size, evaluated: cur.length, spark: trend.dw,
    mix: { autonomous: cur.filter((i) => i.path === 'autonomous').length, assistive: cur.filter((i) => i.path === 'assistive').length, human: cur.filter((i) => i.path === 'human').length },
  }
}
const gateName = (i: Item, id: string) => versionsOf(i.type).find((v) => v.version === i.rubricVersion)?.criteria.find((c) => c.id === id)?.name ?? id

// ---------- drill-down ----------
export interface Row { key: string; name: string; volume: number; score: number; change: number | null; gates: number; lowConf: number }
const keysOf = (i: Item, pivot: string): { key: string; name: string; score: number }[] => {
  const dw = i.steps.filter(isDW)
  const hum = i.steps.filter((s) => s.actor === 'human')
  switch (pivot) {
    case 'chain': { const ids = [...new Set(i.steps.map((s) => s.workerId!))]; return [{ key: ids.join('>'), name: ids.map(workerName).join(' → '), score: i.overall }] }
    case 'worker': return [...new Set(i.steps.map((s) => s.workerId!))].map((w) => ({ key: w, name: workerName(w), score: mean(i.steps.filter((s) => s.workerId === w).map((s) => s.score)) }))
    case 'handover': return [{ key: i.handoverReason!, name: i.handoverReason!, score: i.overall }]
    case 'dropoff': return [{ key: i.dropoffStage!, name: i.dropoffStage!, score: i.overall }]
    case 'dwjob': return dw.filter((s) => s.score >= 3.5 || i.steps.length).slice(0, 1).map((s) => ({ key: s.jobId, name: jobName(s.jobId), score: s.score }))
    case 'topic': return [{ key: i.topic, name: i.topic, score: mean(hum.map((s) => s.score)) }]
    case 'group': return [{ key: i.group, name: i.group, score: mean(hum.map((s) => s.score)) }]
    case 'agent': return [{ key: i.agentId!, name: agentName(i.agentId), score: mean(hum.map((s) => s.score)) }]
  }
  return []
}
export function rank(p: PersonaId, f: Filters, type: RecordType, path: PathId, pivot: string): Row[] {
  const build = (items: Item[]) => {
    const m = new Map<string, { name: string; scores: number[]; ids: Set<string>; gates: number; low: number }>()
    items.filter((i) => i.type === type && i.path === path).forEach((i) => keysOf(i, pivot).forEach((k) => {
      const e = m.get(k.key) ?? { name: k.name, scores: [], ids: new Set(), gates: 0, low: 0 }
      e.scores.push(k.score); e.ids.add(i.id); if (i.gate && (pivot !== 'worker' || i.steps[i.gate.stepIdx].workerId === k.key)) e.gates++; if (i.lowConf) e.low++
      m.set(k.key, e)
    }))
    return m
  }
  const cur = build(scoped(p, f)), prev = build(scoped(p, f, { range: 'prev' }))
  return [...cur.entries()].map(([key, e]) => {
    const s = mean(e.scores), ps = prev.has(key) ? mean(prev.get(key)!.scores) : NaN
    return { key, name: e.name, volume: e.ids.size, score: s, change: isNaN(ps) ? null : round1(s - ps), gates: e.gates, lowConf: e.low }
  }).sort((a, b) => b.volume - a.volume)
}
export function itemsFor(p: PersonaId, f: Filters, type: RecordType, path: PathId, pivot: string, key: string | null, job: string | null) {
  return scoped(p, f).filter((i) => i.type === type && i.path === path && (!key || keysOf(i, pivot).some((k) => k.key === key)) && (!job || i.steps.some((s) => s.jobId === job)))
}
// jobs inside the selected pivot row (Worker/pivot -> Job level)
export function jobRows(items: Item[], pivot: string, key: string | null): Row[] {
  const m = new Map<string, { s: number[]; ids: Set<string>; g: number }>()
  items.forEach((i) => i.steps.forEach((s, idx) => {
    if (pivot === 'worker' && key && s.workerId !== key) return
    if (pivot === 'agent' && key && s.agentId !== key) return
    const e = m.get(s.jobId) ?? { s: [], ids: new Set(), g: 0 }
    e.s.push(s.score); e.ids.add(i.id); if (i.gate?.stepIdx === idx) e.g++
    m.set(s.jobId, e)
  }))
  return [...m.entries()].map(([id, e]) => ({ key: id, name: jobName(id), volume: e.ids.size, score: mean(e.s), change: null, gates: e.g, lowConf: 0 })).sort((a, b) => b.volume - a.volume)
}
export const agentItems = (agentId: string) => ITEMS.filter((i) => i.steps.some((s) => s.actor === 'human' && s.agentId === agentId))
export const ALL_GROUPS = GROUPS
export const ALL_AGENTS = AGENTS

/** The tickets most worth a look: failed gates first, then the lowest scores. */
export function lowestItems(p: PersonaId, f: Filters, n = 6): Item[] {
  return [...scoped(p, f)].sort((a, b) => Number(!!b.gate) - Number(!!a.gate) || a.overall - b.overall).slice(0, n)
}
