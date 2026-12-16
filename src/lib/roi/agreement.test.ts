/**
 * Cross-screen agreement. Every screen that shows hours or dollars for the same period must show the
 * same figure, because they all read the one engine. This file FAILS if any screen drifts.
 *
 * Screens covered, and the pure function each one is read through:
 *   Value page ........ crewValue / itemsView / sourcesView / spendView / budgetView / forecastView / chartSeries,
 *                       read through the real useValue and useValueWorker hooks
 *   Home (after) ...... resultsView, workersView, openNudges (home/overview/derive.ts)
 *   Worker Overview ... useValueWorker (the strip input, any period); getWorkerPage + overviewWithValue (30 days)
 *   Roster / legacy ... performanceFor, heroNetLabel, netFor, fleetNet, rosterFleetLine
 *   Onboarding ........ crewEstimate; Calculator data mode: expectedRun / dataRun (components/roi-calculator/calc.ts)
 *   Assistant ......... LIVE.hrs and homeAnswer (home/studio.ts)
 * JSX-only screens (ValueHero, StatTile) have no pure function. They are covered through the
 * figures they are handed (the rows above) and the formatters they call (hrs, money, num, fte).
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_CREW as CALC_CREW, expectedRun, toRows } from '../../components/roi-calculator/calc';
import { openNudges, resultsView, workersView } from '../../routes/discover/home/overview/derive';
import { presetState } from '../../routes/discover/home/overview/mock';
import { homeAnswer, LIVE, type HomeSnapshot } from '../../routes/discover/home/studio';
import { useValue, useValueWorker } from '../../routes/discover/value/useValue';
import { getWorkerPage } from '../../routes/discover/worker/data';
import { conciergeOverviewVisual, overviewWithValue, resolverOverviewVisual } from '../../routes/discover/worker/overviewVisual';
import {
  crewEstimate, DEFAULT_CREW, formatCount, formatFte, formatHours, formatMoney,
} from '../../routes/onboarding/tour/crewSavings';
import { CALC, DEFAULT_ASSUMPTIONS, WORKER_IDS, type Assumptions, type WorkerId } from './config';
import { fte, hrs, money, num } from './format';
import { calcHero, crewHero, workerHero } from './heroView';
import { fleetNet, heroNetLabel, netFor, performanceFor, rosterFleetLine, type LegacyId } from './legacy';
import { workerByRoute, WORKERS } from './mock';
import { PERIOD_KEYS, PERIODS, type PeriodKey } from './periods';
import { dataBaseShare, dataRun } from './scenarios';
import { resetStore, saveAssumptions } from './store';
import {
  budgetView, chartSeries, crewValue, forecastView, itemsView, sourcesView, spendView, workerSpendRows, workerValue,
} from './value';

/** The edited assumptions from the brief: rate 50, 150 hours a month, Ticket Resolver cost 2000. */
const EDITED: Assumptions = { rate: 50, hoursPerMonth: 150, costs: { conc: 2400, tr: 2000, kc: 900 } };

const CASES: { name: string; a: Assumptions }[] = [
  { name: 'default assumptions', a: DEFAULT_ASSUMPTIONS },
  { name: 'edited assumptions (rate 50, 150 hrs/mo, Resolver 2000)', a: EDITED },
];

/** The two numbers every screen must agree on. */
type Fig = { hours: number; saved: number };

/**
 * The comparator. Returns one line per disagreement, an empty list when the screens agree.
 * Hours are compared exactly (unrounded). Saved allows float noise from summing rows in a different order.
 */
function differences(label: string, a: Fig, b: Fig): string[] {
  const out: string[] = [];
  if (a.hours !== b.hours) out.push(`${label}: hours ${a.hours} vs ${b.hours}`);
  if (Math.abs(a.saved - b.saved) > 1e-6) out.push(`${label}: saved ${a.saved} vs ${b.saved}`);
  return out;
}

function expectAgree(label: string, a: Fig, b: Fig) {
  expect(differences(label, a, b), `${label} disagree`).toEqual([]);
}

