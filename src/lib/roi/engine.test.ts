import { describe, expect, it } from 'vitest';
import { roi, type RoiInput } from './engine';

const base: Omit<RoiInput, 'hours' | 'cost'> = { rate: 46, hoursPerMonth: 160, days: 30, humanMin: 12 };

describe('roi engine', () => {
  it('crew, 30 days: 487 hrs, 3.0 people, $22,402, $5,100, $17,302, 339%, 7 days', () => {
    const r = roi({ ...base, hours: 487, cost: 5100 });
    expect(r.hours).toBe(487);
    expect(r.fte.toFixed(1)).toBe('3.0');
    expect(r.saved).toBe(22402);
    expect(r.cost).toBe(5100);
    expect(r.net).toBe(17302);
    expect(Math.round(r.roiPct)).toBe(339);
    expect(Math.max(1, Math.ceil(r.paybackDays))).toBe(7);
  });

  it.each([
    ['Concierge', 219, 2400, 10074, 7674, 320],
    ['Ticket Resolver', 204, 1800, 9384, 7584, 421],
    ['Knowledge Curator', 64, 900, 2944, 2044, 227],
  ])('%s, 30 days', (_name, hours, cost, saved, net, roiPct) => {
    const r = roi({ ...base, hours, cost });
    expect(r.saved).toBe(saved);
    expect(r.net).toBe(net);
    expect(Math.round(r.roiPct)).toBe(roiPct);
  });

  it('the three worker rows add up to the crew', () => {
    const rows = [roi({ ...base, hours: 219, cost: 2400 }), roi({ ...base, hours: 204, cost: 1800 }), roi({ ...base, hours: 64, cost: 900 })];
    const crew = roi({ ...base, hours: 487, cost: 5100 });
    expect(rows.reduce((s, r) => s + r.saved, 0)).toBe(crew.saved);
    expect(rows.reduce((s, r) => s + r.net, 0)).toBe(crew.net);
  });

  it('handled x minutes path: 358 handled at 20 min is the same hours as passing hours', () => {
    const viaHandled = roi({ ...base, handled: 358, minutes: 20, cost: 0 });
    expect(viaHandled.hours).toBeCloseTo((358 * 20) / 60, 10);
    expect(roi({ ...base, hours: viaHandled.hours, cost: 0 }).saved).toBeCloseTo(viaHandled.saved, 10);
  });

  it('before launch: 122 hrs, 0.8 people, $67,151 a year', () => {
    const hours = (323 * 8 + 35 * 10 + 128 * 20 + 90 * 12 + 29 * 25) / 60;
    const r = roi({ ...base, hours, cost: 0 });
    expect(Math.round(r.hours)).toBe(122);
    expect(r.fte.toFixed(1)).toBe('0.8');
    expect(Math.round(r.saved * 12)).toBe(67151);
  });

  it('zero cost: ROI is 0 and payback is 0', () => {
    const r = roi({ ...base, hours: 100, cost: 0 });
    expect(r.roiPct).toBe(0);
    expect(r.paybackDays).toBe(0);
  });

  it('zero hours: nothing saved, net is minus the cost, payback is 0', () => {
    const r = roi({ ...base, hours: 0, cost: 900 });
    expect(r.saved).toBe(0);
    expect(r.net).toBe(-900);
    expect(r.paybackDays).toBe(0);
    expect(r.roiPct).toBe(-100);
  });

  it('7 and 90 days scale FTE by days / 30', () => {
    expect(roi({ ...base, hours: 113.6667, cost: 1190, days: 7 }).fte).toBeCloseTo(3.04, 1);
    expect(roi({ ...base, hours: 1461, cost: 15300, days: 90 }).fte).toBeCloseTo(3.04, 1);
  });

  it('cost of a person per request is minutes x rate / 60', () => {
    expect(roi({ ...base, hours: 1, cost: 1 }).humanCostPerRequest).toBeCloseTo(9.2, 10);
  });

  it('does not divide by zero days', () => {
    const r = roi({ ...base, hours: 10, cost: 5, days: 0 });
    expect(r.fte).toBe(0);
    expect(Number.isFinite(r.paybackDays)).toBe(true);
  });
});
