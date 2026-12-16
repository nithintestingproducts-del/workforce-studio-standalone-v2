import type { Criterion, RubricVersion } from '../data/types'

export interface VersionDiff {
  added: Criterion[]
  removed: Criterion[]
  weightChanges: { name: string; from: number; to: number }[]
  targetChanges: { name: string; from: string; to: string }[]
  definitionChanges: string[]
}
export const fmtTarget = (c: Criterion) => (c.target ? `${c.target.op === '>=' ? '≥' : c.target.op === '<=' ? '≤' : '='} ${c.target.value}${c.target.unit ? ' ' + c.target.unit : ''}${c.targetStatus ? ` (${c.targetStatus})` : ''}` : 'none')

// Versions are immutable; comparing two of them (or a draft against live) is pure.
export function compareVersions(a: Pick<RubricVersion, 'criteria'>, b: Pick<RubricVersion, 'criteria'>): VersionDiff {
  const am = new Map(a.criteria.map((c) => [c.id, c]))
  const bm = new Map(b.criteria.map((c) => [c.id, c]))
  const diff: VersionDiff = { added: [], removed: [], weightChanges: [], targetChanges: [], definitionChanges: [] }
  for (const c of b.criteria) {
    const o = am.get(c.id)
    if (!o) { diff.added.push(c); continue }
    if ((o.weight ?? 0) !== (c.weight ?? 0)) diff.weightChanges.push({ name: c.name, from: o.weight ?? 0, to: c.weight ?? 0 })
    if (fmtTarget(o) !== fmtTarget(c)) diff.targetChanges.push({ name: c.name, from: fmtTarget(o), to: fmtTarget(c) })
    if (o.definition !== c.definition) diff.definitionChanges.push(c.name)
  }
  for (const c of a.criteria) if (!bm.has(c.id)) diff.removed.push(c)
  return diff
}
export const isEmptyDiff = (d: VersionDiff) => !d.added.length && !d.removed.length && !d.weightChanges.length && !d.targetChanges.length && !d.definitionChanges.length

export function isComplete(c: Criterion): boolean {
  const base = !!c.definition.trim() && !!c.source && !!c.target && !!c.name.trim()
  if (c.type === 'computed') return base && !!c.calculation?.field && !!c.calculation?.condition
  return base
}
export const calcSentence = (c: Criterion) => {
  const k = c.calculation
  if (!k || !k.field || !k.condition) return 'Pick a measure, a field and a condition to see how this is calculated.'
  const m = k.measure === 'share' ? 'the share of items where' : k.measure === 'count' ? 'the number of' : k.measure === 'average' ? 'the average of' : k.measure === 'duration' ? 'the elapsed time for' : 'a rating of'
  return `Calculated as ${m} “${k.field}” ${k.condition}.`
}
