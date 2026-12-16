import { useEffect, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { Badge, type Tone } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { KcOpsHead } from '../page/kc/KcOpsHead';
import { allIds, kindOf, skillId, TOOLS, WORKERS, KIND_TEXT, type Skill, type WorkerKey } from './catalog';
import { attention, issueOf, metricsOf, readyCount, toolCount, toolsOf } from './derive';
import { JobsPanel, type PanelTarget } from './JobsPanel';
import { ToolMark } from './ToolMark';
import { getJobsState, setJobsState, useJobsState, type JobsState } from './store';
import '../page/kc/kc-ops.css';
import '../page/kc/kc-jobs.css';
import './jobs.css';

const KIND_TONE: Record<string, Tone> = { read: 'info', decide: 'neutral', act: 'warning' };

type RowProps = { worker: WorkerKey; ji: number; si: number; position: number; skill: Skill; state: JobsState; onOpen: (id: string) => void };

function SkillRow({ worker, ji, si, position, skill, state, onOpen }: RowProps) {
  const id = skillId(worker, ji, si);
  const issue = issueOf(state, id);
  const kind = kindOf(skill);
  const tools = toolsOf(state, id);
  const cfg = state.cfg[id];
  const m = metricsOf(state, id);
  return (
    <li>
      <button type="button" className="kj-skill jp-skill" disabled={skill.locked} aria-label={`${skill.name}. Open details`} onClick={() => onOpen(id)}>
        <span className="kj-n" aria-hidden="true">{position}</span>
        <span className="kj-st"><b>{skill.name}</b><small>{skill.short}</small></span>
        <span className="jp-tags">
          {skill.locked ? <Badge tone="neutral">Not on your plan</Badge> : <Badge tone={KIND_TONE[kind]}>{KIND_TEXT[kind][0]}</Badge>}
          {issue ? <Badge tone={issue.kind === 'bad' ? 'danger' : 'warning'}>{issue.text}</Badge> : null}
          {cfg && skill.acts && !issue ? <Badge tone="neutral">{cfg.mode === 'suggest' ? 'Suggest only' : cfg.mode === 'ask' ? 'Asks first' : cfg.limit ? `Does it · max ${cfg.n}/day` : 'Does it'}</Badge> : null}
        </span>
        <span className="kj-m">{skill.locked ? <b>-</b> : m.waiting ? <><b>Waiting</b>for its connector</> : <><b>{m.success}%</b>{m.runs} runs</>}</span>
        <span className="kj-tool">{tools[0] ? <><ToolMark tool={tools[0]} off={!state.conn[tools[0]]} />{TOOLS[tools[0]].name}{tools.length > 1 ? ` +${tools.length - 1}` : ''}</> : skill.locked ? '' : 'Built in'}</span>
        <i className="kj-arrow" aria-hidden="true" />
      </button>
    </li>
  );
}

/** Jobs for a worker: groups you open and close, and a side panel per skill. Same design as Knowledge Curator. */
export function JobsPage({ worker }: { worker: WorkerKey }) {
  const w = WORKERS[worker];
  const state = useJobsState();
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const [built, setBuilt] = useState<Set<number>>(() => new Set());
  const [panel, setPanel] = useState<PanelTarget | null>(null);
  const [toast, setToast] = useState<{ text: string; undo: JobsState } | null>(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const allOpen = open.size === w.jobs.length;
  const att = attention(state, worker);
  const tools = [...toolCount(state, worker)];
  const flip = (set: Set<number>, n: number) => { const next = new Set(set); if (next.has(n)) next.delete(n); else next.add(n); return next; };

  const commit = (next: JobsState, text: string) => {
    const before = getJobsState();
    setJobsState(next);
    setToast({ text, undo: before });
  };
  const undo = () => { if (toast) { setJobsState(toast.undo); setToast(null); } };

  return (
    <div className="kc jp">
      <KcOpsHead title="Jobs" lead={w.lead} example="Example data" />

      {att.length ? (
        <section className="jp-status is-warn" aria-label="Needs you">
          <div className="jp-status-top"><b>{att.length} {att.length === 1 ? 'thing needs' : 'things need'} you</b><span>Everything else is running.</span></div>
          <ul className="jp-att">
            {att.map((item) => (
              <li key={item.key}>
                <button type="button" className={`jp-ai${item.kind === 'bad' ? ' is-bad' : ''}`} onClick={() => setPanel(item.panel.type === 'tool' ? { type: 'tool', tool: item.panel.tool } : { type: 'skill', id: item.panel.id })}>
                  <span><b>{item.title}</b><small>{item.sub}</small></span>
                  <em>{item.cta} ›</em>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="jp-status is-ok" role="status"><b>All {readyCount(worker)} skills are ready</b><span>Nothing needs you. Open any skill to see how it is doing or to change it.</span></section>
      )}

      <div className="jp-tools" aria-label="Connectors it uses">
        <span>Connectors · {tools.length}</span>
        {tools.map(([tool, count]) => (
          <button key={tool} type="button" className={`jp-chip${state.conn[tool] ? '' : ' is-off'}`} onClick={() => setPanel({ type: 'tool', tool })}>
            <ToolMark tool={tool} off={!state.conn[tool]} />{TOOLS[tool].name}<em>{count}</em>
          </button>
        ))}
      </div>

      <div className="kj">
        <div className="kj-bar">
          <TextButton variant="link" size="default" type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(w.jobs.map((_, i) => i)))}>{allOpen ? 'Collapse all' : 'Expand all'}</TextButton>
        </div>
        {w.jobs.map((job, ji) => {
          const isOpen = open.has(ji);
          const rows = job.skills.map((skill, si) => ({ skill, si }));
          const withTool = rows.filter((r) => r.skill.cap || r.skill.locked);
          const inBuilt = rows.filter((r) => !r.skill.cap && !r.skill.locked);
          const onlyBuilt = withTool.length === 0;
          const showBuilt = built.has(ji) || onlyBuilt;
          const need = rows.filter((r) => issueOf(state, skillId(worker, ji, r.si))).length;
          return (
            <section className={`kj-group${isOpen ? ' is-open' : ''}`} key={job.name}>
              <button type="button" className="kj-gh" aria-expanded={isOpen} aria-controls={`jp-${worker}-${ji}`} onClick={() => setOpen(flip(open, ji))}>
                <span className="kj-num" aria-hidden="true">{ji + 1}</span>
                <span className="kj-gt"><b>{job.name}{need ? <Badge tone="warning">{need} needs you</Badge> : null}{job.planNote ? <Badge tone="neutral">{job.planNote}</Badge> : null}</b><span>{job.lead}</span></span>
                <span className="kj-gc">{job.skills.length} {job.skills.length === 1 ? 'skill' : 'skills'}</span>
                <i className="kj-chev" aria-hidden="true" />
              </button>
              {isOpen ? (
                <div id={`jp-${worker}-${ji}`}>
                  <ul className="kj-skills">
                    {withTool.map((r, i) => <SkillRow key={r.si} worker={worker} ji={ji} si={r.si} position={i + 1} skill={r.skill} state={state} onOpen={(id) => setPanel({ type: 'skill', id })} />)}
                  </ul>
                  {inBuilt.length ? (
                    <div className="jp-built">
                      {onlyBuilt ? null : (
                        <button type="button" className="jp-fold" aria-expanded={showBuilt} onClick={() => setBuilt(flip(built, ji))}>
                          <span><b>{inBuilt.length} built-in {inBuilt.length === 1 ? 'skill' : 'skills'}</b> · work the same everywhere, nothing to set up</span><em>{showBuilt ? 'Hide' : 'Show'}</em>
                        </button>
                      )}
                      {showBuilt ? (
                        <ul className={`kj-skills jp-built-list${onlyBuilt ? ' is-only' : ''}`}>
                          {inBuilt.map((r, i) => <SkillRow key={r.si} worker={worker} ji={ji} si={r.si} position={withTool.length + i + 1} skill={r.skill} state={state} onOpen={(id) => setPanel({ type: 'skill', id })} />)}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
      <p className="jp-foot">Acting skills ask you first unless you change them. Every change can be undone. {allIds(worker).length} skills in {w.jobs.length} jobs.</p>

      {panel ? <JobsPanel worker={worker} target={panel} onTarget={setPanel} onClose={() => setPanel(null)} commit={commit} /> : null}
      <Toast message={toast?.text ?? null} action={{ label: 'Undo', onClick: undo }} />
    </div>
  );
}
