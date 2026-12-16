import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusTag } from '../../../components/ui/StatusTag';
import { Icon, TextButton } from '@freshworks/dew-components';
import {
  jobKnowledgeApps, jobSummary, knowledgeReaders, missingNeeds, skillApp, useStudio, workerById, workerPath, settingsPath, type JobSummary, type StudioState, type WorkerId,
} from '../../../lib/studio';
import { markName } from '../knowledge/AddSource';
import { AppMark } from './AppMark';
import { EndIcon } from './SkillIcon';
import { LAYOUT_WORKERS, useJobsLayout } from './jobsLayout';
import { useSkillDock } from '../DiscoverShell';
import { outcomeName } from './jobGrants';
import { TruncText } from '../../../components/ui/TruncText';
import { useDemoVersion } from '../procedures/demoVersion';
import { proceduresFor, useProcedureState } from '../procedures/store';
import { appliesToJob } from '../procedures/model';
import './jobs.css';

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** "6 skills · 3 tools · knowledge". A job that uses no tool just says its skills. */
export function summaryLine(s: JobSummary): string {
  const parts = [plural(s.skills, 'skill')];
  if (s.apps.length) parts.push(plural(s.apps.length, 'connector'));
  if (s.knowledge) parts.push('knowledge');
  return parts.join(' · ');
}

/** One small bar per skill: a tool, knowledge, nothing, or an app it is still waiting for. */
export type SkillKind = 'tool' | 'know' | 'none' | 'wait';
export function skillKinds(state: StudioState, worker: WorkerId, index: number): SkillKind[] {
  const readers = knowledgeReaders(state, worker);
  return workerById(worker).jobs[index]!.skills.map((skill) => {
    const used = skillApp(state, skill);
    if (used) return used.filled ? 'tool' : 'wait';
    return readers.has(skill.id) || skill.tool?.app === 'Knowledge' ? 'know' : 'none';
  });
}

/** A job only carries a pill when something needs attention. Ready and Off say nothing on screen; screen readers still hear it. */
function StatusPill({ summary }: { summary: JobSummary }) {
  const { status } = summary;
  if (status.kind !== 'waiting') return <span className="jb-sr">{status.kind === 'ready' ? 'Ready' : 'Off'}</span>;
  return <StatusTag variant="yellow">Waiting for {status.need.name}</StatusTag>;
}

/** One chip of the footer: a count, then the marks it is made of. */
export function FootPart({ label, children }: { label: string; children: React.ReactNode }) {
  return <span className="jb-fpart"><span>{label}</span><span className="jb-fmarks">{children}</span></span>;
}

/** A job card: a link to its page, or a button that opens it in the pane. */
function Wrap({ to, onOpen, className, children }: { to: string; onOpen?: () => void; className: string; children: React.ReactNode }) {
  if (onOpen) return <button type="button" className={`${className} jb-row-btn`} aria-haspopup="dialog" onClick={onOpen}>{children}</button>;
  return <Link to={to} viewTransition className={className}>{children}</Link>;
}

export function JobRow({ worker, index, number, state, lean = false, procs = false, onOpen, selected = false }: { worker: WorkerId; index: number; number: number | null; state: StudioState; /** Ticket Resolver's V3: named by outcome, with no skill count. */ lean?: boolean; /** V2: also says how many procedures the job has. */ procs?: boolean; /** V1: opens the job in the pane beside the list instead of going to its page. */ onOpen?: () => void; selected?: boolean }) {
  const info = workerById(worker);
  const job = info.jobs[index]!;
  const summary = jobSummary(state, worker, index);
  const [version] = useDemoVersion();
  const procCount = procs && version === 'postweb' ? proceduresFor(worker).filter((p) => appliesToJob(p, job.name)).length : 0;
  useProcedureState();
  // The knowledge sources this job's skills read, so the footer can show them as marks.
  const sources = jobKnowledgeApps(state, worker, job.skills.map((skill) => skill.id)).map((app) => ({ app }));
  // Insights Finder lists only its jobs: a name and what it does. It has no skills to open, so the card is not a link and has no footer.
  if (worker === 'if') {
    return (
      <div className="jb-row is-plain">
        <span className="jb-row-top">
          <span className="jb-row-title">
            <span className="jb-row-name"><b>{job.name}</b></span>
            <TruncText className="jb-short" text={job.short} />
          </span>
        </span>
        {number === null ? null : <span className="jb-sr">Job {number}</span>}
      </div>
    );
  }
  return (
    <Wrap to={`${workerPath(worker, 'jobs')}/${index + 1}`} onOpen={onOpen} className={`jb-row is-${summary.status.kind}${job.addon ? ' is-addon' : ''}${selected ? ' is-selected' : ''}`}>
      <span className="jb-row-top">
        <span className="jb-row-title">
          <span className="jb-row-name"><b>{lean ? outcomeName(job.name) : job.name}</b><StatusPill summary={summary} /></span>
          <TruncText className="jb-short" text={job.short} />
        </span>
        <span className="jb-chevron" aria-hidden="true"><Icon name="ChevronRight" size="sm" /></span>
      </span>
      <span className="jb-row-foot">
        <span className="jb-row-left">
          {lean ? null : <FootPart label={plural(summary.skills + procCount, 'skill')}><span className="jb-fchip" aria-hidden="true"><Icon name="Multiple" size="sm" /></span></FootPart>}
          {sources.length ? <FootPart label={`${sources.length} knowledge`}>{sources.map((source) => <AppMark key={source.app} app={markName(source.app)} />)}</FootPart> : null}
          {summary.apps.length ? <FootPart label={plural(summary.apps.length, 'connector')}>{summary.apps.map((item) => <AppMark key={item.app} app={item.app} filled={item.filled} />)}</FootPart> : null}
        </span>
      </span>
      {number === null ? null : <span className="jb-sr">Job {number}</span>}
    </Wrap>
  );
}

