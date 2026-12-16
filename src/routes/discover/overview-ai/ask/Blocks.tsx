/* The pieces an answer is made of: streamed prose, metric tiles, a chart card (chart or table), a ticket table and a callout.
   Each block mounts when the stream reaches it and calls onDone when it has finished arriving, so the next one can start. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Table, Tag, TextButton, type ColumnDef } from '@freshworks/dew-components';
import { ChartTable, ChartView } from './charts';
import Heatmap from './Heatmap';
import type { Block, TicketRow } from './types';
import { useBlockTools } from './blockContext';
import type { WidgetBlock } from '../dashboard/store';

/* ---------- Light markdown: **bold**, "- " bullets, "> " quotes, blank line between paragraphs ---------- */

function inline(src: string): ReactNode[] {
  /* While streaming, a bold run may be open: close it so it renders bold instead of showing raw asterisks. */
  const safe = (src.match(/\*\*/g)?.length ?? 0) % 2 ? `${src}**` : src;
  return safe.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <b key={i}>{part.slice(2, -2)}</b> : part.replace(/\*\*/g, ''),
  );
}

export function Markdown({ src, caret }: { src: string; caret?: boolean }) {
  const paras = src.split(/\n\n+/);
  return (
    <>
      {paras.map((para, pi) => {
        const last = pi === paras.length - 1;
        const lines = para.split('\n');
        const groups: { kind: 'p' | 'ul' | 'quote'; lines: string[] }[] = [];
        for (const line of lines) {
          const kind = line.startsWith('- ') ? 'ul' : line.startsWith('> ') ? 'quote' : 'p';
          const text = kind === 'p' ? line : line.slice(2);
          const prev = groups[groups.length - 1];
          if (prev && prev.kind === kind && kind !== 'p') prev.lines.push(text);
          else groups.push({ kind, lines: [text] });
        }
        return groups.map((g, gi) => {
          const end = last && gi === groups.length - 1 && caret ? <span className="ask-caret" aria-hidden="true" /> : null;
          if (g.kind === 'ul') return <ul key={`${pi}-${gi}`}>{g.lines.map((l, li) => <li key={li}>{inline(l)}{li === g.lines.length - 1 && end}</li>)}</ul>;
          if (g.kind === 'quote') return <blockquote key={`${pi}-${gi}`}>{inline(g.lines.join(' '))}{end}</blockquote>;
          return <p key={`${pi}-${gi}`}>{inline(g.lines.join(' '))}{end}</p>;
        });
      })}
    </>
  );
}

export type Flow = { active: boolean; stopped: boolean; instant: boolean; onDone: () => void };

/** Calls onDone once, the first time `when` is true. */
function useDoneOnce(when: boolean, onDone: () => void) {
  const fired = useRef(false);
  useEffect(() => {
    if (when && !fired.current) { fired.current = true; onDone(); }
  }, [when, onDone]);
}

function StreamText({ md, flow }: { md: string; flow: Flow }) {
  const tokens = useMemo(() => md.split(/(\s+)/), [md]);
  const [n, setN] = useState(flow.instant ? tokens.length : 0);
  const streaming = flow.active && !flow.stopped && n < tokens.length;
  useEffect(() => {
    if (!streaming) return;
    /* Two to four tokens a tick, a little uneven, the way a model's output arrives. */
    const t = window.setTimeout(() => setN((c) => Math.min(tokens.length, c + 2 + ((c * 7) % 3))), 32);
    return () => window.clearTimeout(t);
  }, [streaming, n, tokens.length]);
  useDoneOnce(flow.active && n >= tokens.length, flow.onDone);
  return <div className="ask-text"><Markdown src={tokens.slice(0, n).join('')} caret={streaming} /></div>;
}

/** Charts, tables and tiles arrive whole, after a short beat, as a model's tool output does. */
function Arrive({ flow, children }: { flow: Flow; children: ReactNode }) {
  const [ready, setReady] = useState(flow.instant);
  useEffect(() => {
    if (ready || !flow.active || flow.stopped) return;
    const t = window.setTimeout(() => setReady(true), 420);
    return () => window.clearTimeout(t);
  }, [ready, flow.active, flow.stopped]);
  useDoneOnce(ready, flow.onDone);
  if (!ready) return <div className="ask-building" aria-hidden="true"><span /><span /><span /></div>;
  return <div className={flow.instant ? undefined : 'ask-arrive'}>{children}</div>;
}

/* ---------- Add to My dashboard ---------- */

/** Shown on a chart, tiles or table when the thread sits in the dashboard's copilot. Turns into a quiet "Added" once it is pinned. */
function AddToDashboard({ block }: { block: WidgetBlock }) {
  const { add, has, inWidget } = useBlockTools();
  const [, bump] = useState(0);
  if (!add || inWidget) return null;
  const added = has?.(block) ?? false;
  return (
    <TextButton variant="secondary" size="mini" prefixIcon={added ? 'Check' : 'Plus'} disabled={added}
      onClick={() => { add(block); bump((n) => n + 1); }}>
      {added ? 'Added to My dashboard' : 'Add to My dashboard'}
    </TextButton>
  );
}

/* ---------- Metric tiles ---------- */

