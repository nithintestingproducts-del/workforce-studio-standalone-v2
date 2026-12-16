import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Badge, type Tone } from '../../../components/ui/Badge';
import logoSlack from '../../../assets/discover/logo-slack.png';
import logoTeams from '../../../assets/discover/logo-teams.png';
import { useOnScreen } from '../../../hooks/useOnScreen';
import { prefersReducedMotion } from '../useMotion';
import type { FunnelDiagram, FunnelSegment, PerformanceFunnel } from '../worker/overviewVisual';
import type { LogOutcome, LogRow, WorkerPage } from '../worker/data';
import { BookMark, EmailMark, LiveWorkerMark, PortalMark, TicketMark } from './LiveFlow';

const STEP_MS = 4500;
const SLIDE_MS = 220;
const DOT_COLORS = ['#62a1ff', '#4dc4aa', '#8372c1', '#e5ae61', '#003fd2'];
const VB_W = 500;
const VB_H = 480;

type WorkerMarkId = 'concierge' | 'resolver' | 'curator';
type Box = { id: string; x: number; y: number; w: number; h: number };
type OutcomeView = {
  id: string;
  title: string;
  metric: string;
  note?: string;
  tone?: FunnelSegment['tone'];
};
type FlowPath = { id: string; d: string };

function channelTitle(channels: string) {
  return channels.replace(/,\s*/g, ' & ');
}

function todayStat(logs: WorkerPage['logs']) {
  const chip = logs.filters.find((f) => f.id === 'closed');
  const [word, num] = chip?.label.split('·').map((part) => part.trim()) ?? [];
  const parsed = num ? Number(num.replace(/[^\d]/g, '')) : NaN;
  if (word && Number.isFinite(parsed)) return { count: parsed, label: `${word} today` };
  return {
    count: logs.rows.filter((row) => row.outcome === 'closed').length,
    label: 'Closed today',
  };
}

function rowOf(ids: string[], y: number, h: number): Box[] {
  const pad = 12;
  const gap = 10;
  const w = (VB_W - pad * 2 - gap * Math.max(0, ids.length - 1)) / Math.max(1, ids.length);
  return ids.map((id, index) => ({
    id,
    x: pad + index * (w + gap),
    y,
    w,
    h,
  }));
}

function groupedRow(groups: string[][], y: number, h: number): Box[] {
  const pad = 8;
  const gap = 8;
  const groupGap = 28;
  const count = groups.reduce((sum, group) => sum + group.length, 0);
  const gaps = gap * Math.max(0, count - groups.length) + groupGap * Math.max(0, groups.length - 1);
  const w = (VB_W - pad * 2 - gaps) / Math.max(1, count);
  const boxes: Box[] = [];
  let x = pad;
  groups.forEach((group, groupIndex) => {
    group.forEach((id) => {
      boxes.push({ id, x, y, w, h });
      x += w + gap;
    });
    if (groupIndex < groups.length - 1) x += groupGap - gap;
  });
  return boxes;
}

