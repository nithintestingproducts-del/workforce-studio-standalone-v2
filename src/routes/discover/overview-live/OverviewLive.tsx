import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import crewSprite from '../../../assets/overview/crew-sprite.png';
import { studioUser } from '../data';
import { useScenario } from '../demo/scenario';
import {
  DELTA_PATH, NUDGES, NUDGE_TOAST, PERIODS, STATE_LABEL, attentionFor, crewFor, greeting, resultsFor, summaryFor, tilesFor,
  type ChoiceResult, type Crop, type CrewPeriod,
} from './data';
import { reply, type ChoiceOption, type Reply } from './replies';
import './overview-live.css';

const THINK_MS = 650;

type Msg =
  | { id: number; role: 'me'; text: string }
  | { id: number; role: 'bot'; pending: true }
  | { id: number; role: 'bot'; reply: Reply; picked?: string }
  | { id: number; role: 'bot'; result: ChoiceResult; undone?: boolean };

/** A tiny trend line with an end dot. */
export function Spark({ series }: { series: number[] }) {
  const hi = Math.max(...series);
  const lo = Math.min(...series);
  const pts = series.map((v, i) => [(i / (series.length - 1)) * 232 + 2, 50 - ((v - lo) / (hi - lo || 1)) * 42] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1]!;
  return (
    <svg className="shp-spark" viewBox="0 0 240 56" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L${lx} 56 L2 56Z`} className="shp-spark-fill" />
      <path d={line} className="shp-spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="4" className="shp-spark-dot" />
    </svg>
  );
}

function Avatar({ crop }: { crop: Crop }) {
  return (
    <span className="shp-av" aria-hidden="true">
      <img src={crewSprite} alt="" style={{ width: crop.imgW, height: crop.imgH, left: crop.left, top: crop.top }} />
    </span>
  );
}

function Choice({ question, options, picked, onPick }: { question: string; options: ChoiceOption[]; picked?: string; onPick: (id: string, title: string) => void }) {
  return (
    <div className={`shp-choice${picked ? ' is-done' : ''}`} role="group" aria-label={question}>
      <div className="shp-choice-q">{question}</div>
      {options.map((o, i) => (
        <button key={o.id + i} type="button" className={`shp-opt${picked === o.id ? ' is-picked' : ''}`} disabled={!!picked} data-choice-key={i + 1} onClick={() => onPick(o.id, o.title)}>
          <span className="shp-key">{i + 1}</span>
          <span><b>{o.title}</b>{o.hint ? <span>{o.hint}</span> : null}</span>
        </button>
      ))}
    </div>
  );
}

export default function OverviewLive() {
  const scenario = useScenario();
  const summary = summaryFor(scenario);
  const attention = attentionFor(scenario);
  const tiles = tilesFor(scenario);
  const crew = crewFor(scenario);
  const results = resultsFor(scenario);
  const navigate = useNavigate();
  const [thread, setThread] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [period, setPeriod] = useState<CrewPeriod>('hour');
  const [acted, setActed] = useState<string[]>([]);
  const seq = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const chatting = thread.length > 0;
  const nudges = useMemo(() => NUDGES.filter((n) => !acted.includes(n.id)), [acted]);
  const reduced = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  const first = studioUser.name.split(' ')[0];

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  // The demo card changed: drop the old thread so no stale numbers stay on screen.
  useEffect(() => {
    timers.current.forEach(window.clearTimeout);
    setThread([]);
    setActed([]);
  }, [scenario]);
  useEffect(() => {
    if (chatting) endRef.current?.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', block: 'end' });
  }, [thread, chatting, reduced]);

  const nextId = () => ++seq.current;

  /** Show the typing dots, then swap in the answer. */
  const answer = useCallback((make: () => Omit<Msg, 'id'>) => {
    const id = ++seq.current;
    setThread((t) => [...t, { id, role: 'bot', pending: true }]);
    timers.current.push(window.setTimeout(() => setThread((t) => t.map((m) => (m.id === id ? ({ id, ...make() } as Msg) : m))), reduced ? 0 : THINK_MS));
  }, [reduced]);

  const ask = useCallback((text: string) => {
    const q = text.trim();
    if (!q) return;
    setThread((t) => [...t, { id: ++seq.current, role: 'me', text: q }]);
    answer(() => ({ role: 'bot', reply: reply(q, nudges, scenario) }));
  }, [answer, nudges, scenario]);

  const pick = (msgId: number, optionId: string, title: string) => {
    setThread((t) => t.map((m) => (m.id === msgId && 'reply' in m ? { ...m, picked: optionId } : m)));
    setThread((t) => [...t, { id: nextId(), role: 'me', text: title }]);
    if (optionId.startsWith('nudge:')) {
      const id = optionId.slice(6);
      setActed((a) => (a.includes(id) ? a : [...a, id]));
      answer(() => ({ role: 'bot', result: { text: NUDGE_TOAST[id] ?? 'Done.' } }));
      return;
    }
    const result: ChoiceResult = optionId.startsWith('open:')
      ? { text: 'Opening it now.', to: { label: 'Open', href: optionId.slice(5) } }
      : results[optionId] ?? { text: 'Done.' };
    answer(() => ({ role: 'bot', result }));
  };

  // Number keys choose an option of the latest open question.
  useEffect(() => {
    if (!chatting) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (!n) return;
      const open = document.querySelectorAll('.shp-choice:not(.is-done)');
      (open[open.length - 1]?.querySelector(`[data-choice-key="${n}"]`) as HTMLElement | null)?.click();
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
  const reset = () => {
    timers.current.forEach(window.clearTimeout);
    setThread([]);
  };

  const composer = (
    <form className="shp-composer" onSubmit={submit} autoComplete="off">
      <div className="shp-box">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask anything, or tell Sherpa what to change..." aria-label="Ask Sherpa" />
        <button type="submit" className="shp-send" aria-label="Send" disabled={!draft.trim()}><Icon name="ArrowUp" size="sm" color="currentColor" /></button>
      </div>
    </form>
  );

  return (
    <div className={`shp${chatting ? ' is-chatting' : ''}`}>
      {chatting ? (
        <div className="shp-topbar">
          <button type="button" className="shp-back" onClick={reset}><Icon name="ArrowLeft" size="sm" color="currentColor" /> Overview</button>
          <span>Sherpa works from your live workspace data</span>
        </div>
      ) : (
        <header className="shp-hero">
          <h1>{greeting()}, {first}.</h1>
          <p className="shp-status">
            <button type="button" onClick={() => ask(`Why is health ${summary.health}?`)}>Health {summary.health} · {summary.healthLabel}</button>
            {' '}· {summary.needYou} things need you · {summary.waitingOnHumans} waiting on Humans · {summary.solvedPct}% solved by digital workers
          </p>
        </header>
      )}

      {chatting ? (
        <>
          <div className="shp-thread" aria-live="polite">
            {thread.map((m) => {
              if (m.role === 'me') return <div key={m.id} className="shp-msg shp-me"><p>{m.text}</p></div>;
              if ('pending' in m) {
                return (
                  <div key={m.id} className="shp-msg shp-bot">
                    <div className="shp-who">Sherpa</div>
                    <span className="shp-typing" aria-label="Sherpa is thinking"><i /><i /><i /></span>
                  </div>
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
                        {m.result.undo && !m.undone ? <button type="button" className="shp-link" onClick={() => setThread((t) => t.map((x) => (x.id === m.id ? { ...x, undone: true } as Msg : x)))}>Undo</button> : null}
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
      ) : (
        <>
          {composer}
          <p className="shp-fine">Sherpa works from your live workspace data. Check anything before you act on it.</p>

          <section className="shp-card shp-attn" aria-labelledby="shp-attn-h">
            <div className="shp-sec-h">
              <h2 id="shp-attn-h">Needs attention <span>{attention.length}</span></h2>
              <button type="button" className="shp-link" onClick={() => ask('Show everything that needs my attention')}>View all</button>
            </div>
            {attention.map((r) => (
              <button key={r.id} type="button" className="shp-row" onClick={() => ask(r.ask)}>
                <span className="shp-ico">{r.alert ? <i className="shp-dot" aria-hidden="true" /> : null}<Icon name={r.icon} size="md" color="currentColor" /></span>
                <span className="shp-row-t"><b>{r.title}</b><span>{r.detail}</span></span>
                <span className="shp-row-v">{r.value}</span>
                <Icon name="ChevronRight" size="sm" color="var(--color-icon-secondary)" />
              </button>
            ))}
          </section>

          <section aria-labelledby="shp-wk-h">
            <div className="shp-sec-h shp-sec-flush">
              <h2 id="shp-wk-h">This week <small>· vs the 7 days before</small></h2>
              <button type="button" className="shp-link" onClick={() => navigate('/discover/monitor')}>Open Monitor →</button>
            </div>
            <div className="shp-tiles">
              {tiles.map((t) => (
                <button key={t.id} type="button" className="shp-card shp-tile" onClick={() => ask(t.ask)}>
                  <span className="shp-tile-k">{t.label}</span>
                  <span className="shp-tile-big">
                    <b className="num">{t.value}</b>
                    <span className="shp-delta num">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-label={t.dir}><path d={DELTA_PATH[t.dir]} /></svg>
                      {t.change}
                    </span>
                  </span>
                  <span className="shp-tile-basis">{t.basis}</span>
                  <Spark series={t.series} />
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="shp-crew-h">
            <div className="shp-sec-h shp-sec-flush">
              <h2 id="shp-crew-h">Your crew</h2>
              <div className="shp-seg" role="group" aria-label="Handled in the last">
                {PERIODS.map((p) => <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</button>)}
              </div>
            </div>
            <ul className="shp-card shp-crew">
              {crew.map((w) => (
                <li key={w.id}>
                  <button type="button" onClick={() => ask(`Tell me about ${w.name}`)}>
                    <Avatar crop={w.crop} />
                    <span className="shp-crew-n">{w.name}</span>
                    <span className={`shp-state is-${w.status}`}>{STATE_LABEL[w.status]}</span>
                    <span className="shp-crew-s num"><b>{w.handled[period]}</b> handled</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <p className="shp-foot">Example data. Figures are illustrative until a workspace is connected.</p>
        </>
      )}
    </div>
  );
}
