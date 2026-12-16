import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { BEAT } from './beat';
import { finalState, initialState, sceneOf, type FlowState } from './flowState';
import { playFlow } from './flowScript';
import { FLOW_ICONS } from './flowIcons';
import type { FlowConfig } from './flowTypes';
import { ENDING, FRAME, SOURCE, WORKER_CARD, estimateTagWidth, layoutFlow, lengthOf } from './geometry';
import { Rings, ShapeSvg, TagGlyph, Zzz, useFitScale, usePointerGlow, useSeen } from './parts';
import { usePlayer } from './usePlayer';
import './digits-flow.css';

/*
  A worker's "how it works", played: a request arrives from a source, a ticket is opened, the worker wakes and works through its steps, and
  the request ends (and, when another worker finished it, the result comes back to Concierge). The picture is drawn from one `FlowState`;
  the story that changes it is flowScript.ts; the words, shape, colours and endings are the `flow` config (flows/). Motion is transform,
  opacity and stroke-dashoffset. Reduced motion shows the finished frame.

  Pass the `flow` and the `scene` to play. It plays from the start whenever `scene` changes, and the first time the picture is on screen.
*/

const LINE_MS = [BEAT.lineIn, BEAT.lineTicket, BEAT.lineOut] as const;
const COMET_LEN = 24;
const dotsOf = (route: { startX: number; startY: number; x: number; y: number }): [number, number][] => [[route.startX, route.startY], [route.x, route.y]];

