import { useEffect } from 'react';
import { StatusTag } from '../../../components/ui/StatusTag';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, TextButton, Toggle } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui/Badge';
import { TsAskCard, tsHasDraft } from '../assist/ts/summariser';
import {
  connectedFlowApps, jobIsOn, jobKnowledgeApps, jobStatus, jobSummary, knowledgeReaders, knowledgeSourcesFor, missingNeeds, skillActionOf, skillApp, skillIsOn, skillNeed,
  jobNhi, ASSIST_GROUPS, assistCapabilityById, assistWorkersOf, dispatchStudio, useStudio, workerById, workerPath, type Skill, type StudioState, type WorkerId,
} from '../../../lib/studio';
import { useSkillDock } from '../DiscoverShell';
import { useEnvironment } from '../fs/fsEnv';
import { NhiCard } from '../../../components/nhi/NhiCard';
import { AppMark } from './AppMark';
import { SourceStack } from './SourceStack';
import { EndIcon, SkillIcon } from './SkillIcon';
import { JobAccess } from './JobAccess';
import { LAYOUT_WORKERS, useJobsLayout } from './jobsLayout';
import { FootPart, JobsReadOnly } from './JobsList';
import { markName } from '../knowledge/AddSource';
import './jobs.css';
import { TruncText } from '../../../components/ui/TruncText';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What the right-hand side of a skill card shows: the tool and action, an app still to choose, knowledge, nothing, or off. */
function ToolChip({ state, worker, skill, reads }: { state: StudioState; worker: WorkerId; skill: Skill; reads: boolean }) {
  // A skill with no tool says nothing: an empty cell keeps the columns in line.
  if (!skillIsOn(state, skill.id)) return <span aria-hidden="true" />;
  const used = skillApp(state, skill);
  if (used && !used.filled) {
    return (
      <span className="jb-tool is-wait">
        <span className="jb-tool-mark is-wait" aria-hidden="true">+</span>
        <span className="jb-tool-text">
          <b>{skillActionOf(state, skill)}</b>
          <small className="is-wait">{skillNeed(skill)?.name ?? used.app} · choose an app</small>
        </span>
      </span>
    );
  }
  if (used) {
    // Freshservice workflows are one MCP tool: the row names the tool and who powers it, never the workflow that runs.
    const flows = used.app === 'Freshservice workflows';
    const action = skillActionOf(state, skill);
    // Connectors connected on the Connectors page join the workflows card: two logos or more say "2 connectors", one logo keeps its name.
    // A skill that reads the Freshservice knowledge base gets the knowledge connectors the same way: Confluence, Google Drive or SharePoint join its card.
    const kbApps = flows ? [] : [...new Set(knowledgeSourcesFor(state, worker, skill.id).map((entry) => entry.source.app))].filter((app) => app !== used.app && app !== 'Freshservice');
    const apps = flows ? [used.app, ...connectedFlowApps(state)] : [used.app, ...kbApps];
    if (apps.length > 1) {
      return (
        <span className="jb-tool">
          <span className="jb-marks is-stack">{apps.slice(0, 3).map((app) => <AppMark key={app} app={app} />)}</span>
          <span className="jb-tool-text">
            <b>{apps.length} connectors</b>
            <small title={apps.join(', ')}>{apps.join(', ')}</small>
          </span>
        </span>
      );
    }
    return (
      <span className="jb-tool">
        <AppMark app={used.app} />
        <span className="jb-tool-text">
          <b>{flows ? used.app : action}</b>
          <small>{flows ? 'MCP' : used.app}</small>
        </span>
      </span>
    );
  }
  if (reads || skill.tool?.app === 'Knowledge') {
    const read = knowledgeSourcesFor(state, worker, skill.id);
    return <SourceStack sources={read.map((entry) => entry.source)} hint={read.length && read.every((entry) => entry.needsFolders) ? 'Choose on Knowledge' : undefined} />;
  }
  return <span aria-hidden="true" />;
}

