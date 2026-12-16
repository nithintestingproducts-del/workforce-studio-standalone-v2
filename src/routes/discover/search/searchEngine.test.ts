import { describe, expect, it } from 'vitest';
import { chatAnswer, parse, search, windowReply } from './searchEngine';

describe('AI Assistant search', () => {
  it('computes the month overview from the tickets', () => {
    const r = search('How are tickets performing this month?');
    expect(r.tickets).toHaveLength(336);
    expect(r.ticketsTitle).toBe('Raised in this window');
    expect(r.workflows).toHaveLength(0);
    expect(r.agents).toHaveLength(0);
    const o = r.overview!;
    expect(o.stats.change).toBe(282);
    expect(o.stats.open).toHaveLength(93);
    expect(o.stats.health).toBe(41);
    expect(o.stats.band).toBe('critical');
    expect(o.stats.oldestOpenDays).toBe(28);
    expect(o.md).toContain('Billing & Payments is absorbing 21% of it, up 367% on last period');
    expect(o.basis).toBe('Based on 8 Oct 2026 – 6 Nov 2026 · vs the 30 days before · 336 tickets');
    expect(o.md).not.toContain('—');
  });

  it('reads topics, agents and periods', () => {
    const p = parse('Open billing tickets this week for Omar');
    expect(p.topics).toEqual(['Billing & Payments']);
    expect(p.agents).toEqual(['Omar Diallo']);
    expect(p.status).toBe('open');
    expect(p.period).toBe(7);
    expect(p.words).toEqual([]);
  });

  it('finds workflows for a topic and nothing for nonsense', () => {
    expect(search('password reset').workflows.map((w) => w.name)).toContain('Password reset');
    const none = search('zzqx');
    expect(none.tickets).toHaveLength(0);
    expect(none.overview).toBeNull();
  });

  it('keeps the scope for a vague follow-up in the chat', () => {
    const first = windowReply('How are billing tickets performing this month?', {})!;
    expect(first.intent).toBe('window-overview');
    const next = chatAnswer('Why?', { last: { intent: 'window-overview', page: 1 }, scope: first.scope });
    expect(next.intent).toBe('window-health');
    expect(next.basis).toContain('Health score');
  });

  it('leaves SLA questions to the Overview engine', () => {
    expect(windowReply('How is SLA trending?', {})).toBeNull();
    expect(chatAnswer('Show tickets past SLA', {}).intent).toBe('tickets-breached');
  });
});
