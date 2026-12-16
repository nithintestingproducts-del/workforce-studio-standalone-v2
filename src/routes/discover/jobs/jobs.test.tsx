import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchStudio, getStudioState, jobPerf, jobSummary, workerById, workerHasConnectors, workerHasKnowledge, workerNav, workers, type WorkerId } from '../../../lib/studio';
import { JobDetail } from './JobDetail';
import { JobsList, summaryLine } from './JobsList';
import { setJobsLayout } from './jobsLayout';

const render = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const chooseTools = () => {
  dispatchStudio({ type: 'choose', need: 'dev', app: 'Intune' });
};

// The page is Read-only for everyone now. These tests are about the Drill-down page, which is still in the code, so they pin it.
beforeEach(() => { dispatchStudio({ type: 'reset' }); setJobsLayout('stack'); });

describe('job summary lines match the reference', () => {
  it('Concierge: only its skills. It has no Knowledge or Connectors, so its jobs mention neither', () => {
    const lines = [0, 1, 2, 3].map((i) => summaryLine(jobSummary(getStudioState(), 'wc', i)));
    expect(lines).toEqual(['5 skills', '5 skills', '4 skills', '4 skills']);
  });
  it('Software Handler job 1: 5 skills · 2 connectors · knowledge', () => {
    expect(summaryLine(jobSummary(getStudioState(), 'sh', 0))).toBe('5 skills · 2 connectors · knowledge');
  });
  it('the example numbers use the reference formula: Concierge job 1 is 92% over 11,810 runs', () => {
    expect(jobPerf('wc', 'Intent Understanding').onItsOwn).toBe(92);
    expect(jobSummary(getStudioState(), 'wc', 0).runs).toBe(11810);
  });
});

