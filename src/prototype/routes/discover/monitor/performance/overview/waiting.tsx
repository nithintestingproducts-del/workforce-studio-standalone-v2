import { TextButton } from '@freshworks/dew-components'
import { MIN_TICKETS } from './runs'
import { useSavedScope } from './rubricScores'

/** Before any scores exist, kept to one picture, one line and one way to see what is coming.
 *  running: the first run scores the tickets your agents resolved. It sets the baseline, before any Digital Worker is on, and takes a few hours.
 *  short: the baseline run could not go ahead, there were too few resolved tickets. It tries again at the next run.
 *  The rubric and schedule are not offered here: there is nothing scored to change yet. */
export function WaitingForFirstRun({ kind, short = false, onSample }: { at?: number; kind: 'tickets' | 'knowledge'; short?: boolean; onSample: () => void }) {
  const unit = kind === 'knowledge' ? 'articles' : 'tickets'
  const sched = useSavedScope().period
  const nextTime = sched === '1d' ? 'tomorrow' : sched === '1m' ? 'next month' : 'next week'
  return (
    <section className={`po-wait po-wait-min${short ? ' is-short' : ' is-run'}`} aria-labelledby="po-wait-h" role="status">
      {short ? <ShortArt /> : <RunArt />}
      <div className="po-wait-copy">
        <h2 id="po-wait-h">{short ? `We need at least ${MIN_TICKETS} ${unit} to evaluate the service quality score` : `Scoring your agents' resolved ${unit}`}</h2>
        <p>{short
          ? `We will reattempt evaluating your service quality ${nextTime}, if you meet the minimum ticket count by then. Meanwhile, you can see how your score page would look after evaluation.`
          : 'This sets your baseline. Scores appear here when the run finishes, usually in a few hours.'}</p>
      </div>
      <TextButton variant="secondary" type="button" onClick={onSample}>View sample page</TextButton>
    </section>
  )
}

/** A ticket being scored: a stack of tickets, the front one being read line by line, and a score badge filling in. */
function RunArt() {
  return (
    <svg className="po-wait-art" viewBox="0 0 240 130" role="img" aria-label="Tickets being scored" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
        <rect x="58" y="18" width="112" height="76" rx="10" className="po-wa-face is-back" />
        <rect x="48" y="28" width="112" height="76" rx="10" className="po-wa-face is-mid" />
        <rect x="38" y="38" width="112" height="76" rx="10" className="po-wa-face is-front" />
        <path d="M54 58h52M54 72h72M54 86h40" className="po-wa-tick" />
        <rect x="46" y="50" width="96" height="16" rx="5" className="po-wa-scan" />
      </g>
      <g className="po-wa-badge">
        <circle cx="178" cy="76" r="26" className="po-wa-ring" strokeWidth="4" fill="none" />
        <g className="po-wa-spin"><circle cx="178" cy="76" r="26" className="po-wa-arc" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="40 124" /></g>
        <path d="m168 76 7 7 13-14" className="po-wa-check" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

/** Too few tickets: a tray marked with how many a run needs, holding only a couple. */
function ShortArt() {
  return (
    <svg className="po-wait-art" viewBox="0 0 240 130" role="img" aria-label="A tray with only a few tickets in it" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
        <path d="M40 70v34a10 10 0 0 0 10 10h140a10 10 0 0 0 10-10V70" className="po-wa-face" />
        <path d="M40 70h44l8 12h56l8-12h44" className="po-wa-face" />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={56 + i * 26} y="30" width="20" height="30" rx="4" className="po-wa-slot" strokeDasharray="3 4" />)}
        <rect x="56" y="30" width="20" height="30" rx="4" className="po-wa-fill" />
        <rect x="82" y="30" width="20" height="30" rx="4" className="po-wa-fill" />
      </g>
      <g className="po-wa-pill"><rect x="176" y="14" width="44" height="22" rx="11" /><text x="198" y="29" textAnchor="middle">{MIN_TICKETS}+</text></g>
    </svg>
  )
}

/** The score trend before there is any score: the same axes as the real chart, a dashed line where the scores will go, and one line saying when they start. */
export function EmptyTrend({ short = false }: { short?: boolean }) {
  const W = 960, H = 210, L = 36, R = 12, T = 12, B = 14
  const y = (v: number) => T + (1 - (v - 1) / 4) * (H - T - B)
  const x = (i: number) => L + (i / 5) * (W - L - R)
  const ghost = [3.2, 3.4, 3.3, 3.7, 3.6, 3.9]
  return (
    <section className="po-trend" aria-labelledby="po-trend-h">
      <div className="po-trend-head">
        <h3 id="po-trend-h">Score trend</h3>
        <p>{short ? 'Your first score appears after a run with enough tickets.' : 'Your first score appears when the first run finishes.'}</p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="An empty score trend chart. No scores yet." focusable="false">
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="po-tr-grid" /><text x={L - 10} y={y(v) + 4} textAnchor="end" className="po-tr-ax">{v}</text></g>
        ))}
        <path d={ghost.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')} className="po-tr-ghost" />
        {ghost.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="4" className="po-tr-dot" />)}
      </svg>
    </section>
  )
}
