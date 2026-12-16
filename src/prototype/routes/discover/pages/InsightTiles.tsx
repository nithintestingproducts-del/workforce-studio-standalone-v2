import { useState } from 'react';
import { ProtoScope } from '../../../index';
import { AssignSlider, FIRST_TICKET } from '../../../../routes/discover/worker/page/kc/KcAssign';
import type { Rec } from '../../../../routes/discover/worker/page/kc/kcRecs';
import { assignMark, useImproveMarks } from '../../../../routes/discover/improve/improveLayout';
import { insightOf, isArticle } from '../improve/workflows/data';
import { dismiss, executions, stageOf, useWorkflowStore } from '../improve/workflows/store';
import type { Item } from '../improve/workflows/shared';
import { DismissModal } from '../improve/workflows/DismissModal';
import { useImproveVersion } from '../improve/workflows/version';
import { Row, Tile } from './ImproveV1';

/*
  The cards from Improve's grid, for anywhere else that lists insights: Automation Architect's Recommendations and its live Overview.
  One card everywhere, so an insight looks and behaves the same wherever it is found: the type tile, the headline, what it is about,
  tickets a month | saves, then Review, with the star, Dismiss and Assign on hover. Review opens the fix where the card sits.
*/
export function InsightTiles({ ids, reviewTo, view = 'cards' }: { ids: string[]; reviewTo: (id: string) => string; /** Cards in a grid, or one row for each. */ view?: 'cards' | 'rows' }) {
  const recordOf = useWorkflowStore();
  // Improve V1 (the pilot) has feedback as its one action, here as on the Improve page: no Dismiss, and the button says so.
  const v1 = useImproveVersion()[0] === 'v1';
  const marks = useImproveMarks();
  const [asking, setAsking] = useState('');
  const [assigning, setAssigning] = useState<Item | null>(null);
  const now = Date.now();

  const items: Item[] = ids.flatMap((id) => {
    const insight = insightOf(id);
    if (!insight) return [];
    const record = recordOf(id);
    const stage = stageOf(record, now);
    return stage === 'dismissed' ? [] : [{ insight, record, stage, unread: stage === 'open' && !record.readAt, run: stage === 'published' ? executions(insight, record, now) : null }];
  });

  return (
    <ProtoScope>
      <ul className={view === 'rows' ? 'wfx-rows' : 'wfx-grid'}>
        {items.map((item) =>
          view === 'rows' ? (
            <Row key={item.insight.id} item={item} v1={v1} onAsk={() => setAsking(item.insight.id)} to={reviewTo(item.insight.id)} />
          ) : (
            <Tile
              key={item.insight.id}
              item={item}
              asking={asking === item.insight.id}
              onAsk={() => setAsking(asking === item.insight.id ? '' : item.insight.id)}
              onPick={(reason) => { dismiss(item.insight.id, reason); setAsking(''); }}
              onAssign={() => setAssigning(item)}
              showWho={false}
              v1={v1}
              to={reviewTo(item.insight.id)}
            />
          ),
        )}
      </ul>
      {asking && view === 'rows' ? (
        <DismissModal onClose={() => setAsking('')} onConfirm={(reason) => { dismiss(asking, reason); setAsking(''); }} />
      ) : null}
      {assigning ? (
        <AssignSlider
          rec={{ id: assigning.insight.id, kind: 'new', title: assigning.insight.title, basis: Math.round(assigning.insight.perMonth), url: reviewTo(assigning.insight.id) } as unknown as Rec}
          subject={`${isArticle(assigning.insight) ? 'Article' : 'Workflow'} recommendation: ${assigning.insight.title}`}
          link={{ label: 'View recommendation', icon: 'Route' }}
          note={isArticle(assigning.insight) ? undefined : 'Hey, can you take a look at this workflow suggested by AI?'}
          onClose={() => setAssigning(null)}
          onAssigned={(info) => { assignMark(assigning.insight.id, { ...info, ticket: FIRST_TICKET + Object.keys(marks.assigned).length }); setAssigning(null); }}
        />
      ) : null}
    </ProtoScope>
  );
}
