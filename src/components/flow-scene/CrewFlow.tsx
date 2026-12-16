import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { CREW_BEAT } from './beat';
import { playCrew } from './crewScript';
import { finalCrewState, initialCrewState, involvedIn, requestOf, type CrewState } from './crewState';
import type { CrewConfig } from './crewTypes';
import { conciergeFlow } from './flows/concierge';
import { FLOW_ICONS } from './flowIcons';
import { CY, FRAME, curve, lengthOf, spread } from './geometry';
import { ShapeSvg, TagGlyph, Zzz, useFitScale, usePointerGlow, useSeen } from './parts';
import { usePlayer } from './usePlayer';
import './digits-flow.css';
import './crew-flow.css';

/*
  "How digital workers work together", played: an employee asks in a channel, Employee Concierge understands and routes the request to the
  right worker with the brief, the worker hands the result back, and Concierge replies in the same chat. If the worker cannot finish, your team
  gets it with a summary. The picture is drawn from one `CrewState`; the story is crewScript.ts; the words are the `crew` config (flows/crew.ts).
  Pass the `crew` and the request key to play. `teamName` replaces "Your team" with the team's own name.
*/

const CH = { small: 34, large: 140, gap: 10, left: 64, w: 130 } as const;
const COMET_LEN = 24;
const CONCIERGE = { cx: 521, cardRight: 569, digit: conciergeFlow.digit, theme: conciergeFlow.theme };
const CREW_X = 698.83;
const HAND_X = 860.83;
const DOT_GRID = 19;

