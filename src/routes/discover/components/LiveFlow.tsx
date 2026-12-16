import { memo, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from '@freshworks/dew-components';
import logoSlack from '../../../assets/discover/logo-slack.png';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { useOnScreen } from '../../../hooks/useOnScreen';
import { prefersReducedMotion } from '../useMotion';

const VB_W = 980;
const VB_H = 320;
const DRAG_THRESHOLD = 4;
const SPRING_MS = 220;
const NUDGE = 16;

type NodeId =
  | 'portal'
  | 'email'
  | 'slack'
  | 'concierge'
  | 'resolver'
  | 'closed'
  | 'people'
  | 'answered'
  | 'curator'
  | 'library'
  | 'apps';

type Box = { x: number; y: number; w: number; h: number };
type Offset = { x: number; y: number };
type Side = 'left' | 'right' | 'top' | 'bottom';

type Link = {
  id: string;
  from: [NodeId, Side, number];
  to: [NodeId, Side, number];
  nodes: string;
  kind: 'h' | 'v' | 'sag';
};

type Particle = {
  id: string;
  pathIndex: number;
  t: number;
  speed: number;
  reverse: boolean;
  r: number;
  color: string;
};

const NODES: Record<NodeId, Box> = {
  portal: { x: 16, y: 24, w: 128, h: 52 },
  email: { x: 16, y: 84, w: 128, h: 52 },
  slack: { x: 16, y: 144, w: 128, h: 52 },
  concierge: { x: 206, y: 78, w: 190, h: 82 },
  resolver: { x: 452, y: 26, w: 196, h: 82 },
  closed: { x: 734, y: 20, w: 230, h: 52 },
  people: { x: 734, y: 82, w: 230, h: 68 },
  answered: { x: 734, y: 158, w: 230, h: 54 },
  curator: { x: 16, y: 250, w: 200, h: 54 },
  library: { x: 286, y: 250, w: 168, h: 54 },
  apps: { x: 486, y: 250, w: 156, h: 54 },
};

const DRAGGABLE = ['portal', 'email', 'slack', 'library', 'apps'] as const;
type DraggableId = (typeof DRAGGABLE)[number];

const LABELS: Record<DraggableId, string> = {
  portal: 'Portal, 2,130 per quarter. Drag to tug this channel, release to return.',
  email: 'Email, 1,480 per quarter. Drag to tug this channel, release to return.',
  slack: 'Slack, 1,290 per quarter. Drag to tug this channel, release to return.',
  library: 'Library, 44 reads per minute. Drag to tug, release to return.',
  apps: 'Apps, standing by. Drag to tug, release to return.',
};

const LINKS: Link[] = [
  { id: 'portal', from: ['portal', 'right', 0.5], to: ['concierge', 'left', 0.28], nodes: 'portal', kind: 'h' },
  { id: 'email', from: ['email', 'right', 0.5], to: ['concierge', 'left', 0.5], nodes: 'email', kind: 'h' },
  { id: 'slack', from: ['slack', 'right', 0.5], to: ['concierge', 'left', 0.74], nodes: 'slack', kind: 'h' },
  { id: 'resolve', from: ['concierge', 'right', 0.32], to: ['resolver', 'left', 0.5], nodes: '', kind: 'h' },
  { id: 'answer', from: ['concierge', 'right', 0.74], to: ['answered', 'left', 0.5], nodes: '', kind: 'sag' },
  { id: 'closed', from: ['resolver', 'right', 0.28], to: ['closed', 'left', 0.5], nodes: '', kind: 'h' },
  { id: 'people', from: ['resolver', 'right', 0.7], to: ['people', 'left', 0.42], nodes: '', kind: 'h' },
  { id: 'library', from: ['concierge', 'bottom', 0.48], to: ['library', 'top', 0.5], nodes: 'library', kind: 'v' },
  { id: 'apps', from: ['resolver', 'bottom', 0.62], to: ['apps', 'top', 0.42], nodes: 'apps', kind: 'v' },
];

const COLORS = ['#62a1ff', '#4dc4aa', '#8372c1', '#e5ae61', '#003fd2'];

const KEY_NUDGE: Record<string, Offset> = {
  ArrowLeft: { x: -NUDGE, y: 0 },
  ArrowRight: { x: NUDGE, y: 0 },
  ArrowUp: { x: 0, y: -NUDGE },
  ArrowDown: { x: 0, y: NUDGE },
};

function round(v: number) {
  return Math.round(v * 10) / 10;
}

function anchor(spec: [NodeId, Side, number], offsets: Record<string, Offset>) {
  const [id, side, along] = spec;
  const box = NODES[id];
  const o = offsets[id] ?? { x: 0, y: 0 };
  const x = box.x + o.x;
  const y = box.y + o.y;
  if (side === 'left') return { x, y: y + box.h * along };
  if (side === 'right') return { x: x + box.w, y: y + box.h * along };
  if (side === 'top') return { x: x + box.w * along, y };
  return { x: x + box.w * along, y: y + box.h };
}

function linkPath(link: Link, offsets: Record<string, Offset>) {
  const a = anchor(link.from, offsets);
  const b = anchor(link.to, offsets);
  if (link.kind === 'v') {
    const dy = b.y - a.y;
    return `M ${round(a.x)} ${round(a.y)} C ${round(a.x)} ${round(a.y + dy * 0.5)}, ${round(b.x)} ${round(b.y - dy * 0.45)}, ${round(b.x)} ${round(b.y)}`;
  }
  if (link.kind === 'sag') {
    const mx = (a.x + b.x) / 2;
    return `M ${round(a.x)} ${round(a.y)} C ${round(mx)} ${round(a.y + 28)}, ${round(mx)} ${round(b.y + 10)}, ${round(b.x)} ${round(b.y)}`;
  }
  const dx = b.x - a.x;
  return `M ${round(a.x)} ${round(a.y)} C ${round(a.x + dx * 0.45)} ${round(a.y)}, ${round(b.x - dx * 0.45)} ${round(b.y)}, ${round(b.x)} ${round(b.y)}`;
}

function clamp(id: NodeId, x: number, y: number): Offset {
  const box = NODES[id];
  return {
    x: Math.min(VB_W - 8 - (box.x + box.w), Math.max(8 - box.x, x)),
    y: Math.min(VB_H - 8 - (box.y + box.h), Math.max(22 - box.y, y)),
  };
}

function seedParticles(): Particle[] {
  return Array.from({ length: 18 }, (_, i) => ({
    id: `p${i}`,
    pathIndex: i % LINKS.length,
    t: (i * 0.17) % 1,
    speed: 0.08 + (i % 5) * 0.025,
    reverse: i % 7 === 0,
    r: i % 4 === 0 ? 3.2 : 2.4,
    color: COLORS[i % COLORS.length]!,
  }));
}

function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number) {
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const p = pt.matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}

