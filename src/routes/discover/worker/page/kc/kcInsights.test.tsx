import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { WorkerPageProvider } from '../context';
import { curatorProfile } from '../mocks/curator';
import { KC_LIVE } from '../mocks/knowledgeCuratorLive';
import { buildKcLive } from '../kcView';
import { createSnapshot } from '../state';
import { KcInsights } from './KcInsights';
import { KcOverviewSummary } from './KcOverviewSummary';
import { kcInsights, KC_INSIGHT_LABEL } from './kcInsightItems';

const kc = buildKcLive(KC_LIVE, '30', { example: 'Example data', estimate: 'estimate' });
const live = createSnapshot(curatorProfile, 'live', false);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const render = (node: ReactNode) => {
  const value = { profile: curatorProfile, state: live, dispatch: () => undefined, goto: () => undefined, show: () => undefined, withUndo: () => undefined };
  return renderToStaticMarkup(<MemoryRouter initialEntries={['/discover/agents/curator/improve']}><WorkerPageProvider value={value}>{node}</WorkerPageProvider></MemoryRouter>);
};

describe('Knowledge Curator insights', () => {
  const insights = kcInsights(kc);

  it('lists the curated fixes first, then waiting proposals, then finished ones, each in the Improve card shape', () => {
    expect(insights.slice(0, 3).map((entry) => entry.kind)).toEqual(['update', 'create', 'conflict']);
    for (const { item } of insights) {
      expect(item.id).toMatch(/^kc-/);
      expect(item.workers.map((worker) => worker.id)).toEqual(['kc']);
      expect(item.reasons.length).toBeGreaterThan(0);
      expect(['know', 'speed', 'fix']).toContain(item.category);
    }
    const open = insights.filter(({ item }) => !item.done);
    expect(open.length).toBeGreaterThan(3);
    expect(open.length).toBeLessThanOrEqual(13);
    expect(insights.some(({ item }) => item.done)).toBe(true);
  });

  it('names each kind plainly, and a conflict with no hours is a fix to resolve now', () => {
    expect(KC_INSIGHT_LABEL).toEqual({ create: 'Write a new article', update: 'Update an article', conflict: 'Resolve a conflict' });
    const conflict = insights.find((entry) => entry.kind === 'conflict')!.item;
    expect(conflict.fix).toBe(true);
    expect(conflict.gainLabel).toBe('Resolve now');
    expect(conflict.hours).toBe(0);
  });
});

describe('Knowledge Curator Recommendations page', () => {
  it('has the curated insights on top and the available insights below, in employee-experience words', () => {
    const html = render(<KcInsights />);
    const out = text(html);
    for (const phrase of ['Curated Insights for you', 'Available insights', 'New', 'Edit', 'Conflicts', 'Duplicates', 'Review', 'Based on', 'Found']) expect(out).toContain(phrase);
    // Rows or cards is an icon switch.
    expect(html).toContain('aria-label="Rows"');
    expect(html).toContain('aria-label="Cards"');
    expect(html).not.toContain('<h1');
    expect(html).toContain('role="tablist"');
    expect(out).toContain('0/3');
    expect(out).not.toContain('conversations');
    expect(out).not.toContain('Ask');
  });
});

describe('Knowledge Curator Overview summary', () => {
  it('says what is waiting and leads to Recommendations', () => {
    const out = text(render(<KcOverviewSummary />));
    for (const phrase of ['What is waiting for you', 'Waiting for you', 'Removed within 7 days', 'Worth about', 'View recommendations']) expect(out).toContain(phrase);
  });
});
