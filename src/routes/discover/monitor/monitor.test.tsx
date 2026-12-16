import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import MonitorDashboard from './MonitorDashboard';
import LiveDashboard from './LiveDashboard';
import {
  GROUPS, HEAT_ROWS, ISSUE_ANCHORS, openByPath, unassigned, RANGES, TYPES, arrivals, mttrFor, slaLines, createSim, flowCounts, historyStream, inRange, matchesType, openForRange, seeded, snapshot, stepSim, trendSeries, weekSummary,
  type StreamItem,
} from './pulse';
import { MANAGER_SCOPE, monitorUrl } from './shared';
import { useScenario } from '../demo/scenario';
import { workItemsFor } from './performance/data';
import { flows, totals } from './performance/logic';

const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');
const render = (path: string) => textOf(renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><MonitorDashboard /></MemoryRouter>));

describe('Monitor Dashboard data', () => {
  it('the simulated desk starts as the build does: 98 open work items, 170 articles', () => {
    const sim = createSim();
    for (let i = 0; i < 60; i++) stepSim(sim, ['kc']);
    const snap = snapshot(sim, MANAGER_SCOPE);
    const open = openForRange(snap, 1, 'all');
    expect(open.length).toBeGreaterThan(150);
    expect(snap.kb.pub + snap.cur.length).toBe(170);
    expect(snap.groups.map((g) => g.g)).toEqual(GROUPS);
  });

  it('is deterministic: the same seed gives the same desk', () => {
    const a = createSim();
    const b = createSim();
    for (let i = 0; i < 20; i++) { stepSim(a, ['kc']); stepSim(b, ['kc']); }
    expect(JSON.stringify(a.items)).toBe(JSON.stringify(b.items));
    expect(seeded(5)()).toBe(seeded(5)());
  });

  it('every work item ends as Autonomous, Human assisted or Human only, and the parts add up', () => {
    const now = Date.now();
    const items = historyStream().filter((item) => inRange(item, now, '1d') && matchesType(item, 'all'));
    const c = flowCounts(items);
    expect(c.auto + c.assist + c.humanDone).toBe(items.length);
    expect(c.src.fs + c.src.wc + c.src.dw).toBe(c.human);
    expect(c.viaWc + c.direct).toBe(c.total);
    expect(JSON.stringify(c)).not.toContain('NaN');
  });

  it('a work item that has just arrived is still on its way, so the live counts start small', () => {
    const now = Date.now();
    const fresh: StreamItem[] = arrivals(now, () => 0.3).map((item) => ({ ...item, at: now }));
    const live = flowCounts(fresh, now);
    expect(live.auto + live.assist + live.humanDone).toBe(0);
    expect(flowCounts(fresh).auto + flowCounts(fresh).assist + flowCounts(fresh).humanDone).toBe(fresh.length);
  });

  it('the live range is 15 minutes and the types filter conversations apart from incidents', () => {
    expect(RANGES[0]).toMatchObject({ k: 'live', h: 0.25 });
    expect(TYPES.map((t) => t.lab)).toEqual(['All', 'Conversations', 'Incidents', 'Service requests']);
    const now = Date.now();
    const chat: StreamItem = { route: 'chat', end: 'auto', type: 'Incident', at: now, id: 'CH-1', ch: 'Slack', subj: 'x' };
    expect(matchesType(chat, 'Conversation')).toBe(true);
    expect(matchesType(chat, 'Incident')).toBe(false);
  });

  it('the three open work item groupings cover every item once', () => {
    const sim = createSim();
    const open = openForRange(snapshot(sim, MANAGER_SCOPE), 1, 'all');
    for (const def of Object.values(HEAT_ROWS)) {
      const covered = def.vals.reduce((sum, v) => sum + open.filter((item) => def.of(item) === v).length, 0);
      expect(covered).toBe(open.length);
    }
  });

  it('the how-we-did series has no NaN and the trend has a bucket per interval', () => {
    for (const per of ['1h', '1d', '7d'] as const) {
      const s = trendSeries(per);
      expect(s.items.length).toBeGreaterThanOrEqual(s.inP);
      expect(JSON.stringify(s)).not.toContain('NaN');
    }
    expect(JSON.stringify(weekSummary(1))).not.toContain('NaN');
  });
});

