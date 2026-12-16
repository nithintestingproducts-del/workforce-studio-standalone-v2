import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, Tag, TextButton, Toggle } from '@freshworks/dew-components';
import {
  actionChoices, actionMode, workerHasConnectors, workerHasKnowledge, jobNhi, selectedItems, categoryScope, connectedFlowApps, dispatchStudio, knowledgeReaders, knowledgeSourcesFor, needOptionApps, sourceHasFolders, sourceScope, unitOf, skillActionOf, skillApp, skillNeed, useStudio, workerById, workerPath,
  type Job, type Skill, type WorkerId,
} from '../../../lib/studio';
import type { SkillTarget } from '../DiscoverShell';
import { NhiCard } from '../../../components/nhi/NhiCard';
import { AppMark } from './AppMark';
import { AddSource, markName } from '../knowledge/AddSource';
import { SourceSheet } from '../knowledge/SourceSheet';
import { SkillIcon } from './SkillIcon';
import { inScope, useJobScope } from './jobGrants';
import { appliesToJob, textOf } from '../procedures/model';
import { newProcedurePath } from '../procedures/paths';
import { proceduresFor, useProcedureState } from '../procedures/store';
import { useDemoVersion } from '../procedures/demoVersion';

/** Freshservice workflows run through one MCP tool, so every skill that uses them shows the tool, not a workflow. */
const WORKFLOWS = 'Freshservice workflows';
const MCP_LINE = 'MCP';

/** The dock's close button. It sits on the first row of whatever the dock is showing, level with the label beside it. */
function DockClose({ onClose }: { onClose: () => void }) {
  return <button type="button" className="jb-dock-close" aria-label="Close skill details" onClick={onClose}>×</button>;
}

function ChangeAction({ skill, onBack, onClose }: { skill: Skill; onBack: () => void; onClose: () => void }) {
  const state = useStudio();
  const current = skillActionOf(state, skill);
  const [pick, setPick] = useState(current);
  const choices = actionChoices(skill);
  return (
    <div className="jb-dock-b">
      <div className="jb-dock-tags">
        <button type="button" className="jb-dock-back" onClick={onBack}><i aria-hidden="true" />{skill.name}</button>
        <DockClose onClose={onClose} />
      </div>
      <div className="jb-dock-head2"><h3>Change the action</h3><p>The action {skill.name} runs in {skill.tool?.app}.</p></div>
      <fieldset className="jb-dock-radios">
        <legend>{skill.tool?.app}</legend>
        {choices.map((action) => (
          <label key={action} className={pick === action ? 'is-on' : ''}>
            <input type="radio" name="skill-action" checked={pick === action} onChange={() => setPick(action)} />
            <span><b>{action}{action === current ? <em>Current</em> : null}</b><small>{actionMode(action) === 'Reads' ? 'Looks something up' : 'Makes a change'}</small></span>
          </label>
        ))}
      </fieldset>
      <p className="jb-dock-b-note">This changes the action for {skill.name} only. Other skills keep theirs.</p>
      <div className="jb-dock-actions">
        <button type="button" className="is-primary" onClick={() => { dispatchStudio({ type: 'skillAction', skillId: skill.id, action: pick }); onBack(); }}>Use this action</button>
        <button type="button" onClick={onBack}>Cancel</button>
      </div>
    </div>
  );
}

/** "Add another source": every source this worker can still connect, as cards. Connecting one turns it on for this skill and goes back. */
function AddSourcePane({ worker, skill, onBack, onClose }: { worker: WorkerId; skill: Skill; onBack: () => void; onClose: () => void }) {
  return (
    <div className="jb-dock-b">
      <div className="jb-dock-tags">
        <TextButton variant="secondary" size="mini" type="button" prefixIcon="ArrowLeft" onClick={onBack}>Back</TextButton>
        <DockClose onClose={onClose} />
      </div>
      <h3>Add another source</h3>
      <AddSource worker={worker} skillId={skill.id} variant="cards" onAdded={onBack} />
      <p className="jb-dock-b-note">Changing a connector here changes it for this skill only. To move every skill from one app to another, use <Link to={workerPath(worker, 'tools')}>Connectors</Link>.</p>
    </div>
  );
}

