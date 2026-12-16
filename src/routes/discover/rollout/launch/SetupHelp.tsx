import { useState } from 'react';
import { ASK_SUGGESTIONS, FAQS } from './setupCopy';

const Chev = ({ open }: { open: boolean }) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: open ? 'rotate(90deg)' : undefined, transition: 'transform .2s ease' }}><path d="M9 5.5l6.5 6.5L9 18.5" /></svg>;

/** Guided help: an ask box with suggestions, and the three questions people ask first. */
export function SetupHelp({ helpdesk, onAsk }: { helpdesk: string; onAsk: (q: string) => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="ss-guide">
      <div className="lc-card ss-ask">
        <p className="lc-ht">Ask about setup</p>
        <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) { onAsk(q.trim()); setQ(''); } }}>
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything about connecting your helpdesk" aria-label="Ask about setup" />
        </form>
        <ul className="ss-suggest" aria-label="Suggestions">
          {ASK_SUGGESTIONS(helpdesk).map((s) => <li key={s}><button type="button" onClick={() => onAsk(s)}>{s}</button></li>)}
        </ul>
      </div>
      <div className="lc-card ss-faq">
        <p className="lc-ht">Common questions</p>
        <ul>
          {FAQS.map((f, i) => (
            <li key={f.q}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{f.q}<Chev open={open === i} /></button>
              {open === i ? <p>{f.a}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
