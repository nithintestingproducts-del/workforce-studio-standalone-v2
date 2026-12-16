import { Link, useNavigate } from 'react-router-dom';
import { StatusTag } from '../../../../components/ui/StatusTag';
import { Modal, TextButton, Toggle } from '@freshworks/dew-components';
import { useEffect, useRef, useState } from 'react';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { StickyFooter } from '../../../../components/ui/StickyFooter';
import {
  FS_ACCOUNT_USERS, WORKER_SLUG, dispatchStudio, jobIsOn, sourceScope, unitOf, useStudio, workerById, workerLive, workerNhi, workerPath, workerPending, type WorkerId,
} from '../../../../lib/studio';
import { CrewCard, type TreeNode } from '../../crew/CrewTree';
import '../launch/launch.css';
import { useNote } from '../useNote';
import './deploy.css';
import './kc-deploy.css';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/**
 * The Deploy of a worker that goes live on its own, Knowledge Curator or Automation Architect, built the same way as Concierge's: where the release stands, two numbered steps, and the bar with Deploy.
 * 1 is a summary of what it can reach. 2 is the one decision: does it go live. It needs no channel and no Concierge.
 */
export function KcDeploy({ worker = 'kc' }: { worker?: 'kc' | 'aa' | 'if' }) {
  const state = useStudio();
  const { note, toast } = useNote();
  const info = workerById(worker);
  const aa = worker === 'aa' || worker === 'if';
  const finder = worker === 'if';
  const ready = Boolean(state.ready[worker]);
  const live = workerLive(state, worker);
  // The switch is what you want: live or off. The one button at the foot says what that does: Deploy the first time, Update deployment when it is live and
  // something it uses has changed, and Undeploy when it is live and you have switched it off. Switched off while live is never "Update deployment".
  const on = ready && !state.deferred[worker];
  const pending = live ? workerPending(state, worker).length : 0;
  const undeploying = live && !on;
  const changes = live ? undeploying || pending > 0 : on;
  const [leaving, setLeaving] = useState(false);
  const nhi = workerNhi(state, worker);
  const onJobs = info.jobs.filter((job, index) => !job.addon && jobIsOn(state, worker, index));
  const skills = onJobs.reduce((sum, job) => sum + job.skills.length, 0);
  const reads = state.sources[worker].map((source) => {
    const scope = sourceScope(source);
    return `${source.name} (${plural(scope.folders, 'folder')}, ${scope.items.toLocaleString('en-US')} ${unitOf(source, scope.items)})`;
  });

  // What it looks for follows the workers you have: it names the ones that are live.
  const LIVE_NAMES: Partial<Record<WorkerId, string>> = { tr: 'Ticket Resolver', sh: 'Software Handler', hh: 'Hardware Handler' };
  const liveNames = (Object.keys(LIVE_NAMES) as WorkerId[]).filter((id) => workerLive(state, id)).map((id) => LIVE_NAMES[id]!);
  const looksFor = liveNames.length
    ? `Work still reaching agents for ${liveNames.length < 2 ? liveNames.join('') : `${liveNames.slice(0, -1).join(', ')} and ${liveNames[liveNames.length - 1]}`}`
    : 'Recurring work a digit could take over';
  const notify = (state.settings.aa as { notify?: { people: string[]; channel: string } }).notify;
  const people = FS_ACCOUNT_USERS.filter((user) => notify?.people.includes(user.id));
  const tells = people.length
    ? `${plural(people.length, 'person').replace('persons', 'people')}, by email${notify?.channel === 'slack' ? ' and Slack' : notify?.channel === 'teams' ? ' and Teams' : ''}`
    : 'Nobody yet. Choose in Settings';

  const summary: [string, string][] = aa
    ? finder
      ? [
        ['Reads', 'Your service data in Freshservice: resolution time, satisfaction, ticket volume and SLA'],
        ['Does', `${plural(onJobs.length, 'job')}, ${plural(skills, 'skill')}: notices what is changing, works out why, and recommends what to do`],
        ['Runs', 'Every week and every month, once it is live'],
        ['Waits for', 'The team that owns the area: nothing changes until a person acts'],
        ['Execution mode', `Read only, as ${nhi.role} in the ${nhi.workspace} workspace`],
      ]
      : [
        ['Reviews', 'Your last 90 days of tickets in Freshservice'],
        ['Looks for', looksFor],
        ['Drafts', 'An SOP for each, which you edit before generating the workflow'],
        ['Tells', tells],
        ['Waits for', 'You. Nothing changes until you approve'],
      ]
    : [
      ['Reads', reads.join(', ') || 'No knowledge chosen yet'],
      ['Learns from', 'Resolved tickets, and answers employees mark unhelpful'],
      ['Does', `${plural(onJobs.length, 'job')}, ${plural(skills, 'skill')}: drafts, checks and updates articles`],
      ['Waits for', `${state.approver}, who approve every change before it is published`],
      ['Execution mode', `Autonomous, as ${nhi.role} in the ${nhi.workspace} workspace`],
    ];

  const node: TreeNode = {
    id: worker,
    title: info.name,
    line: finder ? 'Finds what is changing in your service data and tells the right person.' : aa ? 'Reads your tickets and recommends what to improve. You decide what to do.' : `Keeps your articles current. ${state.approver} approve every change.`,
    mark: <WorkerAvatar worker={WORKER_SLUG[worker]} size={36} motion="none" />,
    dim: !on,
    action: (
      <span className="dp-act">
        {ready ? <small className={live && on ? 'is-live' : on ? 'is-on' : undefined}>{live && on ? (pending ? `${plural(pending, 'update')} to deploy` : 'Live now') : on ? 'Goes live' : live ? 'Goes off' : 'Off'}</small> : null}
        {!ready ? <Link className="lc-linkbtn" to={workerPath(worker)}>Finish setup</Link> : null}
        <Toggle checked={on} aria-label={`${info.name} goes live`} disabled={!ready} onChange={(next) => dispatchStudio({ type: 'defer', worker, on: !next })} />
      </span>
    ),
  };

  // After a deploy the toast shows for a moment, then the worker opens on its live Overview. Leaving the page first cancels it.
  const navigate = useNavigate();
  const back = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(back.current), []);
  const toOverview = () => { window.clearTimeout(back.current); back.current = window.setTimeout(() => navigate(workerPath(worker)), 1400); };
  const deploy = () => {
    if (undeploying) { setLeaving(true); return; }
    if (live) { dispatchStudio({ type: 'publish', worker }); note(`Deployment updated. ${info.name} keeps working in the background.`); toOverview(); return; }
    dispatchStudio({ type: 'goLive', worker, on: true });
    note(`Deployed. ${info.name} is working in the background.`);
    toOverview();
  };
  const undeploy = () => {
    dispatchStudio({ type: 'goLive', worker, on: false });
    setLeaving(false);
    note(aa ? 'Undeployed. Recommendations it found are kept.' : 'Undeployed. Nothing it drafted is lost.');
  };

  const pill = !live ? <StatusTag variant="gray">Not deployed</StatusTag>
    : undeploying ? <StatusTag variant="yellow">Goes off when you undeploy</StatusTag>
      : pending ? <StatusTag variant="yellow">{plural(pending, 'update')} not deployed</StatusTag>
        : <StatusTag variant="green">Live</StatusTag>;

  return (
    <div className="lc dp">
      <p className="dp-state" role="status">{pill}<span>{live ? (aa ? 'It reads your tickets in the background. It never changes anything.' : 'It works in the background. Nothing is published until it is approved.') : 'Nothing changes until you deploy. It needs no channel and no Concierge.'}</span></p>

      <ol className="dp-steps" aria-label="Deploy in two steps">
        <li>
          <span className={`dp-n${ready ? ' is-done' : ''}`} aria-hidden="true">1</span>
          <section aria-labelledby="kd-s1" className="lc-card dp-card">
            <div className="dp-sh">
              <h2 id="kd-s1" className="lc-h3">Summary</h2>
              <p>Everything {info.name} can reach once it is live.</p>
            </div>
            <dl className="kd-sum">
              {summary.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </section>
        </li>
        <li>
          <span className={`dp-n${live ? ' is-done' : ''}`} aria-hidden="true">2</span>
          <section aria-labelledby="kd-s2" className="lc-card dp-card">
            <div className="dp-sh">
              <h2 id="kd-s2" className="lc-h3">Go live</h2>
              <p>{aa ? 'It reviews your tickets on its own, every week. Switch it off and undeploy, and it stays set up, just not live.' : 'It works on its own, after your crew closes tickets. Switch it off and undeploy, and it stays set up, just not live.'}</p>
            </div>
            {/* Inside the same tree container as the crew, so the card takes the crew card's colours and border. */}
            <div className="dp-crew"><div className="ct-classic"><CrewCard node={node} /></div></div>
            {/* The "Identity ready" access line (IdentityCheck) is hidden here: identity is one step on the Overview. */}
          </section>
        </li>
      </ol>

      <StickyFooter
        label="Deploy"
        note={<span className="kd-bar"><WorkerAvatar worker={WORKER_SLUG[worker]} size={28} motion="none" /><span><b>{info.name}</b><small>{!ready ? 'Finish setting it up first' : undeploying ? 'Goes off when you undeploy' : live && !changes ? 'Live in the background' : live ? `${plural(pending, 'update')} to deploy` : on ? 'Goes live with this deploy' : 'Switch it on to deploy'}</small></span></span>}
      >
        <TextButton variant={undeploying ? 'destructive' : 'primary'} type="button" disabled={!ready || !changes} aria-haspopup={undeploying ? 'dialog' : undefined} onClick={deploy}>{undeploying ? 'Undeploy' : live ? 'Update deployment' : 'Deploy'}</TextButton>
      </StickyFooter>
      <Modal open={leaving} onOpenChange={setLeaving}>
        <Modal.Content size="sm">
          {leaving ? (
            <>
              <Modal.Header title={`Undeploy ${info.name}?`} />
              <Modal.Body>
                <p>{info.name} will stop working in the background. Your setup is kept, so you can deploy it again whenever you like.</p>
              </Modal.Body>
              <Modal.Footer>
                <TextButton variant="secondary" type="button" onClick={() => setLeaving(false)}>Cancel</TextButton>
                <TextButton variant="destructive" type="button" onClick={undeploy}>Undeploy</TextButton>
              </Modal.Footer>
            </>
          ) : null}
        </Modal.Content>
      </Modal>
      {toast}
    </div>
  );
}
