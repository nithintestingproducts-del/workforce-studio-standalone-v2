import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS, type Assumptions } from './config';
import { money, money2, paybackLabel } from './format';
import {
  budgetView, chartSeries, crewValue, forecastView, itemView, itemsView, sourcesView, spendView, unitCosts, workerValue,
} from './value';

const A = DEFAULT_ASSUMPTIONS;

describe('crewValue', () => {
  it('30 days: 487 hrs, 3.0 people, $22,402, $5,100, $17,302, 339%, 7 days', () => {
    const c = crewValue('30', A);
    expect(Math.round(c.hours)).toBe(487);
    expect(c.fte.toFixed(1)).toBe('3.0');
    expect(Math.round(c.saved)).toBe(22402);
    expect(c.cost).toBe(5100);
    expect(Math.round(c.net)).toBe(17302);
    expect(Math.round(c.roiPct)).toBe(339);
    expect(paybackLabel(c, c.days)).toBe('Paid for itself in 7 days');
  });

  it('7 days: 114 hrs, $1,190 spend, paid back in 2 days', () => {
    const c = crewValue('7', A);
    expect(Math.round(c.hours)).toBe(114);
    expect(Math.round(c.cost)).toBe(1190);
    expect(paybackLabel(c, c.days)).toBe('Paid for itself in 2 days');
  });

  it('90 days: 1,461 hrs, $15,300 spend, paid back in 21 days', () => {
    const c = crewValue('90', A);
    expect(Math.round(c.hours)).toBe(1461);
    expect(Math.round(c.cost)).toBe(15300);
    expect(paybackLabel(c, c.days)).toBe('Paid for itself in 21 days');
  });

  it('crew requests handled are conversations plus tickets (not articles): 2,660', () => {
    expect(Math.round(crewValue('30', A).requestsHandled)).toBe(2660);
  });
});

describe('workerValue', () => {
  it.each([
    ['conc', 219, 10074, 2400, 7674, 320],
    ['tr', 204, 9384, 1800, 7584, 421],
    ['kc', 64, 2944, 900, 2044, 227],
  ] as const)('%s at 30 days', (id, hours, saved, cost, net, roiPct) => {
    const w = workerValue(id, '30', A);
    expect(Math.round(w.hours)).toBe(hours);
    expect(Math.round(w.saved)).toBe(saved);
    expect(w.cost).toBe(cost);
    expect(Math.round(w.net)).toBe(net);
    expect(Math.round(w.roiPct)).toBe(roiPct);
  });

  it('the rows sum to the crew, for every period', () => {
    for (const p of ['7', '30', '90'] as const) {
      const c = crewValue(p, A);
      expect(c.workers.reduce((s, w) => s + w.hours, 0)).toBeCloseTo(c.hours, 8);
      expect(c.workers.reduce((s, w) => s + w.saved, 0)).toBeCloseTo(c.saved, 6);
      expect(c.workers.reduce((s, w) => s + w.cost, 0)).toBeCloseTo(c.cost, 6);
    }
  });

  it('recalculates when the rate and a plan cost are edited', () => {
    const edited: Assumptions = { ...A, rate: 50, costs: { ...A.costs, tr: 2000 } };
    const w = workerValue('tr', '30', edited);
    expect(w.saved).toBeCloseTo(204 * 50, 6);
    expect(w.cost).toBe(2000);
  });
});

describe('unit costs', () => {
  it('per item, per team request and per crew request', () => {
    const u = unitCosts('30', A);
    expect(money2(u.byWorker.conc.perItem)).toBe('$1.69');
    expect(money2(u.byWorker.tr.perItem)).toBe('$1.45');
    expect(money2(u.byWorker.kc.perItem)).toBe('$23.68');
    expect(u.byWorker.conc.unit).toBe('conversation');
    expect(u.byWorker.tr.unit).toBe('ticket');
    expect(u.byWorker.kc.unit).toBe('article');
    expect(money2(u.team)).toBe('$9.20');
    expect(money2(u.crew)).toBe('$1.92');
  });
  it('do not change with the period', () => {
    expect(unitCosts('7', A).byWorker.conc.perItem).toBeCloseTo(unitCosts('90', A).byWorker.conc.perItem, 10);
  });
});

describe('forecast', () => {
  it('30 days: expected 420 vs 487, pill +16% vs forecast', () => {
    const f = forecastView('30', A)!;
    expect(f.expectedHours).toBe(420);
    expect(Math.round(f.actualHours)).toBe(487);
    expect(f.expectedShare).toBe(61);
    expect(f.actualShare).toBe(72);
    expect(f.pill).toBe('+16% vs forecast');
    expect(f.tone).toBe('ok');
  });
  it('scales the forecast with the period, so the difference stays the same', () => {
    expect(forecastView('7', A)!.pill).toBe('+16% vs forecast');
    expect(forecastView('90', A)!.expectedHours).toBeCloseTo(1260, 6);
  });
  it('is hidden (null) when there is no forecast', () => {
    expect(forecastView('30', A, null)).toBeNull();
  });
  it('shows a minus and a warn tone when below the forecast', () => {
    const f = forecastView('30', A, { hours30: 600, share: 70 })!;
    expect(f.pill).toBe('−19% vs forecast');
    expect(f.tone).toBe('warn');
  });
});

