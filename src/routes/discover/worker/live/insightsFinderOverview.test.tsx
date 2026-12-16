import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { InsightsFinderOverview } from './InsightsFinderOverview';

const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Insights Finder Overview', () => {
  it('says it is live and points to Reports and Insights', () => {
    const html = renderToStaticMarkup(<MemoryRouter><InsightsFinderOverview /></MemoryRouter>);
    const t = text(html);
    expect(t).toContain('Live');
    expect(t).toContain('Your insights are in Reports and Insights');
    expect(t).toContain('To view all insights, go to AI Insights.');
    expect(t).toContain('Open AI Insights');
    expect(html).not.toContain('wlo-period');
    expect(t).not.toContain('—');
  });
});
