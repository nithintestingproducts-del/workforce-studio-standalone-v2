import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS as A, COST_UNIT, WORKER_IDS, type CostUnit } from './config';
import { fte, money, num } from './format';
import { expectedRun, toRows } from '../../components/roi-calculator/calc';
import { calcHero, countedUnit, crewHero, pluralUnit, workerHero } from './heroView';
import { PERIOD_KEYS } from './periods';
import { crewValue, spendView, workerSpendRows, workerValue, type SpendRow } from './value';

const crew = (p: '7' | '30' | '90' = '30') => crewValue(p, A);
const hero30 = () => crewHero(crew(), A, spendView('30', A));
const row = (id: string, label: string): SpendRow => ({ id, workerId: 'conc', workerName: 'Concierge', label, amount: 1, sharePct: 1 });

describe('crew cost caption', () => {
  it('reads "Plan fees for 3 workers" with today\'s config', () => {
    expect(hero30().ledger[1].caption).toBe('Plan fees for 3 workers');
  });

  it('is derived from the rows: a second label changes it', () => {
    const rows = [row('a', 'Plan fee'), row('b', 'Plan fee'), row('c', 'Usage')];
    const h = crewHero(crew(), A, { ...spendView('30', A), rows });
    expect(h.ledger[1].caption).toBe('Plan fees for 2 workers, Usage for 1 worker');
  });

  it('is the bare label when there is exactly one row', () => {
    const h = crewHero(crew(), A, { ...spendView('30', A), rows: [row('a', 'Plan fee')] });
    expect(h.ledger[1].caption).toBe('Plan fee');
    const w = workerValue('conc', '30', A);
    expect(workerHero(w, A, workerSpendRows('conc', '30', A)).ledger[1].caption).toBe('Plan fee');
  });
});

describe('FTE fact', () => {
  it('names the period span', () => {
    const spans = ['a week', 'a month', 'three months'];
    PERIOD_KEYS.forEach((p, i) => {
      const f = crewHero(crew(p), A, spendView(p, A)).facts[1];
      expect(f.caption).toBe(`about the same as ${fte(crew(p).fte)} full-time people working for ${spans[i]}`);
    });
  });

  it('appends " FTE" in the builder, not the formatter', () => {
    expect(fte(3.04)).toBe('3.0');
    expect(hero30().facts[1].figure).toBe('3.0 FTE');
  });
});

describe('worker hero', () => {
  it('has two facts (hours, FTE), a three-row ledger and meta, for every worker', () => {
    const spans = ['a week', 'a month', 'three months'];
    for (const id of WORKER_IDS) {
      PERIOD_KEYS.forEach((p, i) => {
        const w = workerValue(id, p, A);
        const h = workerHero(w, A, workerSpendRows(id, p, A));
        expect(h.label).toBe(`What ${w.name} saved`);
        expect(h.facts).toHaveLength(2);
        expect(h.facts[0]).toMatchObject({ figure: `${num(w.hours)} hrs`, caption: 'this worker got back for your team', accent: 'gradient' });
        expect(h.facts[1]).toMatchObject({
          figure: `${fte(w.fte)} FTE`,
          caption: `about the same as ${fte(w.fte)} full-time people working for ${spans[i]}`,
          accent: 'ink',
        });
        expect(h.ledger.map((r) => r.label)).toEqual(["Your team's time saved", 'What it costed', 'Saved']);
        expect(h.ledger[0].caption).toBe(`${num(w.hours)} hours at ${money(A.rate)} an hour`);
        expect(h.ledger.map((r) => r.value)).toEqual([money(w.saved), money(w.cost), money(w.net)]);
        expect(h.ledger[1].value).not.toContain('−');
        expect(h.ledger[2]).toMatchObject({ caption: 'after paying for this worker', rank: 'sum' });
        expect(h.meta).toBeDefined();
        expect(h.meta?.roi).toMatch(/ return on investment$/);
      });
    }
  });

  it('pluralises every unit', () => {
    const plurals: Record<CostUnit, string> = { conversation: 'conversations', ticket: 'tickets', article: 'articles' };
    for (const id of WORKER_IDS) {
      expect(pluralUnit(COST_UNIT[id])).toBe(plurals[COST_UNIT[id]]);
    }
    expect(countedUnit(1, 'conversation')).toBe('conversation');
    expect(countedUnit(1.4, 'ticket')).toBe('ticket');
    expect(countedUnit(0, 'article')).toBe('articles');
  });

  it('workerSpendRows keeps only that worker', () => {
    for (const id of WORKER_IDS) {
      const rows = workerSpendRows(id, '30', A);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((r) => r.workerId === id)).toBe(true);
    }
  });
});

describe('crew numbers at 30 days', () => {
  it('match the agreed figures', () => {
    const h = hero30();
    expect(h.label).toBe('What your crew saved');
    expect(h.facts).toHaveLength(2);
    expect(h.facts[0]).toMatchObject({ figure: '487 hrs', accent: 'gradient', caption: 'your team got back to spend on other work' });
    expect(Math.round(h.facts[0].animateTo ?? 0)).toBe(487);
    expect(h.facts[1].figure).toBe('3.0 FTE');
    expect(h.ledger.map((r) => r.label)).toEqual(["Your team's time saved", 'What the crew costed', 'Saved']);
    expect(h.ledger[0].caption).toBe('487 hours at $46 an hour');
    expect(h.ledger[1].caption).toBe('Plan fees for 3 workers');
    expect(h.ledger[2].caption).toBe('after paying for the crew');
    expect(h.ledger.map((r) => r.value)).toEqual(['$22,402', '$5,100', '$17,302']);
    expect(h.ledger.map((r) => r.rank)).toEqual(['row', 'row', 'sum']);
    expect(h.meta).toEqual({ roi: '339% return on investment', payback: 'Paid for itself in 7 days' });
    expect('foot' in h).toBe(false);
  });
});

describe('calc hero', () => {
  it('shows the calculator run as hours, people and a three-row ledger', () => {
    const run = expectedRun({ mode: 'estimate', rows: toRows(), rate: A.rate, hoursPerMonth: A.hoursPerMonth });
    const h = calcHero({ run, rate: A.rate });
    expect(h.facts).toHaveLength(2);
    expect(h.facts[0].figure).toBe(`${num(run.hours)} hrs`);
    expect(h.facts[1].figure).toBe(`${fte(run.fte)} FTE`);
    expect(h.facts[1].caption).toBe(`about the same as ${fte(run.fte)} full-time people working for a month`);
    expect(h.ledger.map((r) => r.label)).toEqual(["Your team's time saved", 'What the crew costs', 'Saved']);
    expect(h.ledger[0].caption).toBe(`${num(run.hours)} hours at ${money(A.rate)} an hour`);
    expect(h.ledger[1].caption).toBe('A placeholder until your plan is set');
    expect(h.ledger.map((r) => r.value)).toEqual([money(run.saved), money(run.cost), money(run.net)]);
    expect(h.ledger[2]).toMatchObject({ caption: 'after paying for the crew', rank: 'sum' });
    expect(h.meta?.roi).toBe(`${num(run.roiPct)}% return on investment`);
    expect(h.meta?.payback).toMatch(/^(Paid for itself in \d+ days?|Not paid back yet)$/);
  });
});
