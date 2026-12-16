import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { setMockRole } from '../../../lib/roi/access';
import { recordPath } from './ExampleRequestsTable';
import { AssumptionsDialog } from './AssumptionsDialog';
import { ValueItemPageData as ValueItemPage } from './ValueItemPage';
import { ValuePageData as ValuePage } from './ValuePage';
import { ValueWorkerPageData as ValueWorkerPage } from './ValueWorkerPage';
import { parsePeriod, valuePath } from './paths';

function page(url: string): string {
  return renderToString(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/discover/value" element={<ValuePage />} />
        <Route path="/discover/value/:workerId" element={<ValueWorkerPage />} />
        <Route path="/discover/value/:workerId/:workId" element={<ValueItemPage />} />
      </Routes>
    </MemoryRouter>,
  )
    .split('<!-- -->')
    .join('');
}

afterEach(() => setMockRole('admin'));

describe('Value paths', () => {
  it('period defaults to 30 and carries into links', () => {
    expect(parsePeriod(null)).toBe('30');
    expect(parsePeriod('7')).toBe('7');
    expect(parsePeriod('12')).toBe('30');
    expect(valuePath('90', 'resolver', 'cause')).toBe('/discover/value/resolver/cause?period=90');
  });
  it('example ids open the right record', () => {
    expect(recordPath('#5102')).toBe('/discover/conversations/5102');
    expect(recordPath('KB202')).toBe('/discover/knowledge');
  });
});

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Value page', () => {
  it('30 days: crew capacity, one card per worker, and the two folds', () => {
    const out = text(page('/discover/value'));
    for (const t of ['Crew capacity freed', '487 hrs', 'Employee Concierge', 'Ticket Resolver', 'Knowledge Curator', '219 hrs', '204 hrs', '64 hrs', 'Top earner',
      'Scorecard', 'confirmed', 'How the crew earned its hours', 'Hours over time', 'Workspace: IT', 'Channel', 'Export', 'vs the 30 days before']) {
      expect(out).toContain(t);
    }
    expect(out).not.toContain('NaN');
    expect(out).not.toContain('Insights Finder');
  });
  it('the worker cards add up to the crew, and the three paths add up to the same hours', () => {
    const out = text(page('/discover/value?period=90'));
    expect(out).toContain('1,461 hrs');
    expect(out).toContain('657 hrs');
    expect(out).toContain('612 hrs');
    expect(out).toContain('192 hrs');
    expect(out).toContain('8,094 artefacts');
    expect(out).toContain('24 hrs pending');
    expect(out).toContain('893 hrs');
    expect(out).toContain('321 hrs');
    expect(out).toContain('247 hrs');
    expect(out).toContain('vs the 90 days before');
  });
  it('7 days rebuilds everything', () => {
    const out = text(page('/discover/value?period=7'));
    expect(out).toContain('114 hrs');
    expect(out).toContain('vs the 7 days before');
    expect(out).not.toContain('NaN');
  });
  it('scorecard links open the worker page and keep the period', () => {
    const out = page('/discover/value?period=90');
    expect(out).toContain('href="/discover/value/concierge?period=90"');
    expect(out).toContain('href="/discover/value/resolver?period=90"');
    expect(out).toContain('href="/discover/value/curator?period=90"');
  });
  it('no access shows the empty state and no figures', () => {
    setMockRole('member');
    const out = page('/discover/value');
    expect(out).toContain('You don&#x27;t have access to Value');
    expect(out).not.toContain('487');
  });
});

describe('Value drill-downs', () => {
  it('Concierge: hours, conversations, topics, jobs and channels, at 90 days', () => {
    const out = text(page('/discover/value/concierge?period=90'));
    for (const t of ['Worker value', 'Back to Value', 'Capacity created', '657 hrs', '4,260 conversations', 'Digit FTEs', 'Conversations by topic', 'How-to', '1,440', 'Jobs usage',
      'Understand request', 'Conversations by channel', 'Slack', '1,920', 'What it did']) expect(out).toContain(t);
    expect(out).not.toContain('NaN');
  });
  it('Resolver: deflection, speed, hand-overs, at 90 days', () => {
    const out = text(page('/discover/value/resolver?period=90'));
    for (const t of ['612 hrs', 'Deflection', '2,808', 'Auto-resolved', '2,949', 'MTTR trend', 'First response (MTTA)', 'SLA breached', 'Handed over reasons', 'Inconclusive', 'Find the cause']) expect(out).toContain(t);
    expect(out).not.toContain('NaN');
  });
  it('Curator: articles, quality, published, at 90 days', () => {
    const out = text(page('/discover/value/curator?period=90'));
    for (const t of ['192 hrs', 'Drafted', 'Published', 'Used in tickets', 'Article quality over time', 'Published vs not published', 'Article views', 'Helpful marks']) expect(out).toContain(t);
    expect(out).not.toContain('NaN');
  });
  it('a worker page shows its own numbers at 30 days, and the links carry the period', () => {
    for (const [id, hrs] of [['concierge', '219 hrs'], ['resolver', '204 hrs'], ['curator', '64 hrs']]) {
      const out = page(`/discover/value/${id}?period=30`);
      expect(text(out)).toContain(hrs);
      expect(text(out)).not.toContain('487 hrs');
      expect(out).toContain('/discover/value?period=30');
    }
  });
  it('item page: kpis and examples with Open links', () => {
    const out = page('/discover/value/resolver/cause');
    expect(out).toContain('Find the cause');
    expect(out).toContain('The requests behind the number');
    expect(out).toContain('5 of 396');
    expect(out).toContain('href="/discover/conversations/');
  });
});

describe('AssumptionsDialog', () => {
  it('is exported and renders nothing while closed', () => {
    const out = renderToString(<AssumptionsDialog open={false} onOpenChange={() => {}} />);
    expect(out).not.toContain('How we calculate this');
  });
});

describe('Value before go-live', () => {
  it('says to switch to live, with no figures', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { SwitchToLive } = await import('../components/LiveGate');
    const html = renderToStaticMarkup(<SwitchToLive title="Value" onSwitch={() => {}} />);
    expect(html).toContain('Switch to live to see the data');
    expect(html).toContain('Switch to live</');
    expect(html).not.toMatch(/\$\d|hours|ROI/i);
  });
});