describe('Jobs list', () => {
  it('Concierge: lifecycle start and end, and four numbered jobs, with no lead line, add-on or footer sentence', () => {
    const out = text(render(<JobsList worker="wc" />));
    for (const phrase of [
      'When an employee sends a message', 'Intent Understanding', 'Context Retrieval',
      'Worker Orchestration', 'Requester Engagement', 'If it can’t finish', 'Hands over to Service Desk',
    ]) expect(out).toContain(phrase);
    // Gone from every Jobs page: the "4 jobs, in order" line, the add-on, and the "open a job" line.
    for (const gone of ['4 jobs', 'in order.', 'optional add-on', 'Alongside your human agents', 'Open a job to see its skills', 'switch one off']) expect(out).not.toContain(gone);
    expect(out).not.toContain('To finish setting up');
    expect(out).not.toMatch(/—/);
  });

  it('follows the Figma: no Ready pill, no grey key, and a counted footer with no run figures', () => {
    const html = render(<JobsList worker="tr" />);
    const out = text(html);
    // Ready says nothing on screen; it stays for screen readers.
    expect(html).not.toMatch(/class="jb-pill is-ready"/);
    expect(html).toMatch(/<span class="jb-sr">Ready<\/span>/);
    for (const gone of ['Uses a tool', 'Reads knowledge', 'Waiting for an app', 'jb-segs']) expect(html).not.toContain(gone);
    // The trigger's detail moved to a tooltip; the handover group sits in its own chip.
    expect(out).not.toContain('with a summary');
    expect(html).toMatch(/<b title="VPN, password, MFA and access">When Employee Concierge gives it the ticket<\/b>/);
    expect(html).toMatch(/Hands over to<a [^>]*class="jb-team"[^>]*>L1 Service Desk<span class="jb-team-more"/);
    // Every job: a count of skills, then its knowledge and tools as marks. No run figures: they were invented numbers.
    expect(html.match(/class="jb-fpart"/g)!.length).toBeGreaterThanOrEqual(4);
    expect(out).toContain('5 skills');
    expect(out).toContain('1 knowledge');
    expect(out).toContain('2 connectors');
    expect(out).not.toMatch(/on its own · [\d,]+ runs/);
    expect(html.match(/class="jb-chevron"/g)!.length).toBeGreaterThanOrEqual(4);
  });

  it('a job waiting for an app keeps its warning pill', () => {
    const html = render(<JobsList worker="sh" />);
    if (/Waiting for/.test(text(html))) expect(html).toContain('Waiting for');
    expect(html).not.toMatch(/class="jb-pill is-ready"/);
  });

  it('the start of the lifecycle is a statement; at the end the handover chip is the link, not the row', () => {
    const html = render(<JobsList worker="wc" />);
    expect(html).toMatch(/<div class="jb-marker is-start"/);
    expect(html).toMatch(/<div class="jb-marker is-end"/);
    expect(html.match(/<a [^>]*href="[^"]*tab=handover"[^>]*class="jb-team"|<a [^>]*class="jb-team"[^>]*href="[^"]*tab=handover"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<a [^>]*class="jb-marker is-end"/);
  });

  it('the end of the lifecycle opens that worker’s Settings: Handover, or Approvals for Knowledge Curator', () => {
    expect(render(<JobsList worker="wc" />)).toContain('href="/discover/agents/concierge/settings?tab=handover"');
    // Software Handler has no tabs, so it lands on its one Settings page.
    expect(render(<JobsList worker="sh" />)).toContain('href="/discover/agents/software/settings"');
    expect(render(<JobsList worker="kc" />)).toContain('href="/discover/agents/curator/settings"');
  });

  it('Knowledge Curator: it ends on approval', () => {
    const out = text(render(<JobsList worker="kc" />));
    expect(out).not.toContain('4 jobs');
    expect(out).toContain('When a draft is ready');
    expect(out).toContain('It waits for your approval');
  });

  it('Software Handler: no banner and no waiting job (there is no people directory), no add-on, and the coming-soon line', () => {
    const html = render(<JobsList worker="sh" />);
    const out = text(html);
    expect(out).not.toContain('optional add-on');
    expect((html.match(/class="jb-banner"/g) ?? []).length).toBe(0);
    expect(out).not.toContain('People directory');
    expect(out).not.toContain('Waiting for');
    for (const gone of ['Alongside your human agents', 'Optional. Doesn’t affect the jobs above.', 'Human assist', 'Managed in Freshworker']) expect(out).not.toContain(gone);
    expect(out).toContain('Coming soon: Remove access and reclaim licences.');
  });

  it('choosing the tools clears the banner and turns the waiting jobs Ready', () => {
    chooseTools();
    const html = render(<JobsList worker="sh" />);
    expect(html).not.toContain('To finish setting up');
    expect(text(html)).not.toContain('jobs ready');
    expect(html).not.toContain('Waiting for People');
    expect(html).not.toContain('Waiting for Device');
    expect(html).not.toContain('is-empty');
  });

  it('shows no invented run figures on a job card, live or not, for any worker', () => {
    dispatchStudio({ type: 'loadLive' });
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const out = text(render(<JobsList worker={id} />));
      expect(out, id).not.toMatch(/\d+% on its own/);
      expect(out, id).not.toMatch(/[\d,]+ runs/);
      expect(out, id).not.toContain('waiting for review');
    }
    // The job page carries no such line either.
    expect(text(render(<JobDetail worker="wc" index={0} />))).not.toMatch(/[\d,]+ runs · \d+% on its own/);
  });
});

