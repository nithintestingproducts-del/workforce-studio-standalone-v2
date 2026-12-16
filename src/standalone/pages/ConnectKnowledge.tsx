import { useEffect, useState, type ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import '../connect-helpdesk.css';
import '../connect-knowledge.css';

/** Step 2 of Get started, Connect knowledge sources. The system has read the helpdesk and recommends
 *  where the answers live. States: recommend, reading, done. Open one with ?s2=recommend | reading | done. */

export type KnowledgeState = 'recommend' | 'reading' | 'done';
export const KNOWLEDGE_STATES: KnowledgeState[] = ['recommend', 'reading', 'done'];

/* Example data, consistent with screens 1 and 2: 12,847 tickets, 214 Help Center articles, 3 knowledge gaps. */
const TICKETS = 12847;
const SOURCES = { Confluence: { tickets: 1240, pages: 120 }, SharePoint: { tickets: 380, pages: 65 } } as const;
const OTHER = ['Google Drive', 'Notion'];
const GAPS_CLOSED = ['VPN setup on macOS', 'Shared drive access'];
const GAP_LEFT = 'MFA reset after a new phone';

const READ_MS = 4200;
const fmt = (n: number) => n.toLocaleString('en-US');
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useElapsed(running: boolean) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!running) return;
    if (reduced()) { setMs(READ_MS); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => { const e = now - t0; setMs(e); if (e < READ_MS) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return ms;
}

const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;

function Mark({ name, size = 20 }: { name: string; size?: number }) {
  return <span className="s2k-mark" style={{ width: size, height: size }} aria-hidden="true"><AppMark app={name} /></span>;
}

const joinAnd = (n: string[]) => (n.length <= 1 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]);

/** a) Recommendation: what the analysis found, and one decision. */
function Recommend({ onConnect }: { onConnect: (sources: string[]) => void }) {
  const [other, setOther] = useState(false);
  const [pick, setPick] = useState<string[]>(['Confluence', 'SharePoint']);
  const toggle = (n: string) => setPick((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const label = pick.length ? 'Connect ' + joinAnd(pick) : 'Connect';
  return (
    <div className="s1 s2k">
      <div className="s2k-finding">
        <p className="s2k-lead">I checked your {fmt(TICKETS)} tickets. <b>{fmt(SOURCES.Confluence.tickets)}</b> reference Confluence pages and <b>{SOURCES.SharePoint.tickets}</b> link to SharePoint. Want me to connect both?</p>
        <p className="s2k-sub">Connecting both covers 2 of the 3 knowledge gaps.</p>
      </div>
      {other ? (
        <div className="s1-choices s2k-choices" role="group" aria-label="Knowledge sources">
          {['Confluence', 'SharePoint', ...OTHER].map((n) => (
            <button key={n} type="button" role="checkbox" aria-checked={pick.includes(n)} className={'s1-choice s2k-choice' + (pick.includes(n) ? ' is-on' : '')} onClick={() => toggle(n)}>
              <Mark name={n} size={32} />
              <span>{n}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="s2k-act">
        {other ? <span /> : <button type="button" className="sa-link s2k-quiet" onClick={() => setOther(true)}>Choose other sources</button>}
        <TextButton variant="primary" type="button" disabled={!pick.length} onClick={() => onConnect(pick)}>{label}</TextButton>
      </div>
    </div>
  );
}

function Row({ label, value, state, children }: { label: string; value?: string; state: 'wait' | 'run' | 'done'; children?: ReactNode }) {
  return (
    <li className={'s1-row is-' + state}>
      <span className="s1-row-ic" aria-hidden="true">{state === 'done' ? <Tick /> : state === 'run' ? <span className="s1-spin" /> : <span className="s1-dot" />}</span>
      <div className="s1-row-b">
        <div className="s1-row-h"><span className="s1-row-l">{label}</span>{value ? <span className="s1-row-v">{value}</span> : null}</div>
        {children}
      </div>
    </li>
  );
}

/** b) Reading, and c) Done. Shorter than step 1: pages indexed per source, then the gaps closed. */
function Read({ sources, done, onDone, onNext, nextValue }: { sources: string[]; done: boolean; onDone: () => void; onNext: () => void; nextValue: string }) {
  const ms = useElapsed(!done);
  const t = done ? READ_MS : ms;
  const finished = done || t >= READ_MS;
  useEffect(() => {
    if (done || t < READ_MS) return;
    const id = window.setTimeout(onDone, 600);
    return () => window.clearTimeout(id);
  }, [done, t, onDone]);

  const names = sources.length ? sources : ['Confluence', 'SharePoint'];
  const per = 2600 / names.length;
  const gapsAt = 2800;
  const gapsShown = t < gapsAt ? 0 : Math.min(GAPS_CLOSED.length, Math.floor((t - gapsAt) / 500) + 1);
  const progress = Math.max(0, Math.min(1, t / READ_MS));

  return (
    <div className="s1 s1-read s2k-read">
      <div className="s1-read-head">
        <span className="s2k-marks">{names.map((n) => <Mark key={n} name={n} size={32} />)}</span>
        <div className="s1-read-copy">
          <h3>{finished ? joinAnd(names) + ' connected' : 'Reading ' + joinAnd(names)}</h3>
          {finished ? null : <p>Indexing pages Digits can answer from</p>}
        </div>
        {finished ? null : <span className="s1-live"><span className="s1-live-dot" aria-hidden="true" />Reading</span>}
      </div>
      {finished ? null : <div className="s1-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Reading progress"><i style={{ transform: 'scaleX(' + progress + ')' }} /></div>}

      <ul className="s1-rows" aria-live="polite">
        {names.map((n, i) => {
          const start = i * per;
          const end = start + per;
          const total = (SOURCES as Record<string, { pages: number }>)[n]?.pages ?? 40;
          const count = Math.round(total * Math.max(0, Math.min(1, (t - start) / per)));
          return <Row key={n} label={n + ' pages indexed'} value={t >= start ? fmt(count) : undefined} state={t >= end ? 'done' : t >= start ? 'run' : 'wait'} />;
        })}
        <Row label="Knowledge gaps closed" value={gapsShown ? gapsShown + ' of 3' : undefined} state={gapsShown === GAPS_CLOSED.length ? 'done' : gapsShown ? 'run' : 'wait'}>
          {gapsShown ? (
            <ul className="s1-gaps">
              {GAPS_CLOSED.slice(0, gapsShown).map((g) => <li key={g}><span className="s2k-gap-ok" aria-hidden="true"><Tick /></span>{g}</li>)}
              {finished ? <li><span className="s1-gap-dot" aria-hidden="true" />{GAP_LEFT}: still no article. I drafted one for you to review.</li> : null}
            </ul>
          ) : null}
        </Row>
      </ul>

      {finished ? (
        <div className="s1-done-foot s2k-done-foot">
          <p>{nextValue}</p>
          <button type="button" className="sa-cta s1-next" onClick={onNext}>Hire Digital workers <Arrow /></button>
        </div>
      ) : null}
    </div>
  );
}

export default function ConnectKnowledge({ state, sources, onConnect, onDone, onNext, nextValue }: {
  state: KnowledgeState; sources: string[]; onConnect: (s: string[]) => void; onDone: () => void; onNext: () => void; nextValue: string;
}) {
  if (state === 'recommend') return <Recommend onConnect={onConnect} />;
  return <Read sources={sources} done={state === 'done'} onDone={onDone} onNext={onNext} nextValue={nextValue} />;
}
