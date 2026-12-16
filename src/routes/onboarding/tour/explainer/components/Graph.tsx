import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import WorkerAvatar, { hasDigit } from '../../../../../components/WorkerAvatar';
import { connectors, nodes, NODE_H, NODE_W, type GraphNode } from '../graph';
import { DUR, useReduce } from '../motion';
import { palette, stage, type Actor } from '../story.config';

export type NodeStatus = 'idle' | 'received' | 'working' | 'done' | 'back';

const STATUS_LABEL: Record<NodeStatus, string> = {
  idle: 'Waiting',
  received: 'Received',
  working: 'Working',
  done: 'Done',
  back: 'Handed back',
};

/** The one ease-out curve, in the form Motion's transition prop takes. */
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

/* ---- Avatars: Digits for workers, initials for people ------------------------- */

type AvatarActor = Pick<Actor, 'id' | 'initials' | 'color'>;

export function Avatar({ actor, size }: { actor: AvatarActor; size?: 'sm' | 'lg' }) {
  if (hasDigit(actor.id)) {
    return <WorkerAvatar worker={actor.id} size={size === 'lg' ? 52 : size === 'sm' ? 22 : 36} motion="none" />;
  }
  // People (Sam) keep their initials: workers have art, people have names.
  const sizeClass = size ? ` is-${size}` : '';
  return (
    <span className={`avatar${sizeClass}`} style={{ background: actor.color }} aria-hidden="true">
      {actor.initials}
    </span>
  );
}

/* ---- Status ------------------------------------------------------------------ */