/** A node on the lifecycle rail, and the content beside it. The rail line runs from node to node. */
function Step({ node, last = false, children }: { node: React.ReactNode; last?: boolean; children: React.ReactNode }) {
  return (
    <li className="jb-step">
      <span className="jb-rail" aria-hidden="true">{node}{last ? null : <span className="jb-rail-line" />}</span>
      <div className="jb-step-body">{children}</div>
    </li>
  );
}


/** The one line over every worker's jobs, the same words and the same bulb on each Jobs page. */
const JOBS_LABEL = 'Picks the right job for each ticket';

/** The Jobs page (SPEC §5): a lifecycle from what starts the work to what happens when it cannot finish. */
/**
 * Ticket Resolver's V1: the jobs as read-only cards under their real names, and the job you tap opens in a pane beside them. Nothing is edited
 * on the list or in the pane; the pane has the job's skills, its connectors, knowledge and procedures, each with a link to add more.
 */
function JobsReadOnly({ worker, first = null }: { worker: WorkerId; first?: number | null }) {
  const state = useStudio();
  const info = workerById(worker);
  const { skillTarget, openSkill, closeSkill } = useSkillDock();
  const main = info.jobs.map((job, index) => ({ job, index })).filter((item) => !item.job.addon);
  const handGroup = (state.settings[worker] as { handover?: { group?: string } }).handover?.group ?? info.handover?.team ?? '';
  const sel = skillTarget && skillTarget.worker === worker && skillTarget.skillId === '' ? skillTarget.job : null;
  // A link to one job opens it in the dock; leaving the page closes the dock.
  useEffect(() => { if (first !== null) openSkill({ worker, job: first, skillId: '' }); }, [first, worker, openSkill]);
  useEffect(() => closeSkill, [closeSkill]);
  return (
    <div className="jb-page">
      <div className="jb-pool3 is-stack">
        <div className="jb-pool3-end">
          <EndIcon end="start" />
          <div className="jb-marker is-start"><small>Starts when</small><b title={info.trigger.detail}>{info.trigger.title}</b></div>
          <p className="jb-pool3-label" id="jb-pool3-label"><Icon name="BulbIdea" size="sm" color="currentColor" />{JOBS_LABEL}</p>
        </div>
        <section className="jb-pool3-jobs" aria-labelledby="jb-pool3-label">
          <ul className="jb-pool3-grid" aria-label="Jobs it can use">
            {main.map((item) => <li key={item.index}><JobRow worker={worker} index={item.index} number={null} state={state} procs onOpen={() => (sel === item.index ? closeSkill() : openSkill({ worker, job: item.index, skillId: '' }))} selected={sel === item.index} /></li>)}
          </ul>
        </section>
        <div className="jb-pool3-end">
          <EndIcon end="end" />
          <div className="jb-marker is-end"><small>If it can’t finish</small><b>Hands over to <Link to={settingsPath(worker, 'handover')} viewTransition className="jb-team">{handGroup}<span className="jb-team-more" aria-hidden="true"><Icon name="ArrowSlantUp" size="sm" color="currentColor" /></span></Link></b></div>
        </div>
      </div>
    </div>
  );
}
export { JobsReadOnly };

