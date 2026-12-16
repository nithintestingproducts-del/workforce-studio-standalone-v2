import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { SPECIALISTS, WORKER_SLUG, workerById, type WorkerId } from '../../../../lib/studio';
import { Confetti } from './Confetti';
import './deploy-celebration.css';

const Tick = () => <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="dc-tick-path" d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/**
 * What the person sees the moment Deploy goes through, in place of a confirm dialog: a full page that says the workers are live,
 * shows who, where employees reach them and what happens next, with confetti in the crew's own colours. Escape or "Back to
 * Deploy" returns to the page; "Go to Overview" carries on.
 */
export function DeployCelebration({ workers, where, hand, onTry, onBack, onDone }: {
  /** The workers this deploy put live, Concierge first. */
  workers: WorkerId[];
  /** Where employees reach them, as words ("Slack and the portal"). Empty when Concierge is not part of it. */
  where: string;
  /** Who steps in when a worker can't finish. */
  hand: string;
  onTry: () => void;
  onBack: () => void;
  onDone: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const colors = useMemo(() => [...workers.map((id) => workerById(id).color), '#f5b301', '#3b82f6', '#22c55e', '#ec4899'], [workers]);
  const front = workers.includes('wc');
  const doers = workers.filter((id) => SPECIALISTS.includes(id));
  const n = workers.length;

  useEffect(() => {
    heading.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onBack(); };
    window.addEventListener('keydown', onKey);
    // The page underneath stays put while this one is up.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [onBack]);

  const next = front
    ? [
        { k: '1', t: `Employees ask in ${where || 'your channels'}`, s: 'They can start right now. Nothing else to switch on.' },
        { k: '2', t: doers.length ? `Concierge answers or hands on to ${doers.map((id) => workerById(id).name).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : 'Concierge answers from your knowledge', s: 'Every request goes to the worker that can finish it.' },
        { k: '3', t: `Anything they can’t finish goes to ${hand}`, s: 'With the full conversation, so no one asks twice.' },
      ]
    : [{ k: '1', t: 'Knowledge Curator works in the background', s: 'It keeps your articles current, and every change waits for approval.' }];

  return createPortal(
    <div className="dc" role="dialog" aria-modal="true" aria-labelledby="dc-title">
      <div className="dc-glow" aria-hidden="true" />
      <Confetti colors={colors} speed={1.7} life={3000} />

      <div className="dc-inner">
        {/* The crew that just went live, gathered around one tick. */}
        <div className="dc-hero" aria-hidden="true">
          <span className="dc-ring" />
          <span className="dc-ring is-2" />
          <span className="dc-stack">
            {workers.map((id, i) => (
              <span key={id} className="dc-av" style={{ animationDelay: `${180 + i * 90}ms` }}>
                <WorkerAvatar worker={WORKER_SLUG[id]} size={id === 'wc' ? 72 : 60} motion="none" />
              </span>
            ))}
          </span>
          <span className="dc-tick"><Tick /></span>
        </div>

        <span className="dc-live"><i aria-hidden="true" />Live now</span>
        <h1 id="dc-title" ref={heading} tabIndex={-1}>Your workers have been deployed.</h1>
        <p className="dc-lead">
          {front
            ? <>{n === 1 ? 'One digital worker is' : `${n} digital workers are`} live{where ? <> in <b>{where}</b></> : null}. Employees can ask now.</>
            : <>Knowledge Curator is live, and starts on your articles straight away.</>}
        </p>

        <ul className="dc-crew" aria-label="Live now">
          {workers.map((id, i) => (
            <li key={id} style={{ animationDelay: `${520 + i * 70}ms` }}>
              <WorkerAvatar worker={WORKER_SLUG[id]} size={32} motion="none" />
              <span><b>{workerById(id).name}</b><small>{id === 'wc' ? 'Front door' : 'Live'}</small></span>
              <i className="dc-dot" aria-hidden="true" />
            </li>
          ))}
        </ul>

        <section className="dc-next" aria-labelledby="dc-next-t">
          <h2 id="dc-next-t">What happens now</h2>
          <ol>
            {next.map((item) => (
              <li key={item.k}><span className="dc-k" aria-hidden="true">{item.k}</span><span><b>{item.t}</b><small>{item.s}</small></span></li>
            ))}
          </ol>
        </section>

        <div className="dc-actions">
          <TextButton variant="primary" type="button" onClick={onDone}>Go to Overview</TextButton>
          {front ? <TextButton variant="secondary" type="button" onClick={onTry}>Test</TextButton> : null}
          <TextButton variant="link" type="button" onClick={onBack}>Back to Deploy</TextButton>
        </div>
        <p className="dc-foot">You can pause any worker, or all of them, at any time.</p>
      </div>
    </div>,
    document.body,
  );
}
