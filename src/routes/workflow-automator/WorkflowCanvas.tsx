import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KIND_META,
  NODE_H,
  NODE_W,
  type FlowEdge,
  type FlowNode,
} from './data';
import { KindGlyph } from './icons';

const ICON = 40;

function edgeGeometry(a: FlowNode, b: FlowNode, route: FlowEdge['route']) {
  const x1 = a.x + NODE_W;
  const y1 = a.y + NODE_H / 2;
  if (route === 'elbow') {
    const vx = b.x + NODE_W * 0.6;
    const y2 = b.y;
    return {
      d: `M${x1},${y1} H${vx} V${y2 - 4}`,
      dot: { x: x1 + (vx - x1) / 2, y: y1 },
      label: null,
      arrow: { x: vx, y: y2, dir: 'down' as const },
    };
  }
  const x2 = b.x;
  const y2 = b.y + NODE_H / 2;
  return {
    d: `M${x1},${y1} L${x2 - 4},${y2}`,
    dot: { x: x1 + (x2 - x1) / 2, y: y2 },
    label: { x: x1 + 12, y: y1 - 14 },
    arrow: { x: x2, y: y2, dir: 'right' as const },
  };
}

function Edge({ edge, nodes }: { edge: FlowEdge; nodes: Map<string, FlowNode> }) {
  const a = nodes.get(edge.from);
  const b = nodes.get(edge.to);
  if (!a || !b) return null;
  const g = edgeGeometry(a, b, edge.route);
  const { arrow } = g;
  const head =
    arrow.dir === 'down'
      ? `M${arrow.x - 5},${arrow.y - 8} L${arrow.x},${arrow.y} L${arrow.x + 5},${arrow.y - 8}`
      : `M${arrow.x - 8},${arrow.y - 5} L${arrow.x},${arrow.y} L${arrow.x - 8},${arrow.y + 5}`;
  return (
    <g>
      <path d={g.d} className="wfa-edge" />
      <path d={head} className="wfa-edge" />
      <circle cx={g.dot.x} cy={g.dot.y} r="6" className="wfa-edge-dot" />
      {edge.label && g.label && (
        <text x={g.label.x} y={g.label.y} className="wfa-edge-label">
          {edge.label}
        </text>
      )}
    </g>
  );
}

function NodeCard({ node }: { node: FlowNode }) {
  const meta = KIND_META[node.kind];
  return (
    <div className="wfa-node" style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H }}>
      <span className="wfa-node-icon" style={{ background: meta.color, width: ICON, height: ICON }}>
        <KindGlyph kind={node.kind} />
      </span>
      <span className="wfa-node-text">
        {node.tag && <span className="wfa-node-tag">{node.tag} </span>}
        {node.title}
      </span>
    </div>
  );
}

interface Props {
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Called with canvas coordinates when a palette item is dropped. */
  onDrop?: (kind: string, x: number, y: number) => void;
  leftInset?: number;
}

export default function WorkflowCanvas({ nodes, edges, onDrop, leftInset = 0 }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState({ l: 0, t: 0, w: 1, h: 1 });
  const [mapOpen, setMapOpen] = useState(true);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const CANVAS_W = Math.max(1200, ...nodes.map((n) => n.x + NODE_W + 120));
  const CANVAS_H = Math.max(420, ...nodes.map((n) => n.y + NODE_H + 140));

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setView({ l: el.scrollLeft, t: el.scrollTop, w: el.clientWidth, h: el.clientHeight });
  }, []);

  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, zoom]);

  const MAP_W = 288;
  const MAP_H = 172;
  const k = Math.min(MAP_W / CANVAS_W, MAP_H / CANVAS_H);
  const vp = {
    left: (view.l / zoom) * k,
    top: (view.t / zoom) * k,
    width: Math.min((view.w / zoom) * k, MAP_W),
    height: Math.min((view.h / zoom) * k, MAP_H),
  };

  const jump = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scroller.current;
    if (!el) return;
    const r = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - r.left) / k) * zoom;
    const cy = ((e.clientY - r.top) / k) * zoom;
    el.scrollTo({ left: cx - el.clientWidth / 2, top: cy - el.clientHeight / 2 });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const kind = e.dataTransfer.getData('text/wfa-kind');
    if (!kind || !onDrop) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    onDrop(kind, (e.clientX - r.left) / zoom - NODE_W / 2, (e.clientY - r.top) / zoom - NODE_H / 2);
  };

  return (
    <div className="wfa-canvas">
      <div className="wfa-scroll" ref={scroller} onScroll={measure}>
        <div
          className="wfa-stage"
          style={{ width: CANVAS_W * zoom, height: CANVAS_H * zoom, marginLeft: leftInset ? leftInset + 40 : 0 }}
          onDragOver={onDrop ? (e) => e.preventDefault() : undefined}
          onDrop={handleDrop}
        >
          <div
            className="wfa-stage-inner"
            style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${zoom})` }}
          >
            <svg width={CANVAS_W} height={CANVAS_H} className="wfa-edges" aria-hidden="true">
              {edges.map((ed) => (
                <Edge key={`${ed.from}-${ed.to}`} edge={ed} nodes={byId} />
              ))}
            </svg>
            {nodes.map((n) => (
              <NodeCard key={n.id} node={n} />
            ))}
          </div>
        </div>
      </div>

      <div className="wfa-map" style={{ left: 16 + leftInset }}>
        {mapOpen && (
          <div className="wfa-map-body" style={{ width: MAP_W, height: MAP_H }} onClick={jump}>
            {nodes.map((n) => (
              <span
                key={n.id}
                className="wfa-map-node"
                style={{
                  left: n.x * k,
                  top: n.y * k + 10,
                  width: NODE_W * k * 0.8,
                  background: KIND_META[n.kind].color,
                }}
              />
            ))}
            <span className="wfa-map-view" style={vp} />
          </div>
        )}
        <div className="wfa-map-bar">
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => setZoom(Number(e.target.value))}
          />
          <button
            type="button"
            className="wfa-map-toggle"
            aria-label={mapOpen ? 'Hide minimap' : 'Show minimap'}
            aria-expanded={mapOpen}
            onClick={() => setMapOpen((o) => !o)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={mapOpen ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