/** "1 category · 227 articles" for a source, the same words Knowledge uses: the Freshservice knowledge base counts categories, the rest folders. */
const inheritedScope = (source: Parameters<typeof sourceScope>[0]) => {
  const scope = sourceScope(source);
  if (source.app === 'Freshservice') {
    const cats = categoryScope(source);
    return `${cats.categories} ${cats.categories === 1 ? 'category' : 'categories'} · ${cats.items.toLocaleString('en-US')} ${unitOf(source, cats.items)}`;
  }
  return `${scope.folders} ${scope.folders === 1 ? 'folder' : 'folders'} · ${scope.items.toLocaleString('en-US')} ${unitOf(source, scope.items)}`;
};

/** The pane for one skill: what it is, the tool it uses (and how to change it), and where it stands. Skills cannot be switched off from here. */
/**
 * Knowledge is the one place where sources and folders are chosen. A skill only inherits them, so its pane shows what it reads and
 * links to Knowledge. Flip this on to bring back the per-skill switches, "Edit" and "Add a source" (the code is still here).
 */
const EDIT_SOURCES_HERE = false;
const canAddSource = (worker: WorkerId, skillId: string) => EDIT_SOURCES_HERE &&  workerById(worker).knowledgeSkillCandidates.includes(skillId);

function SkillPane({ worker, job, skill, position, onChange, onAddSource, onClose }: {
  worker: WorkerId; job: Job; skill: Skill; position: number; onChange: () => void; onAddSource: () => void; onClose: () => void;
}) {
  const state = useStudio();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<number | null>(null);
  const read = knowledgeSourcesFor(state, worker, skill.id);
  const reads = read.length > 0 || knowledgeReaders(state, worker).has(skill.id);
  const sources = read.map((entry) => entry.source.name);
  // Every source the worker has, whether or not this skill reads it, so each can be switched on or off for the skill.
  const choices = canAddSource(worker, skill.id) ? state.sources[worker].map((source, index) => ({ source, index, reads: source.readBy.includes(skill.id), needsFolders: !sourceHasFolders(source), viaConnector: false })) : read.map((entry) => ({ ...entry, reads: true }));
  // From the skills sheet: `none` is read only, `knowledge` can add knowledge, `tools` can add a tool. A skill not in the sheet is not locked.
  const toolEditable = skill.edit === undefined || skill.edit === 'tools';
  const knowledgeEditable = skill.edit === undefined || skill.edit === 'knowledge';
  const locked = skill.edit === 'none';
  const canAdd = canAddSource(worker, skill.id) && knowledgeEditable;
  const used = skillApp(state, skill);
  const isFlows = used?.app === WORKFLOWS;
  // Every connector connected on Tools is an app the workflows MCP can reach, on every skill that runs through it.
  const flowApps = isFlows ? connectedFlowApps(state) : [];
  // A skill that reads the Freshservice knowledge base also reads the knowledge connectors beside it (Confluence, Google Drive, SharePoint): they are connectors of this skill too, and the card counts them.
  const kbApps = !isFlows && used ? [...new Set(read.map((entry) => entry.source.app))].filter((app) => app !== used.app && app !== 'Freshservice') : [];
  const extraApps = isFlows ? flowApps : kbApps;
  const connectorCount = used ? 1 + extraApps.length : 0;
  // Freshservice AI and Freshservice workflows are Freshservice's own: wherever they appear they are fixed, and another tool is added beside them.
  // A skill the sheet marks "Add tools" keeps its Freshservice tool fixed too, whichever one it is (workflows, ITAM): there is no "Change", only "Add a tool".
  const fixedTool = locked || skill.edit === 'tools' || used?.app === 'Freshservice AI' || used?.app === WORKFLOWS;
  const need = skillNeed(skill);
  const waiting = Boolean(used && !used.filled);
  const action = skillActionOf(state, skill);
  const explain = [
    skill.does,
    // Freshservice workflows are one MCP tool: the pane names the tool, never the single workflow that runs.
    used ? (isFlows ? `It works through ${used.app}${flowApps.length ? ` and ${flowApps.join(', ')}` : ''}.` : `It works through ${used.app}${action ? `, using “${action}”` : ''}${kbApps.length ? ` and reads ${kbApps.join(', ')}` : ''}.`) : '',
    reads ? `It reads ${sources.join(', ')}.` : '',
  ].filter(Boolean).join(' ');
  const options = need?.options ? needOptionApps(state, need.id) : [];

  return (
    <div className="jb-dock-b" key={skill.id}>
      <div className="jb-dock-tags">
        <span className="jb-dock-type"><SkillIcon size={20} />Skill {position} of {job.skills.length}</span>
        <DockClose onClose={onClose} />
      </div>
      <h3>{skill.name}</h3>
      <p className="jb-dock-b-does">{explain}</p>

      <div className="jb-dock-b-rest m-cascade">
        {used || reads ? <div className="jb-diagram" aria-hidden="true">
          <span className="jb-dg-node is-icon"><SkillIcon type={skill.type} size={22} /></span>
          <i className={`is-${waiting ? 'wait' : used ? 'tool' : 'none'}`} /><s className={`is-${waiting ? 'wait' : used ? 'tool' : 'none'}`} /><i className={`is-${waiting ? 'wait' : used ? 'tool' : 'none'}`} />
          <span className={`jb-dg-node${waiting ? ' is-wait' : ''}`}>{used ? (extraApps.length ? <><span className="jb-marks is-stack">{[used.app, ...extraApps].slice(0, 3).map((app) => <AppMark key={app} app={app} />)}</span>{connectorCount} connectors</> : <><AppMark app={used.app} filled={used.filled} />{used.app}</>) : read.length ? <><span className="jb-marks is-stack">{read.slice(0, 3).map((entry) => <AppMark key={entry.source.app} app={markName(entry.source.app)} />)}</span>{read.length === 1 ? read[0]!.source.name : `${read.length} sources`}</> : 'Knowledge'}</span>
        </div> : null}

        {used || reads || canAdd ? <section aria-labelledby="jb-needs">
          <h4 id="jb-needs">{connectorCount > 1 ? `${connectorCount} connectors it uses` : 'Connector it uses'}</h4>
          {fixedTool && used ? (
            <div className="jb-toolcard is-fixed">
              <div className="jb-toolcard-top">
                <AppMark app={used.app} />
                <span><b>{isFlows ? used.app : action}</b><small>{isFlows ? MCP_LINE : used.app}</small></span>
              </div>
              <div className="jb-toolcard-foot">
                <span><i aria-hidden="true" />Fixed<small>{isFlows ? '· Included with Freshservice.' : '· Set by Freshservice. It can’t be changed here.'}</small></span>
              </div>
            </div>
          ) : null}
          {!fixedTool && used && !waiting ? (
            <div className="jb-toolcard">
              <div className="jb-toolcard-top">
                <AppMark app={used.app} />
                <span><b>{isFlows ? used.app : action}</b><small>{isFlows ? MCP_LINE : used.app}</small></span>
              </div>
              <div className="jb-toolcard-foot">
                <span><i aria-hidden="true" />Working<small>· {used.app}</small></span>
                {toolEditable ? <button type="button" onClick={onChange}>Change</button> : null}
              </div>
            </div>
          ) : null}
          {/* Knowledge connectors beside the Freshservice knowledge base: one card each, read only, the same as the connectors on Freshservice workflows. */}
          {kbApps.map((app) => (
            <div key={app} className="jb-toolcard is-fixed">
              <div className="jb-toolcard-top">
                <AppMark app={markName(app)} />
                <span><b>{app}</b><small>Knowledge</small></span>
              </div>
            </div>
          ))}
          {/* Each connector connected on Connectors is its own card, like Freshservice workflows, and the skill uses it from the start. */}
          {flowApps.map((app) => (
            <div key={app} className="jb-toolcard is-fixed">
              <div className="jb-toolcard-top">
                <AppMark app={app} />
                <span><b>{app}</b><small>MCP</small></span>
              </div>
            </div>
          ))}
          {/* One place for it, under the card, whichever card it is: a secondary button that opens Tools. */}
          {(isFlows || (!locked && toolEditable && fixedTool)) && used ? (
            <div className="jb-addtool">
              <TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(worker, 'tools'))}>Add a connector</TextButton>
            </div>
          ) : null}
          {!locked && toolEditable && waiting && need ? (
            <div className="jb-pickapp">
              <div className="jb-toolcard is-wait"><div className="jb-toolcard-top"><span className="jb-tool-mark is-wait" aria-hidden="true">+</span><span><b>{action}</b><small>{need.name} · no app chosen yet. This skill can’t run until it’s filled.</small></span></div></div>
              <p className="jb-dock-pick">Pick an app for {need.name}</p>
              {options.map((app) => (
                <div key={app} className="jb-option">
                  <AppMark app={app} />
                  <span><b>{app}{need.options?.find((option) => option.app === app)?.recommended ? <em>Recommended</em> : null}</b><small>{need.options?.find((option) => option.app === app)?.note}</small></span>
                  <button type="button" onClick={() => dispatchStudio({ type: 'choose', need: need.id, app })}>Connect</button>
                </div>
              ))}
              <Link className="jb-dock-b-link" to={workerPath(worker, 'tools')}>Compare apps on Connectors</Link>
            </div>
          ) : null}
          {!used && (reads || canAdd) ? (
            <div className="jb-sources">
              {choices.map(({ source, index, needsFolders, viaConnector, reads: on }) => (
                <div key={source.app} className={`jb-srow${on ? '' : ' is-off'}`}>
                  <AppMark app={markName(source.app)} />
                  <span className="jb-srow-t">
                    <b>{source.name}</b>
                    <small className={on && needsFolders ? 'is-wait' : undefined}>
                      {!on ? 'Not used by this skill' : viaConnector ? 'Connected on Tools. Choose its folders on Knowledge.' : needsFolders ? 'Choose categories and folders on Knowledge' : inheritedScope(source)}
                      {locked || !EDIT_SOURCES_HERE ? null : <><i aria-hidden="true" /><button type="button" onClick={() => setSheet(index)}>Edit</button></>}
                    </small>
                  </span>
                  {canAdd ? <Toggle size="small" checked={on} aria-label={`${source.name} for ${skill.name}`} onChange={() => dispatchStudio({ type: 'srcSkill', worker, index, skill: skill.id })} /> : null}
                </div>
              ))}
              {canAdd ? (
                <div className="jb-addsrc">
                  <TextButton variant="secondary" size="mini" type="button" prefixIcon="CirclePlus" onClick={onAddSource}>{read.length ? 'Add another source' : 'Add a source'}</TextButton>
                </div>
              ) : null}
              {EDIT_SOURCES_HERE ? null : (
                <p className="jb-inherit">Inherited from Knowledge. Change the categories and folders there and every skill that reads them follows. <Link to={workerPath(worker, 'knowledge')}>Edit on Knowledge</Link></p>
              )}
              {/* "Choose sources and folders on Knowledge" is hidden: Edit on each source opens its folders, and the Figma pane has no such link. */}
            </div>
          ) : null}
        </section> : null}

        {/* Knowledge Curator reads its resolved tickets from one workspace. It is shown for information only: nothing here can be changed. */}
        {worker === 'kc' && skill.name === 'Read resolved tickets' ? (
          <section aria-labelledby="jb-ws">
            <h4 id="jb-ws">Workspace</h4>
            <div className="jb-toolcard is-fixed">
              <div className="jb-toolcard-top">
                <span className="jb-ws-ic" aria-hidden="true"><Icon name="Workspace/IT" size="lg" /></span>
                <span><b>IT Support</b><small>It reads resolved tickets from this workspace.</small></span>
                <Tag variant="gray">FYI</Tag>
              </div>
            </div>
          </section>
        ) : null}

        {(toolEditable && !isFlows) || canAdd ? <p className="jb-dock-b-note">Changing a connector here changes it for this skill only. To move every skill from one app to another, use <Link to={workerPath(worker, 'tools')}>Connectors</Link>.</p> : null}
      </div>
      {sheet !== null && state.sources[worker][sheet] ? <SourceSheet worker={worker} index={sheet} onClose={() => setSheet(null)} /> : null}
    </div>
  );
}