export function CrewFlow({ crew, scene, teamName, className }: { crew: CrewConfig; scene?: string; teamName?: string; className?: string }) {
  const chosen = scene ?? crew.requests[0]!.key;
  const reduced = Boolean(useReducedMotion());
  const player = usePlayer<CrewState, string>({
    first: chosen, initial: (key) => initialCrewState(crew, key), final: (key) => finalCrewState(crew, key), script: (key, ctx) => playCrew(crew, key, ctx), reduced, loop: true,
  });
  const { state, play } = player;
  const req = requestOf(crew, state.scene);
  const involved = involvedIn(req);
  const channel = crew.channels.find((c) => c.key === req.channel)!;

  const board = useRef<HTMLDivElement>(null);
  const scale = useFitScale(board);
  const seen = useSeen(board);
  const glow = usePointerGlow(scale);
  const started = useRef(false);
  useEffect(() => {
    if (!seen) return;
    if (!started.current || chosen !== player.key) { started.current = true; play(chosen); }
  }, [seen, chosen, crew.id]);

  // Layout: the channel it came from opens into the employee card; the other channels stay small.
  const layout = useMemo(() => {
    let y = CY - (CH.large + (crew.channels.length - 1) * (CH.small + CH.gap)) / 2;
    let openY = CY;
    const top: Record<string, number> = {};
    crew.channels.forEach((c) => { const h = c.key === req.channel ? CH.large : CH.small; top[c.key] = y; if (c.key === req.channel) openY = y + h / 2; y += h + CH.gap; });
    const crewY = spread(crew.crew.length, 64);
    const outs = Object.fromEntries(crew.crew.map((m, i) => [m.key, curve(CONCIERGE.cardRight, CY, 712, crewY[i]!)]));
    const inD = curve(194, openY, 259.48, CY);
    const mid = `M437.68,${CY} H${CONCIERGE.digit.x}`;
    const from = crewY[crew.crew.findIndex((m) => m.key === req.worker)]!;
    const to = crewY[crew.crew.findIndex((m) => m.key === 'team')]!;
    const g = 20; const rr = 9;
    const hand = `M${HAND_X},${from} H${HAND_X + g - rr} Q${HAND_X + g},${from} ${HAND_X + g},${from + rr} V${to - rr} Q${HAND_X + g},${to} ${HAND_X + g - rr},${to} H${HAND_X}`;
    return { top, crewY, outs, inD, mid, hand, base: [inD, mid, `M548.64,${CY} H${CONCIERGE.cardRight}`, ...Object.values(outs)] };
  }, [crew, req.channel, req.worker]);
  const routes = [layout.inD, layout.mid, layout.outs[req.worker]!];
  const lengths = useMemo(() => routes.map(lengthOf), [layout.inD, layout.mid, layout.outs[req.worker]]);
  const handLength = useMemo(() => lengthOf(layout.hand), [layout.hand]);
  const lineMs = [CREW_BEAT.lineIn, CREW_BEAT.lineTicket, CREW_BEAT.lineOut];

  // The summary chip travels the handover route.
  const chip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!state.chip || reduced || !chip.current || typeof document === 'undefined') return undefined;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', layout.hand);
    const el = chip.current; const total = path.getTotalLength(); const t0 = performance.now(); const ms = state.chip.ms; let frame = 0;
    el.classList.add('is-go');
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms); const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2; const p = path.getPointAtLength(total * e);
      el.style.left = `${p.x}px`; el.style.top = `${p.y}px`;
      if (k < 1) frame = requestAnimationFrame(step); else el.classList.remove('is-go');
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [state.chip?.id]);

  // A wave runs through the dots from Concierge outwards when it wakes and at key moments.
  const waveEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!state.wave || reduced || !waveEl.current) return undefined;
    const el = waveEl.current; const t0 = performance.now(); const s = state.wave.strength; let frame = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1500);
      el.style.setProperty('--rr', `${30 + k * 640}px`); el.style.opacity = (s * Math.sin(Math.PI * Math.min(1, k * 1.2)) * 0.9).toFixed(3);
      if (k < 1) frame = requestAnimationFrame(step); else el.style.opacity = '0';
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [state.wave?.id]);

  // Concierge's steps are centred over it, one at a time.
  const tagEls = useRef<(HTMLDivElement | null)[]>([]);
  const [tagW, setTagW] = useState<number[]>(() => crew.steps.map((s) => Math.round(s.length * 5.9 + 30)));
  useLayoutEffect(() => { const m = tagEls.current.map((el, i) => el?.offsetWidth || tagW[i]!); setTagW(m); }, [crew.id]);

  const { digit, theme } = CONCIERGE;
  const asleep = state.digit === 'sleep';
  const ChannelIcon = FLOW_ICONS[channel.icon];
  const stageStyle = { transform: `scale(${scale})`, '--fs-digit': theme.digit } as CSSProperties;

  return (
    <div className={`cf${className ? ` ${className}` : ''}`}>
      <div className="cf-board" ref={board} role="img" aria-label="Animated diagram: an employee asks, Employee Concierge understands and routes the request to the right worker, the worker hands back the result and Concierge replies in the same chat. If a worker cannot finish, your team gets it with a summary." {...glow}>
        <div className="cf-sizer" style={{ height: FRAME.h * scale }}>
          <div className="cf-stage" style={stageStyle}>
            <div className="cf-dots is-base" style={{ backgroundSize: `${DOT_GRID}px ${DOT_GRID}px` }} />
            <div className="cf-dots is-wave" ref={waveEl} />
            <div className="cf-dots is-hot fs-hot" />

            <svg className="cf-wires" viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} width={FRAME.w} height={FRAME.h} aria-hidden="true">
              <defs>
                <filter id={`cf-glow-${crew.id}`} filterUnits="userSpaceOnUse" x="0" y="0" width={FRAME.w} height={FRAME.h}><feGaussianBlur stdDeviation="1.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              {layout.base.map((d) => <path key={d} className="cf-w-base" d={d} />)}
              {routes.map((d, i) => {
                const handed = state.stroke[i] === 'hand';
                return (
                  <path
                    key={`on-${i}-${d}`} className={`cf-w-on is-${state.stroke[i]}`} d={d}
                    style={{ strokeDasharray: handed ? '4 4' : lengths[i], strokeDashoffset: state.lines[i] || handed ? 0 : lengths[i], transitionDuration: `${lineMs[i]}ms`, transitionProperty: state.lines[i] ? 'stroke-dashoffset, stroke' : 'stroke' }}
                  />
                );
              })}
              <path className={`cf-w-hand${state.hand ? ' is-on' : ''}`} d={layout.hand} />
              <g filter={`url(#cf-glow-${crew.id})`}>
                {routes.map((d, i) => {
                  const run = state.comet && state.comet.kind !== 'hand' && state.comet.line === i ? state.comet : null;
                  return (
                    <path
                      key={`c-${i}-${run?.id ?? 0}-${d}`} className={`cf-comet${run ? ` is-run is-${run.dir} k-${run.kind}` : ''}`} d={d}
                      style={{ strokeDasharray: `${COMET_LEN} ${lengths[i]! + COMET_LEN}`, '--fs-len': lengths[i], ...(run ? { '--fs-ms': `${run.ms}ms` } : {}) } as CSSProperties}
                    />
                  );
                })}
                {state.comet?.kind === 'hand' ? (
                  <path
                    key={`h-${state.comet.id}`} className="cf-comet is-run is-out k-hand" d={layout.hand}
                    style={{ strokeDasharray: `${COMET_LEN} ${handLength + COMET_LEN}`, '--fs-len': handLength, '--fs-ms': `${state.comet.ms}ms` } as CSSProperties}
                  />
                ) : null}
              </g>
            </svg>

            {/* Channels: the one the employee asked in opens into the employee card */}
            {crew.channels.map((c) => {
              const open = c.key === req.channel;
              const Icon = FLOW_ICONS[c.icon];
              return (
                <div key={c.key} className={`cf-chc${open ? ' is-open' : ''}${open && state.channelOn ? ' is-on' : ''}${open && state.ping && state.channelOn ? ` is-ping${state.pingAnswer ? ' is-ans' : ''}` : ''}`} style={{ left: CH.left, width: CH.w, top: layout.top[c.key] }}>
                  <div className="cf-hd"><span className="cf-si"><Icon /></span><span>{c.label}</span></div>
                  <div className="cf-bd"><div className="cf-eav">{open ? req.initials : ''}</div><div className="cf-enm">{open ? req.name : ''}</div><div className="cf-erl">Employee</div></div>
                  {open && state.ping ? <span key={`${state.ping}-${state.pingAnswer}`} className={`cf-ping${state.pingAnswer ? ' is-ans' : ''}`} aria-hidden="true" /> : null}
                </div>
              );
            })}

            {/* The ticket, and Concierge's reply under it */}
            <div className="cf-msg" />
            <div className={`cf-abs cf-fx${state.card ? ' is-in' : ''}`} style={{ inset: 0 }}>
              <div className="cf-mhead"><span>{req.header}</span><span className="cf-si"><ChannelIcon /></span></div>
              <div className="cf-divider" />
            </div>
            <p className="cf-quote">
              {req.text.split(' ').map((word, i, all) => <span key={i}><span className={`cf-w${i < state.words ? ' is-in' : ''}`}>{word}</span>{i < all.length - 1 ? ' ' : ''}</span>)}
            </p>
            <div className={`cf-person cf-fade${state.person ? ' is-in' : ''}`}><span className="cf-av">{req.initials}</span><span>{req.name}</span></div>
            <div className={`cf-reply${state.reply ? ' is-in' : ''}${req.team ? ' is-team' : ''}`}>
              <b><span className="cf-si"><FLOW_ICONS.concierge /></span>Concierge</b>
              <span>{req.reply}</span><br />
              <span className="cf-ok">{req.team ? 'With your team' : 'Resolved in the same chat'}</span>
            </div>

            {/* Concierge */}
            <div className={`cf-wcard${state.cardLive ? ' is-live' : ''}`} />
            <div key={state.digit === 'wake' ? 'wake' : 'rest'} className={`cf-dg${asleep ? ' is-sleep' : state.digit === 'wake' ? ' is-wake' : state.digit === 'work' ? ' is-work' : ''}`} style={{ left: digit.x, top: digit.y, width: digit.w, height: digit.h }}>
              <ShapeSvg parts={digit.shape} w={digit.w} h={digit.h} />
              <span className="cf-eyes" style={{ left: digit.eyes.x, top: digit.eyes.y, height: digit.eyes.h, gap: digit.eyes.gap }}>
                <i style={{ width: digit.eyes.w, height: digit.eyes.h, borderRadius: digit.eyes.r }} /><i style={{ width: digit.eyes.w, height: digit.eyes.h, borderRadius: digit.eyes.r }} />
              </span>
            </div>
            <Zzz on={asleep} style={{ left: 556, top: 160 }} />
            {crew.steps.map((label, i) => {
              const mode = state.tags[i]!;
              return (
                <div key={label} ref={(node) => { tagEls.current[i] = node; }} className={`cf-tag${mode !== 'off' ? ' is-in' : ''}${mode === 'done' || mode === 'settle' ? ' is-done' : ''}${mode === 'settle' ? ' is-settle' : ''}`} style={{ left: CONCIERGE.cx - (tagW[i] ?? 60) / 2 }}>
                  <TagGlyph /><span className="cf-tl">{label}</span>
                </div>
              );
            })}

            {/* The crew: your knowledge, the workers, your team */}
            {crew.crew.map((m, i) => {
              const mine = involved.includes(m.key);
              const live = state.members[m.key]!;
              const Icon = FLOW_ICONS[m.icon];
              const isTeam = m.key === 'team';
              return (
                <div key={m.key} className={`cf-crew${mine ? '' : ' is-off'}${live.mode === 'busy' ? ' is-busy' : ''}${live.mode === 'done' ? ' is-done' : ''}${live.mode === 'read' ? ' is-read' : ''}${live.mode === 'stop' ? ' is-stop' : ''}${live.teamOn ? ' is-team-on' : ''}`} style={{ left: CREW_X, top: layout.crewY[i]! - 22 }}>
                  <span className="cf-ico"><Icon /></span>
                  <span className="cf-et">{isTeam && teamName ? teamName : m.title}</span>
                  <span className="cf-es"><TagGlyph /><span>{live.sub}</span></span>
                  {isTeam ? (
                    <div className="cf-sum">{(req.summary ?? []).map((line, n) => <div key={line} className={`cf-sl${n < state.summary ? ' is-in' : ''}`}>{line}</div>)}</div>
                  ) : null}
                </div>
              );
            })}
            <div className="cf-hchip" ref={chip} aria-hidden="true">
              <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><rect x="3" y="2" width="10" height="12" rx="2" /><path d="M5.5 6h5M5.5 9h5M5.5 12h3" /></svg>Summary
            </div>
          </div>
        </div>
      </div>
      <div className="cf-foot">
        <p className="cf-caption" role="status" aria-live="polite"><span key={state.caption} className="cf-caption-t">{state.caption || ' '}</span></p>
        <div className="cf-legend" aria-hidden="true"><span><i className="is-req" />Request</span><span><i className="is-ans" />Answer</span><span><i className="is-hand" />Handover</span></div>
      </div>
    </div>
  );
}
