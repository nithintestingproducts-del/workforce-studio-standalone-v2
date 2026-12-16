import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { allIds, CAPS, kindOf, skillOf, WORKERS } from './catalog';
import { attention, issueOf, metricsOf } from './derive';
import { JobsPage } from './JobsPage';
import { getJobsState, resetJobsState, setJobsState } from './store';
import { SkillActivity, SkillOverview, SkillPerformance } from './SkillTabs';

beforeEach(() => resetJobsState());
const noop = () => undefined;

describe('catalog', () => {
  it('Ticket Resolver has five jobs and Concierge six, the last not on the plan', () => {
    expect(WORKERS.tr.jobs).toHaveLength(5);
    expect(WORKERS.cc.jobs).toHaveLength(6);
    expect(WORKERS.cc.jobs[5]!.planNote).toBe('Enterprise plan');
    expect(WORKERS.cc.jobs[5]!.skills.every((skill) => skill.locked)).toBe(true);
  });
  it('every tool skill names a tool its kind of tool allows', () => {
    for (const worker of ['tr', 'cc'] as const) {
      for (const id of allIds(worker)) {
        const skill = skillOf(id);
        if (skill.cap) expect(CAPS[skill.cap].tools).toContain(skill.tool);
        else expect(skill.tool).toBeUndefined();
      }
    }
  });
  it('acting skills are the ones that change something', () => {
    expect(kindOf(skillOf('tr:3:1'))).toBe('act');
    expect(kindOf(skillOf('tr:0:0'))).toBe('read');
    expect(kindOf(skillOf('tr:0:2'))).toBe('decide');
  });
});

describe('derive', () => {
  it('a skill waits when its tool is not connected, and recovers once it is', () => {
    const s = getJobsState();
    expect(issueOf(s, 'tr:1:3')?.text).toBe('Workday not connected');
    expect(metricsOf(s, 'tr:1:3').runs).toBe(0);
    setJobsState({ ...s, conn: { ...s.conn, workday: true } });
    expect(issueOf(getJobsState(), 'tr:1:3')).toBeNull();
    expect(metricsOf(getJobsState(), 'tr:1:3').runs).toBeGreaterThan(0);
  });
  it('a tool connects once for both workers', () => {
    const s = getJobsState();
    expect(issueOf(s, 'cc:3:0')?.text).toBe('Workday not connected');
    setJobsState({ ...s, conn: { ...s.conn, workday: true } });
    expect(issueOf(getJobsState(), 'cc:3:0')).toBeNull();
    expect(issueOf(getJobsState(), 'tr:1:3')).toBeNull();
  });
  it('lists one thing per missing tool, plus the failing skill', () => {
    const items = attention(getJobsState(), 'tr');
    expect(items.some((item) => item.title === 'Connect Workday')).toBe(true);
    expect(items.some((item) => item.title === 'Reset a password is failing')).toBe(true);
  });
  it('example numbers are the same every time', () => {
    expect(metricsOf(getJobsState(), 'tr:0:0')).toEqual(metricsOf(getJobsState(), 'tr:0:0'));
  });
});

describe('JobsPage', () => {
  it('Ticket Resolver: five groups, the first open, a banner and the tools row', () => {
    const html = renderToStaticMarkup(<JobsPage worker="tr" />);
    expect(html).toContain('<h2>Jobs</h2>');
    expect((html.match(/class="kj-gh"/g) ?? []).length).toBe(5);
    expect((html.match(/aria-expanded="true"/g) ?? []).length).toBe(1);
    expect(html).toContain('things need you');
    expect(html).toContain('Connectors ·');
    expect(html).toContain('Expand all');
    expect(html).toContain('Example data');
  });
  it('Concierge: six groups, and the plan note on the last', () => {
    const html = renderToStaticMarkup(<JobsPage worker="cc" />);
    expect((html.match(/class="kj-gh"/g) ?? []).length).toBe(6);
    expect(html).toContain('Enterprise plan');
    expect(html).toContain('Understand what people need');
    expect(html).toContain('Work out the need');
  });
  it('built-in skills sit behind a fold', () => {
    const html = renderToStaticMarkup(<JobsPage worker="tr" />);
    expect(html).toContain('1 built-in skill');
    expect(html).toContain('nothing to set up');
  });
  it('says "All N skills are ready" once nothing needs you', () => {
    const s = getJobsState();
    const { 'tr:3:1': _gone, ...fail } = s.fail;
    setJobsState({ ...s, fail, conn: Object.fromEntries(Object.keys(s.conn).map((k) => [k, true])) as typeof s.conn });
    expect(renderToStaticMarkup(<JobsPage worker="tr" />)).toContain('All 18 skills are ready');
  });
});

describe('skill panel tabs', () => {
  const s = () => getJobsState();
  it('Overview of an acting skill has the mode choice and, for Do it, a daily limit slider', () => {
    const cfg = { ...s().cfg['tr:3:1']!, mode: 'do' as const, limit: true, n: 5 };
    const html = renderToStaticMarkup(<SkillOverview id="tr:3:1" state={s()} draft={cfg} onDraft={noop} commit={noop} onTool={noop} />);
    expect(html).toContain('Ask me first');
    expect(html).toContain('type="range"');
    expect(html).toContain('5 a day');
    expect(html).toContain('Fix Microsoft Entra ID access');
  });
  it('a built-in skill says there is nothing to set up', () => {
    const html = renderToStaticMarkup(<SkillOverview id="tr:0:2" state={s()} draft={undefined} onDraft={noop} commit={noop} onTool={noop} />);
    expect(html).toContain('nothing to set up');
    expect(html).not.toContain('type="range"');
  });
  it('a skill with no connection offers Connect', () => {
    const html = renderToStaticMarkup(<SkillOverview id="tr:1:3" state={s()} draft={s().cfg['tr:1:3']} onDraft={noop} commit={noop} onTool={noop} />);
    expect(html).toContain('Connect Workday');
  });
  it('Performance and Activity fill in, and say so when a skill is waiting', () => {
    expect(renderToStaticMarkup(<SkillPerformance id="tr:0:0" state={s()} />)).toContain('Runs per day');
    expect(renderToStaticMarkup(<SkillPerformance id="tr:1:3" state={s()} />)).toContain('Waiting for its connector');
    expect(renderToStaticMarkup(<SkillActivity id="tr:0:0" state={s()} />)).toContain('Latest runs');
    expect(renderToStaticMarkup(<SkillActivity id="tr:1:3" state={s()} />)).toContain('No activity yet');
  });
});
