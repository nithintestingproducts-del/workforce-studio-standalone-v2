import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS, type Assumptions } from './config';
import { crewValue } from './value';
import { diffAssumptions, getAssumptions, getLog, resetStore, saveAssumptions, subscribe, useAssumptions } from './store';
import { SEED_LOG } from './mock';

const A = DEFAULT_ASSUMPTIONS;
const at = new Date('2026-10-08T10:00:00.000Z');

describe('diffAssumptions', () => {
  it('has no entries when nothing changed', () => {
    expect(diffAssumptions(A, { ...A, costs: { ...A.costs } }, 'Me', at)).toEqual([]);
  });

  it('logs the hourly rate with old and new values: "(was $46)"', () => {
    const [e, ...rest] = diffAssumptions(A, { ...A, rate: 50 }, 'Me', at);
    expect(rest).toEqual([]);
    expect(e).toMatchObject({ field: 'rate', from: 46, to: 50, who: 'Me', at: at.toISOString(), text: 'Set hourly cost to $50 (was $46)' });
  });

  it('logs one entry per changed field, in a fixed order', () => {
    const next: Assumptions = { rate: 50, hoursPerMonth: 173, costs: { conc: 2500, tr: 1800, kc: 1000 } };
    const entries = diffAssumptions(A, next, 'Me', at);
    expect(entries.map((e) => e.field)).toEqual(['rate', 'hoursPerMonth', 'cost.conc', 'cost.kc']);
    expect(entries.map((e) => [e.from, e.to])).toEqual([[46, 50], [160, 173], [2400, 2500], [900, 1000]]);
    expect(entries[2]!.text).toBe('Set Employee Concierge monthly cost to $2,500 (was $2,400)');
    expect(new Set(entries.map((e) => e.id)).size).toBe(4);
  });
});

describe('store', () => {
  beforeEach(() => resetStore());

  it('starts with the default assumptions and the seed log', () => {
    expect(getAssumptions()).toEqual(A);
    expect(getLog()).toEqual(SEED_LOG);
  });

  it('save updates the assumptions, prepends the entries, and notifies subscribers', () => {
    let calls = 0;
    const off = subscribe(() => calls++);
    const entries = saveAssumptions({ ...A, rate: 50 }, 'Me', at);
    expect(entries).toHaveLength(1);
    expect(getAssumptions().rate).toBe(50);
    expect(getLog()[0]).toBe(entries[0]);
    expect(getLog()).toHaveLength(SEED_LOG.length + 1);
    expect(calls).toBe(1);
    off();
    saveAssumptions({ ...A, rate: 55 }, 'Me', at);
    expect(calls).toBe(1);
  });

  it('saving nothing new does not notify or change the snapshot', () => {
    let calls = 0;
    subscribe(() => calls++);
    const before = getAssumptions();
    expect(saveAssumptions({ ...A, costs: { ...A.costs } })).toEqual([]);
    expect(calls).toBe(0);
    expect(getAssumptions()).toBe(before);
  });

  it('ignores invalid values and keeps the previous ones', () => {
    saveAssumptions({ rate: Number.NaN, hoursPerMonth: 0, costs: { conc: -5, tr: 1800, kc: 900 } }, 'Me', at);
    expect(getAssumptions()).toEqual(A);
    expect(getLog()).toHaveLength(SEED_LOG.length);
  });

  it('every view recalculates from the saved rate', () => {
    saveAssumptions({ ...A, rate: 50 }, 'Me', at);
    expect(crewValue('30', getAssumptions()).saved).toBeCloseTo(487 * 50, 6);
  });

  it('the hook reads the current assumptions', () => {
    saveAssumptions({ ...A, rate: 50 }, 'Me', at);
    const Probe = () => createElement('span', null, `rate:${useAssumptions().rate}`);
    expect(renderToString(createElement(Probe))).toContain('rate:50');
  });
});
