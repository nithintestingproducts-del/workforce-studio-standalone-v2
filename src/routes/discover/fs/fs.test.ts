import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { crumbsFor } from './breadcrumb';

describe('the Freshservice frame', () => {
  it('always opens in Freshservice and in the future state: the demo card offers no Environment or Version switch', () => {
    const source = readFileSync(new URL('./fsEnv.ts', import.meta.url), 'utf8');
    expect(source).toContain("const read = (): Environment => 'freshservice';");
    const card = readFileSync(new URL('../nav/StateCard.tsx', import.meta.url), 'utf8');
    expect(card).not.toContain("['standalone', 'Standalone']");
    expect(card).not.toContain('id="dsc-ver"');
    // This branch is the future state only: Procedures beside Jobs and the procedure assistant are always on, and there is no choice to make.
    const version = readFileSync(new URL('../procedures/demoVersion.ts', import.meta.url), 'utf8');
    expect(version).toContain("let current: DemoVersion = 'postweb';");
    expect(version).not.toContain('localStorage');
  });

  it('inside Freshservice the top breadcrumb is the only way back: no Back link in the sidebar, none above a job', () => {
    const side = readFileSync(new URL('../nav/WorkerSidebar.tsx', import.meta.url), 'utf8');
    expect(side).toContain("{env === 'freshservice' ? null : (");
    expect(side).toContain('className="dsc-wnav-back"');
    const job = readFileSync(new URL('../jobs/JobDetail.tsx', import.meta.url), 'utf8');
    expect(job).toContain('{fs ? null : (');
    expect(job).toContain('className="jb-back"');
  });

  it('builds the breadcrumb from the page, and every level above the page is a link', () => {
    // The Studio's home is just its name.
    expect(crumbsFor('/discover/overview').items.map((c) => c.label)).toEqual(['Workforce Studio']);
    expect(crumbsFor('/discover/improve').items.map((c) => c.label)).toEqual(['Workforce Studio', 'Improve']);
    const worker = crumbsFor('/discover/agents/resolver/jobs');
    expect(worker.items.map((c) => c.label)).toEqual(['Workforce Studio', 'Ticket Resolver', 'Jobs']);
    expect(worker.items.map((c) => c.to)).toEqual(['/discover/overview', '/discover/agents/resolver/overview', '/discover/agents/resolver/jobs']);
    expect(worker.worker).toBe('tr');
    expect(crumbsFor('/discover/agents/resolver').items[2].label).toBe('Overview');
  });

  it('inside a job the trail keeps Jobs as a link, so one step takes you back to the list', () => {
    const job = crumbsFor('/discover/agents/resolver/jobs/1');
    expect(job.items.map((c) => c.label)).toEqual(['Workforce Studio', 'Ticket Resolver', 'Jobs', 'Incident Deflection']);
    expect(job.items[2].to).toBe('/discover/agents/resolver/jobs');
    expect(job.items[3].to).toBe('/discover/agents/resolver/jobs/1');
    const skill = crumbsFor('/discover/agents/my-concierge/jobs/1/skills/ticket-summariser/configure');
    expect(skill.items.length).toBe(5);
    expect(skill.items[3].to).toBe('/discover/agents/my-concierge/jobs/1');
  });

  it('the top bar breadcrumb is live: the design system component, real links, and only the decorative parts are still', () => {
    const bar = readFileSync(new URL('./FsChrome.tsx', import.meta.url), 'utf8');
    expect(bar).toContain('<Breadcrumb');
    expect(bar).toContain('href: item.to');
    expect(bar).toContain('navigate(item.to)');
    // The workspace tile, the Draft tag and the three dots are gone: only the trail itself is left of the left side.
    expect(bar).not.toContain('Workspace/IT');
    expect(bar).not.toContain('MoreVertical');
    expect(bar).not.toContain('Draft');
    // The header itself is not inert any more; the parts that are only a picture of the host still are.
    expect(bar).toContain('<header className="fs-top">');
    expect(bar).toContain('className="fs-top-right"');
    expect(bar).toContain('<span className="fs-still" {...still}>');
  });

  it('pushes the page 64px right and down, and keeps phones as they are', () => {
    const css = readFileSync(new URL('./fs.css', import.meta.url), 'utf8');
    expect(css).toContain('--fs-rail: 64px; --fs-top: 64px');
    expect(css).toContain('padding: var(--fs-top) 0 0 var(--fs-rail)');
    expect(css).toMatch(/max-width: 640px\) \{[\s\S]*\.fs-rail, \.fs-top \{ display: none; \}/);
  });

  it('draws the rail sub-menu dots vertically', () => {
    const css = readFileSync(new URL('./fs.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.fs-rail-more \{[^}]*rotate\(90deg\)/);
  });

  it('keeps the navigation open beside the page and a panel at 1366 and 1440px', () => {
    const shell = readFileSync(new URL('../DiscoverShell.tsx', import.meta.url), 'utf8');
    expect(shell).not.toContain('panelIsColumn');
    const css = readFileSync(new URL('./fs.css', import.meta.url), 'utf8');
    // From 1280px the panel is a column in this mode, with a slimmer navigation and panel.
    expect(css).toContain('@media (min-width: 1280px) and (max-width: 1415px)');
    expect(css).toContain('--dsc-sidebar: 240px');
    // The navigation gives way first: the page keeps 720px, the navigation takes the rest between 200 and 240px.
    expect(css).toContain('clamp(200px, calc(100vw - 1148px), 240px)');
    expect(css).toContain('--dsc-assistant: 360px');
  });

  it('draws the navigation white in this mode and leaves it grey in standalone', () => {
    const css = readFileSync(new URL('./fs.css', import.meta.url), 'utf8');
    expect(css).toContain('.dsc.is-fs .dsc-sidebar { background: var(--color-fill-surface); }');
    expect(readFileSync(new URL('../discover.css', import.meta.url), 'utf8')).toMatch(/\.dsc-sidebar \{[^}]*background: var\(--color-fill-container\)/);
  });
});

describe('a conversation log in the top bar breadcrumb', () => {
  it('ends Logs, then the conversation number, and the last one is the current page', () => {
    const { items } = crumbsFor('/discover/agents/resolver/logs/4818');
    expect(items.map((item) => item.label)).toEqual(['Workforce Studio', 'Ticket Resolver', 'Logs', '#4818']);
    expect(items[2]!.to).toBe('/discover/agents/resolver/logs');
    expect(items[3]!.to).toBe('/discover/agents/resolver/logs/4818');
  });

  it('a fix opened on a worker Overview adds its name under Overview, and Overview links back with the period', () => {
    const { items } = crumbsFor('/discover/agents/concierge/overview', '?period=7&insight=kb');
    expect(items.map((c) => c.label)).toEqual(['Workforce Studio', 'Employee Concierge', 'Overview', 'Refresh the VPN setup article (KB-106)']);
    expect(items[2]!.to).toBe('/discover/agents/concierge/overview?period=7');
  });
});