function Glyph({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <svg className="dsc-live-glyph" x={x} y={y} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      {children}
    </svg>
  );
}

function DewMark({ name, x, y }: { name: 'Portal' | 'Email'; x: number; y: number }) {
  return (
    <foreignObject x={x} y={y} width="16" height="16">
      <span className="dsc-live-dew">
        <Icon name={name} size="sm" color="var(--color-icon-primary, #12344d)" />
      </span>
    </foreignObject>
  );
}

export function PortalMark({ x, y }: { x: number; y: number }) {
  return <DewMark name="Portal" x={x} y={y} />;
}

export function EmailMark({ x, y }: { x: number; y: number }) {
  return <DewMark name="Email" x={x} y={y} />;
}

export function TicketMark({ x, y }: { x: number; y: number }) {
  return (
    <Glyph x={x} y={y}>
      <rect x="2.25" y="3" width="11.5" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.25 8h11.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.6 1.3" />
    </Glyph>
  );
}

export function BookMark({ x, y }: { x: number; y: number }) {
  return (
    <Glyph x={x} y={y}>
      <path
        d="M2.75 3h4.1c.7 0 1.25.5 1.25 1.15V13c-.55-.4-1.15-.6-1.75-.6H2.75V3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M13.25 3H9.15C8.45 3 7.9 3.5 7.9 4.15V13c.55-.4 1.15-.6 1.75-.6h3.6V3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </Glyph>
  );
}

export function LiveWorkerMark({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <foreignObject x={x} y={y} width="16" height="16">
      <span className="dsc-live-portrait">
        <WorkerAvatar worker={id} size={16} motion="none" />
      </span>
    </foreignObject>
  );
}

function PlugMark({ x, y }: { x: number; y: number }) {
  return (
    <Glyph x={x} y={y}>
      <path d="M6 2.4v2.7M10 2.4v2.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M4.4 5.2h7.2v2.1a3.6 3.6 0 0 1-7.2 0V5.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8 11.1V13.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Glyph>
  );
}

