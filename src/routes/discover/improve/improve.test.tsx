import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import ImproveRoutes from './ImproveRoutes';
import { INSIGHTS, fteText, predict, sumPredictions, shadowRun, liveRun } from './logic';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const at = (path: string) => text(renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><ImproveRoutes /></MemoryRouter>));
const clean = (out: string) => { expect(out).not.toContain('NaN'); expect(out).not.toContain('undefined'); expect(out).not.toContain('—'); };

describe('Improve data', () => {
  it('has the build’s eleven fixes and its totals', () => {
    expect(INSIGHTS).toHaveLength(11);
    const live = INSIGHTS.filter((i) => i.id === 'powerbi').map((i) => i.row);
    expect(fteText(sumPredictions(live).fte)).toBe('0.7–1.0');
    const rest = INSIGHTS.filter((i) => !['powerbi'].includes(i.id)).map((i) => i.row);
    expect(fteText(sumPredictions(rest).fte)).toBe('4.2–5.8');
  });
  it('predicts what the build shows for Figma', () => {
    const p = predict(INSIGHTS.find((i) => i.id === 'figma')!.row);
    expect(p.agentHours).toBe(368);
    expect(p.minutesSaved).toBe(35);
  });
  it('shadow and live runs are finite', () => {
    const row = INSIGHTS.find((i) => i.id === 'hand')!.row;
    const s = shadowRun(row, Date.now() - 864e5);
    expect(s.days).toBe(1);
    expect(Number.isFinite(s.share)).toBe(true);
    expect(liveRun(INSIGHTS.find((i) => i.id === 'powerbi')!.row).actual.fte).toBeGreaterThan(0);
  });
});

describe('Improve pages', () => {
  it('the list shows the header, filters, summary, status tabs and the first fixes', () => {
    const out = at('/');
    for (const p of ['Improve', 'Your Digital Workers found these fixes in your tickets.', 'Automation Architect', 'Insights Finder', 'Knowledge Curator', 'Others', 'Saved by live fixes', 'Still possible', 'New', 'Shadow mode', 'Live', 'Dismissed', 'Archived', 'Grant Figma access the moment a manager approves', '2.1–2.5', '934 tickets a month', 'Fix this first', 'Example data']) expect(out).toContain(p);
    clean(out);
  });
  it('lists Figma before Analytics SSP', () => {
    const out = at('/');
    expect(out.indexOf('Grant Figma access')).toBeLessThan(out.indexOf('Grant Analytics SSP access'));
  });
  it.each(INSIGHTS.map((i) => [i.id, i.row.fix] as const))('the page for %s renders', (id, fix) => {
    const out = at(`/${id}`);
    for (const p of ['All insights', fix, 'Problem', 'Solution', 'Seen in your tickets', 'FTE could be freed', 'Ask my Concierge']) expect(out).toContain(p);
    clean(out);
  });
  it('a workflow fix shows current and proposed flows and the shadow action', () => {
    const out = at('/figma');
    for (const p of ['Current', 'Proposed', 'Removed', 'Automated', 'Human stays', 'Open full screen to edit the proposed flow', 'Publish to shadow mode', 'Dismiss', '5 h 43 min', 'SR-4198369']) expect(out).toContain(p);
  });
  it('a skill fix shows the skill, a connection fix its permissions', () => {
    expect(at('/leave')).toContain('Read and edit the skill');
    const mfa = at('/mfa');
    for (const p of ['Edit permissions', 'Reset sign-in methods', 'Expired 2 hours ago', 'Archives in 5 days']) expect(mfa).toContain(p);
  });
  it('a fix in shadow mode and a live fix show their panels', () => {
    const shadow = at('/hand');
    for (const p of ['Since it went live in shadow mode', 'Stop shadow mode', 'Publish']) expect(shadow).toContain(p);
    const live = at('/powerbi');
    for (const p of ['Since it went live', 'Turn off this fix', 'Published by Priya Nair']) expect(live).toContain(p);
    clean(shadow); clean(live);
  });
});