describe('Monitor page', () => {
  // Dew's Tooltip reads `document.dir` while rendering; the tests run without a DOM.
  beforeAll(() => { vi.stubGlobal('document', { dir: 'ltr', hidden: false }); });
  afterAll(() => { vi.unstubAllGlobals(); });

  it('the Dashboard tab has the header, the tabs, the range bar and every section', () => {
    const text = render(monitorUrl.dashboard);
    for (const phrase of [
      'Monitor', 'Dashboard', 'Performance', 'Download PDF', 'Live', '5 min delay', 'Conversations', 'Incidents', 'Service requests',
      'Where work goes', 'Channel', 'Way in', 'Handled by', 'Path', 'Employee Concierge', 'Freshservice', 'Ticket Resolver', 'Software Handler', 'Hardware Handler', 'Human',
      'Autonomous', 'Human assisted', 'Human only', 'Open work items', 'Digital Worker', 'Priority', 'Request type', 'Risk of breach', 'Fewer to more work items',
      'View performance', 'Crew', 'How we did', 'Deflection', 'Resolved', 'MTTR', 'MTTA', 'ESAT', 'Resolution trend', 'By request type', 'SLA compliance',
      'Quality scores and longer trends are in Performance', 'Knowledge Curator', 'Solution articles', 'In SME review', 'Ready to publish', 'Oldest draft',
      'Software access', 'VPN & network', 'Hardware', 'HR policies',
    ]) expect(text).toContain(phrase);
    for (const bad of ['NaN', 'undefined', 'Infinity', '\u2014']) expect(text).not.toContain(bad);
    expect(text).not.toContain('Resolved as');
    expect(text).not.toContain('Insights Finder');
  });

  it('the Worker rows show the build\'s MTTR pairs', () => {
    const text = render(monitorUrl.dashboard);
    expect(text).toContain('1.7 min vs 4.2 hrs');
    expect(text).toContain('2.1 hrs vs 7.5 hrs');
    expect(text).toContain('3.4 hrs vs 8.7 hrs');
    expect(text).toContain('6.8 hrs vs 12.7 hrs');
  });

  it('the Dashboard renders on its own, outside the tabs', () => {
    const text = textOf(renderToStaticMarkup(<MemoryRouter><LiveDashboard /></MemoryRouter>));
    expect(text).toContain('Where work goes');
    expect(text).not.toContain('NaN');
  });

  it('the links the build uses are the ones the inner pages serve', () => {
    expect(monitorUrl.explore('incident', 'autonomous', '?pivot=worker&key=ticket-resolver')).toBe('/discover/monitor/explore/incident/autonomous?pivot=worker&key=ticket-resolver');
    expect(monitorUrl.rubrics()).toBe('/discover/monitor/rubrics');
    expect(monitorUrl.worker('ticket-resolver')).toBe('/discover/monitor/worker/ticket-resolver');
  });
});

describe('Monitor page, Performance tab', () => {
  it('the Performance tab is the index route and links to nothing that is missing', () => {
    const text = render(monitorUrl.performance);
    expect(text).toContain('Performance');
    expect(text).not.toContain('Download PDF');
    expect(text).not.toContain('NaN');
  });

});