describe('budget', () => {
  it('30 days: $5,100 of $6,000 is 85%, which warns', () => {
    const b = budgetView('30', A);
    expect(b.budget).toBe(6000);
    expect(Math.round(b.ratio * 100)).toBe(85);
    expect(b.level).toBe('warn');
  });
  it('scales the budget with the period', () => {
    expect(budgetView('7', A).budget).toBeCloseTo(1400, 6);
    expect(budgetView('7', A).level).toBe('warn');
  });
  it('is ok under 80% and over past 100%', () => {
    expect(budgetView('30', { ...A, costs: { conc: 1000, tr: 1000, kc: 1000 } }).level).toBe('ok');
    const over = budgetView('30', { ...A, costs: { conc: 4000, tr: 2000, kc: 900 } });
    expect(over.level).toBe('over');
    expect(over.fillPct).toBe(100);
  });
});

describe('chartSeries', () => {
  it('break-even day is the same day as the strip', () => {
    for (const p of ['7', '30', '90'] as const) {
      const c = crewValue(p, A);
      const s = chartSeries(p, A);
      expect(s.breakEvenDay).toBe(Number(/\d+/.exec(paybackLabel(c, c.days))![0]));
    }
  });
  it('has a point per day, rising linearly to the total saved, against a flat cost', () => {
    const s = chartSeries('30', A);
    expect(s.points).toHaveLength(31);
    expect(s.points[0]).toEqual({ day: 0, value: 0 });
    expect(s.points[30]!.value).toBeCloseTo(crewValue('30', A).saved, 6);
    expect(s.cost).toBe(5100);
    expect(s.alt).toBe('Value reaches the crew cost on day 7 of 30. Saved $22,402 against spend $5,100.');
  });
  it('has no break-even when the crew did not pay for itself', () => {
    const s = chartSeries('30', { ...A, rate: 1 });
    expect(s.breakEvenDay).toBeNull();
    expect(s.alt).toContain('has not paid for itself');
  });
});

describe('itemsView and itemView', () => {
  it('Concierge kinds of work add up to 219 hrs', () => {
    const rows = itemsView('conc', '30', A);
    expect(rows.map((r) => r.id)).toEqual(['how', 'pw', 'hr', 'brief']);
    expect(rows.reduce((s, r) => s + r.hours, 0)).toBeCloseTo(219, 8);
    expect(rows[0]).toMatchObject({ name: 'How-to questions', count: 480, minutes: 12, unit: 'handled' });
    expect(rows[0]!.hours).toBe(96);
    expect(rows[0]!.saved).toBe(96 * 46);
  });
  it('scales counts by days / 30', () => {
    expect(itemsView('conc', '90', A)[0]!.count).toBe(1440);
    expect(itemsView('conc', '7', A)[0]!.count).toBeCloseTo(112, 8);
  });
  it('item detail has five examples that value each at minutes x rate / 60', () => {
    const d = itemView('tr', 'sort', '30', A)!;
    expect(d.item.name).toBe('Sort and route');
    expect(d.examples).toHaveLength(5);
    expect(d.examples[0]).toMatchObject({ id: '#4702', title: 'VPN drops after sleep', chain: 'Ticket Resolver', minutes: 4 });
    expect(d.examples[1]!.chain).toBe('Concierge → Ticket Resolver');
    expect(money2(d.examples[0]!.saved)).toBe('$3.07');
    expect(d.worker.id).toBe('tr');
  });
  it('Curator examples are knowledge-base records and Concierge briefs hand off', () => {
    expect(itemView('kc', 'reo', '30', A)!.examples[0]!.id).toBe('KB202');
    expect(itemView('conc', 'brief', '30', A)!.examples[0]!.chain).toBe('Concierge → Software Handler');
  });
  it('returns null for an unknown kind of work', () => {
    expect(itemView('conc', 'nope', '30', A)).toBeNull();
  });
});

describe('sourcesView', () => {
  it('is the top 8, biggest first, with bar widths against the biggest', () => {
    const rows = sourcesView('30', A);
    expect(rows).toHaveLength(8);
    expect(rows.map((r) => r.id)).toEqual(['how', 'sort', 'cause', 'pw', 'brief', 'hr', 'out', 'draft']);
    expect(rows[0]!.widthPct).toBe(100);
    expect(rows[0]!.workerName).toBe('Employee Concierge');
    expect(rows[1]!.widthPct).toBeCloseTo((83 / 96) * 100, 6);
  });
});

describe('spendView', () => {
  it('has one plan-fee row per worker, totalling $5,100, with a stacked bar', () => {
    const s = spendView('30', A);
    expect(s.total).toBe(5100);
    expect(s.rows.map((r) => [r.workerName, r.label, r.amount])).toEqual([
      ['Employee Concierge', 'Plan fee', 2400], ['Ticket Resolver', 'Plan fee', 1800], ['Knowledge Curator', 'Plan fee', 900],
    ]);
    expect(s.stack.reduce((x, y) => x + y.widthPct, 0)).toBeCloseTo(100, 8);
    expect(money(s.rows[0]!.amount)).toBe('$2,400');
    expect(money2(s.teamPerRequest)).toBe('$9.20');
    expect(money2(s.crewPerRequest)).toBe('$1.92');
  });
  it('scales with the period', () => {
    expect(spendView('7', A).total).toBeCloseTo(1190, 6);
  });
});
