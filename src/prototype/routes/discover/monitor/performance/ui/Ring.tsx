import { bandOf } from '../lib/metrics'

/** The one score visual: a ring filled to the score (1 to 5), the number, and a glyph with the band label. */
export function Ring({ score, size = 120, sw = 10, label = true, fail = false, color, text }: {
  score: number; size?: number; sw?: number; label?: boolean; fail?: boolean; color?: string; text?: string
}) {
  const r = (size - sw) / 2
  const C = 2 * Math.PI * r
  const fr = Math.max(0, Math.min(1, (score - 1) / 4))
  const b = bandOf(score)
  const tone = fail ? 'var(--status-danger-fg)' : color ?? (b === 'Strong' ? 'var(--status-success-fg)' : b === 'On track' ? 'var(--pf-brand)' : 'var(--status-warning-fg)')
  const glyph = b === 'Strong' ? '★' : b === 'On track' ? '●' : '▲'
  const mid = size / 2
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={fail ? 'Score failed by a gate' : `Score ${score.toFixed(1)}, ${b}`} className="pf-ring">
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={sw} />
      <circle cx={mid} cy={mid} r={r} fill="none" stroke={tone} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${fail ? C : C * fr} ${C}`} transform={`rotate(-90 ${mid} ${mid})`} />
      <text x="50%" y={label ? '47%' : '54%'} textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.3} fontWeight={700} fill="var(--text-strong)" className="num">{fail ? '!' : isNaN(score) ? '–' : score.toFixed(1)}</text>
      {label ? <text x="50%" y={size * 0.69} textAnchor="middle" fontSize={Math.max(10, size * 0.1)} fontWeight={600} fill={tone}>{fail ? '⛔ Gate failed' : text ?? `${glyph} ${b}`}</text> : null}
    </svg>
  )
}
