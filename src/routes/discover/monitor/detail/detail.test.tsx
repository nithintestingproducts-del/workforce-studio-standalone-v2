import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import Explore from './Explore';
import { IntakePage, JobPage, JobsPage, PathPage, QuestionsPage, WorkerPage } from './pages';
import Rubrics from './Rubrics';
import { MonitorUiProvider } from './store';
import { jobsFor, ticketsFor, flowsFor, pathRows, notScored, aggregate, DEFAULT_AREAS, explainTicket, JOBS, TICKETS, whyContent, LIVE_WORKERS } from './model';
import { ITEMS, itemsOfScenario, rank } from './perf';
import { problemsOf, DEFAULT_SET, ticketsPerRun } from './rubricModel';

function render(url: string, pattern: string, el: JSX.Element): string {
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <MonitorUiProvider>
        <Routes><Route path={pattern} element={el} /></Routes>
      </MonitorUiProvider>
    </MemoryRouter>,
  );
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}
const clean = (text: string): void => {
  expect(text).not.toContain('NaN');
  expect(text).not.toContain('undefined');
  expect(text).not.toContain('[object');
};

describe('Monitor inner pages', () => {
  it('worker page shows the score, the five questions and its jobs', () => {
    const t = render('/discover/monitor/worker/wc', '/discover/monitor/worker/:id', <WorkerPage />);
    for (const s of ['Employee Concierge', 'Worker score', 'The front door', 'The five questions', 'Resolve in conversation', 'Capture and hand over', 'See it live', 'Manage rubric', '374']) expect(t).toContain(s);
    clean(t);
  });
  it('worker page for the Curator shows no front door and a view only rubric', () => {
    const t = render('/discover/monitor/worker/kc?kind=knowledge', '/discover/monitor/worker/:id', <WorkerPage />);
    expect(t).not.toContain('The front door');
    expect(t).toContain('Create article');
    expect(t).toContain('Refresh stale article');
    clean(t);
  });
  it('an unknown worker is not available', () => {
    expect(render('/discover/monitor/worker/zz', '/discover/monitor/worker/:id', <WorkerPage />)).toContain('have access');
  });
  it('job page lists the criteria against the target and tickets to look at', () => {
    const t = render('/discover/monitor/job/sh-inc', '/discover/monitor/job/:id', <JobPage />);
    for (const s of ['Fix software issue', 'rubric v4', 'Job score', 'Where the scores fall', 'Trust gate', 'How this score is made', 'Target: 0 breaches', 'Tickets to look at', 'Change these criteria']) expect(t).toContain(s);
    clean(t);
  });
  it.each([0, 1, 2])('path page %s renders', (n) => {
    const t = render(`/discover/monitor/path/${n}`, '/discover/monitor/path/:id', <PathPage />);
    expect(t).toContain('Path score');
    expect(t).toContain('Against the human baseline');
    clean(t);
  });
  it('intake, jobs and questions render', () => {
    const intake = render('/discover/monitor/intake', '/discover/monitor/intake', <IntakePage />);
    expect(intake).toContain('Where requests go');
    expect(intake).toContain('From request to closed');
    expect(intake).toContain('Through the Concierge');
    const jobs = render('/discover/monitor/jobs', '/discover/monitor/jobs', <JobsPage />);
    expect(jobs).toContain('Every job');
    expect(jobs).toContain('Below target');
    expect(jobs).toContain('Fix hardware issue');
    const q = render('/discover/monitor/questions', '/discover/monitor/questions', <QuestionsPage />);
    expect(q).toContain('The five questions');
    expect(q).toContain('Trust gate');
    [intake, jobs, q].forEach(clean);
  });
  it('explore page shows the ranked table and its tickets', () => {
    const t = render('/discover/monitor/explore/incident/autonomous?pivot=worker&key=software-handler', '/discover/monitor/explore/:type/:path', <Explore />);
    for (const s of ['Incidents', 'Autonomous', 'Workers ranked by volume', 'Ticket Resolver', 'Jobs inside Software Handler', 'Fix software issue', 'INC-1046', 'Gate failed']) expect(t).toContain(s);
    clean(t);
  });
  it('explore page has an empty state', () => {
    const t = render('/discover/monitor/explore/knowledge/human', '/discover/monitor/explore/:type/:path', <Explore />);
    expect(t).toContain('Nothing here for this selection');
    expect(t).toContain('Knowledge work is done by the Knowledge Curator only');
  });
  it('rubric builder shows both areas, the weights and the data scope', () => {
    const t = render('/discover/monitor/rubrics', '/discover/monitor/rubrics', <Rubrics />);
    for (const s of ['Rubric builder', 'Resolution quality', 'Conversation quality', 'Efficiency', 'Weights total 100%', 'How scoring works']) expect(t).toContain(s);
    const scope = render('/discover/monitor/rubrics?tab=scope', '/discover/monitor/rubrics', <Rubrics />);
    for (const s of ['Handled by', 'Which tickets', 'How often, and how many', 'Ticket consumption', '25,000']) expect(scope).toContain(s);
    const k = render('/discover/monitor/rubrics?area=knowledge', '/discover/monitor/rubrics', <Rubrics />);
    expect(k).toContain('Accuracy');
    expect(k).toContain('view only');
    [t, scope, k].forEach(clean);
  });
  it('the drawers read their content from the URL without NaN', () => {
    // The drawers render into a portal, which static markup does not support, so check what they show.
    const why = whyContent('all@wc', { jobs: JOBS, sc: 1, kind: 'tickets', withHuman: true });
    expect(why?.title).toBe('Employee Concierge');
    expect(why?.v).toBe(374);
    expect(why?.tickets.length).toBeGreaterThan(0);
    const e = explainTicket(DEFAULT_AREAS.tickets, TICKETS.find((t) => t.id === 'INC-1113')!);
    expect(e.cats).toHaveLength(3);
    expect(JSON.stringify(e)).not.toContain('NaN');
    expect(TICKETS.find((t) => t.id === 'INC-1113')).toBeTruthy();
  });
});

