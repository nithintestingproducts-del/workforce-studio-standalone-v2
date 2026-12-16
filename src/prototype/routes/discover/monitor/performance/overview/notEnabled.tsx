import { Icon, TextButton } from '@freshworks/dew-components'
import { useNavigate } from 'react-router-dom'
import { MON } from '../lib/paths'

/** What a tab says when the Digital Worker behind it is not switched on. There is nothing to score, so the page names the worker and the one thing to do. Knowledge Curator is the usual case. */
export function NotEnabled({ kind }: { kind: 'tickets' | 'knowledge' }) {
  const nav = useNavigate()
  const k = kind === 'knowledge'
  const name = k ? 'Knowledge Curator' : 'a Digital Worker for tickets'
  const go = '/discover/roster'
  return (
    <section className="po-wait po-off" aria-labelledby="po-off-h">
      <OffArt knowledge={k} />
      <div className="po-wait-copy">
        <h2 id="po-off-h">{k ? 'Knowledge Curator is not switched on' : 'No Digital Worker for tickets is switched on'}</h2>
        <p>{k
          ? 'Knowledge scores come from the articles Knowledge Curator writes and refreshes. Switch it on to start scoring your knowledge.'
          : 'Ticket scores come from the work Digital Workers do on tickets. Switch on Ticket Resolver, or another Digital Worker, to start scoring.'}</p>
      </div>
      <ol className="po-wait-steps" aria-label="What happens after you switch it on">
        <li className="is-now"><span className="po-wait-dot" aria-hidden="true"><Icon name="Status" size="sm" /></span><b>Switch on {k ? 'Knowledge Curator' : 'a worker'}</b><small>Not done yet</small></li>
        <li><span className="po-wait-dot" aria-hidden="true"><Icon name="Time" size="sm" /></span><b>First run</b><small>At 12:00 AM, the night after</small></li>
        <li><span className="po-wait-dot" aria-hidden="true"><Icon name="Reports" size="sm" /></span><b>Scores appear here</b><small>When the run finishes</small></li>
      </ol>
      <div className="po-wait-acts">
        <TextButton variant="primary" type="button" onClick={() => nav(go)}>{k ? 'Enable Knowledge Curator' : 'Enable Ticket Resolver'}</TextButton>
        <TextButton variant="secondary" type="button" onClick={() => nav(`${MON}/rubrics`)}>{k ? 'Review your knowledge rubric' : 'Review your ticket rubric'}</TextButton>
      </div>
      <p className="po-wait-note">{`Nothing is lost while ${name === 'Knowledge Curator' ? 'it is off' : 'they are off'}. Scoring starts with the first run after you switch it on.`}</p>
    </section>
  )
}

/** A switch that is off, in front of the pages or tickets that are waiting for it. */
function OffArt({ knowledge }: { knowledge: boolean }) {
  return (
    <svg className="po-wait-art" viewBox="0 0 240 130" role="img" aria-label={`A switch that is turned off, in front of ${knowledge ? 'articles' : 'tickets'}`} focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
        {knowledge ? [0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${34 + i * 34} ${22 + i * 6})`}>
            <rect width="62" height="78" rx="8" className="po-wa-face" />
            <path d="M12 18h38M12 30h38M12 42h24" className="po-wa-tick" />
          </g>
        )) : [0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${30 + i * 30} ${24 + i * 8})`}>
            <rect width="92" height="52" rx="8" className="po-wa-face" />
            <path d="M62 8v36" className="po-wa-tick" strokeDasharray="3 4" />
            <path d="M12 18h38M12 32h26" className="po-wa-tick" />
          </g>
        ))}
        <rect x="132" y="70" width="76" height="40" rx="20" className="po-wa-switch" />
        <circle cx="152" cy="90" r="14" className="po-wa-knob" />
        <path d="M176 90h18" className="po-wa-tick" />
      </g>
    </svg>
  )
}
