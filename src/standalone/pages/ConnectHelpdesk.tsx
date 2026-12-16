import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Modal, Tag, TextButton } from '@freshworks/dew-components';
import { studioMark } from '../../routes/discover/data';

import zendeskLogo from '../../assets/v23/onboarding/zendesk-logo.png';
import logoFreshservice from '../../assets/discover/logo-freshservice.svg';
import logoFreshdesk from '../../assets/v23/onboarding/freshdesk-mark.svg';
import '../../components/connect-auth-modal.css';
import '../connect-helpdesk.css';

/** The story's first screen, Connect Zendesk, lives in step 1 of Home's Get started.
 *  Four states: start, auth (the simulated Zendesk sign-in), reading, done.
 *  Each can be opened directly with ?s1=start | auth | reading | done (after the hash on the hosted build). */

export type ConnectState = 'start' | 'auth' | 'reading' | 'done';
export const CONNECT_STATES: ConnectState[] = ['start', 'auth', 'reading', 'done'];
/** The Zendesk account in the story. Example data. */
export const ZENDESK_HOST = 'freshworks-458.zendesk.com';

/* Example data: what the system reads from the last 90 days. */
const TICKETS = 12847;
const ARTICLES = 214;
const TYPES = [
  { name: 'Password and sign-in', count: 3214 },
  { name: 'VPN and network', count: 2180 },
  { name: 'Software access', count: 1896 },
  { name: 'Hardware requests', count: 1542 },
  { name: 'Email and calendar', count: 1203 },
  { name: 'Onboarding', count: 987 },
];
const GAPS = ['VPN setup on macOS', 'MFA reset after a new phone', 'Shared drive access'];

/* When each part of the read starts and finishes, in ms. */
export const READ_MS = 7200;
const T = { ticketsEnd: 3200, types: 1400, typeEvery: 420, articles: 3600, articlesEnd: 5600, gaps: 5200, gapEvery: 450 };

const fmt = (n: number) => n.toLocaleString('en-US');
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Milliseconds since the read began. Counts up with animation frames; jumps to the end under reduced motion. */
function useElapsed(running: boolean) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!running) return;
    if (reduced()) { setMs(READ_MS); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const e = now - t0;
      setMs(e);
      if (e < READ_MS) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return ms;
}

const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
const Swap = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 5h10M9 2l3 3-3 3M14 11H4M7 8l-3 3 3 3" /></svg>;

function ZendeskMark({ size = 40 }: { size?: number }) {
  return <span className="s1-mark" style={{ width: size, height: size }}><img src={zendeskLogo} alt="Zendesk" /></span>;
}

export type HelpdeskOption = { id: string; name: string; logo?: string; host: string };
/** The helpdesks offered, as equal choices. Example hosts. */
export const HELPDESK_OPTIONS: HelpdeskOption[] = [
  { id: 'freshservice', name: 'Freshservice', logo: logoFreshservice, host: 'acme.freshservice.com' },
  { id: 'servicenow', name: 'ServiceNow', host: 'acme.service-now.com' },
  { id: 'freshdesk', name: 'Freshdesk', logo: logoFreshdesk, host: 'acme.freshdesk.com' },
  { id: 'zendesk', name: 'Zendesk', logo: zendeskLogo, host: ZENDESK_HOST },
];
export const optionOf = (name: string) => HELPDESK_OPTIONS.find((o) => o.name === name) ?? HELPDESK_OPTIONS[3];

function HelpdeskMark({ name, size = 40 }: { name: string; size?: number }) {
  const o = optionOf(name);
  if (o.id === 'zendesk') return <ZendeskMark size={size} />;
  if (o.logo) return <span className="s1-mark is-plain" style={{ width: size, height: size }}><img src={o.logo} alt={o.name} /></span>;
  return <span className="s1-mark is-sn" style={{ width: size, height: size }} aria-label={o.name} role="img">S</span>;
}

/** a) Start: pick a helpdesk from four equal choices, then connect it. One line on what happens next. */
function Start({ onConnect }: { onConnect: (app: string) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  return (
    <div className="s1 s1-start">
      <p className="s1-lead">Pick your helpdesk. Next, we read your last 90 days of tickets and your Help Center.</p>
      <div className="s1-choices" role="radiogroup" aria-label="Your helpdesk">
        {HELPDESK_OPTIONS.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={pick === o.name} className={'s1-choice' + (pick === o.name ? ' is-on' : '')} onClick={() => setPick(o.name)}>
            <HelpdeskMark name={o.name} size={36} />
            <span>{o.name}</span>
          </button>
        ))}
      </div>
      <div className="s1-start-act">
        <TextButton variant="primary" type="button" disabled={!pick} onClick={() => pick && onConnect(pick)}>{pick ? 'Connect ' + pick : 'Connect'}</TextButton>
      </div>
    </div>
  );
}

