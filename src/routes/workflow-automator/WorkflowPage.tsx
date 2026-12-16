import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { FsRail, FsTopBar } from '../discover/fs/FsChrome';
import { SearchProvider } from '../discover/search/SearchProvider';
import { insightOf } from '../../prototype/routes/discover/improve/workflows/data';
import { kindOf } from '../../prototype/routes/discover/improve/workflows/SopCard';
import { markPublished, stageOf, useWorkflowStore } from '../../prototype/routes/discover/improve/workflows/store';
import WorkflowCanvas from './WorkflowCanvas';
import { KindGlyph } from './icons';
import {
  AMEX_EDGES,
  AMEX_NODES,
  KIND_META,
  PALETTE,
  findWorkflow,
  flowFromSop,
  type FlowNode,
  type NodeKind,
} from './data';
import './workflow-automator.css';

function Palette() {
  return (
    <aside className="wfa-palette" aria-label="Workflow blocks">
      {PALETTE.map((group, i) => (
        <div className="wfa-palette-group" key={i}>
          {group.map((kind) => (
            <div
              key={kind}
              className={`wfa-palette-item${kind === 'app' ? ' is-hover' : ''}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/wfa-kind', kind)}
            >
              <span className="wfa-palette-icon" style={{ background: KIND_META[kind].color }}>
                <KindGlyph kind={kind} size={16} />
              </span>
              {KIND_META[kind].label}
            </div>
          ))}
        </div>
      ))}
    </aside>
  );
}

function Crumbs({ name }: { name: string }) {
  return (
    <header className="wfa-crumbs">
      <span className="wfa-logo" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="#fff" />
        </svg>
      </span>
      <span className="wfa-chip">IT</span>
      <Link to="/workflow-automator" className="wfa-crumb-link">IT</Link>
      <span className="wfa-sep">›</span>
      <Link to="/workflow-automator" className="wfa-crumb-link">Ticket Automator</Link>
      <span className="wfa-sep">›</span>
      <span className="wfa-crumb-current">{name}</span>
    </header>
  );
}

/** One page per workflow: a new id starts it fresh. */
export default function WorkflowPage({ mode }: { mode: 'view' | 'edit' }) {
  const { id } = useParams<{ id: string }>();
  return <WorkflowScreen key={`${id}-${mode}`} mode={mode} />;
}

function WorkflowScreen({ mode }: { mode: 'view' | 'edit' }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const recordOf = useWorkflowStore();
  // A workflow created from an Improve recommendation is built from that recommendation's steps.
  const insight = insightOf(id ?? '');
  const record = insight ? recordOf(insight.id) : undefined;
  const stage = record ? stageOf(record) : undefined;
  const wf = insight
    ? { id: insight.id, name: insight.title, active: stage === 'published', draft: stage !== 'published' }
    : findWorkflow(id);
  const flow = useMemo(
    () => (insight && record ? flowFromSop(record.sop ?? insight.sop, kindOf) : { nodes: AMEX_NODES, edges: AMEX_EDGES }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const editing = mode === 'edit';
  const [active, setActive] = useState(wf.active && !wf.draft);
  const [nodes, setNodes] = useState<FlowNode[]>(flow.nodes);

  useEffect(() => {
    document.title = `${wf.name} | Workflow Automator`;
  }, [wf.name]);

  const addNode = (kind: string, x: number, y: number) => {
    setNodes((prev) => [
      ...prev,
      {
        id: `d${prev.length + 1}`,
        kind: kind as NodeKind,
        title: KIND_META[kind as NodeKind].label,
        x: Math.max(0, x),
        y: Math.max(0, y),
      },
    ]);
  };

  const base = `/workflow-automator/${wf.id}`;

  // Not created yet, or dismissed: nothing to open. A draft opens in the draft view.
  if (insight && (stage === 'open' || stage === 'dismissed')) return <Navigate to="/workflow-automator" replace />;
  if (insight && stage !== 'published' && !editing) return <Navigate to={`${base}/edit`} replace />;

  return (
    <SearchProvider>
    <div className="dsc is-fs wfa-fs">
    <FsRail />
    <FsTopBar />
    <div className="wfa-root wfa-page">
      <Crumbs name={wf.name} />
      <div className={`wfa-titlebar${editing ? ' is-edit' : ''}`}>
        <div className="wfa-title">
          <h1>{wf.name}</h1>
          <span className={`wfa-status ${editing ? 'draft' : active ? 'active' : 'inactive'}`}>
            {editing ? 'Draft' : active ? 'Active' : 'Inactive'}
          </span>
          <button type="button" className="wfa-icon-btn" aria-label="Rename workflow">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <div className="wfa-actions">
          {editing ? (
            <button type="button" className="wfa-btn primary" onClick={() => { if (insight) markPublished(insight.id); setActive(true); navigate(base); }}>
              Activate
            </button>
          ) : (
            <>
              <a className="wfa-link" href="/workflow-automator/logs" target="_blank" rel="noopener noreferrer">
                View execution logs
                <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </a>
              <span className="wfa-vr" />
              <button type="button" className="wfa-btn" onClick={() => navigate(`${base}/edit`)}>
                Edit as Draft
              </button>
              <button type="button" className="wfa-btn" onClick={() => setActive((a) => !a)}>
                {active ? 'Deactivate' : 'Activate'}
              </button>
            </>
          )}
          <button type="button" className="wfa-btn square" aria-label="More options">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="19" r="1.7" />
            </svg>
          </button>
        </div>
      </div>
      <div className="wfa-desc">
        <button type="button" className="wfa-link plain">+ Add Description</button>
      </div>

      <div className="wfa-work">
        {editing && <Palette />}
        <WorkflowCanvas
          nodes={nodes}
          edges={flow.edges}
          onDrop={editing ? addNode : undefined}
          leftInset={editing ? 190 : 0}
        />
        <div className="wfa-dock" style={{ left: editing ? 14 : 28 }}>
          <button type="button" aria-label="Watch tutorial">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="3" width="14" height="18" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M10.5 9.5l3.5 2.5-3.5 2.5z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" aria-label="Send feedback">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 5h16v11H11l-5 4v-4H4z M8 9h8M8 12h5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
    </div>
    </SearchProvider>
  );
}
