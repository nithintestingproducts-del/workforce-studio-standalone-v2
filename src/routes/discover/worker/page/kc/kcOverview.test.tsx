import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { buildKcLive } from '../kcView';
import { KC_ESTIMATE_LABEL, KC_EXAMPLE_LABEL, KC_LIVE } from '../mocks/knowledgeCuratorLive';
import type { KcLive, KcPeriod } from '../kcTypes';
import { KcDeflection } from './KcDeflection';
import { KcJobCards } from './KcJobCards';
import { KcPipelineStrip } from './KcPipelineStrip';
import { KcQueue } from './KcQueue';
import { KcRecommendations } from './KcRecommendations';
import { KcTrend } from './KcTrend';

const BASE = '/discover/agents/curator';
const build = (period: KcPeriod = '30'): KcLive =>
  buildKcLive(KC_LIVE, period, { example: KC_EXAMPLE_LABEL, estimate: KC_ESTIMATE_LABEL });

function pieces(kc: KcLive): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <KcPipelineStrip pipeline={kc.pipeline} period={kc.periodMeta} />
      <KcJobCards jobs={kc.jobs} base={BASE} />
      <KcQueue queue={kc.queue} base={BASE} />
      <KcDeflection deflection={kc.deflection} />
      <KcTrend trend={kc.trend} windowLabel={kc.periodMeta.ledgerLabel} />
      <KcRecommendations items={kc.recommendations} rate={46} improveOpen={2} onOpenImprove={() => undefined} />
    </MemoryRouter>,
  );
}

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const empty = (): KcLive => {
  const kc = build('30');
  return {
    ...kc,
    pipeline: { ...kc.pipeline, found: 0, stats: kc.pipeline.stats.map((s) => ({ ...s, value: 0 })) },
    jobs: [],
    queue: { ...kc.queue, waiting: 0, expiringSoon: 0, dismissed: [], dismissedTotal: 0 },
    trend: { ...kc.trend, total: 0 },
    recommendations: [],
  };
};

describe('KC Overview pieces', () => {
  it('uses only h3 headings, in reading order, and no h4', () => {
    const html = pieces(build());
    expect(html).not.toMatch(/<h[1245]/);
    const heads = [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => text(m[1]).trim());
    expect(heads).toEqual([
      'From found to published', 'What each job found', 'Review queue',
      "Incidents resolved with Knowledge Curator's knowledge", 'Proposals found per week', 'Recommended fixes',
    ]);
  });

  it('shows the pipeline, jobs, queue, deflection, trend and fixes from the data', () => {
    const kc = build();
    const t = text(pieces(kc));
    for (const stat of kc.pipeline.stats) expect(t).toContain(stat.label);
    for (const job of kc.jobs) expect(t).toContain(job.name);
    expect(t).toContain('Suggest only');
    expect(t).toContain('Review 16 waiting');
    expect(t).toContain('Why drafts were dismissed');
    expect(t).toContain('312');
    expect(t).toContain('estimate');
    expect(t).toContain('Based on tickets where AI agents used curated articles. Where available.');
    expect(t).toContain('Time to trusted knowledge');
    expect(t).toContain('52 in total');
    for (const rec of kc.recommendations) expect(t).toContain(rec.title);
    expect(t).toContain('Merge in Recommendations');
    expect(t).toContain('View in Recommendations (2) ↗');
  });

  it('links the job cards to Jobs and the review button to Logs', () => {
    const html = pieces(build());
    expect(html.match(new RegExp(`href="${BASE}/jobs"`, 'g'))).toHaveLength(4);
    expect(html).toContain(`href="${BASE}/logs"`);
  });

  it('draws the trend oldest to newest with a real table for assistive tech', () => {
    const html = pieces(build());
    const rows = [...html.matchAll(/<th scope="row">(.*?)<\/th><td>(\d+)<\/td>/g)].map((m) => m[1]);
    expect(rows).toEqual(['3 weeks ago', '2 weeks ago', '1 week ago', 'This week']);
    expect(html.match(/<table/g)).toHaveLength(1);
    expect(html).toMatch(/<ol class="ko-trend" aria-hidden="true">/);
  });

  it('keeps found = waiting + reviewed and hides comparisons outside 30 days', () => {
    for (const period of ['7', '30', '90'] as const) {
      const kc = build(period);
      expect(kc.pipeline.found).toBe(kc.pipeline.waiting + kc.pipeline.reviewed);
      const t = text(pieces(kc));
      expect(t.includes('% vs the')).toBe(period === '30');
    }
  });

  it('marks the flow bar decorative', () => {
    expect(pieces(build())).toMatch(/<div class="ko-flow" aria-hidden="true">/);
  });

  it('shows no Concierge wording and no em-dashes', () => {
    const t = text(pieces(build()));
    for (const word of ['conversation', 'channel', 'Teams', 'Slack', 'Portal', 'solved without a person', 'employee rating', 'handed to', 'first answer']) {
      expect(t.toLowerCase()).not.toContain(word.toLowerCase());
    }
    expect(t).not.toContain('—');
  });

  it('gives every list an empty state', () => {
    const t = text(pieces(empty()));
    for (const msg of [
      'Nothing found in this period', 'No jobs yet', 'Nothing is waiting for you',
      'No drafts dismissed', 'No proposals yet', 'No recommendations yet',
    ]) expect(t).toContain(msg);
    expect(t).not.toContain('Review 0 waiting');
  });

  it('warns on expiring proposals only when there are some', () => {
    const kc = build();
    expect(pieces(kc)).toContain('Review soon');
    const none = { ...kc, queue: { ...kc.queue, expiringSoon: 0 } };
    expect(pieces(none)).not.toContain('Review soon');
  });
});
