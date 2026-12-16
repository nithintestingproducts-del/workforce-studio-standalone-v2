import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  HUMAN_SOURCES, PATH_COPY, SIM_WORKERS, flowCounts, openByPath, unassigned,
  type OpenItem, type Scenario, type SimWorker, type StreamItem,
} from './pulse';
import { EASE, Info, Num, rise, stagger } from './liveParts';
import { WORKER_META, type WorkerKey } from './shared';

const OUTCOME_COLOR = { auto: 'var(--ch-1)', assist: 'var(--ch-2)', human: 'var(--ch-4)' };
const TOP_CHANNELS = 3;
const BUMP_MS = 1600;
const PATH_NAME = { auto: 'Autonomous', assist: 'Human assisted', human: 'Human only' } as const;
const PATH_WHERE = {
  auto: 'with a Digital Worker or waiting on the requester',
  assist: 'waiting for a Human approval',
  human: 'with a Human',
} as const;

interface Spot { l: number; r: number; y: number }
interface Ribbon { a: string; b: string; v: number; c: string; lab: string }
interface Pill { id: string; k: string; name: string; n: number; wc: number; fs: number; names: string }

export interface FlowProps {
  items: StreamItem[];
  scope: WorkerKey[];
  running: Record<string, boolean>;
  open: (key: string) => void;
  openRows: OpenItem[];
  showRows: (title: string, desc: string, rows: OpenItem[]) => void;
  live: boolean;
  now: number;
  scenario?: Scenario;
}

const Bold = ({ v }: { v: number }) => <b className="num">{v}</b>;
const Dot = ({ on }: { on: boolean }) => <span className={`lp-pdot${on ? ' is-on' : ''}`} title={on ? 'Running' : 'Idle'}><span className="sr-only">{on ? 'Running' : 'Idle'}</span></span>;