/** One job (SPEC §5): header with its switch, what it starts with and uses, then each skill beside the tool it uses. */
export function JobDetail({ worker, index }: { worker: WorkerId; index: number }) {
  const [jobsLayout] = useJobsLayout();
  if (LAYOUT_WORKERS.includes(worker) && jobsLayout === 'sequence' && workerById(worker).jobs[index] && !workerById(worker).jobs[index]!.addon) return <JobsReadOnly worker={worker} first={index} />;
  // Ticket Resolver's V3 describes a job by what it does, with its access on the job. Every other layout is unchanged.
  if (LAYOUT_WORKERS.includes(worker) && (jobsLayout === 'pool' || jobsLayout === 'agentic') && workerById(worker).jobs[index] && !workerById(worker).jobs[index]!.addon) return <JobAccess worker={worker} index={index} proposed={jobsLayout === 'agentic'} />;
  return <JobDetailClassic worker={worker} index={index} />;
}

function JobDetailClassic({ worker, index }: { worker: WorkerId; index: number }) {
  const state = useStudio();
  const navigate = useNavigate();
  const [env] = useEnvironment();
  const fs = env === 'freshservice';
  const { skillTarget, openSkill, closeSkill } = useSkillDock();
  useEffect(() => closeSkill, [closeSkill, worker, index]);
  const info = workerById(worker);
  const job = info.jobs[index];
  if (!job) return <p className="jb-foot">That job does not exist. <Link to={workerPath(worker, 'jobs')}>Back to Jobs</Link></p>;

  const main = info.jobs.map((item, i) => ({ item, i })).filter((entry) => !entry.item.addon);
  const position = main.findIndex((entry) => entry.i === index);
  const on = jobIsOn(state, worker, index);
  const status = jobStatus(state, worker, index);
  const summary = jobSummary(state, worker, index);
  const knowledgeApps = summary.knowledge ? jobKnowledgeApps(state, worker, job.skills.map((skill) => skill.id)) : [];
  const missing = missingNeeds(state, worker, index);
  const readers = knowledgeReaders(state, worker);
  const statusLabel = status.kind === 'ready' ? 'Ready' : status.kind === 'off' ? 'Off' : `Waiting for ${status.need.name}`;
  const identity = jobNhi(state, worker, index);

  return (
    <div className={`jb-page jb-detail${worker === 'mc' ? ' is-mc' : ''}`}>
      {/* Inside Freshservice the top breadcrumb is the way back to Jobs, so the page starts at its heading. */}
      {fs ? null : (
        <nav className="jb-crumb" aria-label="Breadcrumb">
          <Link to={workerPath(worker, 'jobs')} viewTransition className="jb-back"><i aria-hidden="true" />Jobs</Link>
          {job.addon ? null : <><span aria-hidden="true">/</span><span>Job {position + 1} of {main.length}</span></>}
        </nav>
      )}

      <header className="jb-dhead">
        <span className={`jb-dnode is-${status.kind}`} aria-hidden="true">{job.addon ? '+' : position + 1}</span>
        <div className="jb-dtitle">
          <span className="jb-dtitle-row"><h1>{job.name}</h1>{/* A pill only when something needs attention; Ready and Off say nothing on screen. */}{on && missing.length ? null : status.kind === 'waiting' ? <StatusTag variant="yellow">{statusLabel}</StatusTag> : <span className="jb-sr">{statusLabel}</span>}</span>
          <p>{job.short}</p>
        </div>
        {/* This job runs under an identity of its own, so it is named here, next to the job. */}
        {identity ? <span className="jb-id"><NhiCard nhi={identity} label={`Identity for ${job.name}`} /></span> : null}
      </header>

      <div className="jb-meta">
        <span className="jb-row-left">
          {worker === 'if' ? null : <FootPart label={plural(job.skills.length, 'skill')}><span className="jb-fchip" aria-hidden="true"><Icon name="Multiple" size="sm" /></span></FootPart>}
          {knowledgeApps.length ? <FootPart label={`${knowledgeApps.length} knowledge`}>{knowledgeApps.map((app) => <AppMark key={app} app={markName(app)} />)}</FootPart> : null}
          {summary.apps.length ? <FootPart label={plural(summary.apps.length, 'connector')}>{summary.apps.map((item) => <AppMark key={item.app} app={item.app} filled={item.filled} />)}</FootPart> : null}
        </span>
      </div>

      {on && missing.length ? (
        <div className="jb-wait" role="status">
          <span className="jb-wait-mark" aria-hidden="true" />
          <span><b>Waiting for {missing.map((need) => need.name).join(' and ')}.</b> You pick it once, and every worker that needs it uses it.</span>
          <TextButton variant="primary" size="default" type="button" onClick={() => navigate(workerPath(worker, 'tools'))}>Choose connectors</TextButton>
        </div>
      ) : null}

      {worker === 'if' ? null : <section aria-labelledby="jb-skills-h">
        <div className="jb-skills-head">
          <h2 id="jb-skills-h">{plural(job.skills.length, 'skill')}</h2>
        </div>
        {/* Freshworker: the Ask AI card, from the Concierge designer's build, sits above its skills. */}
        {worker === 'mc' ? <TsAskCard /> : null}
        <ol className="m-cascade jb-skills">
          {job.skills.map((skill) => {
            const skillOn = skillIsOn(state, skill.id);
            // Freshworker's skills are a switch each: an icon, a name, what it does, and on or off. They open nothing.
            if (worker === 'mc') {
              const cap = assistCapabilityById(skill.id.slice(3));
              const setSkill = (next: boolean) => {
                if (!cap) return;
                dispatchStudio({ type: 'assistCap', cap: cap.id, workers: assistWorkersOf(cap), on: next });
                dispatchStudio({ type: 'assistAgents', cap: cap.id, on: next });
              };
              // Each group of capabilities gets its heading, once, above the first skill in it.
              const group = cap?.group ?? null;
              const before = job.skills[job.skills.indexOf(skill) - 1];
              const beforeCap = before ? assistCapabilityById(before.id.slice(3)) : null;
              const heading = group && (!beforeCap || beforeCap.group !== group) ? ASSIST_GROUPS.find((item) => item.id === group) : null;
              return [
                heading ? <li key={`g-${heading.id}`} className="jb-skills-group" style={{ listStyle: 'none', display: 'block', border: 'none', background: 'none', boxShadow: 'none', borderRadius: 0, padding: '22px 2px 2px', minHeight: 0 }}><h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{heading.title}</h3></li> : null,
                <li key={skill.id}>
                  <div className="jb-skill-btn is-mc">
                    <SkillIcon type={skill.type} />
                    <span className="jb-skill-main"><b>{skill.name}</b><small>{skill.does}</small></span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                      {skill.name === 'Ticket summariser' ? (
                        <Link to="/discover/agents/my-concierge/jobs/1/skills/ticket-summariser/configure" className="ts-cfg-btn" aria-label="Configure Ticket summariser">
                          {tsHasDraft() ? <Badge tone="info">Draft</Badge> : null}
                          Configure
                        </Link>
                      ) : null}
                      <Toggle checked={skillOn} aria-label={skill.name} onChange={setSkill} />
                    </span>
                  </div>
                </li>,
              ];
            }
            const current = skillTarget?.worker === worker && skillTarget.job === index && skillTarget.skillId === skill.id;
            return (
              <li key={skill.id} className={`${skillOn ? '' : 'is-off'}${current ? ' is-current' : ''}`}>
                <button type="button" className="jb-skill-btn" aria-pressed={current} onClick={() => openSkill({ worker, job: index, skillId: skill.id })}>
                  <SkillIcon type={skill.type} />
                  <span className="jb-skill-main">
                    <TruncText as="b" text={skill.name} />
                    <TruncText as="small" text={skill.does} />
                  </span>
                  <ToolChip state={state} worker={worker} skill={skill} reads={readers.has(skill.id)} />
                  <span className="jb-skill-go" aria-hidden="true"><Icon name="ChevronRight" size="sm" /></span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>}

      {worker === 'mc' ? null : (
        <p className="jb-handover">
          <EndIcon end={info.handover ? 'end' : 'review'} size={28} />
          {info.handover ? `If anything goes wrong, it hands over to ${info.handover.team} with a summary.` : 'Every draft waits for your approval.'}
        </p>
      )}

      {/* "That's the last job" is hidden for every worker: the page ends with the handover line above.
          Kept underneath: {main[position + 1] === undefined && !job.addon ? <div className="jb-last">…</div> : null} */}
    </div>
  );
}
