import { describe, expect, it } from 'vitest';
import { overview9 } from './data9';

const of = (worker: Parameters<typeof overview9>[0]['worker']) => overview9({ worker, period: '7', scn: 'live', statusOf: () => 'new' });

describe('role profiles: each digit shows its own data points', () => {
  it('the strip holds the points of its role', () => {
    expect(of('tr').kpis.map((k) => k.label)).toEqual(['Incidents', 'Average resolution time (MTTR)', 'First response time (MTTA)', 'SLA breached']);
    expect(of('sh').kpis.map((k) => k.label)).toEqual(['Service requests', 'Average resolution time (MTTR)', 'First response time (MTTA)', 'SLA breached']);
    expect(of('hh').kpis.map((k) => k.label)).toEqual(['Service requests', 'Average resolution time (MTTR)', 'First response time (MTTA)', 'SLA breached']);
    expect(of('kc').kpis.map((k) => k.label)).toEqual(['Articles drafted', 'Articles published', 'Articles used in tickets', 'Article statistics']);
    expect(of('mc').kpis.map((k) => k.label)).toEqual(['Work handled', 'Acceptance rate']);
  });

  it('average resolution time covers every ticket the digit worked on: the weighted average of resolved and assisted', () => {
    expect(of('wc').kpis.map((k) => k.label)).toEqual(['Conversations by flow', 'Conversations by channel']);
    for (const w of ['tr', 'sh'] as const) {
      const k = of(w).kpis.find((x) => x.label === 'Average resolution time (MTTR)')!;
      expect(k.value).toMatch(/^\d+(\.\d)? (min|hrs)$/);
      expect(k.split!.pct).toBeGreaterThan(0);
      expect(k.split!.pct).toBeLessThan(100);
      expect(k.split!.first).toBe('Resolved by the digit');
      expect(k.drill?.worker).toBeTruthy();
    }
  });

  it('the Handlers carry the topic tiles, sized by the hours they gave back, each with the items behind it', () => {
    for (const w of ['sh', 'hh'] as const) {
      const d = of(w);
      expect(d.topics!.items.length).toBeGreaterThan(3);
      expect(d.topics!.unit).toBe('hrs');
    }
  });

  it('Architect and Insights Finder show only what Improve holds, and no topics', () => {
    for (const w of ['aa', 'if'] as const) { expect(of(w).kpis[0]!.label).toBe(w === 'aa' ? 'Capacity still open' : 'Still possible'); expect(of(w).topics).toBeUndefined(); }
  });

  it('Automation Architect counts its recommendations in agent hours a week, not FTE', () => {
    expect(of('aa').recoHours).toBe(true);
    expect(of('aa').kpis[0]!.value).toMatch(/^\+\d+ hrs$/);
    expect(of('if').recoHours).toBeFalsy();
  });
});