/** Where work goes: four columns of boxes joined by ribbons that are as wide as the work that flows through them. */
export function LiveFlow({ items, scope, running, open, openRows, showRows, live, now, scenario = 'live' }: FlowProps) {
  const reduce = useReducedMotion();
  const counts = flowCounts(items, live && now ? now : Infinity);
  const total = Math.max(1, counts.total);
  const workerTotal = (w: SimWorker) => counts.per[w].auto + counts.per[w].assist + counts.per[w].moved + counts.per[w].wip;
  const hasWc = scope.includes('wc');
  const workers = SIM_WORKERS.filter((w) => scope.includes(w));
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;

  const flowRef = useRef<HTMLDivElement>(null);
  const boxes = useRef<Record<string, HTMLElement | null>>({});
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  const setBox = (id: string, el: HTMLElement | null) => { boxes.current[id] = el; };

  const byPath = openByPath(openRows, { auto: counts.auto - counts.chat, assist: counts.assist, human: counts.humanDone }, scenario, live);
  const unassignedRows = unassigned([...byPath.assist, ...byPath.human]);
  const signature = JSON.stringify(counts) + byPath.auto.length + byPath.assist.length + byPath.human.length + unassignedRows.assist.length + unassignedRows.human.length;

  // Measure every box so the ribbons can be drawn between them; again once the entrance has settled, and on resize.
  useLayoutEffect(() => {
    const measure = () => {
      const base = flowRef.current?.getBoundingClientRect();
      if (!base) return;
      const next: Record<string, Spot> = {};
      for (const [id, el] of Object.entries(boxes.current)) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        next[id] = { l: r.left - base.left, r: r.right - base.left, y: r.top - base.top + r.height / 2 };
      }
      setSpots(next);
    };
    measure();
    const later = window.setTimeout(measure, 700);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (flowRef.current) observer?.observe(flowRef.current);
    return () => { observer?.disconnect(); window.clearTimeout(later); };
  }, [signature, hasWc, workers.length]);

  // The channels with work, busiest first: the top three, then "Others".
  const channels = counts.channels.filter((c) => c.n).sort((a, b) => b.n - a.n);
  const rest = channels.slice(TOP_CHANNELS);
  const pills: Pill[] = [
    ...channels.slice(0, TOP_CHANNELS).map((c) => ({ id: `ch-${c.c}`, k: `ch:${c.c}`, name: c.c, n: c.n, wc: c.wc, fs: c.fs, names: '' })),
    ...(rest.length ? [{ id: 'ch-rest', k: `cho:${rest.map((c) => c.c).join('|')}`, name: 'Others', n: rest.reduce((s, c) => s + c.n, 0), wc: rest.reduce((s, c) => s + c.wc, 0), fs: rest.reduce((s, c) => s + c.fs, 0), names: rest.map((c) => c.c).join(', ') }] : []),
  ];

  const ribbons: Ribbon[] = [];
  pills.forEach((p) => {
    if (hasWc) ribbons.push({ a: p.id, b: 'wc', v: p.wc, c: 'var(--ch-rest)', lab: `${p.wc} from ${p.name} to the Employee Concierge` });
    ribbons.push({ a: p.id, b: 'fs', v: p.fs, c: 'var(--ch-rest)', lab: `${p.fs} from ${p.name} raised in Freshservice` });
  });
  if (hasWc) {
    ribbons.push({ a: 'wc', b: 'auto', v: counts.chat, c: OUTCOME_COLOR.auto, lab: `${counts.chat} answered in chat` });
    workers.forEach((w) => ribbons.push({ a: 'wc', b: w, v: workerTotal(w), c: WORKER_META[w].color, lab: `Sent to ${WORKER_META[w].name}` }));
    ribbons.push({ a: 'wc', b: 'hu', v: counts.src.wc, c: OUTCOME_COLOR.human, lab: `${counts.src.wc} sent straight to a Human by the Concierge` });
  }
  ribbons.push({ a: 'fs', b: 'hu', v: counts.src.fs, c: OUTCOME_COLOR.human, lab: `${counts.src.fs} raised straight in Freshservice` });
  workers.forEach((w) => {
    const name = WORKER_META[w].name;
    ribbons.push({ a: w, b: 'auto', v: counts.per[w].auto, c: OUTCOME_COLOR.auto, lab: `${counts.per[w].auto} resolved by ${name} alone` });
    ribbons.push({ a: w, b: 'assist', v: counts.per[w].assist, c: OUTCOME_COLOR.assist, lab: `${counts.per[w].assist} resolved by ${name} after a Human approval` });
    ribbons.push({ a: w, b: 'hu', v: counts.per[w].moved, c: OUTCOME_COLOR.human, lab: `${counts.per[w].moved} ${name} could not resolve, passed to a Human` });
  });
  ribbons.push({ a: 'hu', b: 'human', v: counts.humanDone, c: OUTCOME_COLOR.human, lab: `${counts.humanDone} resolved by a Human` });
  const width = (v: number) => Math.max(1.5, Math.min(16, Math.round((v / total) * 44)));

  // A box whose number just went up shows "+n" beside it for a moment. Only while live.
  const previous = useRef<Record<string, number>>({});
  const bumps = useRef<Record<string, { d: number; v: number; until: number }>>({});
  const seen: Record<string, number> = {};
  useEffect(() => { previous.current = { ...previous.current, ...seen }; });
  const bumpFor = (key: string, value: number) => {
    seen[key] = value;
    const before = previous.current[key];
    const at = Date.now();
    if (live && before !== undefined && value > before && bumps.current[key]?.v !== value) bumps.current[key] = { d: value - before, v: value, until: at + BUMP_MS };
    const bump = bumps.current[key];
    return live && bump && bump.until > at ? bump : null;
  };

  const pill = (id: string, key: string, name: string, n: number, sub: ReactNode, cls = '', lead: ReactNode = null, foot: ReactNode = null, title?: string) => {
    const bump = bumpFor(key, n);
    return (
      <motion.div key={id} ref={(el) => setBox(id, el)} variants={rise(reduce)} className={`lp-pill${cls ? ` ${cls.split(' ').map((c) => `is-${c}`).join(' ')}` : ''}`}>
        <button type="button" className="lp-pill-h" onClick={() => open(key)} title={title} aria-label={`${name}: ${n} work items. Show them`}>
          {lead}
          <b>{name}</b>
          <span className="lp-pill-n">
            <b className="num"><Num value={n} /></b>
            {bump ? <span key={`${key}-${bump.v}`} className="lp-bump" aria-hidden="true">+{bump.d}</span> : null}
          </span>
        </button>
        <span className="lp-pill-sub">{sub}</span>
        {foot}
      </motion.div>
    );
  };

  const column = (children: ReactNode) => (
    <motion.div className="lp-fcol" variants={stagger(reduce, 0.04)} initial="initial" animate="animate">{children}</motion.div>
  );

  const resolvedLine = (path: 'auto' | 'assist' | 'human', n: number) => {
    const openN = byPath[path].length;
    return (
      <>
        <Bold v={Math.max(0, n - openN)} /> resolved
        {openN ? (
          <>
            {' · '}
            <button type="button" className="lp-pill-open" onClick={() => showRows(`${PATH_NAME[path]} · open`, `Open work items on this path: ${PATH_WHERE[path]}.`, byPath[path])} aria-label={`${openN} open ${PATH_NAME[path]} work items. Show them`}>
              <b className="num">{openN}</b> open
            </button>
          </>
        ) : null}
      </>
    );
  };
  const unassignedFoot = (path: 'assist' | 'human') => {
    const list = unassignedRows[path];
    if (!list.length) return null;
    return (
      <span className="lp-pill-foot">
        <button
          type="button"
          className="lp-unas"
          onClick={() => showRows(`${PATH_NAME[path]} · unassigned`, path === 'assist' ? 'Open work items waiting for a Human approval that no approver has picked up.' : 'Open work items in a group queue that no Human has picked up.', list)}
          aria-label={`${list.length} open ${PATH_NAME[path]} work items not assigned to anyone. Show them`}
        >
          <b className="num">{list.length}</b> unassigned
        </button>
      </span>
    );
  };
  const pathTitle = (n: number, tail: string) => `${pct(n)} of work items · ${tail}. Click to show the work items.`;

  const headings: [string, string?][] = [['Channel'], ['Way in'], ['Handled by'], ['Path', PATH_COPY.outcomes]];

  return (
    <div className="lp-flow-scroll">
      <div className="lp-flow" ref={flowRef}>
        <svg className="lp-flow-lines" aria-hidden="true">
          {ribbons.map((r, i) => {
            const from = spots[r.a];
            const to = spots[r.b];
            if (!r.v || !from || !to) return null;
            const mid = (from.r + to.l) / 2;
            const d = Math.abs(from.l - to.l) < 4
              ? `M${from.r} ${from.y} C${from.r + 44} ${from.y} ${to.r + 44} ${to.y} ${to.r} ${to.y}`
              : `M${from.r} ${from.y} C${mid} ${from.y} ${mid} ${to.y} ${to.l} ${to.y}`;
            return (
              <motion.path
                key={`${r.a}-${r.b}-${r.v}`}
                d={d}
                fill="none"
                stroke={r.c}
                strokeWidth={width(r.v)}
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.42 }}
                transition={reduce ? { duration: 0 } : { duration: 0.5, delay: 0.15 + i * 0.03, ease: EASE }}
              >
                <title>{r.lab}</title>
              </motion.path>
            );
          })}
        </svg>
        {headings.map(([label, tip]) => (
          <div key={label} className="lp-fcol-h lp-fcols-h">{label}{tip ? <Info label={label}>{tip}</Info> : null}</div>
        ))}
        {column(pills.map((p) => pill(
          p.id, p.k, p.name, p.n,
          p.names ? <span title={p.names}>{rest.length} more channels {'·'} {pct(p.n)}</span> : <>{pct(p.n)} of work items</>,
        )))}
        {column(
          <>
            {hasWc ? pill('wc', 'in:wc', 'Employee Concierge', counts.viaWc, <><Dot on={!!running.wc} /><Bold v={counts.chat} /> answered in chat {'·'} <Bold v={counts.passed} /> passed on</>, 'front') : null}
            {pill('fs', 'h:fs', 'Freshservice', counts.direct, <>raised directly {'·'} goes to a Human</>)}
          </>,
        )}
        {column(
          <>
            {workers.map((w) => pill(w, `w:${w}`, WORKER_META[w].name, workerTotal(w), (
              <><Dot on={!!running[w]} /><Bold v={counts.per[w].auto} /> auto {'·'} <Bold v={counts.per[w].assist} /> approval {'·'} <Bold v={counts.per[w].moved} /> to Human</>
            )))}
            {pill('hu', 'e:human', 'Human', counts.human, (
              <>
                {HUMAN_SOURCES.map((s, i) => (
                  <span key={s.k}>
                    {i ? ' · ' : ''}
                    <button type="button" className="lp-pill-lnk is-quiet" onClick={() => open(`h:${s.k}`)} title={s.long} aria-label={`${s.long}: ${counts.src[s.k]} work items. Show them`}>
                      {s.lab === 'Digital Workers' ? 'Workers' : s.lab} <b className="num">{counts.src[s.k]}</b>
                    </button>
                  </span>
                ))}
              </>
            ), 'hu', null, (
              <span className="lp-pill-foot">
                <span className="lp-hsplit-bar" role="img" aria-label={HUMAN_SOURCES.map((s) => `${s.lab} ${counts.src[s.k]}`).join(', ')}>
                  {HUMAN_SOURCES.map((s) => (counts.src[s.k] ? <i key={s.k} style={{ flexGrow: counts.src[s.k], background: s.c }} /> : null))}
                </span>
              </span>
            ))}
          </>,
        )}
        {column(
          <>
            {pill('auto', 'e:auto', 'Autonomous', counts.auto, resolvedLine('auto', counts.auto), 'auto go', null, null, pathTitle(counts.auto, 'no Human involved'))}
            {pill('assist', 'e:assist', 'Human assisted', counts.assist, resolvedLine('assist', counts.assist), 'assist go', null, unassignedFoot('assist'), pathTitle(counts.assist, 'a Digital Worker handles it and a Human approves it'))}
            {pill('human', 'e:human', 'Human only', counts.humanDone, resolvedLine('human', counts.humanDone), 'human go', null, unassignedFoot('human'), pathTitle(counts.humanDone, 'a Human handles it'))}
          </>,
        )}
      </div>
    </div>
  );
}
