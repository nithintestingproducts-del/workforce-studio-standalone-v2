import { useState, type MouseEvent } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Segmented } from '../../components/ui/Segmented';
import WorkerAvatar from '../../components/WorkerAvatar';
import { CrewTree, type TreeNode } from '../../routes/discover/crew/CrewTree';
import '../../routes/discover/crew/crew.css';
import { LAUNCH, WORKER_SLUG, useStudio, workerById, workerPath, workerStatus, type WorkerId } from '../../lib/studio';
import { useChatDock } from '../chat';
import { seedExampleCrew } from '../seed';
import { MiniCard, type MiniTag } from '../ui/MiniCard';

type View = 'cards' | 'tree';

const SHELVES: { id: string; title: string; ids: WorkerId[] }[] = [
  { id: 'resolve', title: 'Digits that resolve tickets', ids: ['wc', 'tr', 'sh', 'hh'] },
  { id: 'support', title: 'Digits that support agents and others', ids: ['kc', 'mc', 'aa', 'if'] },
];
const STATUS: Record<ReturnType<typeof workerStatus>, MiniTag> = {
  live: { label: 'Live', dot: 'green' },
  ready: { label: 'Ready', dot: 'blue' },
  'setting-up': { label: 'Setting up', dot: 'gray' },
};
/** Where each Digit works, as the agents grid shows the channel. */
const WHERE: Record<WorkerId, string> = { wc: 'Chat', tr: 'Tickets', sh: 'Tickets', hh: 'Tickets', kc: 'Knowledge', mc: 'Agent assist', aa: 'Insights', if: 'Insights' };
const TREE_STATUS = { live: { label: 'Live', tone: 'live' }, ready: { label: 'Ready', tone: 'ready' }, 'setting-up': { label: 'Setting up', tone: 'setup' } } as const;

/**
 * Digits: every Digit as one card (the agents grid's style: mark, name, status and where it works, one line), grouped by what they do.
 * A card opens the Digit's details beside the page. Tree shows Studio's own crew tree.
 */
export default function Digits() {
  const { meet, open } = useChatDock();
  // Some Digits are already set up in the example, so the page shows Live, Ready and Setting up side by side.
  useState(() => { seedExampleCrew(); return true; });
  const state = useStudio();
  const [view, setView] = useState<View>('cards');

  const node = (id: WorkerId): TreeNode => ({ id, title: workerById(id).name, line: LAUNCH[id].line, mark: <WorkerAvatar worker={WORKER_SLUG[id]} size={56} motion="none" />, tag: id === 'wc' ? 'Front door' : undefined, status: TREE_STATUS[workerStatus(state, id)], href: workerPath(id) });
  // The tree's nodes are links to Studio's worker pages; here they open the details pane instead.
  const onTreeClick = (event: MouseEvent<HTMLDivElement>) => {
    const card = (event.target as HTMLElement).closest<HTMLElement>('[data-worker]');
    if (!card) return;
    event.preventDefault();
    event.stopPropagation();
    meet(card.dataset.worker as WorkerId);
  };

  return (
    <div className="sa-digits-page">
      <PageHeader
        title="Digits"
        lede="See the Digits available to you, grouped by what they do."
        actions={<Segmented label="Layout" value={view} onChange={(v) => setView(v as View)} options={[{ id: 'cards', label: 'Cards' }, { id: 'tree', label: 'Tree' }]} />}
      />
      {view === 'cards' ? (
        <div className="sa-shelves">
          {SHELVES.map((shelf) => (
            <section key={shelf.id} className="sa-shelf" aria-labelledby={`sa-${shelf.id}`}>
              <h2 id={`sa-${shelf.id}`} className="sa-shelf-h">{shelf.title}</h2>
              <ul className="mc-grid">
                {shelf.ids.map((id) => {
                  const st = workerStatus(state, id);
                  const name = workerById(id).name;
                  return (
                    <MiniCard key={id} mark={<WorkerAvatar worker={WORKER_SLUG[id]} size={40} motion="none" />} title={name}
                      tags={[STATUS[st], { label: WHERE[id] }]} meta={LAUNCH[id].line}
                      menu={[{ value: 'details', label: 'View details' }, ...(id === 'wc' ? [{ value: 'chat', label: 'Chat with it' }] : [])]}
                      onMenu={(v) => (v === 'chat' ? open('wc') : meet(id))}
                      label={`Open details for ${name}`} onOpen={() => meet(id)} />
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="cw-stage" onClickCapture={onTreeClick}>
          <CrewTree layout="levels" root={node('wc')} kids={(['tr', 'sh', 'hh'] as WorkerId[]).map(node)} support={(['kc', 'mc', 'aa', 'if'] as WorkerId[]).map(node)} supportLine="Take no work from Employee Concierge. Knowledge Curator keeps your knowledge current, and Freshworker helps your agents inside their tickets." label="Concierge and the Digits it hands work to" />
        </div>
      )}
      <p className="sa-example">Example crew: Employee Concierge and Ticket Resolver are live, Knowledge Curator is ready to go live.</p>
    </div>
  );
}
