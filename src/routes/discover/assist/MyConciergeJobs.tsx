import WorkerAvatar from '../../../components/WorkerAvatar';
import { Toggle } from '@freshworks/dew-components';
import {
  ASSIST_CATALOG, ASSIST_GROUPS, WORKER_SLUG, assistWorkersOf, dispatchStudio, useStudio, workerById,
  type AssistCapability, type StudioState, type WorkerId,
} from '../../../lib/studio';
import { SkillIcon } from '../jobs/SkillIcon';
import { HumanAgentIcon } from './HumanAgentIcon';
import './assist.css';

const onFor = (state: StudioState, worker: WorkerId, cap: AssistCapability) => Boolean(state.assist[worker]?.includes(cap.id));
const shortName = (worker: WorkerId) => workerById(worker).name;
const agentsOn = (state: StudioState, cap: AssistCapability) => state.assistAgents.includes(cap.id);

/** The workers a capability runs on, as layered tiles: full colour when on for that worker, dimmed when off. */
export function WorkerStack({ cap, state }: { cap: AssistCapability; state: StudioState }) {
  return (
    <span className="ha-stack" aria-hidden="true">
      {assistWorkersOf(cap).map((worker) => (
        <span key={worker} className={`ha-tile${onFor(state, worker, cap) ? ' is-on' : ''}`} title={`${shortName(worker)}: ${onFor(state, worker, cap) ? 'on' : 'off'}`}>
          <WorkerAvatar worker={WORKER_SLUG[worker]} size={22} motion="none" />
        </span>
      ))}
      <span className={`ha-tile${agentsOn(state, cap) ? ' is-on' : ''}`} title={`Human agents: ${agentsOn(state, cap) ? 'on' : 'off'}`}><HumanAgentIcon size={22} /></span>
    </span>
  );
}

/** One capability: its icon, name, what it does, and one switch. The per-worker and human-agent choices are no longer shown. */
function Row({ cap, state }: { cap: AssistCapability; state: StudioState }) {
  const workers = assistWorkersOf(cap);
  const all = workers.every((worker) => onFor(state, worker, cap)) && agentsOn(state, cap);
  const setAll = (next: boolean) => {
    dispatchStudio({ type: 'assistCap', cap: cap.id, workers, on: next });
    dispatchStudio({ type: 'assistAgents', cap: cap.id, on: next });
  };
  return (
    <li className="ha-row">
      <div className="ha-main">
        <SkillIcon type={cap.type} size={40} />
        <span className="ha-text">
          <b>{cap.name}</b>
          <small>{cap.does}</small>
        </span>
        <Toggle checked={all} aria-label={cap.name} onChange={setAll} />
      </div>
    </li>
  );
}

/**
 * Freshworker's Jobs page: Freshservice AI's help for agents, in its four groups. This is the one place each capability is switched on
 * or off, for every worker it covers and for your human agents.
 */
export default function MyConciergeJobs() {
  const state = useStudio();
  return (
    <div className="ha-page">
      {/* The count line and its link to the workers are hidden: the page is just each capability and its switch. */}
      {ASSIST_GROUPS.map((group) => {
        const caps = ASSIST_CATALOG.filter((cap) => cap.group === group.id);
        if (!caps.length) return null;
        return (
          <section key={group.id} aria-labelledby={`ha-${group.id}`}>
            <h2 id={`ha-${group.id}`}>{group.title}</h2>
            <ul className="ha-list">{caps.map((cap) => <Row key={cap.id} cap={cap} state={state} />)}</ul>
          </section>
        );
      })}
    </div>
  );
}
