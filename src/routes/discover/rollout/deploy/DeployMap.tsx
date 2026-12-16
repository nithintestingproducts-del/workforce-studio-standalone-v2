import WorkerAvatar from '../../../../components/WorkerAvatar';
import {
  LAUNCH, SPECIALISTS, WORKER_SLUG, deploySelection, launchHand, useStudio, workerById,
} from '../../../../lib/studio';
import { CrewTree, type TreeNode } from '../../crew/CrewTree';
import { CHANNELS, listWords } from '../launch/ChannelCards';

/*
 * NOT RENDERED. Deploy is two steps now, and the hierarchy this drew is the worker list in step 2
 * of DeployMaster: the front door on top, the workers it hands to on a branch each below it, and
 * the curator kept apart. Kept, not deleted, so the separate picture can come back in one import.
 *
 * How the deploy works, as the crew tree: Concierge on top, and everyone it hands work to below it.
 * Knowledge Curator is not on the tree: it supports from below, learning from the tickets the others close.
 * It follows the switches above, so a worker that is off goes grey and says so. Read, not played.
 */

const PERSON = 'M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0';

export function DeployMap() {
  const state = useStudio();
  const sel = deploySelection(state);
  const hand = launchHand(state) ?? 'your team';
  const chans = CHANNELS.filter(([id]) => state.channels[id]);
  const frontOn = sel.includes('wc');
  const kcOn = sel.includes('kc');
  const where = chans.length ? listWords(chans.map(([id, name]) => (id === 'portal' ? 'the employee portal' : name))) : 'nowhere yet';

  const root: TreeNode = {
    id: 'wc',
    title: 'Employee Concierge',
    line: frontOn ? `Answers employees in ${where}` : 'Off, so no one can ask',
    mark: <WorkerAvatar worker={WORKER_SLUG.wc} size={40} motion="none" />,
    tag: 'Front door',
    off: frontOn ? undefined : 'Off',
  };
  const kids: TreeNode[] = [
    ...SPECIALISTS.map((id): TreeNode => {
      const live = sel.includes(id) && frontOn;
      return {
        id,
        title: workerById(id).name,
        line: live ? LAUNCH[id as 'tr'].flowLine : `Goes to ${hand} instead`,
        mark: <WorkerAvatar worker={WORKER_SLUG[id]} size={36} motion="none" />,
        off: live ? undefined : state.ready[id] ? 'Off' : 'Not set up',
      };
    }),
    {
      id: 'hand',
      title: hand === 'your team' ? 'Your team' : hand,
      line: 'Gets anything a worker can’t finish, with a summary of what was tried',
      mark: <span className="dp-person is-lg"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PERSON} /></svg></span>,
      tag: 'A person',
    },
  ];
  const curator: TreeNode = {
    id: 'kc',
    title: 'Knowledge Curator',
    line: `Keeps your articles current. ${state.approver} approve every change.`,
    mark: <WorkerAvatar worker={WORKER_SLUG.kc} size={36} motion="none" />,
    off: kcOn ? undefined : state.ready.kc ? 'Off' : 'Not set up',
  };

  const lead = frontOn
    ? 'Concierge is here. Employees ask it first, and it works with everyone below.'
    : kcOn ? 'Concierge is off, so no one can ask. Knowledge Curator still keeps your articles current.' : 'Nothing is on yet. Turn on a channel and Concierge above.';

  return (
    <div className="dp-how">
      <p className="dp-lead">{lead}</p>
      <div className="dp-tree">
        <CrewTree layout="classic" root={root} kids={kids} support={[curator]} supportLine="Learns from the tickets the crew closes. Needs no channel." label="How this deploy works" />
      </div>
    </div>
  );
}