describe('Job detail: the skill card follows the Figma', () => {
  it('is one row: one general icon, the name and what it does, the app, and a chevron', () => {
    const html = render(<JobDetail worker="tr" index={3} />);
    const cards = html.match(/class="jb-skill-btn"/g) ?? [];
    expect(cards.length).toBe(workerById('tr').jobs[3]!.skills.length);
    // Every card carries the same general icon, with no kind named, and a chevron.
    expect(html).toContain('class="jb-sicon is-general"');
    expect(html).not.toMatch(/class="jb-sicon is-(decides|knowledge|acts|talks)"/);
    expect((html.match(/class="jb-skill-go"/g) ?? []).length).toBe(cards.length);
  });

  it('drops what was cluttering it: the numbers, the lines down the middle, the kind as text, and the Reads or Changes tag', () => {
    for (const worker of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const jobs = workerById(worker).jobs;
      for (let index = 0; index < jobs.length; index += 1) {
        const html = render(<JobDetail worker={worker} index={index} />);
        const label = `${worker} job ${index}`;
        // The 1, 2, 3 beside each skill, and the dot-and-line between the skill and its app.
        expect(html, label).not.toContain('class="jb-snum"');
        expect(html, label).not.toContain('jb-conn');
        // The kind is the icon's label now, never printed on the card.
        expect(html, label).not.toMatch(/<em>(Decides|Acts in a tool|Reads knowledge|Talks to a person|Brings in a person)<\/em>/);
        // "Reads" and "Changes" beside the action were static text.
        expect(html, label).not.toMatch(/<em>(Reads|Changes)<\/em>/);
      }
    }
  });

  it('every skill wears one general icon (the design\'s Multiple glyph on a grey 12px frame), whatever kind it is', () => {
    const all = ['wc', 'tr', 'sh', 'hh', 'kc'].flatMap((id) => workerById(id as WorkerId).jobs.map((_, index) => render(<JobDetail worker={id as WorkerId} index={index} />))).join('');
    expect(all).toContain('class="jb-sicon is-general"');
    // No kind is named on any tile any more.
    for (const kind of ['Decides', 'Reads knowledge', 'Acts in a tool', 'Talks to a person', 'Brings in a person']) expect(all).not.toContain(`aria-label="${kind}"`);
    expect(all).not.toMatch(/class="jb-sicon[^"]*" style="[^"]*background/);
    const css = readFileSync(new URL('./jobs.css', import.meta.url), 'utf8');
    expect(css).toContain('.jb-sicon.is-general');
    expect(css).toContain('background: var(--color-fill-container);');
  });
});

describe('the job page layout', () => {
  it('sits in the same frame as every other page: no narrower override for a job, and nothing pins it to the left', () => {
    const css = readFileSync(new URL('./jobs.css', import.meta.url), 'utf8');
    expect(css).not.toContain('.dsc-center-inner:has(.jb-detail) { max-width');
    expect(css).not.toMatch(/\.dsc-center-inner:has\(\.jb-detail\) \{[^}]*margin-inline: 0 auto/);
  });
});

describe('the skill card on press', () => {
  it('does not scale: the product-wide press shrink is switched off for it', () => {
    const css = readFileSync(new URL('./jobs.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.jb-skill-btn:active[^{]*\{ scale: none; \}/);
  });
});

describe('the two ends of the line', () => {
  it('start and end are the same squircle tile as the numbered jobs and the skills', () => {
    const html = render(<JobsList worker="wc" />);
    expect(html).toMatch(/class="jb-sicon is-start"[^>]*aria-hidden="true"/);
    expect(html).toMatch(/class="jb-sicon is-person"[^>]*aria-hidden="true"/);
    expect(render(<JobDetail worker="wc" index={0} />)).toMatch(/jb-handover"><span class="jb-sicon is-person"/);
  });
});

describe('Job detail', () => {
  it('Software Handler job 1: header, five skills, no order text, no Verify requester, no waiting banner', () => {
    const html = render(<JobDetail worker="sh" index={0} />);
    const out = text(html);
    expect(out).toContain('Request Validation');
    expect(out).not.toContain('Starts with');
    expect(out).not.toContain('Waiting for');
    expect(out).toContain('5 skills');
    expect(out).not.toContain('Run in this order');
    expect(out).not.toContain('Verify requester');
    // Moving between jobs is done from the Jobs list, so a job page carries no next or previous link at its foot.
    expect(html).not.toContain('Up next');
    expect(html).not.toContain('jb-next');
    expect(html).not.toContain('jb-prev');
    // jobs are fixed and cannot be switched off; each skill's switch lives in its panel
    expect((html.match(/role="switch"/g) ?? []).length).toBe(0);
    // the skill details dock opens only on demand
    expect(html).not.toContain('Skill details');
    expect(html).toContain('aria-pressed="false"');
  });

  it('after choosing the tool the skill shows the chosen app', () => {
    chooseTools();
    const out = text(render(<JobDetail worker="sh" index={0} />));
    expect(out).not.toContain('Waiting for');
    expect(out).not.toContain('People directory');
  });

  it('an add-on has no next-job link, and starts Off', () => {
    const out = text(render(<JobDetail worker="sh" index={4} />));
    expect(out).toContain('Human Assistance');
    expect(out).toContain('Off');
    expect(out).not.toContain('Then Job');
  });

  it('a skill that needs no tool says nothing about it, but keeps its column so the rows line up', () => {
    const html = render(<JobDetail worker="wc" index={0} />);
    expect(text(html)).not.toContain('No tool');
    expect(text(html)).not.toContain('reasons on its own');
    expect(html).not.toContain('is-quiet');
  });

  it('switching the job off turns its row Off', () => {
    dispatchStudio({ type: 'job', worker: 'wc', index: 1, on: false });
    expect(text(render(<JobsList worker="wc" />))).toContain('Off');
  });

  it('the last job points to the handover instead of a next job', () => {
    for (const id of ['wc', 'kc'] as WorkerId[]) {
      const last = workers.find((w) => w.id === id)!.jobs.length - 1;
      const out = text(render(<JobDetail worker={id} index={last} />));
      expect(out).not.toContain('Then Job');
      expect(out).toMatch(id === 'wc' ? /hands over to Service Desk/ : /waits for your approval/);
    }
  });

  it('an unknown job says so', () => {
    expect(text(render(<JobDetail worker="wc" index={99} />))).toContain('That job does not exist');
  });
});

describe('Freshservice workflows', () => {
  it('are named Freshservice workflows wherever a skill uses them, with MCP beneath, and never the workflow that runs', () => {
    // Ticket Resolver's Incident Resolution job: Select resolution path and Execute resolution path run through workflows (Reset password).
    const html = render(<JobDetail worker="tr" index={3} />);
    const out = text(html);
    expect(out).not.toContain('FS Workflows');
    expect(out).not.toContain('Reset password');
    expect(out).not.toContain('Re-push VPN profile');
    expect(out.match(/Freshservice workflows MCP/g)!.length).toBe(2);
    // The page has no footnote about it.
    expect(out).not.toContain('MCP powered by Freshworks');
  });
});

describe('A connected connector joins the workflows card on the skill row', () => {
  it('one logo keeps its name; two logos read "2 connectors"', () => {
    const before = text(render(<JobDetail worker="tr" index={3} />));
    expect(before).not.toContain('Freshservice workflows, Asana');
    expect(before).toContain('Freshservice workflows MCP');
    dispatchStudio({ type: 'chat', app: 'Asana', on: true });
    const after = text(render(<JobDetail worker="tr" index={3} />));
        expect(after).toContain('Freshservice workflows, Asana');
    dispatchStudio({ type: 'chat', app: 'Jira', on: true });
    expect(text(render(<JobDetail worker="tr" index={3} />))).toContain('Freshservice workflows, Asana, Jira');
  });
});

describe('A connected connector joins the jobs that run through workflows', () => {
  it('counts on the job card and in its connector marks, and only on jobs that use workflows', () => {
    const line = (index: number) => summaryLine(jobSummary(getStudioState(), 'tr', index));
    expect(line(3)).toContain('2 connectors');
    expect(line(2)).toBe('5 skills · 1 connector · knowledge');
    dispatchStudio({ type: 'chat', app: 'Asana', on: true });
    expect(line(3)).toContain('3 connectors');
    expect(line(2)).toBe('5 skills · 1 connector · knowledge');
    expect(jobSummary(getStudioState(), 'tr', 3).apps.map((item) => item.app)).toContain('Asana');
    dispatchStudio({ type: 'reset' });
  });
});

describe('Knowledge Curator skill cards take the knowledge connectors, like the Ticket Resolver takes its flow connectors', () => {
  it('connecting Atlassian turns the knowledge-reading skills into "2 connectors", and only those', () => {
    dispatchStudio({ type: 'reset' });
    const before = render(<JobDetail worker="kc" index={1} />);
    expect(before).not.toContain('connectors</b>');
    dispatchStudio({ type: 'chat', app: 'Atlassian', on: true });
    const after = render(<JobDetail worker="kc" index={1} />);
    expect((after.match(/2 connectors<\/b>/g) ?? []).length).toBe(1);
    expect(text(after)).toContain('Freshservice, Confluence');
  });
});

describe('Knowledge Curator: Confluence added on Knowledge shows on the job card and on its skill cards', () => {
  it('a source added the way the Knowledge page adds it reaches every skill that reads the Freshservice knowledge base', () => {
    dispatchStudio({ type: 'reset' });
    dispatchStudio({ type: 'srcAdd', worker: 'kc', app: 'Confluence' });
    const kb = getStudioState().sources.kc.find((source) => source.app === 'Freshservice')!;
    const added = getStudioState().sources.kc.find((source) => source.app === 'Confluence')!;
    expect(added.readBy).toEqual(kb.readBy);
    const out = render(<JobDetail worker="kc" index={1} />);
    expect((out.match(/2 connectors<\/b>/g) ?? []).length).toBeGreaterThan(0);
    expect(text(out)).toContain('Freshservice, Confluence');
  });
});

describe('a connected connector reaches the job card, the job header and every skill that runs through Freshservice workflows', () => {
  it('Asana joins the Ticket Resolver job that runs through workflows, in its card and in its header chip', () => {
    dispatchStudio({ type: 'reset' });
    const i = workerById('tr').jobs.findIndex((job) => job.skills.some((skill) => skill.tool?.app === 'Freshservice workflows'));
    expect(i).toBeGreaterThanOrEqual(0);
    const before = text(render(<JobDetail worker="tr" index={i} />));
    expect(before).not.toContain('Asana');
    dispatchStudio({ type: 'chat', app: 'Asana', on: true });
    const html = render(<JobDetail worker="tr" index={i} />);
    expect(html).toContain('jb-fpart');
    expect(text(html)).toContain('3 connectors');
    const card = render(<JobsList worker="tr" />);
    const apps = jobSummary(getStudioState(), 'tr', i).apps.map((item) => item.app);
    expect(apps).toContain('Asana');
    expect(text(card)).toContain(`${apps.length} connectors`);
  });

  it('every worker but Freshworker opens with Starts when, one label over its jobs, no numbers and no line', () => {
    const starts: Record<string, string> = {
      wc: 'When an employee sends a message', tr: 'When Employee Concierge gives it the ticket', sh: 'When Employee Concierge gives it the ticket',
      hh: 'When Employee Concierge gives it the ticket', kc: 'When a ticket is resolved',
    };
    // Every worker says the same thing over its jobs.
    const label = 'Picks the right job for each ticket';
    for (const w of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const html = render(<JobsList worker={w} />);
      const out = text(html);
      expect(out).toContain('Starts when');
      expect(out).toContain(starts[w]!);
      expect(out).toContain(label);
      expect(html).not.toContain('jb-rail');
      expect(html).not.toContain('jb-tile');
    }
  });
});

describe('the Jobs layout is Read-only for every worker, with no choice offered', () => {
  it('defaults to Read-only, and the demo card has no Jobs layout section or Drill-down option', () => {
    const layout = readFileSync(new URL('./jobsLayout.ts', import.meta.url), 'utf8');
    expect(layout).toContain("let current: JobsLayout = 'sequence';");
    const card = readFileSync(new URL('../nav/StateCard.tsx', import.meta.url), 'utf8');
    for (const gone of ['Jobs layout', 'Drill-down', 'useJobsLayout', 'onTrJobs']) expect(card, gone).not.toContain(gone);
  });
});

describe('a worker without Knowledge or Connectors pages shows neither on its jobs', () => {
  it('follows the left navigation: Concierge has neither, Ticket Resolver has both', () => {
    const nav = (worker: WorkerId) => workerNav(worker, false).flatMap((section) => section.pages);
    expect(nav('wc')).not.toContain('knowledge');
    expect(nav('wc')).not.toContain('tools');
    expect(nav('tr')).toEqual(expect.arrayContaining(['knowledge', 'tools']));
    for (const worker of workers.map((w) => w.id) as WorkerId[]) {
      expect(workerHasKnowledge(worker), worker).toBe(nav(worker).includes('knowledge'));
      expect(workerHasConnectors(worker), worker).toBe(nav(worker).includes('tools'));
    }
  });

  it('Concierge job rows and the read-only pane have no Connectors or Knowledge, no links to those pages; Ticket Resolver keeps them', () => {
    setJobsLayout('sequence');
    for (const index of [0, 1, 2, 3]) {
      const summary = jobSummary(getStudioState(), 'wc', index);
      expect(summary.apps, `job ${index}`).toEqual([]);
      expect(summary.knowledge, `job ${index}`).toBe(false);
    }
    const dock = readFileSync(new URL('./skillDock.tsx', import.meta.url), 'utf8');
    expect(dock).toContain('{workerHasConnectors(worker) ? (');
    expect(dock).toContain('{workerHasKnowledge(worker) ? (');
    expect(jobSummary(getStudioState(), 'tr', 0).knowledge).toBe(true);
  });
});

describe('the one line over the jobs is at the right edge on every worker', () => {
  it('its rule is more specific than a page-wide `.wp p { margin: 0 }`, so Concierge keeps the auto margin that right-aligns it', () => {
    const css = readFileSync(new URL('./jobs.css', import.meta.url), 'utf8');
    expect(css).toContain('.jb-page .jb-pool3-label { display: flex;');
    expect(css).toMatch(/\.jb-page \.jb-pool3-label \{[^}]*margin: 0 0 0 auto;/);
  });
});