/** b) Connecting: the existing connect auth modal (Dew Modal, app mark and Studio mark), set up as Zendesk's approve step. */
export function ZendeskAuthModal({ open, app, onCancel, onApprove }: { open: boolean; app: string; onCancel: () => void; onApprove: () => void }) {
  const [busy, setBusy] = useState(false);
  const approve = () => {
    setBusy(true);
    window.setTimeout(() => { setBusy(false); onApprove(); }, 600);
  };
  return (
    <Modal open={open} onOpenChange={(next) => { if (!next && !busy) onCancel(); }}>
      <Modal.Content size="sm" containerClassNames="cam-dialog s1-auth">
        {open ? (
          <>
            <Modal.Header title={'Connect ' + app} hideCloseBtn={busy} />
            <Modal.Body className="cam-body">
              <div className="cam-swap">
                <span className="cam-mark"><HelpdeskMark name={app} size={56} /></span>
                <span className="cam-swap-icon"><Swap /></span>
                <span className="cam-mark is-studio"><img src={studioMark} alt="" /></span>
              </div>
              <h3 className="cam-title"><b>Workforce Studio</b> wants to access your {app} account</h3>
              <dl className="cam-details">
                <div><dt>Account</dt><dd>{optionOf(app).host}</dd></div>
                                <div><dt>Access</dt><dd>Read tickets and Help Center</dd></div>
              </dl>
              <p className="cam-note">Read-only. Digits ask before they change anything.</p>
            </Modal.Body>
            <Modal.Footer>
              <TextButton variant="secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</TextButton>
              <TextButton variant="primary" type="button" loading={busy} onClick={approve}>Allow access</TextButton>
            </Modal.Footer>
          </>
        ) : null}
      </Modal.Content>
    </Modal>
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

/** c) Reading your helpdesk, and d) Done. The same list; done shows every row finished plus the one next action. */
function Read({ app, done, onDone }: { app: string; done: boolean; onDone: () => void }) {
  const ms = useElapsed(!done);
  const t = done ? READ_MS : ms;
  const finished = done || t >= READ_MS;

  useEffect(() => {
    if (done || t < READ_MS) return;
    const id = window.setTimeout(onDone, 700);
    return () => window.clearTimeout(id);
  }, [done, t, onDone]);

  const tickets = Math.round(TICKETS * easeOut(clamp01(t / T.ticketsEnd)));
  const ticketsDone = t >= T.ticketsEnd;
  const typesShown = t < T.types ? 0 : Math.min(TYPES.length, Math.floor((t - T.types) / T.typeEvery) + 1);
  const articles = Math.round(ARTICLES * easeOut(clamp01((t - T.articles) / (T.articlesEnd - T.articles))));
  const articlesDone = t >= T.articlesEnd;
  const gapsShown = t < T.gaps ? 0 : Math.min(GAPS.length, Math.floor((t - T.gaps) / T.gapEvery) + 1);
  const gapsDone = gapsShown === GAPS.length;
  const progress = clamp01(t / READ_MS);

  return (
    <div className="s1 s1-read">
      <div className="s1-read-head">
        <HelpdeskMark name={app} size={36} />
        <div className="s1-read-copy">
          <h3>{finished ? app + ' connected' : 'Reading your helpdesk'}</h3>
          <p>{optionOf(app).host} · Last 90 days</p>
        </div>
        {finished ? null : <span className="s1-live"><span className="s1-live-dot" aria-hidden="true" />Reading</span>}
      </div>
      {finished ? null : <div className="s1-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Reading progress"><i style={{ transform: 'scaleX(' + progress + ')' }} /></div>}

      <ul className="s1-rows" aria-live="polite">
        <Row label="Tickets read" value={fmt(tickets)} state={ticketsDone ? 'done' : 'run'} />
        <Row label="Ticket types detected" value={typesShown ? String(typesShown) : undefined} state={typesShown === TYPES.length ? 'done' : typesShown ? 'run' : 'wait'}>
          {typesShown ? (
            <div className="s1-tags">
              {TYPES.slice(0, typesShown).map((ty) => <span key={ty.name} className="s1-tag"><Tag variant="normal">{ty.name} · {fmt(ty.count)}</Tag></span>)}
            </div>
          ) : null}
        </Row>
        <Row label="Help Center articles imported" value={t >= T.articles ? fmt(articles) : undefined} state={articlesDone ? 'done' : t >= T.articles ? 'run' : 'wait'} />
        <Row label="Knowledge gaps spotted" value={gapsShown ? String(gapsShown) : undefined} state={gapsDone ? 'done' : gapsShown ? 'run' : 'wait'}>
          {gapsShown ? (
            <ul className="s1-gaps">
              {GAPS.slice(0, gapsShown).map((g) => <li key={g}><span className="s1-gap-dot" aria-hidden="true" />No article for {g}</li>)}
            </ul>
          ) : null}
        </Row>
      </ul>

      {finished ? (
        <div className="s1-done-foot">
          {/* Screen 2, "Your helpdesk, decoded", is a stub until it is designed. */}
          <Link to="/standalone/story/found" className="sa-cta s1-next">See what we found <Arrow /></Link>
        </div>
      ) : null}
    </div>
  );
}

export default function ConnectHelpdesk({ state, app, onConnect, onDone }: { state: 'start' | 'reading' | 'done'; app: string; onConnect: (app: string) => void; onDone: () => void }) {
  if (state === 'start') return <Start onConnect={onConnect} />;
  return <Read app={app} done={state === 'done'} onDone={onDone} />;
}
