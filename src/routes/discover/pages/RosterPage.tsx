import { useState } from 'react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Segmented } from '../../../components/ui/Segmented';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { GLYPH_COLOR } from '../../../components/digits/digitIcons';
import { LAUNCH, WORKER_SLUG, useStudio, workerById, workerPath, workerStatus, type StudioState, type WorkerId } from '../../../lib/studio';
import { CrewCard, CrewTree, type TreeNode } from '../crew/CrewTree';

type View = 'cards' | 'tree' | 'marketplace';

/** Each worker's colour, from its icon (blue, purple, amber): a soft tint behind the icon in the cards, the tree and the list. */
const TINT: Record<WorkerId, string> = { wc: GLYPH_COLOR.blue, tr: GLYPH_COLOR.blue, sh: GLYPH_COLOR.purple, hh: GLYPH_COLOR.purple, kc: GLYPH_COLOR.amber, mc: GLYPH_COLOR.blue, aa: GLYPH_COLOR.purple, if: GLYPH_COLOR.pink };
const STATUS = { live: { label: 'Live', tone: 'live' }, ready: { label: 'Ready', tone: 'ready' }, 'setting-up': { label: 'Setting up', tone: 'setup' } } as const;
/** The marketplace: the same cards as the Cards view, on two shelves. */
const MARKET: { id: string; title: string; ids: WorkerId[]; extra?: boolean }[] = [
  { id: 'resolve', title: 'Digits that resolve tickets', ids: ['wc', 'tr', 'sh', 'hh'] },
  { id: 'other', title: 'Digits that support agents and others', ids: ['kc', 'mc', 'aa', 'if'], extra: true },
];
const WORKING: WorkerId[] = ['tr', 'sh', 'hh'];
const SUPPORT_LINE = 'Take no work from Employee Concierge. Knowledge Curator keeps your knowledge current, and Freshworker helps your agents inside their tickets.';
const SUPPORTING: WorkerId[] = ['kc', 'mc', 'aa', 'if'];
const MY_CONCIERGE_LINE = 'Helps your agents inside their tickets';
const ARCHITECT_LINE = 'Reads your tickets and recommends what to automate';
const INSIGHTS_LINE = 'Finds what is changing in your service data, and tells the right person';

function crewNode(state: StudioState, id: WorkerId, portrait: boolean): TreeNode {
  return {
    id,
    title: workerById(id).name,
    line: id === 'mc' ? MY_CONCIERGE_LINE : id === 'aa' ? ARCHITECT_LINE : id === 'if' ? INSIGHTS_LINE : LAUNCH[id].line,
    mark: <WorkerAvatar worker={WORKER_SLUG[id]} size={portrait ? 56 : 40} motion="none" />,
    tint: TINT[id],
    tag: id === 'wc' ? 'Front door' : undefined,
    status: STATUS[workerStatus(state, id)],
    href: workerPath(id),
  };
}

export default function RosterPage({ initialView = 'marketplace' }: { initialView?: View } = {}) {
  const [view, setView] = useState<View>(initialView);
  const state = useStudio();
  const portrait = view === 'cards';
  const root = crewNode(state, 'wc', portrait);
  const kids = WORKING.map((id) => crewNode(state, id, portrait));
  const supporting = SUPPORTING.map((id) => crewNode(state, id, portrait));

  return (
    <div className="cw-page">
      <PageHeader
        title="Digits"
        lede="See the Digits available to you, grouped by what they do."
        actions={
          <Segmented
            label="Crew layout"
            value={view}
            onChange={(id) => setView(id as View)}
            options={[
              { id: 'marketplace', label: 'Cards' },
              { id: 'cards', label: 'Tree' },
              // The classic spine layout (id 'tree') is hidden for now. Add it here to bring it back.
            ]}
          />
        }
      />

      {view === 'marketplace' ? (
        <div className="cw-market">
          {MARKET.map((group) => (
            <section key={group.id} className="cw-shelf" aria-labelledby={`cw-${group.id}`}>
              <div className="cw-shelf-h"><h2 id={`cw-${group.id}`}>{group.title}</h2></div>
              <ul className="cw-shelf-row">
                {group.ids.map((id) => <li key={id}><CrewCard node={crewNode(state, id, true)} portrait /></li>)}
                
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className={`cw-stage${portrait ? '' : ' is-classic'}`}>
          <CrewTree layout={portrait ? 'levels' : 'classic'} root={root} kids={kids} support={supporting} supportLine={SUPPORT_LINE} label="Concierge and the workers it hands work to" />
        </div>
      )}

    </div>
  );
}
