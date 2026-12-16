import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { allSkills, skillReachesConnector, skillsUsingConnector, workflowViewPath } from '../../../lib/studio';
import { ToolsPage } from './ToolsPage';

const html = (worker?: 'wc' | 'sh' | 'tr') => renderToStaticMarkup(<MemoryRouter><ToolsPage worker={worker} /></MemoryRouter>);

describe('Tools page', () => {
  it('Studio page: header, banner, every group, and Add only where the catalog has more', () => {
    const out = html();
    expect(out).toContain('Set once for the whole Studio.');
    // The "Choose an app" banner is hidden: the apps it asks for are no longer on this page.
    expect(out).not.toContain('Choose 2 apps.');
    // Two sections only: Service, and Other connectors as one plain list. No categories, no Add on a category.
    for (const name of ['Freshservice', 'Other connectors', 'Included with Freshservice, plus the connectors that work best with it.']) expect(out).toContain(name);
    for (const gone of ['People and identity', 'Devices<', 'Tool categories', 'Intune', 'Not connected']) expect(out).not.toContain(gone);
    // Every Freshservice card says it is connected, in its top-right corner.
    expect((out.match(/class="tl-conn"/g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(out.match(/<div class="tl-sec-head">/g)).toHaveLength(2);
    const heads = out.match(/<div class="tl-sec-head">[\s\S]*?<\/h3>[\s\S]*?(?=<ul class="tl-grid)/g) ?? [];
    expect(heads.filter((head) => head.includes('<button'))).toHaveLength(0);
    expect(out).not.toContain('Add an app');
    expect(out).not.toContain('apps from the catalog.');
    expect(out).not.toContain('tl-card is-new');
    // Nobody brings their own tool: no custom MCP servers, no add-your-own anywhere.
    for (const gone of ['Custom MCP servers', 'MCP', 'Add your own tool', 'your own', 'Acme Ops', 'In review']) expect(out).not.toContain(gone);
  });
  it('Software Handler page: finish banner and no chat group (the title comes from the worker page)', () => {
    const out = html('sh');
    expect(out).not.toContain('<h1');
    // Slack is an out-of-the-box connector, so it is listed for every worker.
    expect(out).toContain('Slack');
  });
  it('Concierge page lists the same connectors', () => {
    expect(html('wc')).toContain('Slack');
  });
  it('lists the out-of-the-box connectors, once each', () => {
    const out = html();
    for (const app of ['Asana', 'Atlassian', 'Box', 'Calendly', 'Github', 'Gmail', 'Google Calendar', 'Google Drive', 'Slack', 'Zoom', 'Datadog', 'Azure DevOps', 'Jamf Pro', 'Okta', 'Jira', 'Microsoft Teams', 'Exchange Online', 'Microsoft Entra ID']) expect(out).toContain(app);
    expect(out.match(/<b>Slack<\/b>/g)).toHaveLength(1);
    expect(out).toContain('Freshservice workflows');
    expect(out).toContain('FS Service Catalog');
    expect(out).not.toContain('Freddy');
  });
});

describe('Every connector opens', () => {
  it('Freshservice and every connector you can connect has a card that opens its sheet', () => {
    const out = html('tr');
    expect((out.match(/class="tl-card-open"/g) ?? []).length).toBe((out.match(/<li class="tl-card /g) ?? []).length);
    expect(out).toContain('Open details for Asana');
    expect(out).toContain('Open details for Freshservice workflows');
  });
});

describe('Tools directory', () => {
  const out = html();

  it('has no category rail: one full-width page with a Freshservice and an Other connectors section', () => {
    expect(out).not.toContain('tl-rail');
    expect(out).not.toContain('aria-label="Tool categories"');
    expect(out).toContain('<h3 id="tl-service">Freshservice</h3>');
    expect(out).toContain('<h3 id="tl-other">Other connectors</h3>');
  });

  it('tools are cards in a grid, and the face carries no status words or button row', () => {
    expect(out).toContain('class="tl-grid m-cascade"');
    expect(out).toContain('class="tl-card is-included"');
    expect(out).not.toContain('tl-rows');
    // The only pill on a face is the action count; a card never states its connection in words.
    expect(out).not.toContain('Not connected');
    expect(out).not.toContain('Included<');
  });

  it('a card is a mark, a name, what the tool does, and the actions on a bar at its foot', () => {
    expect(out).toContain('tl-card-mark');
    expect(out).toContain('<b>Freshservice</b>');
    expect(out).toContain('Tickets, notes and articles in Freshservice.');
    // The action count moved off the name and onto the grey foot, so a card reads the same whatever the number.
    // Counted the same way on every card: what is inside, as tools (workflows for Freshservice workflows).
    // The count is a Dew Tag, not a pill of our own.
    for (const label of ['5 tools', '6 tools', '30 workflows']) expect(out).toMatch(new RegExp(`data-testid="tag"[^>]*>(<[^>]+>)*${label}`));
    expect(out).not.toContain('class="tl-pill">5 tools');
    // The actions are a pill on the card's foot, with no bar behind them.
    expect(out).not.toContain('tl-card-foot');
    expect(out).not.toContain('<em>10 actions</em>');
  });

  it('a card that opens carries one arrow at the foot, beside the actions, and it is the only thing the pointer brings', () => {
    expect(out).toContain('class="tl-card-go"');
    // The arrow sits in the foot row with the pill, not up beside the logo.
    expect(out).toMatch(/<span class="tl-card-end">[\s\S]*?class="tl-card-go"/);
    const css = readFileSync(new URL('./tools.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.tl-card-go \{[^}]*opacity: 0;/);
    expect(css).toContain('.tl-card:has(.tl-card-open):hover .tl-card-go { opacity: 1; }');
  });

  it('the only control on a face is add, and only where one click turns the tool on', () => {
    expect(out).toContain('aria-label="Connect: Slack"');
    expect(out).toContain('aria-label="Connect: Zoom"');
    // Switching between apps is a choice, so it waits in the sheet rather than hiding behind a plus.
    expect(out).not.toContain('Switch');
  });

  it('search sits at the top of the page', () => {
    expect(out).toContain('aria-label="Search connectors"');
    expect(out).toContain('placeholder="Search connectors..."');
  });
});

describe('an app that is not connected', () => {
  it('says so in a pill, and carries Connect on its own card', () => {
    const src = readFileSync(new URL('./ToolSheet.tsx', import.meta.url), 'utf8');
    // The pill tells the state apart at a glance; the button sits on the app's card, not under it.
    expect(src).toContain("<StatusTag variant={connected ? 'green' : 'yellow'}>");
    expect(src).toMatch(/<div className="tl-inc">[\s\S]*?<TextButton[^>]*>Connect<\/TextButton>/);
    expect(src).not.toContain('tl-app-connect');
    const css = readFileSync(new URL('./tools.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.tl-pill \{[^}]*border-radius: var\(--border-radius-circular\);/);
  });
});

describe('Other connectors: Connect is a button at the foot of each card', () => {
  it('every tool waiting to be connected has a secondary Connect button, and no plus in the corner', () => {
    const out = html();
    expect(out).not.toContain('class="tl-add"');
    expect(out).toContain('class="tl-card-cta"');
    for (const app of ['Datadog', 'Azure DevOps', 'Jamf Pro', 'Okta', 'Jira', 'Microsoft Teams', 'Exchange Online', 'Microsoft Entra ID']) {
      expect(out, app).toContain(`aria-label="Connect: ${app}"`);
    }
    expect(out).toMatch(/data-variant="secondary"[^>]*aria-label="Connect: Okta"|aria-label="Connect: Okta"[^>]*data-variant="secondary"/);
  });

  it('the new tools carry their own logos, except Jamf Pro, which has initials on its brand colour', () => {
    const out = html();
    for (const app of ['Datadog', 'Azure DevOps', 'Jira', 'Okta', 'Exchange Online', 'Microsoft Entra ID', 'Microsoft Teams']) expect(out, app).toMatch(new RegExp(`class="jb-mark is-logo" title="${app}`));
    expect(out).toMatch(/title="Jamf Pro"/);
  });
});

describe('Freshservice workflows can be opened, the other connectors cannot', () => {
  it('has a path that opens one workflow, and encodes its id', () => {
    expect(workflowViewPath('wf-1')).toBe('/freshservice/settings?workflow=wf-1');
    expect(workflowViewPath('a b')).toContain('a%20b');
  });
});

describe('the skills a connector lists agree with the Disconnect dialog', () => {
  it('Asana lists the same skills in "Skills that use it" as the dialog says it will remove', () => {
    const fromDialog = skillsUsingConnector('Asana').reduce((n, item) => n + item.names.length, 0);
    const fromSheet = allSkills.filter((entry) => skillReachesConnector('Asana', entry)).length;
    expect(fromDialog).toBeGreaterThan(0);
    expect(fromSheet).toBe(fromDialog);
  });
});

describe('a connected connector on a worker page', () => {
  it('offers Go to Marketplace (opening in a new tab), not Disconnect: the connection belongs to the whole account', () => {
    const page = readFileSync(new URL('./ToolsPage.tsx', import.meta.url), 'utf8');
    expect(page).toContain("label: 'Go to Marketplace', suffixIcon: 'ArrowSlantUp'");
    expect(page).toContain("window.open(MARKETPLACE_URL, '_blank', 'noopener,noreferrer')");
    expect(page).not.toContain("label: 'Disconnect'");
    expect(page).not.toContain('DisconnectDialog');
  });

  it('shows no job choice for a tool no job can use, and choosing no jobs unticks the tool instead of keeping "No jobs"', () => {
    const sheet = readFileSync(new URL('./ConnectorSheet.tsx', import.meta.url), 'utf8');
    expect(sheet).toContain('scope={worker && connected && jobsUsingTool(worker, app, item).length ?');
    expect(sheet).toContain('if (Array.isArray(next) && next.length === 0) {');
  });
});

describe('class names are not shared between the connector sheet and the change summary', () => {
  it('defines no `.cs-` class in both stylesheets: a shared name once put a border round the whole connector list', () => {
    const classes = (file: string) => new Set(readFileSync(new URL(file, import.meta.url), 'utf8').match(/\.(?:cs|chs)-[a-z0-9-]+/g) ?? []);
    const tools = classes('./tools.css');
    const versions = classes('../../../components/versions/versions.css');
    const shared = [...tools].filter((name) => versions.has(name));
    expect(shared).toEqual([]);
    // The change summary has its own prefix.
    expect([...versions].every((name) => name.startsWith('.chs-'))).toBe(true);
  });
});

