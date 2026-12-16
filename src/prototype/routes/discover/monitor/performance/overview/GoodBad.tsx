/** What is going well and what needs attention: the same two cards wherever the page explains a score, each a written sentence of reasoning. */
/** A header and a sentence. The sentence names the actor responsible. The header is not shown. */
export type Note = [string, string]

/** Numbers in bold, so a sentence of figures reads at a glance. */
export const Figures = ({ text }: { text: string }) => <>{text.split(/(\d[\d,.]*%?)/g).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}</>

const Icon = ({ good }: { good: boolean }) => (
  <svg className="v3-gb-i" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
    {good
      ? <><circle cx="8" cy="8" r="6.5" fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth="1.3" /><path d="M5.2 8.2 7.1 10l3.7-3.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></>
      : <><path d="M8 2.2 14.5 13.5h-13z" fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><path d="M8 6.4v3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="8" cy="11.6" r=".9" fill="currentColor" /></>}
  </svg>
)

/** One half: its label, then the reasoning as a sentence. It names who is responsible, how they scored, and which rubric held them up or lifted them. */
function Half({ note, good }: { note: Note; good: boolean }) {
  const label = good ? 'Going well' : 'Needs attention'
  return (
    <div className={`v3-gb-c ${good ? 'is-good' : 'is-bad'}`}>
      <span className="v3-gb-l"><Icon good={good} />{label}</span>
      <p><Figures text={note[1]} /></p>
    </div>
  )
}

export function GoodBad({ good, bad, label, stack }: { good: Note | null; bad: Note | null; label: string; stack?: boolean }) {
  if (!good && !bad) return null
  return (
    <div className={`v3-gb${stack ? ' is-stack' : ''}`} role="group" aria-label={label} aria-live="polite">
      {good ? <Half note={good} good /> : null}
      {bad ? <Half note={bad} good={false} /> : null}
    </div>
  )
}
