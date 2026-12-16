import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { WorkerPageProvider } from '../context';
import { curatorProfile } from '../mocks/curator';
import { KC_LIVE } from '../mocks/knowledgeCuratorLive';
import { buildKcLive } from '../kcView';
import type { WorkerSnapshot } from '../state';
import { createSnapshot } from '../state';
import { KcJobs } from './KcJobs';
import { GROUPS, SKILLS } from './jobGroups';
import { SkillActivity, SkillOverview, SkillPerformance } from './KcSkillTabs';
import { STATUS_TONE } from './KcLedgerTable';
import { visibleOptions } from './KcLogFilters';
import { KcLogs } from './KcLogs';

const kc = buildKcLive(KC_LIVE, '30', { example: 'Example data', estimate: 'estimate' });
const live = createSnapshot(curatorProfile, 'live', false);

function render(node: ReactNode, state: WorkerSnapshot = live): string {
  const value = { profile: curatorProfile, state, dispatch: () => undefined, goto: () => undefined, show: () => undefined, withUndo: () => undefined };
  return renderToStaticMarkup(<WorkerPageProvider value={value}>{node}</WorkerPageProvider>);
}
const FORBIDDEN = /Assists to Acts|Six jobs|\bsolved\b|conversation|Try a question|Ticket Resolver|—/i;
const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

describe('KcJobs', () => {
  const html = render(<KcJobs />);
  it('shows four groups as buttons that open and close, with the first open', () => {
    expect(html).toContain('<h2>Jobs</h2>');
    expect(html).toContain('Each job only suggests. You decide.');
    expect(count(html, /class="kj-gh"/g)).toBe(GROUPS.length);
    expect(count(html, /aria-expanded="true"/g)).toBe(1);
    expect(count(html, /aria-expanded="false"/g)).toBe(GROUPS.length - 1);
    expect(html).toContain('Expand all');
    expect(html).toContain('Knowledge creation');
  });
  it('lists the first group\'s skills with Suggest only, and keeps the rest closed', () => {
    for (const id of GROUPS[0]!.skills) expect(html).toContain(`aria-label="${SKILLS[id].name}. Open details"`);
    expect(html).not.toContain('Open details"'.concat('></button>'));
    expect(html).not.toContain('AI readiness');
    expect(count(html, /Suggest only/g)).toBe(GROUPS[0]!.skills.length);
  });
  it('uses the job data for the metric, and says when a skill has not run', () => {
    expect(html).toContain(kc.jobs[0]!.output);
    expect(html).toContain('Starts when live');
  });
  it('has the four jobs and the in-ticket skill across the three groups', () => {
    expect(Object.keys(SKILLS).sort()).toEqual(['bootstrap', 'capture', 'conflicts', 'create', 'edit']);
    expect(GROUPS.flatMap((group) => group.skills).sort()).toEqual(Object.keys(SKILLS).sort());
  });
  it('has no replay section', () => expect(html).not.toMatch(/Replay|Would draft|Would raise/));
  it('uses no forbidden words', () => expect(html).not.toMatch(FORBIDDEN));
});

describe('KcSkillSheet tabs', () => {
  const noop = () => undefined;
  it('Overview shows sliders for lookback on Bootstrap, and Run now only where allowed', () => {
    const boot = render(<SkillOverview skill={SKILLS.bootstrap} draft={live.kcCfg} onChange={noop} />);
    expect(boot).toContain('type="range"');
    expect(boot).toContain('3 months');
    expect(boot).toContain('aria-label="Run now: Bootstrap knowledge base"');
    expect(boot).toContain('227 items');
    const create = render(<SkillOverview skill={SKILLS.create} draft={live.kcCfg} onChange={noop} />);
    expect(create).toContain('5 tickets per topic');
    expect(create).toContain('Weekly');
    expect(create).not.toContain('Run now');
    const capture = render(<SkillOverview skill={SKILLS.capture} draft={live.kcCfg} onChange={noop} />);
    expect(capture).not.toContain('type="range"');
    expect(capture).not.toContain('Settings');
  });
  it('Conflicts defaults to daily', () => {
    expect(live.kcCfg.every.conflicts).toBe('daily');
    expect(live.kcCfg.every.create).toBe('weekly');
  });
  it('Performance counts the same proposals as Logs', () => {
    const rows = kc.ledger.filter((row) => row.job === 'create');
    const html = render(<SkillPerformance skill={SKILLS.create} />);
    expect(html).toContain(`<b>${rows.length}</b><span>Found</span>`);
    expect(render(<SkillPerformance skill={SKILLS.capture} />)).toContain('Nothing to show yet');
  });
  it('Activity lists the latest five proposals, or says there is none', () => {
    expect(count(render(<SkillActivity skill={SKILLS.edit} />), /<li>/g)).toBe(5);
    expect(render(<SkillActivity skill={SKILLS.capture} />)).toContain('No activity yet');
  });
});

describe('KcLogs', () => {
  it('lists the first 25 of 52 rows with a count and a way to see more', () => {
    const html = render(<KcLogs />);
    // The page opens on its tabs and a search, with no heading block above them.
    expect(html).not.toContain('Every insight and decision');
    expect(html).not.toContain('Example data');
    expect(html).toContain('Search by article, job or approver');
    expect(html).toContain('Showing 25 of 52');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Show 25 more');
    expect(count(html, /<tbody>[\s\S]*<\/tbody>/g)).toBe(1);
    expect(count(html, /<tr><td class="kco-nowrap">/g)).toBe(25);
    expect(html).not.toMatch(/<a /);
    expect(html).not.toMatch(FORBIDDEN);
  });
  it('hides zero-count filter options but keeps All', () => {
    const jobs = visibleOptions(kc.ledgerFilters.jobs, 'all').map((o) => o.id);
    expect(jobs).toContain('all');
    expect(jobs).not.toContain('readiness');
    for (const o of visibleOptions(kc.ledgerFilters.statuses, 'all')) expect(o.id === 'all' || o.count > 0).toBe(true);
    const fake = [{ id: 'all' as const, label: 'All', count: 0 }, { id: 'expired' as const, label: 'Expired', count: 0 }];
    expect(visibleOptions(fake, 'all').map((o) => o.id)).toEqual(['all']);
  });
  it('shows the empty state with Clear filters when nothing matches', () => {
    const empty = kc.ledger.find((r) => r.status === 'expired') ? { job: 'bootstrap', status: 'expired' } : null;
    const combo = (['bootstrap', 'create', 'edit', 'conflicts'] as const).flatMap((job) => (['waiting', 'accepted', 'published', 'dismissed', 'expired'] as const).map((status) => ({ job, status })))
      .find((f) => kc.ledgerFilters.apply(f).length === 0) ?? empty;
    expect(combo).not.toBeNull();
    const html = render(<KcLogs initialFilter={combo as { job: 'bootstrap'; status: 'expired' }} />);
    expect(html).toContain('No insights match these filters');
    expect(html).toContain('Clear filters');
    expect(html).toContain('Showing 0 of 0 matching, 52 in total');
    expect(html).not.toContain('<table');
  });
  it('maps each status to its badge tone', () => {
    // The tone is what the badge is drawn from (a Dew Tag colour), so it is the tone that is checked.
    expect(STATUS_TONE.waiting).toBe('warning');
    expect(STATUS_TONE.published).toBe('success');
    expect(STATUS_TONE.accepted).toBe('info');
    expect(STATUS_TONE.dismissed).toBe('neutral');
    expect(STATUS_TONE.expired).toBe('danger');
    expect(render(<KcLogs initialFilter={{ job: 'all', status: 'waiting' }} />)).toContain('fw-');
  });
});