export function FlowScene({ flow, scene, className }: { flow: FlowConfig; scene?: string; className?: string }) {
  const chosen = scene ?? flow.scenes[0]!.key;
  const reduced = Boolean(useReducedMotion());
  const player = usePlayer<FlowState, string>({
    first: chosen, initial: (key) => initialState(flow, key), final: (key) => finalState(flow, key), script: (key, ctx) => playFlow(flow, key, ctx), reduced, loop: true,
  });
  const { state, play } = player;
  const sc = sceneOf(flow, state.scene);
  const source = flow.sources.find((item) => item.key === sc.source) ?? flow.sources[0]!;
  const ending = flow.endings.find((item) => item.key === sc.ending) ?? flow.endings[0]!;

  const board = useRef<HTMLDivElement>(null);
  const scale = useFitScale(board);
  const seen = useSeen(board);
  const glow = usePointerGlow(scale);

  // The card grows to fit the widest step, so measure the step tags once they are on screen.
  const tagEls = useRef<(HTMLDivElement | null)[]>([]);
  const [widest, setWidest] = useState(() => Math.max(...flow.steps.map(estimateTagWidth)));
  useLayoutEffect(() => {
    const measured = Math.max(...tagEls.current.map((el) => el?.offsetWidth ?? 0));
    if (measured > 0) setWidest(measured); else setWidest(Math.max(...flow.steps.map(estimateTagWidth)));
  }, [flow.id]);
  const layout = useMemo(() => layoutFlow(flow, widest), [flow, widest]);

  // Play when it first comes into view, and again whenever the chosen request changes.
  const started = useRef(false);
  useEffect(() => {
    if (!seen) return;
    if (!started.current || chosen !== player.key) { started.current = true; play(chosen); }
  }, [seen, chosen, flow.id]);

  const inRoute = layout.ins[source.key]!;
  const outRoute = layout.outs[ending.key]!;
  const routes = [inRoute, layout.mid, outRoute];
  const lengths = useMemo(() => routes.map((route) => lengthOf(route.d)), [inRoute.d, layout.mid.d, outRoute.d]);
  const dots = [...dotsOf(inRoute), ...dotsOf(layout.mid), [outRoute.startX, outRoute.startY] as [number, number], [outRoute.x, outRoute.y] as [number, number]];
  const words = sc.text.split(' ');
  const theme = { ...flow.theme, ...sc.theme };
  const stageStyle = { transform: `scale(${scale})`, '--fs-digit': flow.theme.digit, '--fs-pat': flow.theme.pat, '--fs-lc': theme.lc, '--fs-cc': theme.cc, '--fs-rt': theme.rt, '--fs-rb': theme.rb } as CSSProperties;
  const { digit } = flow;
  const SourceIcon = FLOW_ICONS[source.icon];
  const asleep = state.digit === 'sleep';

  return (
    <div className={`fs${className ? ` ${className}` : ''}`}>
      <div className="fs-board" ref={board} role="img" aria-label={flow.label} {...glow}>
        <div className="fs-sizer" style={{ height: FRAME.h * scale }}>
          <div className="fs-stage" style={stageStyle}>
            <Rings paths={flow.pattern.paths} transform={flow.pattern.transform} opacity={flow.pattern.opacity ?? 0.1} pulse={state.ripple} reduced={reduced} />

            <svg className="fs-wires" viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} width={FRAME.w} height={FRAME.h} aria-hidden="true">
              <defs>
                <filter id={`fs-glow-${flow.id}`} filterUnits="userSpaceOnUse" x="0" y="0" width={FRAME.w} height={FRAME.h}><feGaussianBlur stdDeviation="1.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              {layout.base.map((d) => <path key={d} className="fs-w-base" d={d} />)}
              {routes.map((route, i) => (
                <path
                  key={`on-${i}-${route.d}`} className="fs-w-on" d={route.d}
                  style={{ strokeDasharray: lengths[i], strokeDashoffset: state.lines[i] ? 0 : lengths[i], transitionDuration: `${LINE_MS[i]}ms`, transitionProperty: state.lines[i] ? 'stroke-dashoffset' : 'none', transitionTimingFunction: 'cubic-bezier(.4,0,.2,1)' }}
                />
              ))}
              <g filter={`url(#fs-glow-${flow.id})`}>
                {routes.map((route, i) => {
                  const run = state.comet?.line === i ? state.comet : null;
                  return (
                    <path
                      key={`c-${i}-${run?.id ?? 0}-${route.d}`} className={`fs-comet${run ? ` is-run is-${run.dir}` : ''}`} d={route.d}
                      style={{ strokeDasharray: `${COMET_LEN} ${lengths[i]! + COMET_LEN}`, '--fs-len': lengths[i], ...(run ? { '--fs-ms': `${run.ms}ms`, '--fs-ease': run.ease } : {}) } as CSSProperties}
                    />
                  );
                })}
              </g>
              {dots.map(([cx, cy], i) => <circle key={i} className={`fs-nd${state.dots[i] ? ' is-on' : ''}`} cx={cx} cy={cy} r="2" />)}
            </svg>

            {/* Sources: the one this request arrives from lights up; the others are greyed out */}
            {flow.sources.map((item) => {
              const mine = item.key === source.key;
              const on = mine && state.sourceOn;
              const Icon = FLOW_ICONS[item.icon];
              return (
                <div key={item.key} className={`fs-src${on ? ' is-on' : ''}${mine ? '' : ' is-off'}`} style={{ left: SOURCE.left, width: SOURCE.w, height: SOURCE.h, top: layout.sourceTop[item.key] }}>
                  {mine && state.ping ? <span key={state.ping} className="fs-ping" aria-hidden="true" /> : null}
                  <span className="fs-si"><Icon /></span>
                  <span>{item.label}</span>
                </div>
              );
            })}

            {/* The ticket */}
            <div className="fs-msg" />
            <div className={`fs-abs fs-fx${state.card ? ' is-in' : ''}`} style={{ inset: 0 }}>
              <div className="fs-mhead"><span>{sc.header}</span><span className="fs-si"><SourceIcon /></span></div>
              <div className="fs-divider" />
            </div>
            <p className="fs-quote">
              {words.map((word, i) => <span key={i}><span className={`fs-w${i < state.words ? ' is-in' : ''}`}>{word}</span>{i < words.length - 1 ? ' ' : ''}</span>)}
            </p>
            <div className={`fs-person fs-fade${state.person ? ' is-in' : ''}`}>
              {sc.initials ? <span className="fs-av">{sc.initials}</span> : null}<span>{sc.name}</span>
            </div>

            {/* The worker: asleep until a request arrives, its card only shows while it works */}
            <div className={`fs-wcard${state.cardLive ? ' is-live' : ''}`} style={{ left: WORKER_CARD.left, width: layout.cardRight - WORKER_CARD.left }} />
            <div
              key={state.digit === 'wake' ? 'wake' : 'rest'}
              className={`fs-dg${asleep ? ' is-sleep' : state.digit === 'wake' ? ' is-wake' : state.digit === 'work' ? ' is-work' : ''}`}
              style={{ left: digit.x, top: digit.y, width: digit.w, height: digit.h }}
            >
              <ShapeSvg parts={digit.shape} w={digit.w} h={digit.h} />
              <span className="fs-eyes" style={{ left: digit.eyes.x, top: digit.eyes.y, height: digit.eyes.h, gap: digit.eyes.gap }}>
                <i style={{ width: digit.eyes.w, height: digit.eyes.h, borderRadius: digit.eyes.r }} /><i style={{ width: digit.eyes.w, height: digit.eyes.h, borderRadius: digit.eyes.r }} />
              </span>
            </div>
            <Zzz on={asleep} style={{ left: digit.x + digit.w - 4, top: digit.y - 34 }} />
            {flow.steps.map((label, i) => {
              const mode = state.tags[i]!;
              return (
                <div
                  key={label} ref={(node) => { tagEls.current[i] = node; }}
                  className={`fs-tag${mode !== 'off' ? ' is-in' : ''}${mode === 'done' || mode === 'settle' ? ' is-done' : ''}${mode === 'settle' ? ' is-settle' : ''}${mode === 'skip' ? ' is-skip' : ''}`}
                  style={{ left: layout.tagLeft, top: layout.tagTop[i] }}
                >
                  <TagGlyph /><span className="fs-tl">{label}</span>
                </div>
              );
            })}

            {/* Endings: the request's own ending waits, the rest are disabled */}
            {flow.endings.map((item) => {
              const mine = item.key === ending.key;
              const on = mine && state.endOn;
              const became = Boolean(item.becomes) && state.revealed && mine;
              const Icon = FLOW_ICONS[became ? item.becomes!.icon : item.icon];
              return (
                <div key={item.key} className={`fs-end is-${item.kind}${on ? ' is-on' : ''}${mine ? '' : ' is-off'}`} style={{ left: ENDING.left, width: ENDING.w, height: ENDING.h, top: layout.endTop[item.key] }}>
                  <span className="fs-ico"><Icon /></span>
                  <span key={`${item.key}-${state.pop}`} className={`fs-et${became && state.pop ? ' fs-pop' : ''}`}>{became ? item.becomes!.title : item.title}</span>
                  <span className="fs-es">{item.sub}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="fs-caption" role="status" aria-live="polite"><span key={state.caption} className="fs-caption-t">{state.caption || ' '}</span></p>
    </div>
  );
}

