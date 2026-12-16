import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import type { NudgeId } from '../overview/types';
import type { HomeOverview } from '../overview/useHomeOverview';
import { CREW, CREW_WINDOWS, GREETING, TILES, type CrewWindow } from './data';
import { Choice, CrewIcon, Sparkline } from './parts';
import { answer, OUTCOMES, type Outcome, type Reply } from './replies';
import './sherpa.css';

type Msg =
  | { id: number; role: 'me'; text: string }
  | { id: number; role: 'bot'; pending: true }
  | { id: number; role: 'bot'; pending?: false; reply: Reply; picked?: string }
  | { id: number; role: 'bot'; pending?: false; result: Outcome; undone?: boolean };

const THINK_MS = 650;
const ARROW = { up: 'M3 9l6-6M4 3h5v5', down: 'M3 3l6 6M9 4v5H4' } as const;

type Props = {
  home: HomeOverview;
  /** Runs the real Home nudge, with its toast and Undo. */
  onNudge: (id: NudgeId) => void;
};

/** The live Overview: a greeting, one box to ask or tell Sherpa what to change, what needs attention, this week, and the crew. */
export function SherpaOverview({ home, onNudge }: Props) {
  const navigate = useNavigate();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [win, setWin] = useState<CrewWindow>('hour');
  const seq = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const chatting = msgs.length > 0;
  const nudges = home.nudges;
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  useEffect(() => {
    if (chatting) endRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [msgs, chatting, reduce]);

  const nextId = () => ++seq.current;
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, reduce ? 0 : ms));

  /** Adds Sherpa's message after a short "thinking" beat. */
  const respond = useCallback((make: () => Omit<Extract<Msg, { role: 'bot' }>, 'id' | 'pending'>) => {
    const id = nextId();
    setMsgs((m) => [...m, { id, role: 'bot', pending: true }]);
    later(() => setMsgs((m) => m.map((x) => (x.id === id ? ({ id, ...make() } as Msg) : x))), THINK_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ask = useCallback(
    (q: string) => {
      const text = q.trim();
      if (!text) return;
      setMsgs((m) => [...m, { id: nextId(), role: 'me', text }]);
      respond(() => ({ role: 'bot', reply: answer(text, nudges) }));
    },
    [nudges, respond],
  );

  const pick = (msgId: number, id: string, title: string) => {
    setMsgs((m) => m.map((x) => (x.id === msgId && 'reply' in x ? { ...x, picked: id } : x)));
    setMsgs((m) => [...m, { id: nextId(), role: 'me', text: title }]);
    if (id.startsWith('nudge:')) {
      const n = id.slice(6) as NudgeId;
      onNudge(n);
      respond(() => ({ role: 'bot', result: { text: home.nudgeToast[n], undo: false } }));
      return;
    }
    const href = id.startsWith('open:') ? id.slice(5) : null;
    const outcome: Outcome = href ? { text: 'Opening it now.', to: { label: 'Open', href } } : OUTCOMES[id] ?? { text: 'Done.' };
    respond(() => ({ role: 'bot', result: outcome }));
  };

  // Keys 1 to 9 pick from the latest open choice, unless a field has focus.
  useEffect(() => {
    if (!chatting) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (!n) return;
      const open = document.querySelectorAll<HTMLButtonElement>('.shp-choice:not(.is-done)');
      open[open.length - 1]?.querySelector<HTMLButtonElement>(`[data-choice-key="${n}"]`)?.click();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chatting]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = draft;
    setDraft('');
    ask(q);
  };

  const back = () => {
    timers.current.forEach(window.clearTimeout);
    setMsgs([]);
  };

  const composer = (
    <form className="shp-composer" onSubmit={submit} autoComplete="off">
      <div className="shp-box">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask anything, or tell Sherpa what to change..." aria-label="Ask Sherpa" />
        <button type="submit" className="shp-send" aria-label="Send" disabled={!draft.trim()}>
          <Icon name="ArrowUp" size="sm" color="currentColor" />
        </button>
      </div>
    </form>
  );

  const g = GREETING;

  return (
    <div className={`shp${chatting ? ' is-chatting' : ''}`}>
      {chatting ? (
        <div className="shp-topbar">
          <button type="button" className="shp-back" onClick={back}>
            <Icon name="ArrowLeft" size="sm" color="currentColor" /> Overview
          </button>
          <span>Sherpa works from your live workspace data</span>
        </div>
      ) : (
        <header className="shp-hero">
          <h1>Good morning, {g.name}.</h1>
          <p className="shp-status">
            <button type="button" onClick={() => ask('Why is health 72?')}>Health {g.health} · {g.healthLabel}</button>
            {' '}· {g.needYou} things need you · {g.waitingOnHumans} waiting on Humans · {g.solvedPct}% solved by digit workers
          </p>
        </header>
      )}

      {!chatting ? (
        <>
          {composer}
          <p className="shp-fine">Sherpa works from your live workspace data — check anything before you act on it.</p>

          <section className="shp-card shp-attn" aria-labelledby="shp-attn-h">
            <div className="shp-sec-h">
              <h2 id="shp-attn-h">Needs attention <span>2</span></h2>
              <button type="button" className="shp-link" onClick={() => ask('Show everything that needs my attention')}>View all</button>
            </div>
            <button type="button" className="shp-row" onClick={() => ask('Which tickets are past SLA?')}>
              <span className="shp-ico"><i className="shp-dot" aria-hidden="true" /><Icon name="Timer" size="md" color="currentColor" /></span>
              <span className="shp-row-t"><b>10 tickets handed to a Human are past SLA</b><span>10 open in total · 4 have no owner</span></span>
              <span className="shp-row-v">10 breached</span>
              <Icon name="ChevronRight" size="sm" color="var(--color-icon-secondary)" />
            </button>
            <button type="button" className="shp-row" onClick={() => ask('Which intents can run on their own?')}>
              <span className="shp-ico"><Icon name="Admin/WorkflowAutomator" size="md" color="currentColor" /></span>
              <span className="shp-row-t"><b>3 intents ready to move from Suggest to Auto</b><span>Leave request, Service outage, Software install</span></span>
              <span className="shp-row-v">3 intents</span>
              <Icon name="ChevronRight" size="sm" color="var(--color-icon-secondary)" />
            </button>
          </section>

          <section aria-labelledby="shp-wk-h">
            <div className="shp-sec-h shp-sec-flush">
              <h2 id="shp-wk-h">This week <small>· vs the 7 days before</small></h2>
              <button type="button" className="shp-link" onClick={() => navigate('/discover/monitor')}>Open Monitor →</button>
            </div>
            <div className="shp-tiles">
              {TILES.map((t) => (
                <button key={t.id} type="button" className="shp-card shp-tile" onClick={() => ask(t.ask)}>
                  <span className="shp-tile-k">{t.label}</span>
                  <span className="shp-tile-big">
                    <b className="num">{t.value}</b>
                    <span className="shp-delta num">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-label={t.dir === 'up' ? 'up' : 'down'}><path d={ARROW[t.dir]} /></svg>
                      {t.change}
                    </span>
                  </span>
                  <span className="shp-tile-basis">{t.basis}</span>
                  <Sparkline series={t.series} />
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="shp-crew-h">
            <div className="shp-sec-h shp-sec-flush">
              <h2 id="shp-crew-h">Your crew</h2>
              <div className="shp-seg" role="group" aria-label="Handled in the last">
                {CREW_WINDOWS.map((w) => (
                  <button key={w.id} type="button" aria-pressed={win === w.id} onClick={() => setWin(w.id)}>{w.label}</button>
                ))}
              </div>
            </div>
            <ul className="shp-card shp-crew">
              {CREW.map((w) => (
                <li key={w.id}>
                  <button type="button" onClick={() => ask(`Tell me about ${w.name}`)}>
                    <CrewIcon crop={w.crop} />
                    <span className="shp-crew-n">{w.name}</span>
                    <span className={`shp-state is-${w.status}`}>{w.status === 'running' ? 'Running' : 'Idle'}</span>
                    <span className="shp-crew-s num"><b>{w.handled[win]}</b> handled</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <p className="shp-foot">Example data. Figures are illustrative until a workspace is connected.</p>
        </>
      ) : (
        <>
          <div className="shp-thread" aria-live="polite">
            {msgs.map((m) => {
              if (m.role === 'me') return <div key={m.id} className="shp-msg shp-me"><p>{m.text}</p></div>;
              if (m.pending) {
                return (
                  <div key={m.id} className="shp-msg shp-bot"><div className="shp-who">Sherpa</div><span className="shp-typing" aria-label="Sherpa is thinking"><i /><i /><i /></span></div>
                );
              }
              if ('result' in m) {
                return (
                  <div key={m.id} className="shp-msg shp-bot">
                    <div className="shp-who">Sherpa</div>
                    <div className="shp-done">
                      <Icon name="CircleCheck" size="sm" color="currentColor" />
                      <span>
                        {m.undone ? 'Undone. Nothing has changed.' : m.result.text}
                        {m.result.undo && !m.undone ? <button type="button" className="shp-link" onClick={() => setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, undone: true } : x)))}>Undo</button> : null}
                        {m.result.to && !m.undone ? <button type="button" className="shp-link" onClick={() => navigate(m.result.to!.href)}>{m.result.to.label} →</button> : null}
                      </span>
                    </div>
                  </div>
                );
              }
              const r = m.reply;
              return (
                <div key={m.id} className="shp-msg shp-bot">
                  <div className="shp-who">Sherpa</div>
                  <p className="shp-lead">{r.lead}</p>
                  {r.body}
                  {r.note ? <p>{r.note}</p> : null}
                  {r.suggest ? <div className="shp-chips shp-chips-left">{r.suggest.map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div> : null}
                  {r.choice ? <Choice question={r.choice.question} options={r.choice.options} picked={m.picked} onPick={(id, title) => pick(m.id, id, title)} /> : null}
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
          <div className="shp-dock">{composer}</div>
        </>
      )}
    </div>
  );
}
