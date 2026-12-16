import type { ImproveItem } from '../../../home/improve';
import type { KcLive } from '../kcTypes';

/*
  Knowledge Curator's insights, in the shape the Studio's Improve page already shows (ImproveItem), so the same cards
  can show them. An insight is one thing it noticed: an article to write, one to update, or two that disagree.
  The curated fixes come first. Then every proposal still waiting for a person, and the ones already dealt with.
  The hours are example figures, like the rest of the Knowledge Curator numbers.
*/

export type KcInsightKind = 'create' | 'update' | 'conflict';
export type KcInsight = { kind: KcInsightKind; item: ImproveItem };

export const KC_INSIGHT_LABEL: Record<KcInsightKind, string> = { create: 'Write a new article', update: 'Update an article', conflict: 'Resolve a conflict' };
export const KC_INSIGHT_TABS: { id: KcInsightKind; label: string }[] = [
  { id: 'create', label: 'Create' },
  { id: 'update', label: 'Update' },
  { id: 'conflict', label: 'Conflicts' },
];

/** The colour family each kind borrows from Improve: knowledge, speed (green) and fix (red). */
const CATEGORY: Record<KcInsightKind, string> = { create: 'know', update: 'speed', conflict: 'fix' };
const BUTTON: Record<KcInsightKind, string> = { create: 'Write article', update: 'Update article', conflict: 'Merge' };
const EFFORT: Record<KcInsightKind, string> = { create: '20 min', update: '10 min', conflict: '5 min' };
const WORKER = [{ id: 'kc', name: 'Knowledge Curator', mark: 'KC' }];

const KIND_OF_REC = { Create: 'create', Edit: 'update', Conflict: 'conflict' } as const;
const KIND_OF_JOB = { bootstrap: 'create', create: 'create', edit: 'update', conflicts: 'conflict' } as const;
const WHY: Record<KcInsightKind, (tickets: number) => string> = {
  create: (tickets) => `A draft is ready from ${tickets} solved tickets that no article covers.`,
  update: (tickets) => `${tickets} recent tickets no longer match what this article says.`,
  conflict: (tickets) => `Two articles give different answers, and ${tickets} tickets touched both.`,
};

const base = (kind: KcInsightKind) => ({ category: CATEGORY[kind], categoryLabel: KC_INSIGHT_LABEL[kind], effort: EFFORT[kind], button: BUTTON[kind], workers: WORKER, enterprise: false as const });

/** Every insight for the page: curated fixes, then waiting proposals, then finished ones. */
export function kcInsights(kc: KcLive): KcInsight[] {
  const curated: KcInsight[] = kc.recommendations.map((rec) => {
    const kind = KIND_OF_REC[rec.kind];
    const hours = rec.impactHrsPerMonth ?? 0;
    return {
      kind,
      item: {
        ...base(kind),
        id: `kc-${rec.id}`, title: rec.title, cardTitle: rec.title,
        why: rec.reason,
        reasons: [rec.citationsLabel, 'Counted from your last 30 days of tickets'],
        youGet: rec.impactLabel ?? 'One answer instead of two',
        hours, ...(hours ? {} : { fix: true, gainLabel: 'Resolve now' }),
        button: rec.action ? `${rec.action}` : BUTTON[kind],
        done: false,
      },
    };
  });
  const rows = kc.ledger.map((row): KcInsight => {
    const kind = KIND_OF_JOB[row.job];
    const done = row.status === 'published' || row.status === 'accepted';
    return {
      kind,
      item: {
        ...base(kind),
        id: `kc-${row.id}`, title: row.article, cardTitle: row.article,
        why: WHY[kind](row.evidence),
        reasons: [row.evidenceLabel, ...(row.expiresInDays !== undefined ? [`Removed in ${row.expiresInDays} ${row.expiresInDays === 1 ? 'day' : 'days'} if nobody acts`] : [])],
        youGet: 'A reviewed article your Concierge can use',
        hours: Math.max(1, Math.round(row.evidence * 0.15)),
        done,
      },
    };
  });
  const waiting = rows.filter(({ item }, i) => !item.done && kc.ledger[i]!.status === 'waiting').slice(0, 10);
  const finished = rows.filter(({ item }) => item.done).slice(0, 6);
  return [...curated, ...waiting, ...finished];
}