export function Check({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 6.2 4.9 8.5 9.5 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A status chip whose label crossfades when it changes. Each state holds long enough to read. */
export function StatusChip({ status }: { status: NodeStatus }) {
  const reduce = useReduce();
  const tone =
    status === 'working' ? ' is-working' : status === 'done' ? ' is-done' : status === 'back' ? ' is-back' : '';
  return (
    <span className="status-slot">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={status}
          className={`status${tone}`}
          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -6 }}
          transition={{ duration: (reduce ? DUR.reducedFade : 320) / 1000, ease: EASE_OUT }}
        >
          {status === 'working' ? <i className="spinner" /> : status === 'done' ? <Check /> : <i className="status-dot" />}
          {STATUS_LABEL[status]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---- Nodes ------------------------------------------------------------------- */

function NodeCard({
  node,
  status,
  dim,
  glow,
  style,
  onOpen,
}: {
  node: GraphNode;
  status: NodeStatus;
  dim: boolean;
  /** 0 to 1: the green "resolved" glow. */
  glow: number;
  style?: CSSProperties;
  onOpen?: (actor: Actor) => void;
}) {
  return (
    <div className="node-place" style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H, ...style }}>
      <span className="node-glow" style={{ opacity: glow }} aria-hidden="true" />
      <button
        type="button"
        className={`frost node${dim ? ' is-dim' : ''}`}
        onClick={() => onOpen?.(node.actor)}
        aria-label={`${node.actor.name}: ${STATUS_LABEL[status]}. Open details.`}
      >
        <span className="node-head">
          <Avatar actor={node.actor} />
          <span>
            <span className="node-name">{node.actor.name}</span>
            <span className="node-role">{node.actor.role}</span>
          </span>
        </span>
        <StatusChip status={status} />
      </button>
    </div>
  );
}

/* ---- Connectors --------------------------------------------------------------- */

/**
 * How much of each connector is lit, as fractions of its length.
 * forward: drawn from the start (0 to 1). back: drawn from the end (0 to 1), in coral.
 */
export type ConnectorLight = { forward: number; back: number };

export type Trail = { connector: number; t: number; direction: 'forward' | 'back' };

const TRAIL = 0.16;

export function Graph({
  statuses,
  lights,
  focus,
  glow = 0,
  enterAt,
  trail,
  onOpen,
}: {
  statuses: NodeStatus[];
  lights: ConnectorLight[];
  /** Index of the node in focus. Others dim to 60%. Null means no dimming. */
  focus: number | null;
  /** 0 to 1 glow on the last node (scene 5). */
  glow?: number;
  /** Per-node entrance style (stagger), when the graph is first appearing. */
  enterAt?: (index: number) => CSSProperties;
  trail?: Trail | null;
  onOpen?: (actor: Actor) => void;
}) {
  return (
    <>
      <svg
        width={stage.width}
        height={stage.height}
        viewBox={`0 0 ${stage.width} ${stage.height}`}
        className="graph-lines"
        aria-hidden="true"
      >
        <defs>
          <filter id="trail-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        {connectors.map((connector, index) => {
          const light = lights[index] ?? { forward: 0, back: 0 };
          const showTrail = trail && trail.connector === index;
          // The trail is a short glowing piece of the path, just behind the token.
          const trailStart = showTrail
            ? trail.direction === 'forward'
              ? Math.max(0, trail.t - TRAIL)
              : Math.min(1, trail.t)
            : 0;
          const trailLen = showTrail
            ? trail.direction === 'forward'
              ? Math.min(TRAIL, trail.t)
              : Math.min(TRAIL, 1 - trail.t)
            : 0;
          const enterStyle = enterAt?.(index + 1);
          return (
            <g key={connector.id} style={{ opacity: enterStyle?.opacity ?? 1 }}>
              <path d={connector.d} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="3" strokeLinecap="round" />
              {light.forward > 0 ? (
                <path
                  d={connector.d}
                  pathLength={1}
                  fill="none"
                  stroke={palette.forward}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={`${light.forward} 1`}
                />
              ) : null}
              {light.back > 0 ? (
                <path
                  d={connector.d}
                  pathLength={1}
                  fill="none"
                  stroke={palette.return}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={`${light.back} 1`}
                  strokeDashoffset={-(1 - light.back)}
                />
              ) : null}
              {showTrail && trailLen > 0 ? (
                <path
                  d={connector.d}
                  pathLength={1}
                  fill="none"
                  stroke={trail.direction === 'back' ? palette.return : palette.forwardSoft}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${trailLen} 1`}
                  strokeDashoffset={-trailStart}
                  filter="url(#trail-blur)"
                  opacity="0.7"
                />
              ) : null}
              <circle cx={connector.from.x + NODE_W} cy={connector.from.y + NODE_H / 2} r="5" fill="#fff" />
              <circle cx={connector.to.x} cy={connector.to.y + NODE_H / 2} r="5" fill="#fff" />
            </g>
          );
        })}
      </svg>
      {nodes.map((node) => (
        <NodeCard
          key={node.actor.id}
          node={node}
          status={statuses[node.index] ?? 'idle'}
          dim={focus !== null && focus !== node.index}
          glow={node.index === nodes.length - 1 ? glow : 0}
          style={enterAt?.(node.index)}
          onOpen={onOpen}
        />
      ))}
    </>
  );
}

/* ---- The brief (the hero object) ----------------------------------------------- */

export type BriefLine = { actor: AvatarActor; text: string; filled: number };

/**
 * The brief keeps a fixed height: every line the route will add is there from
 * the start as a quiet placeholder, and fills in when its worker is done.
 * So the card never jumps in size while it travels.
 */
export function Brief({
  lines,
  x,
  y,
  ticketId,
  style,
}: {
  lines: BriefLine[];
  x: number;
  y: number;
  ticketId: string;
  style?: CSSProperties;
}) {
  return (
    <div className="frost brief" style={{ transform: `translate(${x}px, ${y}px)`, ...style }}>
      <div className="brief-head">
        <span className="brief-title">The brief</span>
        <span className="brief-id num">{ticketId}</span>
      </div>
      {lines.map((line, index) => (
        <div key={index} className="brief-line">
          <span style={{ opacity: 0.35 + 0.65 * line.filled }}>
            <Avatar actor={line.actor} size="sm" />
          </span>
          <span className="brief-text">
            <span className="brief-skeleton" style={{ opacity: 1 - line.filled }} aria-hidden="true" />
            <span style={{ opacity: line.filled }}>{line.text}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function Token({
  x,
  y,
  tone = 'forward',
  style,
}: {
  x: number;
  y: number;
  tone?: 'forward' | 'return';
  style?: CSSProperties;
}) {
  return (
    <span
      className={`token${tone === 'return' ? ' is-return' : ''}`}
      style={{ transform: `translate(${x - 10}px, ${y - 10}px)`, ...style }}
      aria-hidden="true"
    />
  );
}