/** Runs a React hook once, outside a browser, and returns what it gave. The store is read as the app reads it. */
function readHook<T>(hook: () => T): T {
  let out: T | undefined;
  const Probe = () => {
    out = hook();
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return out as T;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const figOf = (r: { hours: number; saved: number }): Fig => ({ hours: r.hours, saved: r.saved });
const routeIdOf = (id: WorkerId) => WORKERS.find((w) => w.id === id)!.routeId;

afterEach(() => resetStore());

describe.each(CASES)('same period, same figures: $name', ({ a }) => {
  describe.each(PERIOD_KEYS)('%s days', (period: PeriodKey) => {
    const crew = crewValue(period, a);

    it('Home totals === Value crew === sum of Value worker rows', () => {
      const home = resultsView(period, a);
      expectAgree('Home resultsView vs Value crewValue', figOf(home), figOf(crew));
      expectAgree(
        'Home resultsView vs sum of Value worker rows',
        figOf(home),
        { hours: sum(crew.workers.map((w) => w.hours)), saved: sum(crew.workers.map((w) => w.saved)) },
      );
      expect(home.cost).toBe(crew.cost);
      expect(home.net).toBe(crew.net);
    });

    it('Value page (through useValue) agrees with itself and with Home', () => {
      saveAssumptions(a);
      const page = readHook(() => useValue(period));
      expectAgree('useValue.crew vs crewValue', figOf(page.crew), figOf(crew));
      expect(page.forecast?.actualHours).toBe(crew.hours);
      expect(page.spend.total).toBeCloseTo(crew.cost, 6);
      expect(page.budget.spend).toBe(crew.cost);
      expect(page.chart.cost).toBe(crew.cost);
      expect(page.chart.points[page.chart.days]!.value).toBeCloseTo(crew.saved, 6);
      // Where-the-value-came-from rows are the same kinds of work the worker pages list.
      for (const row of page.sources) {
        const own = itemsView(row.workerId, period, a).find((r) => r.id === row.id)!;
        expect(row.hours).toBe(own.hours);
        expect(row.saved).toBe(own.saved);
      }
      // The pure selectors the hook wraps give the same answers.
      expect(forecastView(period, a)?.actualHours).toBe(crew.hours);
      expect(budgetView(period, a).spend).toBe(crew.cost);
      expect(spendView(period, a).total).toBeCloseTo(crew.cost, 6);
      expect(chartSeries(period, a).cost).toBe(crew.cost);
      expect(sourcesView(period, a).length).toBeLessThanOrEqual(8);
    });

    it.each(WORKER_IDS)('Home card === Value row === Overview strip input === sum of kinds of work: %s', (id) => {
      saveAssumptions(a);
      const row = crew.workers.find((w) => w.id === id)!;
      expectAgree('Value row vs workerValue', figOf(row), figOf(workerValue(id, period, a)));

      const card = workersView({ ...presetState('live'), period }, a).find((c) => c.id === id)!;
      expect(card.hours, `Home card ${id} hours`).toBe(row.hours);
      expect(card.monthlyCost, `Home card ${id} plan cost`).toBe(a.costs[id]);

      // The worker Overview strip reads useValueWorker(routeId, period).
      const strip = readHook(() => useValueWorker(routeIdOf(id), period))!;
      expectAgree('Overview strip vs Value row', figOf(strip.worker), figOf(row));
      expect(strip.worker.cost).toBe(row.cost);
      expect(strip.assumptions.rate).toBe(a.rate);

      const items = itemsView(id, period, a);
      expect(sum(items.map((i) => i.hours))).toBe(row.hours);
      expect(sum(items.map((i) => i.saved))).toBeCloseTo(row.saved, 6);
      expect(strip.items).toEqual(items);
    });

    it('display strings agree: every screen formats the same figure the same way', () => {
      const home = resultsView(period, a);
      saveAssumptions(a);
      const strip = readHook(() => useValueWorker('concierge', period))!;
      // Value strip, Home strip and onboarding all use hrs / num / money; the helpers must agree.
      const hoursText = `${num(crew.hours)} hrs`;
      expect(hrs(crew.hours)).toBe(hoursText);
      expect(formatHours(crew.hours)).toBe(hoursText);
      expect(`${formatCount(home.hours)} hrs`).toBe(hoursText);
      expect(formatMoney(crew.saved)).toBe(money(crew.saved));
      expect(formatMoney(home.saved)).toBe(money(crew.saved));
      expect(formatFte(crew.fte)).toBe(fte(home.fte));
      // The Overview strip shows its own worker's figures through the same formatters.
      const row = crew.workers.find((w) => w.routeId === 'concierge')!;
      expect(hrs(strip.worker.hours)).toBe(hrs(row.hours));
      expect(money(strip.worker.saved)).toBe(money(row.saved));
      expect(money(strip.worker.net)).toBe(money(row.net));
    });

    it('Home nudge dollars use the same rate as the Value saved line', () => {
      const state = presetState('live');
      for (const nudge of openNudges(state, a.rate)) {
        expect(nudge.dollars).toBe(nudge.hours * a.rate);
        expect(money(nudge.dollars)).toBe(money(nudge.hours * a.rate));
      }
    });
  });

  describe('30 days: legacy adapters, worker pages and Roster', () => {
    const crew = crewValue('30', a);

    it.each(['tr', 'conc'] as LegacyId[])('legacy hero hours and money === Value row: %s', (id) => {
      const row = workerValue(id, '30', a);
      const p = performanceFor(a, id);
      expect(p.heroHours).toBe(Math.round(row.hours));
      expect(p.hoursLabel).toBe(hrs(row.hours));
      expect(p.fteLabel).toBe(`≈${fte(row.fte)} FTE`);
      expect(p.money).toEqual({ hourly: a.rate, gross: Math.round(row.saved), net: Math.round(row.net), runCost: Math.round(row.cost) });
      expect(p.grossLabel).toBe(money(row.saved));
      expect(p.netLabel).toBe(`${money(row.net)}/mo`);
      expect(heroNetLabel(a, id)).toBe(`${money(row.net)} a month, net`);
      expect(netFor(a, id)).toBe(Math.round(row.net));
    });

    it('the worker page (hero and Overview ledger) shows the Value row figures', () => {
      for (const [routeId, id] of [['resolver', 'tr'], ['concierge', 'conc']] as const) {
        const row = workerValue(id, '30', a);
        const page = getWorkerPage(routeId, a)!;
        const roi = page.overview!.roi;
        expect(roi.hoursLabel, `${routeId} hours`).toBe(hrs(row.hours));
        expect(roi.grossLabel, `${routeId} saved`).toBe(money(row.saved));
        expect(roi.netLabel, `${routeId} net`).toBe(`${money(row.net)}/mo`);
        expect(roi.runCost).toBe(Math.round(row.cost));
        expect(roi.hourlyDefault).toBe(a.rate);
        expect(page.heroRoi!.net).toBe(`${money(row.net)} a month, net`);
      }
      const concFootnote = getWorkerPage('concierge', a)!.overview!.roi.footnote;
      expect(concFootnote).toContain(`${money(crew.net)}/mo`);
      expect(concFootnote).toContain(money(workerValue('conc', '30', a).net));
      expect(concFootnote).toContain(money(workerValue('tr', '30', a).net));
      expect(concFootnote).toContain(money(workerValue('kc', '30', a).net));
    });

    it('the Overview visual (hero hours, metric, money, categories) shows the Value row figures', () => {
      for (const [routeId, id, base] of [
        ['resolver', 'tr', resolverOverviewVisual],
        ['concierge', 'conc', conciergeOverviewVisual],
      ] as const) {
        const row = workerValue(id, '30', a);
        const v = overviewWithValue(base, routeId, a);
        const hero = Math.round(row.hours);
        expect(v.performance.heroHours, `${routeId} hero hours`).toBe(hero);
        expect(v.metrics.find((m) => m.id === 'freed')?.value).toBe(String(hero));
        if (v.performance.money) {
          expect(v.performance.money.gross).toBe(Math.round(row.saved));
          expect(v.performance.money.net).toBe(Math.round(row.net));
          expect(v.performance.money.hourly).toBe(a.rate);
        }
        if (v.performance.categoryScale !== 'share' && v.performance.categories?.length) {
          expect(sum(v.performance.categories.map((c) => c.hours)), `${routeId} categories`).toBe(hero);
        }
      }
    });

    it('Roster fleet line === crewValue at 30 days', () => {
      const line = rosterFleetLine(a);
      expect(line).toBe(`Working fleet freed ${num(crew.hours)} hrs this month, about ${money(crew.net)}/mo net after run cost.`);
      expect(fleetNet(a)).toBe(Math.round(crew.net));
      // Read the numbers back out of the sentence and compare them with Home.
      const home = resultsView('30', a);
      expect(line).toContain(`${num(home.hours)} hrs`);
      expect(line).toContain(money(home.net));
      // Fleet net is the sum of the three worker nets (cost is per worker; no rounding drift beyond a dollar).
      expect(Math.abs(fleetNet(a) - sum(WORKER_IDS.map((id) => netFor(a, id))))).toBeLessThanOrEqual(1);
    });
  });
});

describe('default assumptions: the pinned numbers', () => {
  const A = DEFAULT_ASSUMPTIONS;

  it('Resolver 204 hrs / $9,384 and Concierge 219 hrs / $10,074 on every screen', () => {
    expect(performanceFor(A, 'tr').heroHours).toBe(204);
    expect(performanceFor(A, 'tr').grossLabel).toBe('$9,384');
    expect(performanceFor(A, 'conc').heroHours).toBe(219);
    expect(performanceFor(A, 'conc').grossLabel).toBe('$10,074');
    const rows = crewValue('30', A).workers;
    expect(rows.find((w) => w.id === 'tr')).toMatchObject({ hours: 204, saved: 9384 });
    expect(rows.find((w) => w.id === 'conc')).toMatchObject({ hours: 219, saved: 10074 });
    const card = (id: WorkerId) => workersView({ ...presetState('live'), period: '30' }, A).find((c) => c.id === id)!.hours;
    expect(card('tr')).toBe(204);
    expect(card('conc')).toBe(219);
    expect(readHook(() => useValueWorker('resolver', '30'))!.worker.hours).toBe(204);
    expect(readHook(() => useValueWorker('concierge', '30'))!.worker.saved).toBe(10074);
  });

  it('Roster fleet line: 487 hrs, $17,302 net; Home and Value agree', () => {
    expect(rosterFleetLine(A)).toBe('Working fleet freed 487 hrs this month, about $17,302/mo net after run cost.');
    expect(resultsView('30', A)).toMatchObject({ hours: 487, net: 17302 });
    expect(crewValue('30', A)).toMatchObject({ hours: 487, net: 17302 });
  });
});

describe('before launch: onboarding === calculator data mode', () => {
  const rows = toRows();
  const totalRequests = rows.reduce((s, r) => s + r.requests, 0);

  it.each(CASES)('same engine, unrounded hours equal: $name', ({ a }) => {
    const onboarding = crewEstimate(DEFAULT_CREW, a.rate, a.hoursPerMonth);
    const calc = expectedRun({ mode: 'data', rows, rate: a.rate, hoursPerMonth: a.hoursPerMonth });
    // dataRun directly, scaled by the unrounded base share (k is exactly 1).
    const data = rows.map((r) => ({ handled: r.handled, minutes: r.defaultMinutes }));
    const direct = dataRun(data, dataBaseShare(data, totalRequests), CALC.placeholderCost, a, totalRequests);

    expect(calc.hours, 'calculator expected hours').toBe(onboarding.hours);
    expect(direct.hours, 'dataRun expected hours').toBe(onboarding.hours);
    expect(calc.saved, 'calculator expected monthly').toBe(onboarding.monthly);
    expect(direct.saved).toBe(onboarding.monthly);
    // People (FTE) use the assumptions' hours in a working month on every screen, not a fixed 160.
    expect(calc.fte, 'calculator expected FTE').toBe(onboarding.fte);
    expect(direct.fte, 'dataRun expected FTE').toBe(onboarding.fte);
    expect(onboarding.fte).toBeCloseTo(onboarding.hours / a.hoursPerMonth, 9);
    expect(calc.handled).toBeCloseTo(onboarding.requests, 9);
    expect(onboarding.yearly).toBe(onboarding.monthly * 12);

    // Every screen shows the same text for it.
    expect(`${formatCount(onboarding.hours)} hrs`).toBe(hrs(calc.hours));
    expect(formatMoney(onboarding.yearly)).toBe(money(calc.saved * 12));
  });

  it('default crew: 122 hrs, 0.8 people, $67,151 a year (rate 46)', () => {
    const est = crewEstimate(DEFAULT_CREW, DEFAULT_ASSUMPTIONS.rate);
    expect(DEFAULT_CREW).toEqual({ conc: true, tr: true, sh: true });
    expect(CALC_CREW).toMatchObject({ conc: true, tr: true, sh: true, ir: false, kc: false });
    expect(num(est.hours)).toBe('122');
    expect(fte(est.fte)).toBe('0.8');
    expect(money(est.yearly)).toBe('$67,151');
  });
});

describe.each(CASES)('hero builders show the engine\'s figures: $name', ({ a }) => {
  it.each(PERIOD_KEYS)('crewHero and workerHero, %s days', (period: PeriodKey) => {
    const crew = crewValue(period, a);
    const c = crewHero(crew, a, spendView(period, a));
    expect(c.facts[0].figure).toBe(`${num(crew.hours)} hrs`);
    expect(c.facts[1].figure).toBe(`${fte(crew.fte)} FTE`);
    expect(c.ledger.map((r) => r.value)).toEqual([money(crew.saved), money(crew.cost), money(crew.net)]);
    for (const w of crew.workers) {
      const h = workerHero(w, a, workerSpendRows(w.id, period, a));
      expect(h.facts[0].figure).toBe(`${num(w.hours)} hrs`);
      expect(h.facts[1].figure).toBe(`${fte(w.fte)} FTE`);
      expect(h.ledger.map((r) => r.value)).toEqual([money(w.saved), money(w.cost), money(w.net)]);
    }
  });

  it('calcHero, over the data-mode run', () => {
    const rows = toRows();
    const run = expectedRun({ mode: 'data', rows, rate: a.rate, hoursPerMonth: a.hoursPerMonth });

    const c = calcHero({ run, rate: a.rate });
    expect(c.facts[0].figure).toBe(`${num(run.hours)} hrs`);
    expect(c.facts[1].figure).toBe(`${fte(run.fte)} FTE`);
    expect(c.ledger.map((r) => r.value)).toEqual([money(run.saved), money(run.cost), money(run.net)]);
    expect(c.ledger[0].caption).toBe(`${num(run.hours)} hours at ${money(a.rate)} an hour`);
  });
});

describe('assistant answer (after launch)', () => {
  const home: HomeSnapshot = { mode: 'live', status: {}, fixed: {}, hrShared: false };

  it('LIVE.hrs is the Concierge 30-day engine hours scaled to the days live', () => {
    const conc = workerValue('conc', '30', DEFAULT_ASSUMPTIONS);
    expect(LIVE.hrs).toBe(Math.round((conc.hours * LIVE.days) / 30));
    // Hours do not depend on the rate or the plan cost, so editing assumptions leaves them alone.
    expect(Math.round((workerValue('conc', '30', EDITED).hours * LIVE.days) / 30)).toBe(LIVE.hrs);
  });

  it('the dollars in the answer come from the saved rate and agree with the engine to the rounding of the hours', () => {
    saveAssumptions(EDITED);
    const answer = homeAnswer('how much have we saved?', home);
    expect(answer).toContain(`${LIVE.hrs} hours, about ${money(LIVE.hrs * EDITED.rate)}`);
    // The engine's unrounded figure for the same window is within half an hour of value.
    const exact = (workerValue('conc', '30', EDITED).hours * LIVE.days) / 30 * EDITED.rate;
    expect(Math.abs(exact - LIVE.hrs * EDITED.rate)).toBeLessThanOrEqual(EDITED.rate / 2);
  });
});

describe('the periods are the same everywhere', () => {
  it('every period key has the days the engine and Home use', () => {
    for (const key of PERIOD_KEYS) {
      expect(crewValue(key, DEFAULT_ASSUMPTIONS).days).toBe(PERIODS[key].days);
      expect(resultsView(key).label).toBe(PERIODS[key].label);
    }
  });

  it('Overview strip route ids map to the same workers Home lists', () => {
    for (const id of WORKER_IDS) expect(workerByRoute(routeIdOf(id))?.id).toBe(id);
  });
});

describe('negative control: the comparator can fail', () => {
  it('reports hours and dollars when two screens use different assumptions', () => {
    // "Home" still on the defaults, "Value" already on the edited rate and plan cost.
    const home = resultsView('30', DEFAULT_ASSUMPTIONS);
    const value = crewValue('30', EDITED);
    const found = differences('Home vs Value', figOf(home), figOf(value));
    expect(found.length).toBeGreaterThan(0);
    expect(found.join('\n')).toContain('saved');
  });

  it('reports a worker row that was edited out from under its card', () => {
    const cards = workersView({ ...presetState('live'), period: '90' }, DEFAULT_ASSUMPTIONS);
    const row = workerValue('conc', '90', DEFAULT_ASSUMPTIONS);
    const card = cards.find((c) => c.id === 'conc')!;
    const found = differences('Home card vs Value row', { hours: card.hours + 1, saved: row.saved }, figOf(row));
    expect(found).toEqual([`Home card vs Value row: hours ${card.hours + 1} vs ${row.hours}`]);
  });

  it('reports different periods mixed up, and passes when they match', () => {
    expect(differences('30 vs 7', figOf(crewValue('30', DEFAULT_ASSUMPTIONS)), figOf(crewValue('7', DEFAULT_ASSUMPTIONS))).length).toBe(2);
    expect(differences('same', figOf(crewValue('7', EDITED)), figOf(crewValue('7', EDITED)))).toEqual([]);
  });
});
