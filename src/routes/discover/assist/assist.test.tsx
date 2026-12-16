import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { ASSIST_CATALOG, ASSIST_GROUPS, assistCapabilityById, assistWorkersOf, dispatchStudio } from '../../../lib/studio';
import { JobsList } from '../jobs/JobsList';
import { JobDetail } from '../jobs/JobDetail';
import MyConciergeJobs from './MyConciergeJobs';
import MyConciergeKnowledge from './MyConciergeKnowledge';

const render = (node: JSX.Element) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('Freshworker jobs page (Human assist)', () => {
  it('lists every capability under its group as an icon, a name, what it does and one switch', () => {
    const html = render(<MyConciergeJobs />);
    const out = text(html);
    expect(out).not.toContain('Human assist');
    for (const group of ASSIST_GROUPS) expect(out).toContain(group.title);
    for (const cap of ASSIST_CATALOG) expect(out).toContain(cap.name);
    expect(html.match(/class="ha-row/g)).toHaveLength(14);
    // No worker tiles, no scope button, no count line, no per-worker rows, no human agents.
    for (const gone of ['ha-tile', 'ha-stack', 'ha-scope', 'ha-workers', 'ha-count', 'Human agents', 'Ticket Resolver', 'Software Handler', 'Hardware Handler', 'of 50 on', 'off by default']) expect(html).not.toContain(gone);
  });

  it('holds everything Human assist held: ', () => {
    const html = render(<MyConciergeJobs />);
    // Every one of the 14 capabilities is on the page once, each with its on and off switch.
    for (const cap of ASSIST_CATALOG) expect(html.split(`<b>${cap.name}</b>`)).toHaveLength(2);
    expect(html.match(/role="switch"/g)).toHaveLength(14);
  });

  it('the switch is on only when the capability is on for every worker it covers and for human agents', () => {
    const notes = assistCapabilityById('resolution-notes-generator')!;
    const on = (html: string) => html.split('<li class="ha-row').find((chunk) => chunk.includes(`<b>${notes.name}</b>`))!.includes('aria-checked="true"');
    expect(on(render(<MyConciergeJobs />))).toBe(false);
    dispatchStudio({ type: 'assistCap', cap: notes.id, workers: assistWorkersOf(notes), on: true });
    expect(on(render(<MyConciergeJobs />))).toBe(false);
    dispatchStudio({ type: 'assistAgents', cap: notes.id, on: true });
    expect(on(render(<MyConciergeJobs />))).toBe(true);
  });
});

describe('Freshworker knowledge', () => {
  it('is only the knowledge base and how many articles are in it', () => {
    const html = render(<MyConciergeKnowledge />);
    const out = text(html);
    expect(out).toContain('Freshservice knowledge base');
    expect(out).toContain('719 articles');
    expect(out).toContain('72 of them are Security, HR and Finance articles');
    // Nothing to add, choose or connect.
    for (const gone of ['Add a source', 'Upload files', 'Sources it reads', 'AI ready']) expect(out).not.toContain(gone);
    expect(html).not.toContain('<button');
    // The "Weak articles give weaker replies" line, and its Knowledge Curator link, are hidden.
    expect(out).not.toContain('Weak articles');
    expect(html).not.toContain('/discover/agents/curator');
  });
});

describe('Human assist on the worker pages', () => {
  it('no Jobs page shows it any more: it lives only in Freshworker', () => {
    for (const worker of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const html = render(<JobsList worker={worker} />);
      for (const gone of ['Human assist', 'Managed in Freshworker', 'Alongside your human agents', 'jb-addon']) expect(html).not.toContain(gone);
      expect(html).not.toContain('href="/discover/agents/my-concierge/jobs"');
    }
  });
});

describe('Freshworker uses the same jobs framework: one job, Work assist, with the capabilities as its skills', () => {
  it('the Jobs page is the lifecycle with one job and no end marker', () => {
    const html = render(<JobsList worker="mc" />);
    const out = text(html);
    expect(out).toContain('Whenever a ticket is handled by a human');
    expect(out).toContain('Work assist');
    expect(out).toContain('Help me do some of my day-to-day tasks (reply suggestions, summarise tickets, etc.)');
    expect(out).toContain('14 skills');
    expect(html).not.toContain('jb-marker is-end');
    expect(html).toContain('href="/discover/agents/my-concierge/jobs/1"');
  });

  it('the job page lists the 14 skills, each an icon, a name, what it does and a switch, and nothing about handover', () => {
    const html = render(<JobDetail worker="mc" index={0} />);
    const out = text(html);
    expect(out).toContain('Work assist');
    for (const cap of ASSIST_CATALOG) expect(out).toContain(cap.name);
    expect(html.match(/class="jb-skill-btn is-mc"/g)).toHaveLength(14);
    expect(html.match(/role="switch"/g)).toHaveLength(14);
    expect(html).not.toContain('jb-handover');
    expect(html).not.toContain('jb-tool');
  });

  it('a skill’s switch is on when the capability is on for every worker it covers and for human agents', () => {
    const notes = assistCapabilityById('resolution-notes-generator')!;
    const on = (html: string) => html.split('<li>').find((chunk) => chunk.includes(`<b>${notes.name}</b>`))!.includes('aria-checked="true"');
    expect(on(render(<JobDetail worker="mc" index={0} />))).toBe(false);
    dispatchStudio({ type: 'assistCap', cap: notes.id, workers: assistWorkersOf(notes), on: true });
    dispatchStudio({ type: 'assistAgents', cap: notes.id, on: true });
    expect(on(render(<JobDetail worker="mc" index={0} />))).toBe(true);
  });
});

describe('Ticket summariser and Ask AI, brought in from the Concierge designer’s build', () => {
  it('the job page has the Ask AI card, a heading for each group, and Configure on Ticket summariser only', () => {
    const html = render(<JobDetail worker="mc" index={0} />);
    const out = text(html);
    expect(html).toContain('jb-page jb-detail is-mc');
    expect(out).toContain('Ask AI Offers suggestions, automates tasks, finds information, and streamlines workflows');
    expect(out).toContain('Uses all 14 skills');
    expect(html).toContain('href="/discover/agents/my-concierge/jobs/1/skills/ask-ai/configure"');
    for (const group of ASSIST_GROUPS) expect(out).toContain(group.title);
    expect(html.match(/class="jb-skills-group"/g)).toHaveLength(4);
    expect(html.match(/aria-label="Configure Ticket summariser"/g)).toHaveLength(1);
    expect(html).toContain('href="/discover/agents/my-concierge/jobs/1/skills/ticket-summariser/configure"');
  });

  it('is kept as it was handed over: both pages are routed before the generic job route, with their CSS and seven logos', () => {
    const app = readFileSync(new URL('../../../App.tsx', import.meta.url), 'utf8');
    expect(app.indexOf('jobs/1/skills/ticket-summariser/configure')).toBeLessThan(app.indexOf('agents/:agentId/jobs/:jobNumber'));
    expect(app.indexOf('jobs/1/skills/ask-ai/configure')).toBeLessThan(app.indexOf('agents/:agentId/jobs/:jobNumber'));
    const src = readFileSync(new URL('./ts/summariser.tsx', import.meta.url), 'utf8');
    for (const name of ['TsPage', 'TsAskPage', 'TsAskCard', 'TsMcShell', 'TsPreview']) expect(src).toContain(`function ${name}`);
    expect(src.match(/ts-app-[a-z]+\.(png|jpeg)/g)).toHaveLength(7);
    expect(readFileSync(new URL('./ts/summariser.css', import.meta.url), 'utf8')).toContain('.ts-ask');
  });
});
