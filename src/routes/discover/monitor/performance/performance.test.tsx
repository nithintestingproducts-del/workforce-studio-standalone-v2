import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { InlinePortalContext } from './bits';
import { CHAINS, WORK_ITEMS } from './data';
import { BandsDrawer, PerformanceDrawers } from './Drawers';
import { flows, totals, TICKETS } from './logic';
import PerformanceTab, { PerformanceMain } from './PerformanceTab';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const main = (url = '/?period=7', props: { evaluated?: number } = {}) =>
  text(
    renderToStaticMarkup(
      <MemoryRouter initialEntries={[url]}>
        <PerformanceMain {...props} />
      </MemoryRouter>,
    ),
  );

const drawers = (url: string) =>
  renderToStaticMarkup(
    <InlinePortalContext.Provider value>
      <MemoryRouter initialEntries={[url]}>
        <PerformanceDrawers />
      </MemoryRouter>
    </InlinePortalContext.Provider>,
  );

describe('Performance data', () => {
  it('scores the default period the way the build does', () => {
    // 7 days is a quarter of a 30-day month in the build.
    const jobs = WORK_ITEMS.filter((j) => j.t !== 'knowledge');
    expect(totals(jobs, 0.25).v).toBe(135);
    expect(flows(jobs, 0.25, true, 'tickets').map((f) => f.v)).toEqual([101, 34, 34]);
  });

  it('builds every ticket with a score between 1 and 5', () => {
    expect(TICKETS.length).toBe(CHAINS.length * 6 + 8);
    for (const t of TICKETS) {
      expect(t.s).toBeGreaterThanOrEqual(1);
      expect(t.s).toBeLessThanOrEqual(5);
    }
  });
});

describe('Performance tab', () => {
  it('starts on the first-run welcome', () => {
    const t = text(renderToStaticMarkup(<MemoryRouter><PerformanceTab /></MemoryRouter>));
    expect(t).toContain('Your first performance run happened today');
    expect(t).toContain('We scored 290 resolved and closed tickets from the last 7 days');
    expect(t).toContain('Weekly, every Sunday');
    expect(t).toContain('6:00 AM');
    expect(t).toContain('Take me to Performance');
    expect(t).toContain('Rubric builder');
    expect(t).not.toContain('NaN');
    expect(t).not.toContain('undefined');
  });

  it('shows the sections and the build numbers for the default period', () => {
    const t = main();
    for (const phrase of ['Now', 'Overall performance', 'Work handled', 'Topics by score', 'Items scored', 'Needs improvement', 'Not scored', 'See them', 'Review']) expect(t).toContain(phrase);
    expect(t).toContain('3.9 / 5 Acceptable');
    expect(t).toMatch(/Items scored\s*135/);
    expect(t).toMatch(/Needs improvement\s*19 14%/);
    expect(t).toMatch(/Not scored\s*8\b/);
    expect(t).toContain('7 to check, 1 not scored');
    expect(t).toMatch(/Autonomous \(Digital Worker only\)\s*101\s*60%/);
    expect(t).toMatch(/Human handover\s*34\s*20%/);
    expect(t).toMatch(/Human only\s*34\s*20%/);
    expect(t).toMatch(/Access & mailboxes\s*Service requests\s*30 items\s*3\.9 Acceptable/);
    expect(t).toMatch(/Previous 7 days \([A-Z][a-z]{2} \d+ – [A-Z][a-z]{2} \d+\)/);
    expect(t).toContain('Human baseline (Human only)');
    expect(t).toContain('Fewer than 4 items');
    expect(t).toContain('Categories come from your Tickets rubric, which also scores conversations.');
  });

  it('lists the work tabs with their counts', () => {
    const t = main();
    expect(t).toMatch(/All requester work\s*169\s*Incidents\s*58\s*Service requests\s*66\s*Conversations\s*45/);
  });

  it('renders the Knowledge view', () => {
    const t = main('/?period=7&kind=knowledge');
    expect(t).toContain('Overall performance');
    expect(t).toContain('Knowledge rubric');
    expect(t).not.toContain('All requester work');
    expect(t).not.toContain('NaN');
  });

  it('renders a work type and the other periods without NaN or undefined', () => {
    for (const url of ['/?period=7&wt=incident', '/?period=7&wt=request', '/?period=7&wt=conversation', '/?period=30', '/?period=90', '/?period=1&wt=incident']) {
      const t = main(url);
      expect(t, url).not.toContain('NaN');
      expect(t, url).not.toContain('undefined');
      expect(t, url).toContain('Topics by score');
    }
  });

  it('shows the low-data note and the empty state', () => {
    expect(main('/', { evaluated: 9 })).toContain('Low data: only 9 items in this selection');
    const empty = main('/', { evaluated: 0 });
    expect(empty).toContain('No scored items in this selection');
    expect(empty).not.toContain('Overall performance');
  });
});

