import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS, type Assumptions } from './config';
import { fleetNet, heroNetLabel, legacyIdFor, netFor, performanceFor, rosterFleetLine } from './legacy';
import { crewValue, workerValue } from './value';

const A = DEFAULT_ASSUMPTIONS;
const EDITED: Assumptions = { rate: 60, hoursPerMonth: 150, costs: { conc: 3000, tr: 2000, kc: 1000 } };

describe('performanceFor', () => {
  it('Ticket Resolver at defaults: 204 hrs, $9,384 saved, $1,800 cost, $7,584 net', () => {
    const p = performanceFor(A, 'tr');
    expect(p.heroHours).toBe(204);
    expect(p.hoursLabel).toBe('204 hrs');
    expect(p.fteLabel).toBe('≈1.3 FTE');
    expect(p.money).toEqual({ hourly: 46, gross: 9384, net: 7584, runCost: 1800 });
    expect(p.grossLabel).toBe('$9,384');
    expect(p.netLabel).toBe('$7,584/mo');
  });

  it('Concierge at defaults: 219 hrs, $10,074 saved, $7,674 net', () => {
    const p = performanceFor(A, 'conc');
    expect(p.heroHours).toBe(219);
    expect(p.fteLabel).toBe('≈1.4 FTE');
    expect(p.money).toEqual({ hourly: 46, gross: 10074, net: 7674, runCost: 2400 });
  });

  it('follows edited assumptions and matches the engine', () => {
    const p = performanceFor(EDITED, 'tr');
    const w = workerValue('tr', '30', EDITED);
    expect(p.money.hourly).toBe(60);
    expect(p.money.gross).toBe(Math.round(w.saved));
    expect(p.money.net).toBe(Math.round(w.net));
    expect(p.money.runCost).toBe(2000);
  });
});

describe('heroNetLabel, netFor, fleetNet', () => {
  it('formats the monthly net', () => {
    expect(heroNetLabel(A, 'tr')).toBe('$7,584 a month, net');
    expect(heroNetLabel(A, 'conc')).toBe('$7,674 a month, net');
  });

  it('worker nets add up to the crew net', () => {
    expect(netFor(A, 'kc')).toBe(2044);
    expect(fleetNet(A)).toBe(17302);
    expect(netFor(A, 'conc') + netFor(A, 'tr') + netFor(A, 'kc')).toBe(fleetNet(A));
  });
});

describe('rosterFleetLine', () => {
  it('covers the whole crew: 487 hrs, $17,302 net', () => {
    expect(rosterFleetLine(A)).toBe('Working fleet freed 487 hrs this month, about $17,302/mo net after run cost.');
  });

  it('agrees with the crew value under edited assumptions', () => {
    const c = crewValue('30', EDITED);
    expect(rosterFleetLine(EDITED)).toContain(`${Math.round(c.hours)} hrs`);
    expect(rosterFleetLine(EDITED)).toContain(`$${Math.round(c.net).toLocaleString('en-US')}/mo`);
  });
});

describe('legacyIdFor', () => {
  it('maps route ids to the two legacy workers', () => {
    expect(legacyIdFor('resolver')).toBe('tr');
    expect(legacyIdFor('concierge')).toBe('conc');
    expect(legacyIdFor('curator')).toBeNull();
    expect(legacyIdFor('nope')).toBeNull();
  });
});
