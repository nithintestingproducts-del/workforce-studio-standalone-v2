import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, Modal, SliderPanel, TextButton } from '@freshworks/dew-components';
import { StatusTag } from '../../../components/ui/StatusTag';
import {
  connectorApps, connectorItems, dispatchStudio, jobKnowledgeApps, jobStatus, jobSummary, selectedItems, skillApp, skillNeed, useStudio, workerById, workerPath, settingsPath, type Need, type WorkerId,
} from '../../../lib/studio';
import { ConnectorSheet } from '../tools/ConnectorSheet';
import { useNote } from '../rollout/useNote';
import { Tip } from '../../../components/ui/Tip';
import { useEnvironment } from '../fs/fsEnv';
import { AppMark } from './AppMark';
import { SkillIcon } from './SkillIcon';
import { addJobApp, addJobKnow, appsOf, knowOf, outcomeName, removeJobApp, removeJobKnow, useJobApps, useJobKnow } from './jobGrants';
import { useDemoVersion } from '../procedures/demoVersion';
import { proceduresFor, useProcedureState } from '../procedures/store';
import { editProcedurePath, newProcedurePath } from '../procedures/paths';
import { appliesToJob } from '../procedures/model';
import { Pill } from '../procedures/Pill';
import { SourceSheet } from '../knowledge/SourceSheet';
import { AddSource, markName } from '../knowledge/AddSource';

import './job-access.css';
import { TruncText } from '../../../components/ui/TruncText';

/**
 * A job, the way it is described to a customer: what it takes on, when it starts, what it may touch, what it knows, where it hands over.
 * Skills are not a list to manage here. What a job may do is its actions in each app; the steps it follows are underneath, read-only.
 */
