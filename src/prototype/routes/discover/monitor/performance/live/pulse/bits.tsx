import { useId, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Tooltip } from '@freshworks/dew-components'
import { AnimatedNumber } from '../../../../../onboarding/shell/AnimatedNumber'
import { alive, useReducedMotion } from '../../../../../onboarding/motion'

// Small pieces the Dashboard shares: the definition tooltip, the segmented switch and counting numbers.

/** The data dictionary: an ⓘ next to a measure that explains it. The definition is also in the label for screen readers. */
export function InfoTip({ label, children }: { label: string; children: string }) {
  return (
    <Tooltip content={children} width={260} placement="top">
      <button type="button" className="lp-info" aria-label={`About ${label}: ${children}`} onClick={(e) => e.stopPropagation()}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2" /><path d="M8 7.3V11M8 5v.1" /></svg>
      </button>
    </Tooltip>
  )
}

/** A segmented switch whose selected pill slides to the new choice. */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { k: T; lab: string }[]; onChange: (v: T) => void; label: string }) {
  const id = useId(), reduce = useReducedMotion()
  return (
    <span className="lp-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.k} type="button" aria-pressed={value === o.k} onClick={() => onChange(o.k)}>
          {value === o.k ? <motion.i layoutId={`seg-${id}`} className="lp-seg-pill" transition={reduce ? { duration: 0 } : alive} aria-hidden="true" /> : null}
          <span>{o.lab}</span>
        </button>
      ))}
    </span>
  )
}

/** A number that counts to its new value. */
export const Count = ({ v, className = '' }: { v: number; className?: string }) => <b className={`num ${className}`}><AnimatedNumber value={v} /></b>

/** Section heading with an optional definition and controls on the right. */
export function Head({ id, title, tip, note, children }: { id: string; title: string; tip?: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="lp-h">
      <h3 id={id}>{title}</h3>
      {tip ? <InfoTip label={title}>{tip}</InfoTip> : null}
      {note ? <span className="lp-h-note">{note}</span> : null}
      {children ? <span className="lp-h-tools">{children}</span> : null}
    </div>
  )
}

/** What "Where work goes" shows when there is nothing to draw: a quiet ghost of the map while it loads, or a plain note when no work came in. */
export function FlowState({ kind, rangeLab, live }: { kind: 'loading' | 'empty'; rangeLab: string; live?: boolean }) {
  const cols = [['Channel', 4], ['Intake', 2], ['Handled by', 4], ['Path', 3]] as const
  return (
    <div className={`lp-fstate is-${kind}`} role={kind === 'loading' ? 'status' : undefined} aria-busy={kind === 'loading' ? true : undefined}>
      <div className="lp-fghost" aria-hidden="true">
        {cols.map(([t, n]) => (
          <div className="lp-fgc" key={t}><span className="lp-fgh" />{Array.from({ length: n }, (_, i) => <span className="lp-fgp" key={i}><i /><i /></span>)}</div>
        ))}
      </div>
      {kind === 'loading' ? <span className="sr-only">Loading work items</span> : <div className="lp-fmsg">
        {<><b>No work to show yet</b><span>{live ? 'Nothing was created in the last 15 minutes on this path. New work shows up here as it arrives.' : `Nothing came in during ${rangeLab.toLowerCase()}. Choose a longer range, or check back after the next refresh.`}</span></>}
      </div>}
    </div>
  )
}