/**
 * A whole job in the same dock, read-only: its skills, the Freshservice and Freshworks connectors that apply, its knowledge, and its procedures in words.
 * Opened from the jobs list with no skill chosen. Nothing in it can be selected or changed; each section links to where it is added.
 */
function JobDock({ worker, index, onClose }: { worker: WorkerId; index: number; onClose: () => void }) {
  const state = useStudio();
  const navigate = useNavigate();
  // The pane slides to one connector's tools or one procedure's words, and back. Read-only.
  const [detail, setDetail] = useState<{ kind: 'connector'; app: string } | { kind: 'procedure'; id: string } | null>(null);
  useJobScope();
  useProcedureState();
  const info = workerById(worker);
  const job = info.jobs[index]!;
  const identity = jobNhi(state, worker, index);
  const main = info.jobs.filter((item) => !item.addon);
  const connected = new Set<string>();
  for (const j of info.jobs) for (const skill of j.skills) { const used = skillApp(state, skill); if (used?.filled) connected.add(used.app); }
  for (const [app, on] of Object.entries(state.chatConnected)) if (on) connected.add(app);
  // A connector shows when at least one of its tools applies to this job (all of them do, until someone limits them).
  const connectors = [...connected].filter((app) => (() => { const tools = selectedItems(state, worker, app); return tools.length ? tools.some((tool) => inScope(worker, 'tool', `${app}:${tool.id}`, job.name)) : true; })());
  const sources = state.sources[worker].map((source) => source.app).filter((app) => inScope(worker, 'knowledge', app, job.name));
  // Procedures exist only in the future-state version; in Development the job pane does not mention them.
  const [version] = useDemoVersion();
  const futureState = version === 'postweb';
  const procedures = futureState ? proceduresFor(worker).filter((p) => appliesToJob(p, job.name)) : [];
  /** What a connector offers this job, in place of the word "Connector": how many of its tools apply. */
  const toolCount = (app: string) => { const n = selectedItems(state, worker, app).filter((tool) => inScope(worker, 'tool', `${app}:${tool.id}`, job.name)).length; return `${n} tool${n === 1 ? '' : 's'}`; };
  if (detail?.kind === 'connector') {
    const tools = selectedItems(state, worker, detail.app).filter((tool) => inScope(worker, 'tool', `${detail.app}:${tool.id}`, job.name));
    return (
      <div className="jb-dock-b is-job is-slide" key={`c:${detail.app}`}>
        <div className="jb-dock-tags"><button type="button" className="jb-dock-back" onClick={() => setDetail(null)}><i aria-hidden="true" />{job.name}</button><DockClose onClose={onClose} /></div>
        <div className="jd-title"><AppMark app={detail.app} /><h3>{detail.app}</h3></div>
        <p className="jb-dock-b-does">{tools.length} tool{tools.length === 1 ? '' : 's'} this job can use.</p>
        <div className="jb-dock-b-rest">
          <section aria-label="Tools">
            {tools.map((tool) => <div key={tool.id} className="jb-toolcard is-fixed"><div className="jb-toolcard-top"><span><b>{tool.name}</b><small>{tool.does}</small></span></div></div>)}
            {tools.length ? null : <p className="jb-dock-b-note">No tool of this connector applies to this job.</p>}
          </section>
        </div>
      </div>
    );
  }
  if (detail?.kind === 'procedure') {
    const proc = procedures.find((p) => p.id === detail.id);
    if (proc) {
      const steps = proc.blocks.map((block) => ('html' in block ? textOf(block.html) : '')).filter(Boolean);
      return (
        <div className="jb-dock-b is-job is-slide" key={`p:${proc.id}`}>
          <div className="jb-dock-tags"><button type="button" className="jb-dock-back" onClick={() => setDetail(null)}><i aria-hidden="true" />{job.name}</button><DockClose onClose={onClose} /></div>
          <h3>{proc.name}</h3>
          <p className="jb-dock-b-does">{proc.trigger}</p>
          <div className="jb-dock-b-rest">
            <section aria-label="Steps">
              <h4>What it does</h4>
              <ol className="jd-steps">{steps.map((step, at) => <li key={at}>{step}</li>)}</ol>
            </section>
          </div>
        </div>
      );
    }
  }
  return (
    <div className="jb-dock-b is-job" key={job.name}>
      <div className="jb-dock-tags">
        <span className="jb-dock-type"><SkillIcon size={20} />Job {main.indexOf(job) + 1} of {main.length}</span>
        {/* The job's own identity, the same card as on the job page, so the read-only pane says who this job runs as too. */}
        <span className="jb-dock-right">
          {identity ? <NhiCard nhi={identity} variant="nav" label={`Identity for ${job.name}`} /> : null}
          <DockClose onClose={onClose} />
        </span>
      </div>
      <h3>{job.name}</h3>
      <p className="jb-dock-b-does">{job.short}</p>
      <div className="jb-dock-b-rest">
        <section aria-labelledby="jd-skills">
          <h4 id="jd-skills">Skills</h4>
          {job.skills.map((skill) => (
            <div key={skill.id} className="jb-toolcard is-fixed"><div className="jb-toolcard-top"><SkillIcon size={32} /><span><b>{skill.name}</b><small>{skill.does}</small></span></div></div>
          ))}
          {/* Custom skills sit in the same list, after the defaults; only these open. */}
          {futureState ? procedures.map((p) => (
            <button key={p.id} type="button" className="jb-toolcard is-fixed is-open" aria-label={`${p.name}: read it`} onClick={() => setDetail({ kind: 'procedure', id: p.id })}><span className="jb-toolcard-top"><span className="jd-pic" aria-hidden="true"><Icon name="Tasks" size="sm" color="currentColor" /></span><span className="jd-text"><b>{p.name}</b><small>{p.trigger}</small></span><span className="jd-chev" aria-hidden="true"><Icon name="ChevronRight" size="sm" color="currentColor" /></span></span></button>
          )) : null}
          {futureState ? (
          <div className="jb-addtool"><TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(newProcedurePath(worker, job.name))}>Add a custom skill</TextButton></div>
          ) : null}
        </section>
        {workerHasConnectors(worker) ? (
        <section aria-labelledby="jd-conn">
          <h4 id="jd-conn">Connectors</h4>
          {connectors.map((app) => (
            <button key={app} type="button" className="jb-toolcard is-fixed is-open" aria-label={`${app}: see its tools`} onClick={() => setDetail({ kind: 'connector', app })}><span className="jb-toolcard-top"><AppMark app={app} /><span className="jd-text"><b>{app}</b><small>{toolCount(app)}</small></span><span className="jd-chev" aria-hidden="true"><Icon name="ChevronRight" size="sm" color="currentColor" /></span></span></button>
          ))}
          {connectors.length ? null : <p className="jb-dock-b-note">None apply to this job.</p>}
          <div className="jb-addtool"><TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(worker, 'tools'))}>Manage</TextButton></div>
        </section>
        ) : null}
        {workerHasKnowledge(worker) ? (
        <section aria-labelledby="jd-know">
          <h4 id="jd-know">Knowledge</h4>
          {sources.map((app) => (
            <div key={app} className="jb-toolcard is-fixed"><div className="jb-toolcard-top"><AppMark app={markName(app)} /><span><b>{markName(app)}</b><small>Knowledge</small></span></div></div>
          ))}
          {sources.length ? null : <p className="jb-dock-b-note">None apply to this job.</p>}
          <div className="jb-addtool"><TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(worker, 'knowledge'))}>Manage</TextButton></div>
        </section>
        ) : null}
      </div>
    </div>
  );
}