function LiveFlow() {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const onScreen = useOnScreen(svgRef);
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const nodeRefs = useRef<Partial<Record<NodeId, SVGGElement | null>>>({});
  const circleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const offsets = useRef<Record<string, Offset>>({});
  const springs = useRef<Record<string, number>>({});
  const reduceRef = useRef(false);
  const particlesRef = useRef<Particle[]>(seedParticles());
  const layoutRef = useRef<() => void>(() => {});

  const applyLayout = () => {
    for (const id of DRAGGABLE) {
      const el = nodeRefs.current[id];
      const o = offsets.current[id] ?? { x: 0, y: 0 };
      el?.setAttribute('transform', `translate(${round(o.x)} ${round(o.y)})`);
    }
    for (const link of LINKS) {
      pathRefs.current[link.id]?.setAttribute('d', linkPath(link, offsets.current));
    }
  };
  layoutRef.current = applyLayout;

  useLayoutEffect(() => {
    layoutRef.current();
  });

  useEffect(() => {
    if (!onScreen) return undefined;
    reduceRef.current = prefersReducedMotion();
    const reduced = reduceRef.current;
    let frame = 0;
    let last = performance.now();

    const paint = () => {
      particlesRef.current.forEach((p, i) => {
        const circle = circleRefs.current[i];
        if (!circle) return;
        if (reduced && i >= 8) {
          circle.setAttribute('display', 'none');
          return;
        }
        const path = pathRefs.current[LINKS[p.pathIndex]!.id];
        if (!path) return;
        const len = path.getTotalLength();
        if (!len) return;
        const pt = path.getPointAtLength(len * p.t);
        circle.setAttribute('display', '');
        circle.setAttribute('cx', String(pt.x));
        circle.setAttribute('cy', String(pt.y));
      });
    };

    if (reduced) {
      particlesRef.current = particlesRef.current.map((p) => ({ ...p, t: 0.45 }));
      frame = requestAnimationFrame(paint);
      return () => cancelAnimationFrame(frame);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      particlesRef.current = particlesRef.current.map((p) => {
        let t = p.t + (p.reverse ? -p.speed : p.speed) * dt;
        if (t > 1) t -= 1;
        if (t < 0) t += 1;
        return { ...p, t };
      });
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onScreen]);

  useEffect(() => {
    const frames = springs.current;
    return () => {
      for (const id of Object.keys(frames)) cancelAnimationFrame(frames[id]!);
    };
  }, []);

  const cancelSpring = (id: NodeId) => {
    const frame = springs.current[id];
    if (frame) cancelAnimationFrame(frame);
    delete springs.current[id];
  };

  const springHome = (id: NodeId) => {
    cancelSpring(id);
    const from = offsets.current[id] ?? { x: 0, y: 0 };
    if (reduceRef.current || (from.x === 0 && from.y === 0)) {
      offsets.current[id] = { x: 0, y: 0 };
      applyLayout();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SPRING_MS);
      const eased = 1 - (1 - t) ** 4;
      offsets.current[id] = { x: from.x * (1 - eased), y: from.y * (1 - eased) };
      applyLayout();
      if (t < 1) {
        springs.current[id] = requestAnimationFrame(step);
      } else {
        offsets.current[id] = { x: 0, y: 0 };
        applyLayout();
        delete springs.current[id];
      }
    };
    springs.current[id] = requestAnimationFrame(step);
  };

  const startDrag = (id: NodeId, event: React.PointerEvent<SVGGElement>) => {
    if (event.button !== 0) return;
    const svg = svgRef.current;
    if (!svg) return;
    event.preventDefault();
    cancelSpring(id);
    const target = event.currentTarget;
    const start = clientToSvg(svg, event.clientX, event.clientY);
    const origin = { ...(offsets.current[id] ?? { x: 0, y: 0 }) };
    let dragged = false;
    const move = (ev: PointerEvent) => {
      const point = clientToSvg(svg, ev.clientX, ev.clientY);
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      if (!dragged && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragged = true;
      target.classList.add('is-dragging');
      offsets.current[id] = clamp(id, origin.x + dx, origin.y + dy);
      applyLayout();
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      target.classList.remove('is-dragging');
      if (dragged) springHome(id);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture needs a trusted event. Listeners still track the drag.
    }
  };

  const nudge = (id: NodeId, event: React.KeyboardEvent<SVGGElement>) => {
    const dir = KEY_NUDGE[event.key];
    if (!dir) return;
    event.preventDefault();
    cancelSpring(id);
    if (reduceRef.current) return;
    offsets.current[id] = clamp(id, dir.x, dir.y);
    applyLayout();
    springHome(id);
  };

  const dragProps = (id: DraggableId, className: string) => ({
    ref: (el: SVGGElement | null) => {
      nodeRefs.current[id] = el;
    },
    className,
    role: 'button' as const,
    tabIndex: 0,
    'data-node': id,
    'aria-label': LABELS[id],
    style: { touchAction: 'none' as const },
    onPointerDown: (event: React.PointerEvent<SVGGElement>) => startDrag(id, event),
    onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => nudge(id, event),
  });

  const portal = NODES.portal;
  const email = NODES.email;
  const slack = NODES.slack;
  const library = NODES.library;
  const apps = NODES.apps;
  const curator = NODES.curator;
  const concierge = NODES.concierge;
  const resolver = NODES.resolver;
  const closed = NODES.closed;
  const people = NODES.people;
  const answered = NODES.answered;

  return (
    <div className="dsc-live-canvas">
      <p className="sr-only">
        Live flow. Portal, email, and Slack feed Employee Concierge. Concierge answers in the channel or
        hands work to Ticket Resolver, and reads the library. Resolver closes tickets, sends some to people,
        and can call apps. Knowledge Curator is not started.
      </p>
      <svg ref={svgRef} className="dsc-live-svg" viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <defs>
          <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`${uid}-line`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#62a1ff" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#8372c1" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#4dc4aa" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        <text x="16" y="16" className="dsc-live-col">
          Channels
        </text>
        <text x="210" y="16" className="dsc-live-col">
          Front door
        </text>
        <text x="452" y="16" className="dsc-live-col">
          Workers
        </text>
        <text x="734" y="16" className="dsc-live-col">
          Outcome
        </text>

        <g aria-hidden="true">
          {LINKS.map((link) => (
            <path
              key={link.id}
              ref={(el) => {
                pathRefs.current[link.id] = el;
              }}
              data-nodes={link.nodes}
              d={linkPath(link, {})}
              fill="none"
              stroke={`url(#${uid}-line)`}
              strokeWidth={1.5}
              strokeLinecap="round"
              className="dsc-live-path"
            />
          ))}
        </g>

        <g aria-hidden="true" filter={`url(#${uid}-glow)`}>
          {particlesRef.current.map((p, i) => (
            <circle
              key={p.id}
              ref={(el) => {
                circleRefs.current[i] = el;
              }}
              cx={-20}
              cy={-20}
              r={p.r}
              fill={p.color}
              opacity={0.95}
            />
          ))}
        </g>

        <g className="dsc-live-card is-live" aria-hidden="true">
          <rect x={concierge.x} y={concierge.y} width={concierge.w} height={concierge.h} rx="8" />
          <LiveWorkerMark id="concierge" x={concierge.x + 10} y={concierge.y + 8} />
          <text x={concierge.x + 32} y={concierge.y + 22} className="dsc-live-node-title">
            Employee Concierge
          </text>
          <text x={concierge.x + 32} y={concierge.y + 38} className="dsc-live-node-meta">
            Reads the library, answers
          </text>
          <text x={concierge.x + 12} y={concierge.y + 64} className="dsc-live-metric is-success">
            3
          </text>
          <text x={concierge.x + 30} y={concierge.y + 63} className="dsc-live-node-meta">
            open now
          </text>
        </g>

        <g className="dsc-live-card is-focus" aria-hidden="true">
          <rect x={resolver.x} y={resolver.y} width={resolver.w} height={resolver.h} rx="8" />
          <LiveWorkerMark id="resolver" x={resolver.x + 10} y={resolver.y + 8} />
          <text x={resolver.x + 32} y={resolver.y + 22} className="dsc-live-node-title">
            Ticket Resolver
          </text>
          <text x={resolver.x + 32} y={resolver.y + 38} className="dsc-live-node-meta">
            Runs the SOP, acts, replies
          </text>
          <text x={resolver.x + 12} y={resolver.y + 64} className="dsc-live-metric is-brand">
            12
          </text>
          <text x={resolver.x + 36} y={resolver.y + 63} className="dsc-live-node-meta">
            in hand · 3 need you
          </text>
        </g>

        <g className="dsc-live-outcome" aria-hidden="true">
          <rect x={closed.x} y={closed.y} width={closed.w} height={closed.h} rx="8" />
          <text x={closed.x + 14} y={closed.y + 24} className="dsc-live-metric is-success">
            1,748
          </text>
          <text x={closed.x + 70} y={closed.y + 23} className="dsc-live-node-title">
            closed
          </text>
          <text x={closed.x + 14} y={closed.y + 40} className="dsc-live-node-meta">
            By a worker, no person involved
          </text>
        </g>
        <g className="dsc-live-outcome" aria-hidden="true">
          <rect x={people.x} y={people.y} width={people.w} height={people.h} rx="8" />
          <text x={people.x + 14} y={people.y + 24} className="dsc-live-metric is-warn">
            382
          </text>
          <text x={people.x + 56} y={people.y + 23} className="dsc-live-node-title">
            to your people
          </text>
          <text x={people.x + 14} y={people.y + 42} className="dsc-live-node-meta">
            IT Support 34 · HR 18 · Maya 7
          </text>
          <text x={people.x + 14} y={people.y + 56} className="dsc-live-node-meta">
            Each with a written brief
          </text>
        </g>
        <g className="dsc-live-outcome" aria-hidden="true">
          <rect x={answered.x} y={answered.y} width={answered.w} height={answered.h} rx="8" />
          <text x={answered.x + 14} y={answered.y + 24} className="dsc-live-metric is-success">
            1,290
          </text>
          <text x={answered.x + 72} y={answered.y + 23} className="dsc-live-node-title">
            answered
          </text>
          <text x={answered.x + 14} y={answered.y + 42} className="dsc-live-node-meta">
            Never became a ticket at all
          </text>
        </g>

        <g className="dsc-live-dormant" aria-hidden="true">
          <rect x={curator.x} y={curator.y} width={curator.w} height={curator.h} rx="8" />
          <LiveWorkerMark id="curator" x={curator.x + 12} y={curator.y + 12} />
          <text x={curator.x + 34} y={curator.y + 22} className="dsc-live-node-title">
            Knowledge Curator
          </text>
          <text x={curator.x + 34} y={curator.y + 38} className="dsc-live-node-meta">
            Not started, would tend this
          </text>
        </g>

        <g {...dragProps('portal', 'dsc-live-node is-draggable')}>
          <g className="dsc-live-face">
            <rect x={portal.x} y={portal.y} width={portal.w} height={portal.h} rx="8" />
            <PortalMark x={portal.x + 10} y={portal.y + 18} />
            <text x={portal.x + 32} y={portal.y + 23} className="dsc-live-node-title">
              Portal
            </text>
            <text x={portal.x + 32} y={portal.y + 39} className="dsc-live-node-meta">
              2,130 / q
            </text>
          </g>
        </g>
        <g {...dragProps('email', 'dsc-live-node is-draggable')}>
          <g className="dsc-live-face">
            <rect x={email.x} y={email.y} width={email.w} height={email.h} rx="8" />
            <EmailMark x={email.x + 10} y={email.y + 18} />
            <text x={email.x + 32} y={email.y + 23} className="dsc-live-node-title">
              Email
            </text>
            <text x={email.x + 32} y={email.y + 39} className="dsc-live-node-meta">
              1,480 / q
            </text>
          </g>
        </g>
        <g {...dragProps('slack', 'dsc-live-node is-draggable is-active')}>
          <g className="dsc-live-face">
            <rect x={slack.x} y={slack.y} width={slack.w} height={slack.h} rx="8" />
            <image
              href={logoSlack}
              x={slack.x + 10}
              y={slack.y + 18}
              width="16"
              height="16"
              aria-hidden="true"
            />
            <text x={slack.x + 32} y={slack.y + 23} className="dsc-live-node-title">
              Slack
            </text>
            <text x={slack.x + 32} y={slack.y + 39} className="dsc-live-node-meta">
              1,290 / q
            </text>
          </g>
        </g>

        <g {...dragProps('library', 'dsc-live-node dsc-live-resource is-draggable')}>
          <g className="dsc-live-face">
            <rect x={library.x} y={library.y} width={library.w} height={library.h} rx="8" />
            <BookMark x={library.x + 12} y={library.y + 19} />
            <text x={library.x + 36} y={library.y + 24} className="dsc-live-node-title">
              Library
            </text>
            <text x={library.x + 36} y={library.y + 40} className="dsc-live-node-meta">
              44 reads / min
            </text>
          </g>
        </g>
        <g {...dragProps('apps', 'dsc-live-node dsc-live-resource is-draggable')}>
          <g className="dsc-live-face">
            <rect x={apps.x} y={apps.y} width={apps.w} height={apps.h} rx="8" />
            <PlugMark x={apps.x + 12} y={apps.y + 19} />
            <text x={apps.x + 36} y={apps.y + 24} className="dsc-live-node-title">
              Apps
            </text>
            <text x={apps.x + 36} y={apps.y + 40} className="dsc-live-node-meta">
              Standing by
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}

export default memo(LiveFlow);
