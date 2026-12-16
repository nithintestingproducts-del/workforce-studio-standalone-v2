/* My dashboard, the last section of the Overview. "Add widget or chart" opens Concierge beside the page; whatever it draws can be
   pinned here. Edit turns on rename, resize and remove; the grip on each widget (shown on hover) drags it to a new place. */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { IconButton, TextButton } from '@freshworks/dew-components';
import { EASE_OUT, useReducedMotion } from '../../../onboarding/motion';
import Conversation from '../ask/Conversation';
import { StaticBlock } from '../ask/Blocks';
import { BlockToolsContext, type BlockTools } from '../ask/blockContext';
import { useElementPicker } from './picker';
import { DragHandle, useReorder } from './reorder';
import { addWidget, hasWidget, moveWidget, removeWidget, renameWidget, resizeWidget, useWidgets, type Widget } from './store';
import './dashboard.css';

/** What to ask for first: each one draws a chart, tiles or a table that can be pinned. */
const STARTERS: { q: string; icon: 'trend' | 'smile' | 'compare' | 'bars' | 'tiles' | 'alert' }[] = [
  { q: 'Show the SLA trend this week', icon: 'trend' },
  { q: 'CSAT over the last 14 days', icon: 'smile' },
  { q: 'Compare MTTR for Digits and Humans', icon: 'compare' },
  { q: 'Ticket volume by day', icon: 'bars' },
  { q: 'Key numbers this week', icon: 'tiles' },
  { q: 'Show tickets past SLA', icon: 'alert' },
];

const GLYPH = {
  trend: <path d="M3 15l4.5-5 3.5 3L17 5" />,
  smile: <><circle cx="10" cy="10" r="7" /><path d="M7 11.5a3.5 3.5 0 0 0 6 0M7.5 8h.01M12.5 8h.01" /></>,
  compare: <path d="M4 6h8M4 10h12M4 14h6" />,
  bars: <path d="M5 16V9M10 16V4M15 16v-5" />,
  tiles: <><rect x="3.5" y="3.5" width="5.5" height="5.5" rx="1.2" /><rect x="11" y="3.5" width="5.5" height="5.5" rx="1.2" /><rect x="3.5" y="11" width="5.5" height="5.5" rx="1.2" /><rect x="11" y="11" width="5.5" height="5.5" rx="1.2" /></>,
  alert: <path d="M10 4l7 12H3L10 4ZM10 8.5v3.5M10 14.2h.01" />,
};

