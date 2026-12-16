/** Seconds as a short age: 42s, 7m 05s, 3h 12m, 2d 4h. */
export function fdur(s: number) {
  s = Math.max(0, Math.round(s))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ${m % 60}m`
  return `${Math.floor(h / 24)}d ${h % 24}h`
}

/** Minutes to an SLA breach: "in 12m" or "8m over". */
export function fdue(m: number) {
  const a = Math.abs(m), t = a < 60 ? `${Math.round(a)}m` : `${Math.floor(a / 60)}h ${Math.round(a % 60)}m`
  return m < 0 ? `${t} over` : `in ${t}`
}