describe('Performance drawers', () => {
  it('renders the low-confidence review', () => {
    const t = text(drawers('/?why=conf'));
    expect(t).toContain('Items not scored with confidence');
    expect(t).toContain('Scored with low confidence');
    expect(t).toContain('Could not be scored');
    expect(t).toContain('INC-1103');
    expect(t).not.toContain('NaN');
  });

  it.each(['all', 't:incident', 'f:0', 'f:1', 'f:2', 'c:net', 'p:vpn', 'all@sh'])('renders the why drawer for %s', (why) => {
    const html = drawers(`/?why=${why}`);
    const t = text(html);
    expect(html).toContain('role="dialog"');
    expect(t).toContain('Tickets behind the score');
    expect(t).not.toContain('NaN');
    expect(t).not.toContain('undefined');
  });

  it('explains the overall score', () => {
    const t = text(drawers('/?why=all'));
    expect(t).toContain('Why Overall performance scores');
    expect(t).toContain('How the items spread across your bands');
    expect(t).toContain('What moves the score');
  });

  it('renders the rubric drawer with category scores and tickets', () => {
    const html = drawers('/?rc=a.all');
    const t = text(html);
    expect(html).toContain('role="dialog"');
    expect(t).toContain('All Digital Worker flows');
    expect(t).toContain('scored with your Tickets rubric');
    expect(t).toContain('Show score by group');
    expect(t).toContain('Tickets, lowest first');
    expect(t).not.toContain('NaN');
  });

  it.each(['0.all.c-res', '1.incident.c-eff', '2.all', 'a.conversation', 'a.all@wc'])('renders the rubric drawer for %s', (rc) => {
    const t = text(drawers(`/?rc=${rc}`));
    expect(t).toContain('Show score by group');
    expect(t).not.toContain('NaN');
    expect(t).not.toContain('undefined');
  });

  it('renders the knowledge rubric drawer', () => {
    const t = text(drawers('/?kind=knowledge&rc=a.all'));
    expect(t).toContain('Knowledge rubric');
  });

  it('renders a ticket, with a gate failure and a low-confidence one', () => {
    const gate = text(drawers('/?tk=INC-1046'));
    expect(drawers('/?tk=INC-1046')).toContain('aria-label="Ticket INC-1046"');
    expect(gate).toContain('Failed');
    expect(gate).toContain('Broke a rule, so it fails whatever the rubric says');
    const low = text(drawers('/?tk=INC-1103'));
    expect(low).toContain('low confidence, worth a check');
    expect(low).toContain('Score by category');
    for (const t of [gate, low]) {
      expect(t).not.toContain('NaN');
      expect(t).not.toContain('undefined');
    }
  });

  it('renders a ticket opened from the rubric drawer with a back link and a position', () => {
    const html = drawers('/?rc=a.all&tk=INC-1046');
    const t = text(html);
    expect(t).toContain('Back');
    expect(t).toMatch(/\d+ of \d+/);
  });

  it('renders nothing for an unknown ticket', () => {
    expect(drawers('/?tk=NOPE-1')).not.toContain('role="dialog"');
  });

  it('renders the score bands drawer', () => {
    const html = renderToStaticMarkup(
      <InlinePortalContext.Provider value>
        <MemoryRouter>
          <BandsDrawer onClose={() => undefined} />
        </MemoryRouter>
      </InlinePortalContext.Provider>,
    );
    const t = text(html);
    expect(html).toContain('role="dialog"');
    for (const phrase of ['Score bands', 'Incidents', 'Service requests', 'Conversations', 'Knowledge', 'Save bands', 'Reset', 'Needs improvement', 'Acceptable', 'On target']) expect(t).toContain(phrase);
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuenow="3"');
    expect(html).toContain('aria-valuenow="4"');
  });
});
