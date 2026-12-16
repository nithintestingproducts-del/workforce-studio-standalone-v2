import { describe, expect, it } from 'vitest';
import { DAILY_UNITS, DAYS, DIGIT_USAGE, PLAN, USED, usageBand, weekly } from './data';
import { identityStore, modeSummary } from './identity';

describe('usage', () => {
  it('adds up: daily units, the meter and the Digit table agree', () => {
    expect(DAILY_UNITS).toHaveLength(DAYS.length);
    expect(USED).toBe(1550);
    expect(DIGIT_USAGE.reduce((a, d) => a + d.units, 0)).toBe(USED);
    expect(Math.round((USED / PLAN.included) * 100)).toBe(62);
    for (const d of DIGIT_USAGE) expect(d.jobs.reduce((a, j) => a + j.units, 0)).toBe(d.units);
  });
  it('bands usage as on track, running high, or at the limit', () => {
    expect([usageBand(62), usageBand(82), usageBand(100), usageBand(113)]).toEqual(['ok', 'high', 'limit', 'limit']);
    expect(weekly(DAILY_UNITS).reduce((a, w) => a + w.value, 0)).toBe(USED);
  });
});

describe('identities', () => {
  it('summarises mixed execution modes, and resets job overrides when asked', () => {
    const tr = identityStore.get().find((i) => i.id === 'tr')!;
    expect(modeSummary(tr)).toBe('Mixed (3)');
    expect(tr.jobs.some((j) => j.overridden)).toBe(true);
    identityStore.update('tr', { role: 'Agent', scope: 'global', groups: [] }, true);
    const after = identityStore.get().find((i) => i.id === 'tr')!;
    expect(after.scope).toBe('global');
    expect(after.jobs.some((j) => j.overridden || j.role || j.scope)).toBe(false);
  });
});