export function JobsList({ worker }: { worker: WorkerId }) {
  const state = useStudio();
  const navigate = useNavigate();
  const info = workerById(worker);
  const main = info.jobs.map((job, index) => ({ job, index })).filter((item) => !item.job.addon);
  const waitingNeeds = [...new Set(main.flatMap((item) => missingNeeds(state, worker, item.index).map((need) => need.name)))];

  // The group that takes over, as saved in Settings, so the Jobs page and Settings always agree.
  const handGroup = (state.settings[worker] as { handover?: { group?: string } }).handover?.group ?? info.handover?.team ?? '';

  // Freshworker only helps inside a ticket: nothing is handed over and nothing waits for approval, so its line has no end.
  const endBody = (
          <>
          {info.handover
            ? (
              <div className="jb-marker is-end">
                <small>If it can’t finish</small>
                <b>
                  Hands over to
                  {/* The whole chip is the link, and it shows the group saved in Settings. The arrow appears on hover. */}
                  <Link to={settingsPath(worker, 'handover')} viewTransition className="jb-team" aria-label={`${handGroup}. Open handover settings`}>
                    {handGroup}
                    <span className="jb-team-more" aria-hidden="true"><Icon name="ArrowSlantUp" size="sm" color="currentColor" /></span>
                  </Link>
                </b>
              </div>
            )
            : <Link to={settingsPath(worker)} viewTransition className="jb-marker is-end"><small>When a draft is ready</small><b>It waits for your approval. Scores never wait; they are advice only.</b></Link>}
          </>
        );
  const endNode = <EndIcon end={info.handover ? 'end' : 'review'} />;
  const endStep = worker === 'mc' ? null : <Step last node={endNode}>{endBody}</Step>;
  const [layout] = useJobsLayout();
  if (LAYOUT_WORKERS.includes(worker) && layout === 'sequence') return <JobsReadOnly worker={worker} />;
  // The standard Jobs page (V4) for every worker but Freshworker: no line and no numbers. What starts the work sits above, its jobs
  // sit in one column in the middle under a one-line label, and what happens when it cannot finish sits below. Ticket Resolver keeps
  // the prototype switch (V1 to V4, V4 by default); V3 puts its jobs side by side.
  // V3 shares V4's list: the start on top, the jobs in one column of wide cards, the handover below. Only its cards and job pages differ.
  const stack = !LAYOUT_WORKERS.includes(worker) || layout === 'stack' || layout === 'pool' || layout === 'agentic';
  if (worker !== 'mc' && (!LAYOUT_WORKERS.includes(worker) || layout === 'pool' || layout === 'stack' || layout === 'agentic')) {
    return (
      <div className="jb-page">
        {waitingNeeds.length ? (
          <section className="jb-banner" aria-label="Setup status">
            <p>To finish setting up, choose a connector for {list(waitingNeeds)}.</p>
            <TextButton variant="primary" size="default" type="button" onClick={() => navigate(workerPath(worker, 'tools'))}>Choose connectors</TextButton>
          </section>
        ) : null}
        <div className={`jb-pool3${stack ? ' is-stack' : ''}`}>
          <div className="jb-pool3-end">
            <EndIcon end="start" />
            <div className="jb-marker is-start">
              <small>Starts when</small>
              <b title={info.trigger.detail}>{info.trigger.title}</b>
              {stack ? null : <span className="jb-marker-note">{info.name} then uses only the jobs the ticket needs, in any order.</span>}
            </div>
            {/* Right edge, in line with the start icon: the one line that says how its jobs are used. */}
            {stack ? <p className="jb-pool3-label" id="jb-pool3-label"><Icon name="BulbIdea" size="sm" color="currentColor" />{JOBS_LABEL}</p> : null}
          </div>
          {/* V4: the "any order" line introduces the jobs, in the same small label as "Starts when", so start and end stay two lines each. */}
          <section className="jb-pool3-jobs" aria-labelledby={stack ? 'jb-pool3-label' : undefined}>
            <ul className="jb-pool3-grid" aria-label="Jobs it can use">
              {main.map((item) => <li key={item.index}><JobRow worker={worker} index={item.index} number={null} state={state} lean={LAYOUT_WORKERS.includes(worker) && (layout === 'pool' || layout === 'agentic')} procs={worker === 'tr' && layout === 'agentic'} /></li>)}
            </ul>
          </section>
          <div className="jb-pool3-end">{endNode}{endBody}</div>
        </div>
        {info.comingSoon.length ? <p className="jb-foot"><span className="jb-soon">Coming soon: {info.comingSoon.join(', ')}.</span></p> : null}
      </div>
    );
  }

  return (
    <div className="jb-page">
      {waitingNeeds.length ? (
        <section className="jb-banner" aria-label="Setup status">
          <p>To finish setting up, choose a connector for {list(waitingNeeds)}.</p>
          <TextButton variant="primary" size="default" type="button" onClick={() => navigate(workerPath(worker, 'tools'))}>Choose connectors</TextButton>
        </section>
      ) : null}

      <ol className="jb-line" aria-label="Jobs in order">
        <Step node={<EndIcon end="start" />}>
          <div className="jb-marker is-start">
            <small>Starts when</small>
            <b title={info.trigger.detail}>{info.trigger.title}</b>
          </div>
        </Step>
        {main.map((item, position) => {
          const lastJob = worker === 'mc' && position === main.length - 1;
          const kind = jobSummary(state, worker, item.index).status.kind;
          return (
            <Step key={item.index} last={lastJob} node={<span className={`jb-tile is-job is-${kind}`}>{position + 1}</span>}>
              <JobRow worker={worker} index={item.index} number={position + 1} state={state} />
            </Step>
          );
        })}
        {endStep}
      </ol>

      {info.comingSoon.length ? <p className="jb-foot"><span className="jb-soon">Coming soon: {info.comingSoon.join(', ')}.</span></p> : null}
    </div>
  );
}