/** The copilot's empty state: one line of what it does, then prompts to tap. */
function CopilotEmpty({ ask }: { ask: (q: string) => void }) {
  return (
    <div className="dsh-empty-state">
      <span className="dsh-empty-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" /></svg>
      </span>
      <h3>What do you want to track?</h3>
      <p>Ask for a chart, table or key numbers.</p>
      <div className="dsh-prompts" role="group" aria-label="Suggested prompts">
        {STARTERS.map(({ q, icon }) => (
          <button key={q} type="button" className="dsh-prompt" onClick={() => ask(q)}>
            <span className="dsh-prompt-ico" aria-hidden="true">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{GLYPH[icon]}</svg>
            </span>
            <span>{q}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const W_MIN = 380;
const W_MAX = 760;
const W_DEFAULT = 480;
const W_KEY = 'dsc.overview.copilot-width.v1';
const clampW = (n: number) => Math.min(W_MAX, Math.max(W_MIN, Math.round(n)));

/** The panel's width, kept between visits. It can be dragged wider (or narrower) between W_MIN and W_MAX. */
function useCopilotWidth() {
  const [w, setW] = useState(() => {
    try { const n = Number(localStorage.getItem(W_KEY)); return n ? clampW(n) : W_DEFAULT; } catch { return W_DEFAULT; }
  });
  const save = (n: number) => { try { localStorage.setItem(W_KEY, String(n)); } catch { /* storage blocked: the width lasts for this visit */ } };
  return [w, setW, save] as const;
}

/** The edge of the panel that is dragged to resize it. Arrow keys resize it too; a double click puts it back. */
function ResizeEdge({ width, onChange, onCommit }: { width: number; onChange: (n: number) => void; onCommit: (n: number) => void }) {
  const drag = useRef<{ x: number; w: number } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, w: width };
    document.body.classList.add('dsh-resizing');
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) onChange(clampW(drag.current.w + (drag.current.x - e.clientX)));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    document.body.classList.remove('dsh-resizing');
    onCommit(clampW(width));
    e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const key = (e: ReactKeyEvent) => {
    const step = e.key === 'ArrowLeft' ? 24 : e.key === 'ArrowRight' ? -24 : 0;
    if (!step) return;
    e.preventDefault();
    const n = clampW(width + step);
    onChange(n);
    onCommit(n);
  };
  useEffect(() => () => document.body.classList.remove('dsh-resizing'), []);
  return (
    <div className="dsh-resize" role="separator" aria-orientation="vertical" aria-label="Resize Concierge panel"
      aria-valuemin={W_MIN} aria-valuemax={W_MAX} aria-valuenow={width} tabIndex={0} title="Drag to resize"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      onDoubleClick={() => { onChange(W_DEFAULT); onCommit(W_DEFAULT); }} />
  );
}

/** Concierge for My dashboard. It is a column of the page layout, beside the Overview, so opening it squeezes the page instead of covering it. */
export function DashboardCopilot({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const [width, setWidth, saveWidth] = useCopilotWidth();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  const tools = useMemo<BlockTools>(() => ({ add: addWidget, has: hasWidget, copilot: true }), []);
  const picker = useElementPicker();
  const { stop: stopPicking, clear: clearPick } = picker;
  useEffect(() => { if (!open) { stopPicking(); clearPick(); } }, [open, stopPicking, clearPick]);
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          key="copilot"
          className="dsh-copilot"
          aria-label="Freshworker"
          data-pick-ui=""
          style={{ ['--dsh-w' as string]: `${width}px` }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0, transition: { duration: reduce ? 0.12 : 0.26, ease: EASE_OUT } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, x: 16, transition: { duration: 0.16, ease: EASE_OUT } }}
        >
          <ResizeEdge width={width} onChange={setWidth} onCommit={saveWidth} />
          <header className="dsh-copilot-head">
            <h2>Freshworker</h2>
            <div className="dsh-head-actions">
              <button type="button" className={`dsh-pickbtn${picker.picking ? ' is-on' : ''}`} aria-pressed={picker.picking}
                title="Select an element on the page and ask about it" onClick={picker.picking ? picker.stop : picker.start}>
                <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="5" /><path d="M10 2v3M10 15v3M2 10h3M15 10h3" /></svg>
                Select element
              </button>
              <IconButton iconName="CrossMedium" size="mini" aria-label="Close" onClick={onClose} />
            </div>
          </header>
          {picker.picking ? <p className="dsh-pickhint" role="status">Click a card or section on the page. Press Esc to cancel.</p> : null}
          <div className="dsh-copilot-body">
            <BlockToolsContext.Provider value={tools}>
              <Conversation
                placeholder="Ask for a chart or table..."
                empty={(ask) => <CopilotEmpty ask={ask} />}
                context={picker.picked ? { ...picker.picked, onClear: picker.clear } : undefined}
              />
            </BlockToolsContext.Provider>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

const WIDGET_TOOLS: BlockTools = { inWidget: true };

function WidgetCard({ widget, index, editing, reorder }: {
  widget: Widget; index: number; editing: boolean; reorder: ReturnType<typeof useReorder>;
}) {
  const block = widget.block.kind === 'chart' ? { ...widget.block, chart: { ...widget.block.chart, title: widget.title } }
    : widget.block.kind === 'tickets' || widget.block.kind === 'heatmap' ? { ...widget.block, title: widget.title } : widget.block;
  return (
    <li className={`dsh-widget is-${widget.size}`} data-pick={widget.title} {...reorder.item(index)}>
      <DragHandle {...reorder.handle(index, widget.title)} />
      <div className="dsh-whead">
        {editing
          ? <input className="dsh-title-input" value={widget.title} maxLength={60} aria-label="Widget title" onChange={(e) => renameWidget(widget.id, e.target.value)}
              onBlur={() => { if (!widget.title.trim()) renameWidget(widget.id, 'Untitled widget'); }} />
          : <h3>{widget.title}</h3>}
        {editing && (
          <div className="dsh-wtools">
            <TextButton variant="secondary" size="mini" onClick={() => resizeWidget(widget.id, widget.size === 'half' ? 'full' : 'half')}>
              {widget.size === 'half' ? 'Make wide' : 'Make narrow'}
            </TextButton>
            <IconButton iconName="CrossMedium" size="mini" aria-label={`Remove ${widget.title}`} onClick={() => removeWidget(widget.id)} />
          </div>
        )}
      </div>
      <BlockToolsContext.Provider value={WIDGET_TOOLS}>
        <StaticBlock block={block} />
      </BlockToolsContext.Provider>
    </li>
  );
}

export default function MyDashboard({ onAdd }: { onAdd: () => void }) {
  const widgets = useWidgets();
  const [editing, setEditing] = useState(false);
  const reorder = useReorder(moveWidget);
  useEffect(() => { if (!widgets.length) setEditing(false); }, [widgets.length]);

  return (
    <section className="dsh" aria-labelledby="dsh-h" data-pick="My dashboard">
      <div className="ovl-cardhead">
        <h2 id="dsh-h">My dashboard <span className="ovl-count">{widgets.length}</span></h2>
        <div className="dsh-tools">
          {widgets.length > 0 && (
            <TextButton variant="secondary" size="mini" prefixIcon={editing ? 'Check' : 'Edit'} onClick={() => setEditing((e) => !e)}>
              {editing ? 'Done' : 'Edit'}
            </TextButton>
          )}
          {widgets.length > 0 && <TextButton variant="secondary" size="mini" prefixIcon="Plus" onClick={onAdd}>Add widget or chart</TextButton>}
        </div>
      </div>

      {widgets.length === 0 ? (
        <div className="dsh-empty">
          <p><b>Build your own view.</b> Ask Concierge for a chart or a table, then add it here. It stays on this page, and you can reorder or edit it any time.</p>
          <TextButton variant="secondary" size="mini" prefixIcon="Plus" onClick={onAdd}>Add widget or chart</TextButton>
        </div>
      ) : (
        <ul className={`dsh-grid${editing ? ' is-editing' : ''}`}>
          {widgets.map((w, i) => <WidgetCard key={w.id} widget={w} index={i} editing={editing} reorder={reorder} />)}
        </ul>
      )}

    </section>
  );
}