describe('Monitor example data', () => {
  it('the explore engine builds 300 tickets from a fixed seed with three rule breaches', () => {
    expect(ITEMS).toHaveLength(300);
    expect(ITEMS.filter((i) => i.gate)).toHaveLength(3);
    expect(rank({ ws: 'all', range: '30d', type: 'incident' }, 'incident', 'autonomous', 'worker').map((r) => r.name)).toContain('Ticket Resolver');
  });
  it('job totals and tickets match the build', () => {
    const wc = aggregate(JOBS.filter((j) => j.w === 'wc'), 1);
    expect(wc.v).toBe(374);
    expect(TICKETS.some((t) => t.id === 'INC-1046' && t.gate)).toBe(true);
    const w = whyContent('conf', { jobs: JOBS, sc: 1, kind: 'tickets', withHuman: true });
    expect(w?.tickets.length).toBeGreaterThan(0);
    expect(LIVE_WORKERS).toHaveLength(5);
  });
  it('the default rubric is valid and the data scope estimates tickets', () => {
    expect(problemsOf(DEFAULT_SET)).toHaveLength(0);
    expect(ticketsPerRun(DEFAULT_SET.scope)).toBe(290);
  });
});

describe('Monitor scenarios: Live and Issue', () => {
  const tr = (sc: 'live' | 'issue') => jobsFor(sc).filter((j) => j.w === 'tr');
  it('Ticket Resolver scores and rule breaches change, other workers stay', () => {
    expect(aggregate(tr('issue'), 1).s).toBeLessThan(aggregate(tr('live'), 1).s - 0.5);
    expect(aggregate(tr('issue'), 1).g).toBeGreaterThan(aggregate(tr('live'), 1).g);
    for (const w of ['sh', 'hh', 'kc']) {
      expect(aggregate(jobsFor('issue').filter((j) => j.w === w), 1).s).toBe(aggregate(jobsFor('live').filter((j) => j.w === w), 1).s);
    }
  });
  it('more work lands on a Human and fewer items are solved autonomously', () => {
    const live = pathRows(jobsFor('live'), 1, true, 'tickets', undefined, 'live');
    const issue = pathRows(jobsFor('issue'), 1, true, 'tickets', undefined, 'issue');
    expect(issue.find((r) => r.i === 0)!.v).toBeLessThan(live.find((r) => r.i === 0)!.v);
    expect(issue.find((r) => r.i === 2)!.v).toBeGreaterThan(live.find((r) => r.i === 2)!.v);
  });
  it('the funnel, tickets and explore data fall for Ticket Resolver and have no NaN', () => {
    expect(flowsFor('issue').find((f) => f.id === 'a')!.items).toBeLessThan(flowsFor('live').find((f) => f.id === 'a')!.items);
    expect(ticketsFor('issue').filter((t) => t.gate).length).toBeGreaterThan(ticketsFor('live').filter((t) => t.gate).length);
    expect(ticketsFor('issue').filter((t) => t.low).length).toBeGreaterThan(ticketsFor('live').filter((t) => t.low).length);
    expect(itemsOfScenario('issue').filter((i) => i.gate).length).toBeGreaterThan(itemsOfScenario('live').filter((i) => i.gate).length);
    const f = { ws: 'all', range: '30d', type: 'incident' };
    const row = (sc: 'live' | 'issue') => rank(f, 'incident', 'autonomous', 'worker', sc).find((r) => r.key === 'ticket-resolver')!;
    expect(row('issue').score).toBeLessThan(row('live').score);
    for (const sc of ['live', 'issue'] as const) {
      expect(JSON.stringify([notScored(jobsFor(sc), 1, sc), ticketsFor(sc), whyContent('all@tr', { jobs: jobsFor(sc), sc: 1, kind: 'tickets', withHuman: true, scenario: sc })?.s, rank(f, 'incident', 'autonomous', 'worker', sc)])).not.toMatch(/NaN|undefined/);
    }
  });
  it('delta signs: Ticket Resolver improves in Live and drops in Issue, steady workers stay flat or up', () => {
    expect(aggregate(tr('live'), 1).c as number).toBeGreaterThan(0);
    const issue = aggregate(tr('issue'), 1).c as number;
    expect(issue).toBeLessThan(-0.6);
    expect(issue).toBeGreaterThan(-1);
    expect(jobsFor('issue').filter((j) => j.w === 'tr').every((j) => j.c <= -0.5)).toBe(true);
    for (const w of ['sh', 'hh', 'kc']) {
      expect(aggregate(jobsFor('issue').filter((j) => j.w === w), 1).c as number).toBeCloseTo(aggregate(jobsFor('live').filter((j) => j.w === w), 1).c as number, 5);
    }
  });
});
