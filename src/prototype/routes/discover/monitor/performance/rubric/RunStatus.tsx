import { previewBadge, usePreviewRun } from './previewRun'
import './runStatus.css'

/** A circle that fills as the preview scores. It stands in for the Preview button's eye icon while a run is going. */
export function RunRing({ pct }: { pct: number }) {
  const r = 6, c = 2 * Math.PI * r
  return (
    <svg className="rs-ring" viewBox="0 0 16 16" role="progressbar" aria-label="Preview scoring" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <circle cx="8" cy="8" r={r} className="rs-ring-t" />
      <circle cx="8" cy="8" r={r} className="rs-ring-a" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 8 8)" />
    </svg>
  )
}

/** A small blue dot on a button or link while a preview is running, ready or failed. The label says which. */
export function RunDot() {
  const { run } = usePreviewRun()
  const b = previewBadge(run)
  if (!b) return null
  const say = b === 'running' ? 'Preview running' : b === 'ready' ? 'Preview ready' : 'Preview failed'
  return <span className={`rs-dot is-${b}`} role="img" aria-label={say} title={say} />
}