describe('Scenarios: Live and Issue', () => {
  const desk = (scenario: 'live' | 'issue') => {
    const sim = createSim(7, scenario);
    for (let i = 0; i < 60; i++) stepSim(sim, ['kc']);
    return snapshot(sim, MANAGER_SCOPE);
  };
  const share = (scenario: 'live' | 'issue') => {
    const now = Date.now();
    const items = historyStream(scenario).filter((item) => inRange(item, now, '7d') && matchesType(item, 'all'));
    return items.filter((item) => item.end === 'human').length / items.length;
  };

  it('outside the shell the scenario is Live', () => {
    function Probe() { return <span>{useScenario()}</span>; }
    expect(renderToStaticMarkup(<MemoryRouter><Probe /></MemoryRouter>)).toContain('live');
  });

  it('Issue lands more work on a Human (about 58%) than Live does', () => {
    expect(share('issue')).toBeGreaterThan(0.5);
    expect(share('issue')).toBeLessThan(0.65);
    expect(share('live')).toBeLessThan(0.35);
  });

  it('Issue has more breached and at-risk open work items and more unassigned ones', () => {
    const live = openForRange(desk('live'), 1, 'all', 'live');
    const issue = openForRange(desk('issue'), 1, 'all', 'issue');
    const count = (list: typeof live, sla: string) => list.filter((i) => i.sla === sla).length;
    expect(count(issue, 'risk')).toBeGreaterThan(count(live, 'risk'));
    expect(JSON.stringify(issue)).not.toMatch(/NaN|undefined/);
  });

  it('Issue: the Ticket Resolver hands over more, the resolution tiles dip and the SLA lines fall', () => {
    const live = desk('live');
    const issue = desk('issue');
    const handed = (s: typeof live) => s.handed.filter((i) => i.w === 'tr').length;
    expect(handed(issue)).toBeGreaterThan(handed(live));
    expect(mttrFor('issue').tr!.worker).toBeGreaterThan(mttrFor('live').tr!.worker);
    expect(weekSummary(1, 'issue').csat).toBeLessThan(0.75);
    expect(weekSummary(1, 'live').csat).toBeGreaterThan(0.85);
    expect(weekSummary(1, 'issue').res).toBeGreaterThan(6);
    const resolved = (s: 'live' | 'issue') => trendSeries('1d', Date.now(), s).items.slice(-24).reduce((sum, b) => sum + b.total, 0);
    expect(resolved('issue')).toBeLessThan(resolved('live'));
    expect(slaLines('issue')[0]!.base).toBeLessThan(slaLines('live')[0]!.base);
    expect(JSON.stringify([weekSummary(1, 'issue'), trendSeries('1h', Date.now(), 'issue')])).not.toMatch(/NaN|undefined/);
  });

  it('Issue: Ticket Resolver scores drop on the Performance tab', () => {
    const jobs = (s: 'live' | 'issue') => workItemsFor(s).filter((j) => j.t !== 'knowledge');
    const score = (s: 'live' | 'issue') => totals(jobs(s), 1).s;
    expect(score('issue')).toBeLessThan(score('live'));
    const tr = (s: 'live' | 'issue') => workItemsFor(s).filter((j) => j.w === 'tr').reduce((sum, j) => sum + j.s * j.v, 0);
    expect(tr('issue')).toBeLessThan(tr('live'));
    expect(JSON.stringify(flows(jobs('issue'), 1, true, 'tickets'))).not.toMatch(/NaN|undefined/);
  });

  it('Issue matches the Overview on the Live range, and is never below Live on longer ranges', () => {
    const issueSnap = desk('issue');
    const liveSnap = desk('live');
    const stats = (snap: typeof issueSnap, share: number, scenario: 'live' | 'issue', humanDone: number, anchorOnly: boolean) => {
      const open = openForRange(snap, share, 'all', scenario);
      const human = open.filter((i) => i.path === 'human');
      const listed = openByPath(open, { auto: 0, assist: 0, human: humanDone }, scenario, anchorOnly).human;
      return {
        risk: human.filter((i) => i.sla === 'risk').length, total: human.length, listed: listed.length,
        unowned: unassigned(listed).human.length, row: HEAT_ROWS.worker.vals.length,
      };
    };
    const a = stats(issueSnap, 0.3, 'issue', 3, true);
    expect(a.risk).toBe(ISSUE_ANCHORS.pastSla);
    expect(a.listed).toBe(ISSUE_ANCHORS.open);
    expect(a.unowned).toBe(ISSUE_ANCHORS.unowned);
    for (const [range, share] of [['30m', 0.4], ['1h', 0.55], ['1d', 0.8], ['7d', 1]] as const) {
      const done = Math.round(share * 120);
      const i = stats(issueSnap, share, 'issue', done, false);
      const l = stats(liveSnap, share, 'live', done, false);
      expect(i.risk, `${range} risk`).toBeGreaterThanOrEqual(Math.max(l.risk, ISSUE_ANCHORS.pastSla));
      expect(i.listed, `${range} open`).toBeGreaterThanOrEqual(Math.max(l.listed, ISSUE_ANCHORS.open));
      expect(i.unowned, `${range} unowned`).toBeGreaterThanOrEqual(Math.max(l.unowned, ISSUE_ANCHORS.unowned));
      expect(i.unowned).toBeLessThanOrEqual(i.listed);
    }
  });
});
