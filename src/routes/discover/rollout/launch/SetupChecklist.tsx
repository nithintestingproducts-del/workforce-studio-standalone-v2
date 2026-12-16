import { useState, type ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { ACCESS, CHECKLIST_TITLE, CONNECT_OPTIONS, LOCKED_NOTE, NUDGE_KNOWLEDGE, SKIP_NOTE, STEPS, SUBDOMAIN, type Helpdesk, type StepId } from './setupCopy';

const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

export type Progress = { done: StepId[]; skipped: StepId[]; mode: (typeof CONNECT_OPTIONS)[number] };

/** The workspace checklist above the welcome card, with the access panel beside Step 1. */
export function SetupChecklist({ helpdesk, admin, progress, onComplete, onSkip, onMode, deployAction }: {
  helpdesk: Helpdesk; admin: string; progress: Progress; onComplete: (id: StepId) => void; onSkip: (id: StepId) => void; onMode: (m: Progress['mode']) => void; deployAction: ReactNode;
}) {
  const steps = STEPS({ n: 14, tickets: 250 });
  const [open, setOpen] = useState<StepId | null>(null);
  const count = progress.done.length;
  const firstFive = steps.slice(0, 5).every((s) => progress.done.includes(s.id));
  const current = open ?? steps.find((s) => !progress.done.includes(s.id))?.id ?? null;
  const fill = (text: string) => text.replace('{Helpdesk}', helpdesk).replace('{subdomain}', SUBDOMAIN[helpdesk]).replace('{admin}', admin);
  return (
    <section aria-labelledby="ss-check-h" className="lc-card ss-check">
      <div className="ss-check-main">
        <div className="ss-check-head">
          <h2 id="ss-check-h" className="lc-h2">{CHECKLIST_TITLE(count)}</h2>
          <div className="ss-check-bar" role="progressbar" aria-valuemin={0} aria-valuemax={6} aria-valuenow={count} aria-label="Setup progress"><i style={{ width: `${(count / 6) * 100}%` }} /></div>
        </div>
        <ol className="ss-steps">
          {steps.map((step, i) => {
            const done = progress.done.includes(step.id);
            const locked = step.id === 'live' && !firstFive;
            const isOpen = current === step.id && !locked;
            return (
              <li key={step.id} className={`ss-step${done ? ' is-done' : ''}${isOpen ? ' is-open' : ''}${locked ? ' is-locked' : ''}`}>
                <button type="button" className="ss-step-h" aria-expanded={isOpen} disabled={locked} onClick={() => setOpen(isOpen ? null : step.id)}>
                  <span className="ss-step-n" aria-hidden="true">{done ? <Tick /> : locked ? <Lock /> : i + 1}</span>
                  <span className="ss-step-t">Step {i + 1}: {step.title}</span>
                  {done ? <span className="ss-step-s">Done</span> : locked ? <span className="ss-step-s">Locked</span> : null}
                </button>
                {done ? <p className="ss-step-done">{fill(step.done)}</p> : null}
                {locked ? <p className="ss-step-note">{LOCKED_NOTE}</p> : null}
                {isOpen && !done ? (
                  <div className="ss-step-b">
                    <p>{fill(step.body)}</p>
                    {step.id === 'connect' ? (
                      <div role="radiogroup" aria-label="How to connect" className="ss-seg">
                        {CONNECT_OPTIONS.map((o) => <button key={o} type="button" role="radio" aria-checked={progress.mode === o} className={progress.mode === o ? 'is-on' : undefined} onClick={() => onMode(o)}>{o}</button>)}
                      </div>
                    ) : null}
                    {step.id === 'knowledge' ? <p className="ss-step-nudge">{NUDGE_KNOWLEDGE(14)}</p> : null}
                    {progress.skipped.includes(step.id) ? <p className="ss-step-nudge">{SKIP_NOTE}</p> : null}
                    <div className="ss-step-act">
                      {step.id === 'live' ? deployAction : <TextButton variant="primary" type="button" onClick={() => onComplete(step.id)}>{step.id === 'connect' ? `${step.cta} ${helpdesk}` : step.cta}</TextButton>}
                      {step.id === 'queues' ? <TextButton variant="secondary" type="button" onClick={() => onSkip(step.id)}>Skip for now</TextButton> : null}
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
      <aside className="ss-access" aria-labelledby="ss-access-h">
        <h3 id="ss-access-h">{ACCESS.title}</h3>
        <dl>{ACCESS.rows.map((r) => <div key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></div>)}</dl>
        <p className="ss-access-foot">{ACCESS.footer(helpdesk)}</p>
      </aside>
    </section>
  );
}