export function JobAccess({ worker, index, proposed = false }: { worker: WorkerId; index: number; /** The V2 job page: access follows the worker unless limited, and the job lists its procedures. */ proposed?: boolean }) {
  const state = useStudio();
  const { note, toast } = useNote();
  useJobApps();
  useProcedureState();
  const [version] = useDemoVersion();
  const controls = true;
  useJobKnow();
  const [openKnow, setOpenKnow] = useState<string | null>(null);
  const [openKnowApp, setOpenKnowApp] = useState<string | null>(null);
  const [addingKnow, setAddingKnow] = useState(false);
  const [leavingKnow, setLeavingKnow] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [env] = useEnvironment();
  const info = workerById(worker);
  const job = info.jobs[index]!;
  const status = jobStatus(state, worker, index);
  const summary = jobSummary(state, worker, index);
  const [open, setOpen] = useState<string | null>(null);
  // The group that takes over, as saved in Settings, so this page and Settings always agree.
  const handGroup = (state.settings[worker] as { handover?: { group?: string } }).handover?.group ?? info.handover?.team ?? '';
  const mine = proceduresFor(worker).filter((p) => appliesToJob(p, job.name));
  const knowRule = knowOf(worker, index);
  const derivedKnow = summary.knowledge ? jobKnowledgeApps(state, worker, job.skills.map((skill) => skill.id)) : [];
  const knowledge = [...derivedKnow.filter((app) => !knowRule.removed.includes(app)), ...knowRule.added.filter((app) => !derivedKnow.includes(app))];
  const sourceIndex = (app: string) => state.sources[worker].findIndex((source) => source.app === app);
  // Steps that read knowledge, so taking a source off can warn about them.
  const readingSteps = job.skills.filter((skill) => skill.tool?.app === 'Knowledge' || state.sources[worker].some((source) => source.readBy.includes(skill.id))).map((skill) => skill.name);
  const dropKnow = (app: string) => {
    setOpenKnow(null);
    if (readingSteps.length) { setLeavingKnow(app); return; }
    removeJobKnow(worker, index, app);
    note(`${markName(app)} removed from this job.`, () => addJobKnow(worker, index, app));
  };
  // Sources on this worker that this job does not read yet.
  const unused = state.sources[worker].map((source) => source.app).filter((app) => !knowledge.includes(app));

  // The job in one sentence, from the steps it follows.
  const names = job.skills.map((skill, i) => (i === 0 ? skill.name : skill.name.charAt(0).toLowerCase() + skill.name.slice(1)));
  const doing = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

  // The apps the job uses: the ones its steps need, less any taken off, plus any added. What it may do inside one is the Connectors page's own list.
  const { added, removed } = appsOf(worker, index);
  const apps: { app: string; filled: boolean; need: Need | null; steps: string[] }[] = [];
  for (const skill of job.skills) {
    const used = skillApp(state, skill);
    // Only an app that is connected is listed: nothing appears here until it has been connected.
    if (!used || !used.filled || removed.includes(used.app)) continue;
    const found = apps.find((item) => item.app === used.app);
    if (found) found.steps.push(skill.name);
    else apps.push({ app: used.app, filled: used.filled, need: skillNeed(skill), steps: [skill.name] });
  }
  for (const app of added) if (!apps.some((item) => item.app === app) && (Boolean(state.chatConnected[app]) || app.startsWith('Freshservice'))) apps.push({ app, filled: true, need: null, steps: [] });
  // Apps the steps use, even when taken off, so the warning can name the steps.
  const stepsUsing = (app: string) => job.skills.filter((skill) => skillApp(state, skill)?.app === app).map((skill) => skill.name);
  const drop = (app: string) => {
    setOpen(null);
    if (stepsUsing(app).length) { setLeaving(app); return; }
    removeJobApp(worker, index, app);
    note(`${app} removed from this job.`, () => addJobApp(worker, index, app));
  };
  const isConnected = (app: string) => Boolean(state.chatConnected[app]) || app.startsWith('Freshservice');
  const candidates = connectorApps().filter((app) => !apps.some((item) => item.app === app));

  return (
    <div className="jb-page jb-detail ja">
      {env === 'freshservice' ? null : (
        <nav className="jb-crumb" aria-label="Breadcrumb">
          <Link to={workerPath(worker, 'jobs')} viewTransition className="jb-back"><i aria-hidden="true" />Jobs</Link>
        </nav>
      )}

      <header className="ja-head">
        <div>
          <h1>{outcomeName(job.name)}</h1>
          <p>{job.short}</p>
        </div>
        {status.kind === 'waiting' ? <StatusTag variant="yellow">Waiting for {status.need.name}</StatusTag> : null}
      </header>

      {proposed ? (
        <section className="ja-sec" aria-labelledby="ja-skills">
          <div className="ja-sec-h"><h2 id="ja-skills">Skills<Tip label="This job follows its own skills by default. When a request matches one of your custom skills, it follows yours instead. A custom skill has its own Uses list, so it is not limited to the access above."><span className="ja-info" tabIndex={0} aria-label="About this section"><Icon name="CircleInfo" size="sm" color="currentColor" /></span></Tip></h2></div>
          <ul className="ja-skills">
            {job.skills.map((skill) => {
              return (
                <li key={skill.id}>
                  <SkillIcon size={32} />
                  <span className="ja-skill-main"><b>{skill.name}</b><TruncText text={skill.does} /></span>
                </li>
              );
            })}
          </ul>
          {version === 'postweb' ? (
          <div className="ja-conn">
            {mine.length ? (
              <ul className="ja-apps" aria-label="Custom skills for this job">
                {mine.map((p) => (
                  <li key={p.id}>
                    <Link to={editProcedurePath(worker, p.id)} className="ja-app" target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.name} in a new tab`}>
                      <span className="ja-proc-ic" aria-hidden="true"><Icon name="Tasks" size="sm" color="currentColor" /></span>
                      <span className="ja-proc"><b>{p.name}</b><TruncText as="small" text={`${p.job === 'All jobs' ? 'All jobs · ' : ''}${p.trigger}`} /></span>
                      <Pill kind={p.status === 'active' ? 'active' : 'draft'} />
                      <Icon name="ArrowSlantUp" size="sm" color="currentColor" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="ja-body ja-none">None yet.</p>}
            <TextButton variant="secondary" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => window.open(newProcedurePath(worker, job.name), '_blank', 'noopener,noreferrer')}>Add skill</TextButton>
          </div>
          ) : null}
        </section>
      ) : (
        <section className="ja-sec" aria-labelledby="ja-sum">
          <div className="ja-sec-h"><h2 id="ja-sum">Summary</h2></div>
          <p className="ja-body">{doing}.</p>
        </section>
      )}

      {controls ? (
      <section className="ja-sec" aria-labelledby="ja-access">
        <div className="ja-sec-h"><h2 id="ja-access">Connectors<Tip label="The apps this job may use. Open one to choose its actions. Connect an app once and every job can use it."><span className="ja-info" tabIndex={0} aria-label="About this section"><Icon name="CircleInfo" size="sm" color="currentColor" /></span></Tip></h2></div>
        <div className="ja-conn">
          {apps.length ? (
            <ul className="ja-apps" aria-label="Apps this job uses">
              {apps.map((entry) => {
                const all = connectorItems(entry.app).length;
                const picked = selectedItems(state, worker, entry.app).length;
                return (
                  <li key={entry.app} className="ja-li">
                    <button type="button" className="ja-app" onClick={() => setOpen(entry.app)} aria-haspopup="dialog">
                      <AppMark app={entry.app} filled={entry.filled} />
                      <b>{entry.app}</b>
                      <span className="ja-app-n">{!entry.filled ? 'Choose an app' : all ? `${picked} of ${all} actions` : 'Connected'}</span>
                      <Icon name="ChevronRight" size="sm" color="currentColor" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="ja-body ja-none">This job does not use an app yet.</p>}
          <TextButton variant="secondary" size="mini" type="button" prefixIcon="Plus" onClick={() => setAdding(true)}>Add a connector</TextButton>
        </div>
      </section>
      ) : null}

      {controls ? (
      <section className="ja-sec" aria-labelledby="ja-know">
        <div className="ja-sec-h"><h2 id="ja-know">Knowledge<Tip label="What this job reads to answer. Open a source to choose what it reads inside it."><span className="ja-info" tabIndex={0} aria-label="About this section"><Icon name="CircleInfo" size="sm" color="currentColor" /></span></Tip></h2></div>
        <div className="ja-conn">
          {knowledge.length ? (
            <ul className="ja-apps" aria-label="Knowledge this job reads">
              {knowledge.map((app) => {
                const at = sourceIndex(app);
                const source = at >= 0 ? state.sources[worker][at] : null;
                const picked = source ? source.folders.reduce((sum, group) => sum + group.items.filter((item) => item.selected).length, 0) : 0;
                return (
                  <li key={app} className="ja-li">
                    <button type="button" className="ja-app" aria-haspopup="dialog" onClick={() => (at >= 0 ? setOpenKnow(app) : setOpenKnowApp(app))}>
                      <AppMark app={markName(app)} />
                      <b>{markName(app)}</b>
                      <span className="ja-app-n">{source && picked ? `${picked} selected` : 'Included'}</span>
                      <Icon name="ChevronRight" size="sm" color="currentColor" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="ja-body ja-none">This job does not read any knowledge yet.</p>}
          <TextButton variant="secondary" size="mini" type="button" prefixIcon="Plus" onClick={() => setAddingKnow(true)}>Add knowledge</TextButton>
        </div>
      </section>
      ) : null}


      {info.handover ? (
        <section className="ja-sec" aria-labelledby="ja-hand">
          <div className="ja-sec-h"><h2 id="ja-hand">Hands over to</h2></div>
          <div className="jb-marker is-end ja-hand">
            <b>
              <Link to={settingsPath(worker, 'handover')} viewTransition className="jb-team" aria-label={`${handGroup}. Open handover settings`}>
                {handGroup}
                <span className="jb-team-more" aria-hidden="true"><Icon name="ArrowSlantUp" size="sm" color="currentColor" /></span>
              </Link>
            </b>
          </div>
        </section>
      ) : null}

      {proposed ? null : (
      <details className="ja-how">
        <summary><Icon name="ChevronRight" size="sm" color="currentColor" />Skills <span>{job.skills.length === 1 ? '1 skill' : `${job.skills.length} skills`}</span></summary>
        <ol>{job.skills.map((skill) => <li key={skill.id}><b>{skill.name}</b><span>{skill.does}</span></li>)}</ol>
        {version === 'postweb' ? <p>Want it done your own way? <Link to={workerPath(worker, 'procedures')}>Write a custom skill</Link>.</p> : null}
      </details>
      )}
      {(() => {
        const entry = apps.find((item) => item.app === open);
        if (!entry) return null;
        return (
          <ConnectorSheet
            app={entry.app}
            need={entry.need}
            worker={worker}
            connected={entry.filled || Boolean(entry.need?.included) || Boolean(state.chatConnected[entry.app])}
            onClose={() => setOpen(null)}
            onRemove={() => drop(entry.app)}
            onNote={note}
            onConnect={(app) => { dispatchStudio({ type: 'chat', app, on: true }); note(`${app} connected.`); }}
          />
        );
      })()}
      {connecting ? (
        <ConnectorSheet
          app={connecting}
          need={null}
          worker={worker}
          connected={false}
          onClose={() => setConnecting(null)}
          onNote={note}
          onConnect={(app) => { dispatchStudio({ type: 'chat', app, on: true }); addJobApp(worker, index, app); setConnecting(null); setOpen(app); note(`${app} connected and added to this job.`, () => removeJobApp(worker, index, app)); }}
        />
      ) : null}
      {adding ? (
        <SliderPanel open onOpenChange={(next) => { if (!next) setAdding(false); }}>
          <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={() => setAdding(false)} aria-label="Add a connector">
            <SliderPanel.Content.Heading customHeader={<div className="ja-add-h"><h3>Add a connector</h3><p>Choose an app for {outcomeName(job.name).toLowerCase()}. You pick its actions next.</p></div>} />
            <SliderPanel.Content.Body className="ja-slide">
              {candidates.length ? (
                [
                  { id: 'on', title: 'Connected', note: 'Use here with one tap.', apps: candidates.filter(isConnected) },
                  { id: 'off', title: 'Not connected', note: 'You sign in once, then every job can use it.', apps: candidates.filter((app) => !isConnected(app)) },
                ].filter((group) => group.apps.length).map((group) => (
                  <section key={group.id} className="ja-group" aria-labelledby={`ja-g-${group.id}`}>
                    <h4 id={`ja-g-${group.id}`}>{group.title} <span className="num">{group.apps.length}</span></h4>
                    <p>{group.note}</p>
                    <ul className="ja-apps">
                      {group.apps.map((app) => (
                        <li key={app}>
                          <button type="button" className="ja-app" onClick={() => { setAdding(false); if (group.id === 'on') { addJobApp(worker, index, app); setOpen(app); note(`${app} added to this job.`, () => removeJobApp(worker, index, app)); } else setConnecting(app); }}>
                            <AppMark app={app} />
                            <b>{app}</b>
                            <span className="ja-app-n">{group.id === 'on' ? 'Use here' : 'Connect'}</span>
                            <Icon name="Plus" size="sm" color="currentColor" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              ) : <p className="ja-body">Every connector is already on this job.</p>}
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer><TextButton variant="primary" type="button" onClick={() => setAdding(false)}>Done</TextButton></SliderPanel.Content.Footer>
          </SliderPanel.Content>
        </SliderPanel>
      ) : null}
      <Modal open={leaving !== null} onOpenChange={(next) => { if (!next) setLeaving(null); }}>
        <Modal.Content size="sm">
          {leaving ? (
            <>
              <Modal.Header title={`Remove ${leaving} from this job?`} />
              <Modal.Body>
                <p>{leaving} is used by {stepsUsing(leaving).length === 1 ? 'this step' : 'these steps'}: {stepsUsing(leaving).join(', ')}. {stepsUsing(leaving).length === 1 ? 'It' : 'They'} will not work until you add it back.</p>
              </Modal.Body>
              <Modal.Footer>
                <TextButton variant="secondary" type="button" onClick={() => setLeaving(null)}>Cancel</TextButton>
                <TextButton variant="destructive" type="button" onClick={() => { const app = leaving; removeJobApp(worker, index, app); setLeaving(null); note(`${app} removed from this job.`, () => addJobApp(worker, index, app)); }}>Remove anyway</TextButton>
              </Modal.Footer>
            </>
          ) : null}
        </Modal.Content>
      </Modal>
      {openKnowApp ? (
        <ConnectorSheet
          app={openKnowApp}
          need={null}
          worker={worker}
          connected={Boolean(state.chatConnected[openKnowApp])}
          onClose={() => setOpenKnowApp(null)}
          onRemove={() => { const app = openKnowApp; setOpenKnowApp(null); dropKnow(app); }}
          onNote={note}
          onConnect={(app) => { dispatchStudio({ type: 'chat', app, on: true }); note(`${app} connected.`); }}
        />
      ) : null}
      {openKnow && sourceIndex(openKnow) >= 0 ? <SourceSheet worker={worker} index={sourceIndex(openKnow)} onClose={() => setOpenKnow(null)} onRemove={() => dropKnow(openKnow)} /> : null}
      {addingKnow ? (
        <SliderPanel open onOpenChange={(next) => { if (!next) setAddingKnow(false); }}>
          <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={() => setAddingKnow(false)} aria-label="Add knowledge">
            <SliderPanel.Content.Heading customHeader={<div className="ja-add-h"><h3>Add knowledge</h3><p>Choose a source for {outcomeName(job.name).toLowerCase()}. You pick what it reads inside it next.</p></div>} />
            <SliderPanel.Content.Body className="ja-slide">
              {unused.length ? (
                <ul className="ja-apps">
                  {unused.map((app) => (
                    <li key={app}>
                      <button type="button" className="ja-app" onClick={() => { addJobKnow(worker, index, app); setAddingKnow(false); setOpenKnow(app); note(`${markName(app)} added to this job.`, () => removeJobKnow(worker, index, app)); }}>
                        <AppMark app={markName(app)} />
                        <b>{markName(app)}</b>
                        <span className="ja-app-n">Connected, use here</span>
                        <Icon name="Plus" size="sm" color="currentColor" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <AddSource worker={worker} variant="cards" onAdded={(_i, app) => { addJobKnow(worker, index, app); setAddingKnow(false); setOpenKnow(app); note(`${markName(app)} added to this job.`, () => removeJobKnow(worker, index, app)); }} />
            </SliderPanel.Content.Body>
            <SliderPanel.Content.Footer><TextButton variant="primary" type="button" onClick={() => setAddingKnow(false)}>Done</TextButton></SliderPanel.Content.Footer>
          </SliderPanel.Content>
        </SliderPanel>
      ) : null}
      <Modal open={leavingKnow !== null} onOpenChange={(next) => { if (!next) setLeavingKnow(null); }}>
        <Modal.Content size="sm">
          {leavingKnow ? (
            <>
              <Modal.Header title={`Remove ${markName(leavingKnow)} from this job?`} />
              <Modal.Body>
                <p>{readingSteps.length === 1 ? 'This step reads' : 'These steps read'} knowledge: {readingSteps.join(', ')}. {readingSteps.length === 1 ? 'It' : 'They'} will have less to answer from.</p>
              </Modal.Body>
              <Modal.Footer>
                <TextButton variant="secondary" type="button" onClick={() => setLeavingKnow(null)}>Cancel</TextButton>
                <TextButton variant="destructive" type="button" onClick={() => { const app = leavingKnow; removeJobKnow(worker, index, app); setLeavingKnow(null); note(`${markName(app)} removed from this job.`, () => addJobKnow(worker, index, app)); }}>Remove anyway</TextButton>
              </Modal.Footer>
            </>
          ) : null}
        </Modal.Content>
      </Modal>
      {toast}
    </div>
  );
}