function downPath(x1: number, y1: number, x2: number, y2: number) {
  const mid = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`;
}

function sideX(worker: Box, side: 'left' | 'right') {
  return side === 'left' ? worker.x + 44 : worker.x + worker.w - 44;
}

function titleLines(title: string, maxChars: number) {
  const words = title.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && next.length > maxChars) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function diagramPaths(diagram: FunnelDiagram, sources: Box[], worker: Box, outcomes: Box[]): FlowPath[] {
  const outputGroups = diagram.sources.map((source) =>
    outcomes.filter((box) => diagram.outputs.some((output) => output.id === box.id && output.sourceId === source.id)),
  );
  const incoming = sources.map((box, index) => {
    const side = sources.length === 2 ? (index === 0 ? 'left' : 'right') : null;
    const x2 = side ? sideX(worker, side) : worker.x + (worker.w * (index + 1)) / (sources.length + 1);
    return {
      id: `in-${box.id}`,
      d: downPath(box.x + box.w / 2, box.y + box.h, x2, worker.y),
    };
  });
  const outgoing = outputGroups.flatMap((group, groupIndex) =>
    group.map((box, index) => {
      const fromLeft = sources.length === 2 && groupIndex === 0 && group.length === 1;
      const x1 = fromLeft
        ? sideX(worker, 'left')
        : sideX(worker, 'right') - (group.length - 1 - index) * 16;
      return {
        id: `out-${box.id}`,
        d: downPath(x1, worker.y + worker.h, box.x + box.w / 2, box.y),
      };
    }),
  );
  return [...incoming, ...outgoing];
}

function metricClass(tone: FunnelSegment['tone']) {
  if (tone === 'alone') return 'is-success';
  if (tone === 'handed') return 'is-warn';
  return '';
}

function ChannelMark({ name, x, y }: { name: string; x: number; y: number }) {
  const key = name.toLowerCase();
  if (key === 'portal') return <PortalMark x={x} y={y} />;
  if (key === 'email') return <EmailMark x={x} y={y} />;
  if (key === 'slack') return <image href={logoSlack} x={x} y={y} width="16" height="16" />;
  if (key === 'teams') return <image href={logoTeams} x={x} y={y} width="16" height="16" />;
  if (key === 'tickets') return <TicketMark x={x} y={y} />;
  if (key === 'concierge') return <LiveWorkerMark id="concierge" x={x} y={y} />;
  return <BookMark x={x} y={y} />;
}

function detailLine(row: LogRow) {
  const cited = row.cited && row.cited !== '-' ? ` · cited ${row.cited}` : '';
  const line = `${row.sop}${cited}`.trim();
  return line || null;
}

function outcomeTone(outcome: LogOutcome): Tone {
  if (outcome === 'closed') return 'success';
  if (outcome === 'guardrail' || outcome === 'stopped') return 'warning';
  return 'neutral';
}

function nextRow(source: LogRow[], headId: string | undefined) {
  if (source.length === 0) return null;
  const headIdx = headId ? source.findIndex((row) => row.id === headId) : -1;
  const nextIdx = headIdx <= 0 ? source.length - 1 : headIdx - 1;
  return source[nextIdx] ?? null;
}

function FlowDiagram({
  funnel,
  workerName,
  workerId,
  motion,
}: {
  funnel: PerformanceFunnel;
  workerName: string;
  workerId: WorkerMarkId;
  motion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const circleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const layout = useMemo(() => {
    const worker: Box = { id: 'worker', x: (VB_W - 220) / 2, y: 176, w: 220, h: 88 };
    const diagram = funnel.diagram;
    if (diagram) {
      const sourceBoxes = rowOf(
        diagram.sources.map((source) => source.id),
        16,
        64,
      );
      const sourceLabel = Object.fromEntries(diagram.sources.map((source) => [source.id, source.label]));
      const groups = diagram.sources.map((source) =>
        diagram.outputs.filter((output) => output.sourceId === source.id).map((output) => output.id),
      );
      const outcomeBoxes = groupedRow(groups, 364, 100);
      const outcomes: OutcomeView[] = diagram.outputs.map((output) => ({
        id: output.id,
        title: output.title,
        metric: output.metric,
        note: output.note,
        tone: output.tone,
      }));
      return {
        sourceBoxes,
        sourceLabel,
        worker,
        workerLine: diagram.workerLine,
        outcomeBoxes,
        outcomes,
        paths: diagramPaths(diagram, sourceBoxes, worker, outcomeBoxes),
        caption: diagram.caption,
        summary: diagram.summary,
        sourceNotes: {} as Record<string, string>,
      };
    }
    const sources = funnel.arrivedChannels.split(/,\s*/).filter(Boolean);
    const sourceBoxes = rowOf(sources, 16, 64);
    const outcomeBoxes = rowOf(
      funnel.segments.map((segment) => segment.id),
      364,
      100,
    );
    const paths: FlowPath[] = [
      ...sourceBoxes.map((box, index) => ({
        id: `in-${box.id}`,
        d: downPath(
          box.x + box.w / 2,
          box.y + box.h,
          worker.x + (worker.w * (index + 1)) / (sourceBoxes.length + 1),
          worker.y,
        ),
      })),
      ...outcomeBoxes.map((box, index) => ({
        id: `out-${box.id}`,
        d: downPath(
          worker.x + (worker.w * (index + 1)) / (outcomeBoxes.length + 1),
          worker.y + worker.h,
          box.x + box.w / 2,
          box.y,
        ),
      })),
    ];
    const outcomes: OutcomeView[] = funnel.segments.map((segment) => ({
      id: segment.id,
      title: segment.label,
      metric: segment.count.toLocaleString(),
      note: `· ${segment.pct}%`,
      tone: segment.tone,
    }));
    return {
      sourceBoxes,
      sourceLabel: Object.fromEntries(sources.map((name) => [name, name])),
      worker,
      workerLine: `${funnel.arrived.toLocaleString()} arrived`,
      outcomeBoxes,
      outcomes,
      paths,
      caption: `Every dot is one of the ${funnel.arrivedUnit} moving right now${funnel.arrivedCaveat ? ` · ${funnel.arrivedCaveat}` : ''}`,
      summary: `${channelTitle(funnel.arrivedChannels)}, ${funnel.arrived.toLocaleString()} arrived. ${funnel.segments
        .map((segment) => `${segment.label} ${segment.count.toLocaleString()} · ${segment.pct}%`)
        .join('. ')}.`,
      sourceNotes: funnel.sourceNotes ?? {},
    };
  }, [funnel]);
  const { sourceBoxes, sourceLabel, sourceNotes, worker, workerLine, outcomeBoxes, outcomes, paths, caption, summary } =
    layout;
  const pathKey = paths.map((path) => path.d).join('|');

  useEffect(() => {
    const particles = paths.flatMap((path, pathIndex) =>
      [0, 1].map((copy) => ({
        id: `${path.id}-${copy}`,
        pathId: path.id,
        t: motion ? (copy * 0.47 + pathIndex * 0.13) % 1 : 0.5,
        speed: 0.09 + (pathIndex % 4) * 0.02,
      })),
    );
    let frame = 0;
    let last = performance.now();

    const paint = () => {
      particles.forEach((dot, i) => {
        const circle = circleRefs.current[i];
        const path = pathRefs.current[dot.pathId];
        if (!circle || !path) return;
        if (!motion && i % 2 === 1) {
          circle.setAttribute('display', 'none');
          return;
        }
        const len = path.getTotalLength();
        if (!len) return;
        const pt = path.getPointAtLength(len * dot.t);
        circle.setAttribute('display', '');
        circle.setAttribute('cx', String(pt.x));
        circle.setAttribute('cy', String(pt.y));
      });
    };

    if (!motion) {
      frame = requestAnimationFrame(paint);
      return () => cancelAnimationFrame(frame);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const dot of particles) {
        dot.t += dot.speed * dt;
        if (dot.t > 1) dot.t -= 1;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motion, pathKey, paths]);

  return (
    <div className="dsc-act-vis">
      <svg
        className="dsc-act-svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={summary}
      >
        <defs>
          <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient
            id={`${uid}-line`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2={VB_H}
          >
            <stop offset="0%" stopColor="#62a1ff" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#8372c1" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#4dc4aa" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        <g aria-hidden="true">
          {paths.map((path) => (
            <path
              key={path.id}
              ref={(el) => {
                pathRefs.current[path.id] = el;
              }}
              d={path.d}
              fill="none"
              stroke={`url(#${uid}-line)`}
              strokeWidth={1.5}
              strokeLinecap="round"
              className="dsc-live-path"
            />
          ))}
        </g>

        <g aria-hidden="true" filter={`url(#${uid}-glow)`}>
          {paths.flatMap((path, pathIndex) =>
            [0, 1].map((copy) => (
              <circle
                key={`${path.id}-${copy}`}
                ref={(el) => {
                  circleRefs.current[pathIndex * 2 + copy] = el;
                }}
                cx={-20}
                cy={-20}
                r={2.4}
                fill={DOT_COLORS[(pathIndex + copy) % DOT_COLORS.length]}
                opacity={0.95}
              />
            )),
          )}
        </g>

        {sourceBoxes.map((box) => {
          const note = sourceNotes[box.id];
          return (
            <g key={box.id} className="dsc-live-node" aria-hidden="true">
              <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="8" />
              <ChannelMark name={box.id} x={box.x + 12} y={box.y + (note ? 24 : 20)} />
              <text x={box.x + 34} y={box.y + (note ? 28 : 33)} className="dsc-live-node-title">
                {sourceLabel[box.id] ?? box.id}
              </text>
              {note ? (
                <text x={box.x + 34} y={box.y + 46} className="dsc-live-node-meta">
                  {note}
                </text>
              ) : null}
            </g>
          );
        })}

        <g className="dsc-live-card is-focus" aria-hidden="true">
          <rect x={worker.x} y={worker.y} width={worker.w} height={worker.h} rx="8" />
          <LiveWorkerMark id={workerId} x={worker.x + 12} y={worker.y + 14} />
          <text x={worker.x + 34} y={worker.y + 26} className="dsc-live-node-title">
            {workerName}
          </text>
          <text x={worker.x + 34} y={worker.y + 44} className="dsc-act-working">
            working now
          </text>
          <text x={worker.x + 14} y={worker.y + 68} className="dsc-live-node-meta">
            {workerLine}
          </text>
        </g>

        {outcomeBoxes.map((box) => {
          const outcome = outcomes.find((item) => item.id === box.id);
          if (!outcome) return null;
          const lines = titleLines(outcome.title, Math.max(10, Math.floor((box.w - 20) / 6.4)));
          const titleY = lines.length > 1 ? box.y + 22 : box.y + 28;
          const metricY = lines.length > 1 ? box.y + 64 : box.y + 58;
          return (
            <g key={box.id} className="dsc-live-outcome" aria-hidden="true">
              <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="8" />
              <text x={box.x + 10} y={titleY} className="dsc-live-node-title dsc-act-outcome-title">
                {lines.map((line, index) => (
                  <tspan key={line} x={box.x + 10} dy={index === 0 ? 0 : 14}>
                    {line}
                  </tspan>
                ))}
              </text>
              <text
                x={box.x + 10}
                y={metricY}
                className={`dsc-live-metric ${outcome.tone ? metricClass(outcome.tone) : ''}`}
              >
                {outcome.metric}
                {outcome.note ? (
                  <tspan className="dsc-live-node-meta" dx="6">
                    {outcome.note}
                  </tspan>
                ) : null}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="dsc-act-cap">{caption}</p>
    </div>
  );
}

function ActivityRow({ row }: { row: LogRow }) {
  const detail = detailLine(row);
  return (
    <div className="dsc-act-row">
      <div className="dsc-act-time">{row.time}</div>
      <div className="dsc-act-id">{row.ticket}</div>
      <div className="dsc-act-what">
        {row.action}
        {detail ? <span>{detail}</span> : null}
      </div>
      <Badge tone={outcomeTone(row.outcome)}>{row.outcomeLabel}</Badge>
    </div>
  );
}

export default function LiveActivity({
  page,
  funnel,
}: {
  page: WorkerPage;
  funnel: PerformanceFunnel;
}) {
  const motion = !prefersReducedMotion();
  const source = page.logs.rows;
  const [rows, setRows] = useState<LogRow[]>(() => source.slice(0, 5));
  const [lead, setLead] = useState<LogRow | null>(null);
  const [slide, setSlide] = useState(false);
  const [offset, setOffset] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [frameHeight, setFrameHeight] = useState<number | undefined>();
  const leadRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const onScreen = useOnScreen(rootRef);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  useEffect(() => {
    if (source.length < 2 || !onScreen) return;
    const id = window.setInterval(() => {
      const next = nextRow(source, rowsRef.current[0]?.id);
      if (!next || next.id === rowsRef.current[0]?.id) return;
      const line = `${next.time}, ${next.ticket}, ${next.action}`;
      if (!motion) {
        setRows((prev) => [next, ...prev.filter((row) => row.id !== next.id)].slice(0, 5));
        setAnnounce(line);
        return;
      }
      setFrameHeight(frameRef.current?.offsetHeight);
      setAnnounce(line);
      setSlide(false);
      setLead(next);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [motion, source]);

  useLayoutEffect(() => {
    if (!lead) return;
    const height = leadRef.current?.offsetHeight ?? 0;
    setOffset(height);
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setSlide(true));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [lead]);

  useEffect(() => {
    if (!slide || !lead) return;
    const incoming = lead;
    const timer = window.setTimeout(() => {
      setRows((prev) => [incoming, ...prev.filter((row) => row.id !== incoming.id)].slice(0, 5));
      setLead(null);
      setSlide(false);
      setOffset(0);
      setFrameHeight(undefined);
    }, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [slide, lead]);

  const today = todayStat(page.logs);
  const trackStyle =
    lead && offset
      ? { transform: slide ? 'translateY(0)' : `translateY(-${offset}px)` }
      : undefined;

  return (
    <section ref={rootRef} className="dsc-act" aria-labelledby="live-activity-title">
      <h2 id="live-activity-title" className="dsc-act-title">
        Live activity
      </h2>
      <div className="dsc-act-split">
        <FlowDiagram
          funnel={funnel}
          workerName={page.name}
          workerId={page.id as WorkerMarkId}
          motion={motion}
        />
        <div className="dsc-act-feed">
          <div className="dsc-act-head">
            <div>
              <div className="dsc-act-feed-title">What’s happening</div>
              <div className="dsc-act-sub">The same feed as Logs, one at a time</div>
            </div>
            <div className="dsc-act-count">
              <b>{today.count.toLocaleString()}</b>
              <span>{today.label}</span>
            </div>
          </div>
          <div className="dsc-act-rows" ref={frameRef} style={frameHeight ? { height: frameHeight } : undefined}>
            <div
              className={`dsc-act-track${slide ? ' is-sliding' : ''}`}
              style={trackStyle}
            >
              {lead ? (
                <div ref={leadRef}>
                  <ActivityRow row={lead} />
                </div>
              ) : null}
              {rows.map((row) => (
                <ActivityRow key={row.id} row={row} />
              ))}
            </div>
          </div>
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>
      </div>
      <p className="dsc-act-note">
        Left is the shape of the work, where it comes from, where it goes. Right is the same feed as Logs, surfaced here so you can see the work without switching tabs.
      </p>
    </section>
  );
}
