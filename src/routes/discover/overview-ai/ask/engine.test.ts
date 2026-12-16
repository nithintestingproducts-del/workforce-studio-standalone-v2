import { describe, expect, it } from 'vitest';
import { answer, classify, replyText, STARTERS } from './engine';
import { URGENT, URGENT_TOTAL } from './askData';
import type { Block, Context, Reply } from './types';

const ask: Context = {};
const kinds = (r: Reply) => r.blocks.map((b) => b.kind);
const charts = (r: Reply) => r.blocks.filter((b): b is Extract<Block, { kind: 'chart' }> => b.kind === 'chart');

describe('Ask engine', () => {
  it('answers a list of records with a table, led by the count', () => {
    const r = answer('Show me open urgent priority tickets', ask);
    expect(r.intent).toBe('tickets');
    expect(kinds(r)).toEqual(['text', 'tickets', 'text', 'callout']);
    expect((r.blocks[0] as { md: string }).md).toContain('398');
    expect(URGENT).toHaveLength(URGENT_TOTAL);
  });

  it('answers each metric with a chart and prose', () => {
    for (const [q, intent] of [['How is SLA trending this week?', 'sla'], ['Why did Solved by Digits drop?', 'solved'], ['How is CSAT trending?', 'csat'], ['Compare MTTR for Digits and Humans', 'mttr'], ['How many tickets came in per day?', 'volume'], ['What are the top categories?', 'categories']] as const) {
      const r = answer(q, ask);
      expect(r.intent, q).toBe(intent);
      expect(charts(r).length, q).toBeGreaterThan(0);
      expect(r.blocks[0]!.kind, q).toBe('text');
    }
  });

  it('follows up on the last answer: next page, as a chart, as a table', () => {
    const ctx: Context = { last: { intent: 'tickets', page: 1 } };
    expect(classify('next', ctx)).toMatchObject({ intent: 'tickets', page: 2 });
    expect(answer('next', ctx).blocks[0]).toMatchObject({ kind: 'text', md: expect.stringContaining('11 to 20') });
    expect(answer('show it as a chart', ctx).intent).toBe('tickets-by-group');
    const sla = answer('as a table', { last: { intent: 'sla', page: 1 } });
    expect(charts(sla).every((c) => c.view === 'table')).toBe(true);
  });

  it('reads the form from the question itself: chart, list or neither', () => {
    expect(answer('Chart the open urgent tickets', ask).intent).toBe('tickets-by-group');
    expect(charts(answer('Summarise this week as a chart', ask))).toHaveLength(1);
    expect(charts(answer('Summarise this week', ask))).toHaveLength(0);
    expect(kinds(answer('List the tickets past SLA', ask))).toContain('tickets');
    expect(charts(answer('Show tickets past SLA as a chart', ask))).toHaveLength(1);
    expect(charts(answer('Show SLA as a table', ask)).every((c) => c.view === 'table')).toBe(true);
  });

  it('asks back when it cannot tell what the question needs', () => {
    const r = answer('what is the weather', ask);
    expect(r.intent).toBe('fallback');
    expect(r.followups).toEqual(STARTERS);
  });

  it('keeps numbers consistent with the Overview and has no em-dashes', () => {
    const all = [...STARTERS, 'Summarise this week', 'Show tickets past SLA', 'Which tickets have no owner?', 'hi'].map((q) => answer(q, ask));
    const txt = all.map(replyText).join('\n') + all.map((r) => r.steps.join(' ') + r.basis + r.followups.join(' ')).join(' ');
    expect(txt).not.toContain('—');
    expect(replyText(answer('How is SLA trending?', ask))).toContain('91%');
    expect(answer('Which tickets have no owner?', ask).blocks.find((b) => b.kind === 'tickets')).toMatchObject({ total: 4 });
  });
});