function Metrics({ block }: { block: Extract<Block, { kind: 'metrics' }> }) {
  const { items } = block;
  return (
    <div className="ask-metricswrap">
    <ul className="ask-metrics">
      {items.map((m) => {
        const tone = m.good === undefined || m.good === null ? '' : m.good ? ' is-good' : ' is-bad';
        return (
          <li key={m.label}>
            <small>{m.label}</small>
            <p><strong>{m.value}</strong>{m.delta && <em className={`ask-delta${tone}`}><span aria-hidden="true">{m.up ? '↗' : '↘'}</span> {m.up ? 'up' : 'down'} {m.delta}</em>}</p>
            <small>{m.foot}</small>
          </li>
        );
      })}
    </ul>
    <AddToDashboard block={block} />
    </div>
  );
}

/* ---------- Chart card ---------- */

function ChartCard({ block }: { block: Extract<Block, { kind: 'chart' }> }) {
  const { chart } = block;
  /* No switch: a chart is a chart. Only when the person asked for a table does the card show one. */
  const view = block.view ?? 'chart';
  const { inWidget } = useBlockTools();
  return (
    <div className="ask-withadd">
    <section className={`ask-card${inWidget ? ' is-widget' : ''}`} aria-label={chart.title}>
      <header className="ask-cardhead">
        <div>
          {inWidget ? null : <h3>{chart.title}</h3>}
          <small>{chart.subtitle}</small>
        </div>
      </header>
      {view === 'chart' ? <ChartView spec={chart} /> : <ChartTable spec={chart} />}
    </section>
    <AddToDashboard block={block} />
    </div>
  );
}

/* ---------- Ticket table ---------- */

const SLA_TAG = { breached: 'red', due: 'yellow', ok: 'green' } as const;

const TICKET_COLUMNS: ColumnDef<TicketRow>[] = [
  { id: 'id', header: 'ID', size: 110, cell: ({ row }) => <a className="ask-id" href={`#ticket-${row.original.id}`}>#{row.original.id}</a> },
  { id: 'subject', header: 'Subject', size: 320, cell: ({ row }) => <span className="ask-subject" title={row.original.subject}>{row.original.subject}</span> },
  { accessorKey: 'type', header: 'Type', size: 130 },
  { accessorKey: 'group', header: 'Group', size: 160 },
  { accessorKey: 'requester', header: 'Requester' },
  { id: 'assignee', header: 'Assignee', cell: ({ row }) => <span className={row.original.assignee === 'Unassigned' ? 'ask-muted' : undefined}>{row.original.assignee}</span> },
  { id: 'sla', header: 'Resolution SLA', size: 150, cell: ({ row }) => <Tag variant={SLA_TAG[row.original.sla]}>{row.original.slaText}</Tag> },
  { accessorKey: 'age', header: 'Age', size: 80 },
];

function TicketTable({ block }: { block: Extract<Block, { kind: 'tickets' }> }) {
  const [shown, setShown] = useState(block.pageSize);
  const rows = block.rows.slice(0, shown);
  const more = shown < block.rows.length;
  const { inWidget } = useBlockTools();
  return (
    <div className="ask-withadd">
    <section className={`ask-card${inWidget ? ' is-widget' : ''}`} aria-label={block.title}>
      <header className="ask-cardhead">
        <div>
          {inWidget ? null : <h3>{block.title}</h3>}
          <small>Showing {rows.length} of {block.total.toLocaleString('en-US')}</small>
        </div>
      </header>
      <div className="ask-tablewrap"><Table data={rows} columns={TICKET_COLUMNS} skipPagination enableSorting={false} /></div>
      {more && (
        <div className="ask-cardfoot">
          <TextButton variant="secondary" size="mini" onClick={() => setShown((s) => s + block.pageSize)}>Show more</TextButton>
        </div>
      )}
    </section>
    <AddToDashboard block={block} />
    </div>
  );
}

/* ---------- One block ---------- */

export function BlockView({ block, flow, onAsk }: { block: Block; flow: Flow; onAsk: (prompt: string) => void }) {
  const { copilot } = useBlockTools();
  if (block.kind === 'text') return <StreamText md={block.md} flow={flow} />;
  /* The dashboard copilot is for building widgets, so it skips the extra notes that follow an answer. */
  if (block.kind === 'callout' && copilot) return null;
  return (
    <Arrive flow={flow}>
      {block.kind === 'metrics' && <Metrics block={block} />}
      {block.kind === 'chart' && <ChartCard block={block} />}
      {block.kind === 'tickets' && <TicketTable block={block} />}
      {block.kind === 'heatmap' && <Heatmap block={block} />}
      {block.kind === 'callout' && (
        <div className="ask-callout">
          <span className="ask-callout-body">
            <Markdown src={block.md} />
            {block.action && <TextButton variant="link" size="mini" suffixIcon="ArrowRight" onClick={() => onAsk(block.action!.prompt)}>{block.action.label}</TextButton>}
          </span>
        </div>
      )}
    </Arrive>
  );
}

/** A saved block drawn at once, with no streaming: what a dashboard widget shows. */
const STATIC_FLOW: Flow = { active: false, stopped: false, instant: true, onDone: () => {} };
export function StaticBlock({ block }: { block: Block }) {
  return <BlockView block={block} flow={STATIC_FLOW} onAsk={() => {}} />;
}
