import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CATEGORIES, HANDOFFS, TREND, WEEK } from './ask/askData';
import { answer, replyText } from './ask/engine';
import { ACT_NOW, DW_METRICS, HUMAN_METRICS, IMPROVE, IMPROVE_HOURS, METRICS, STATUS, SUMMARY, VIEWER } from './data';
import OverviewLive from './OverviewLive';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const sum = (s: number[]) => s.reduce((a, b) => a + b, 0);
const page = () => text(renderToStaticMarkup(<MemoryRouter><OverviewLive /></MemoryRouter>));

describe('Overview (Live)', () => {
  it('greets Tinoop in the afternoon, in sentence case', () => {
    expect(`${VIEWER.greeting}, ${VIEWER.name}.`).toBe('Good afternoon, Tinoop.');
  });

  it('splits Needs attention into Act now (the SLA risk) and Improve (Automation Architect)', () => {
    expect(ACT_NOW.map((i) => i.id)).toEqual(['sla']);
    expect(ACT_NOW.every((i) => i.ask)).toBe(true);
    expect(IMPROVE.map((i) => i.id)).toEqual(['auto', 'flow']);
    expect(IMPROVE_HOURS).toBe(7);
    expect(METRICS).toHaveLength(4);
  });

  it('splits This week into Digit Workers and Humans, in hours and counts', () => {
    const [dwSolved, dwSla, dwEsat, dwMttr] = DW_METRICS;
    const [huSolved, huSla, huEsat, huMttr] = HUMAN_METRICS;
    expect(DW_METRICS.map((m) => m.label)).toEqual(['Solved by Digits', 'SLA met', 'ESAT', 'MTTR']);
    expect(HUMAN_METRICS.map((m) => m.label)).toEqual(['Solved by Humans', 'SLA met', 'ESAT', 'MTTR']);
    expect(Number(dwSolved!.value) + Number(huSolved!.value)).toBe(SUMMARY.hours);
    expect(Number(dwSla!.value) + Number(huSla!.value)).toBeLessThanOrEqual(WEEK.requests);
    for (const m of [...DW_METRICS, ...HUMAN_METRICS]) expect(m.value, m.label).not.toContain('%');
    expect(Number(dwEsat!.value)).toBeGreaterThan(Number(huEsat!.value));
    expect(Number(dwMttr!.value)).toBeLessThan(Number(huMttr!.value));
  });

  it('marks the cards and sections the element picker can select', () => {
    const html = renderToStaticMarkup(<MemoryRouter><OverviewLive /></MemoryRouter>);
    for (const name of ['Summary', 'Needs attention', 'This week by Digital Workers', 'This week by Humans', 'Digital Workers · SLA met', 'Humans · ESAT']) expect(html, name).toContain(`data-pick="${name}"`);
  });

  it('keeps every figure in agreement: requests, solved, handoffs, hours', () => {
    expect(sum(TREND.volume.slice(-7))).toBe(WEEK.requests);
    expect(sum(CATEGORIES.map((c) => c.value))).toBe(WEEK.requests);
    expect(SUMMARY.solved + SUMMARY.handedOff).toBe(WEEK.requests);
    expect(sum(HANDOFFS.map((h) => h.value))).toBe(SUMMARY.handedOff);
    expect(SUMMARY.soloHours + SUMMARY.assistHours).toBe(SUMMARY.hours);
    expect(sum(TREND.hours.slice(-7))).toBe(SUMMARY.hours);
    expect(Math.round((SUMMARY.solved / WEEK.requests) * 100)).toBe(Math.round(WEEK.solved.now));
    expect(STATUS).toEqual({ pastSla: 10, noOwner: 4 });
  });

  it('draws each sparkline over the two weeks its change compares', () => {
    for (const m of METRICS) expect(m.points, m.id).toHaveLength(14);
    expect(METRICS.map((m) => [m.value, m.delta])).toEqual([['42%', '13.2 pts'], ['91%', '2.1 pts'], ['83%', '1.9 pts'], ['5.2 hrs', '0.3 hrs']]);
  });

  it('answers with the same figures the page shows', () => {
    const solved = replyText(answer('Why did Solved by Digits drop?', {}));
    expect(solved).toContain(`${SUMMARY.solved} of ${WEEK.requests}`);
    expect(replyText(answer('Compare MTTR for Digits and Humans', {}))).toContain('5.2 hrs');
    expect(replyText(answer('Summarise this week', {}))).toContain(`${IMPROVE_HOURS} hrs a week`);
  });

  it('shows the whole page with no NaN and no crew table', () => {
    const out = page();
    for (const phrase of ['Good afternoon, Tinoop.', 'Updated 2:14 PM', `${SUMMARY.hours} hrs`, `${SUMMARY.fte} FTEs`, `${SUMMARY.soloHours} hrs saved autonomously`, `${SUMMARY.assistHours} hrs saved assisting human agents`, 'Needs attention', 'Resolution SLA Compliance reached 90.63%', 'This week by Digit Workers', 'This week by Humans', 'Monitor live', 'Solved by Digits', 'Solved by Humans', 'SLA met', 'ESAT', 'MTTR', 'My dashboard', 'Add widget or chart']) expect(out).toContain(phrase);
    for (const phrase of ['NaN', 'Your crew', 'Sherpa', 'Health', 'need you', 'Ask about this', '456 requests through', '—']) expect(out).not.toContain(phrase);
  });
});