/** The right-hand dock for one skill, opened on demand from a job. Closing it gives the page its width back. */
export function SkillDock({ target, onClose }: { target: SkillTarget; onClose: () => void }) {
  // One pane at a time: the skill, its action list, or the list of sources to add. Back and close work from each.
  const [view, setView] = useState<'skill' | 'action' | 'source'>('skill');
  useEffect(() => setView('skill'), [target.skillId]);
  const info = workerById(target.worker);
  const job = info.jobs[target.job];
  const skill = job?.skills.find((item) => item.id === target.skillId);
  // No skill chosen: the whole job, read-only.
  if (job && target.skillId === '') return (<aside className="dsc-assistant jb-dock" aria-label={`About ${job.name}`}><div className="jb-dock-scroll"><JobDock worker={target.worker} index={target.job} onClose={onClose} /></div></aside>);
  if (!job || !skill) return null;
  return (
    <aside className="dsc-assistant jb-dock" aria-label={`About ${skill.name}`}>
      <div className="jb-dock-scroll">
        {view === 'action' ? (
          <ChangeAction skill={skill} onBack={() => setView('skill')} onClose={onClose} />
        ) : view === 'source' ? (
          <AddSourcePane worker={target.worker} skill={skill} onBack={() => setView('skill')} onClose={onClose} />
        ) : (
          <SkillPane worker={target.worker} job={job} skill={skill} position={job.skills.indexOf(skill) + 1} onChange={() => setView('action')} onAddSource={() => setView('source')} onClose={onClose} />
        )}
      </div>
    </aside>
  );
}
