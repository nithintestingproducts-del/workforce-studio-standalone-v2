import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('opening a worker from the Crew list', () => {
  it('the card has a white face of its own that fades in, and nothing is clipped while the icon and name fly in', () => {
    const css = read('./nav.css');
    expect(css).toContain('.dsc-wnav-card-bg');
    expect(css).toContain('.dsc-wnav-card.is-morph { overflow: visible; }');
    expect(read('./WorkerSidebar.tsx')).toContain('className="dsc-wnav-card-bg"');
    // The face fades in; it does not grow out of the row, so only the icon seems to travel.
    expect(read('./workerMorph.ts')).toContain("face.style.opacity = '0'");
    // The icon frame has no fill or border; its soft drop shadow follows the icon (Figma 439:15442).
    expect(css).toMatch(/\.dsc-wnav-frame \{[^}]*filter: drop-shadow\(0 4px 8px var\(--color-shadow-10/);
  });

  it('only Crew rows morph, Back plays the return, and both pages pick the motion up as they render', () => {
    expect(read('./StudioSidebar.tsx')).toContain('morph={id}');
    expect(read('./StudioSidebar.tsx')).toContain('playReturn(aside.current)');
    expect(read('./WorkerSidebar.tsx')).toContain('playOpen(worker, aside.current)');
    expect(read('./WorkerSidebar.tsx')).toContain("go(event, '/discover/overview', undefined, worker)");
  });

  it('Back plays the same morph in reverse: the icon and name fly down into their Crew row, and the list does not clip them', () => {
    const src = read('./workerMorph.ts');
    expect(src).not.toContain('dsc-nav-ghost');
    expect(src).toContain("aside.classList.add('is-morphing')");
    expect(read('./nav.css')).toContain('.dsc-sidebar.is-morphing .dsc-sidebar-scroll { overflow: visible; }');
  });

  it('flies the icon as drawn, not its box, so it does not jump in size between the row and the top', () => {
    const src = read('./workerMorph.ts');
    expect(src).toContain('const glyphBox');
    expect(src).toContain('naturalWidth');
    expect(src).toContain('el.style.transformOrigin');
  });

  it('the sidebar you leave crossfades under the new one instead of vanishing, and the selected item is a pale blue card', () => {
    const src = read('./workerMorph.ts');
    expect(src).toContain("copy.classList.add('dsc-sidebar-swap')");
    expect(src).toContain("aside.classList.add('is-swapping')");
    expect(read('./nav.css')).toContain('.dsc-sidebar.is-swapping { position: relative; z-index: 1; background: transparent; }');
    const shell = read('../discover.css');
    expect(shell).toMatch(/\.dsc-nav-link\.is-active \{[^}]*background: var\(--color-fill-semantic-info-mildest\);/);
    expect(shell).toMatch(/\.dsc-sidebar \{[^}]*background: var\(--color-fill-container\);/);
  });

  it('moves only transform and opacity, on a spring, and respects reduced motion', () => {
    const src = read('./workerMorph.ts');
    expect(src).toContain("type: 'spring'");
    expect(src).toContain('prefers-reduced-motion: reduce');
    expect(src).not.toMatch(/animate\([^)]*\{\s*(width|height|top|left)\s*:/);
    expect(src).not.toContain('startViewTransition');
  });
});

describe('the Crew list in the Studio navigation', () => {
  it('is one Crew on one line, with a separator before the two that go live on their own', () => {
    const side = read('./StudioSidebar.tsx');
    expect(side).not.toContain('nested');
    expect(side).toContain('<NavSep />');
    expect(read('./nav.css')).toContain('.dsc-nav-sep { list-style: none; height: 1px;');
    expect(read('../discover.css')).toMatch(/\.dsc-sidebar-divider \{\s*height: 1px;/);
    // The Demo Setup card no longer offers a navigation choice.
    expect(read('./StateCard.tsx')).not.toContain('Navigation');
  });
});

describe('the Deploy item in a worker navigation', () => {
  it('uses the rocket, drawn at the same size and colour as the other icons', () => {
    expect(read('./WorkerSidebar.tsx')).toContain("page === 'channels' || page === 'go-live' ? <RocketIcon />");
    const icon = read('./RocketIcon.tsx');
    expect(icon).toContain('width="20" height="20"');
    expect(icon).toContain('var(--color-icon-secondary)');
  });
});

describe('a log opened from a worker stays in that worker', () => {
  it('opens under the worker route, so its sidebar stays and Logs stays selected', () => {
    const app = read('../../../App.tsx');
    expect(app).toContain('path="agents/:agentId/logs/:conversationId"');
    for (const file of ['../worker/WorkerLogs.tsx', '../worker/page/LogsTab.tsx']) {
      const src = read(file);
      expect(src, file).toContain('/discover/agents/${agentId}/logs/');
      expect(src, file).not.toContain('/discover/conversations/');
    }
    // The breadcrumb goes back to that worker's own Logs.
    expect(read('../pages/ConversationTracePage.tsx')).toContain('/discover/agents/${agentId}/logs');
  });
});

describe('Logs and traces follow the review comments', () => {
  it('the Logs list is the shared conversation table: no SOP or Cited columns, and Resolved / Escalated in place of Closed, Handed over and Stopped', () => {
    const src = read('../worker/WorkerLogs.tsx');
    expect(src).toContain('<LogsTable worker="tr"');
    const table = read('../logs/LogsTable.tsx');
    for (const gone of ['SOP followed', 'Cited', 'Handed over', 'Guardrail', 'Outcome']) expect(table, gone).not.toContain(gone);
    for (const col of ['Time', 'Conversation ID', 'Requester', 'Status']) expect(table, col).toContain(`>${col}</th>`);
  });

  it('a trace has no Similar escalations card, no Copy link, no Intent wording, and colours that mean something', () => {
    const parts = read('../trace/TraceParts.tsx');
    expect(parts).not.toContain('Similar escalations');
    expect(parts).not.toContain('Copy link');
    expect(parts).not.toContain('is-highlight');
    expect(parts).toContain("percent >= 90 ? 'success' : percent >= 70 ? 'warning' : 'danger'");
    for (const file of ['../trace/data.ts', '../trace/workerTraces.ts']) {
      const data = read(file);
      expect(data, file).not.toContain('Intent identified');
      expect(data, file).toContain('Worker and job identified');
    }
    // The status tag sits on the title line.
    expect(parts).toContain('dsc-trace-titlerow');
  });

  it('a trace shows no latency, and its warning and result boxes keep the colour on the background and black text', () => {
    for (const file of ['../trace/data.ts', '../trace/workerTraces.ts']) {
      const data = read(file);
      expect(data, file).not.toMatch(/latency/i);
      expect(data, file).not.toMatch(/meta: '\+[0-9.]+m?s'/);
    }
    const css = read('../discover.css');
    const rule = (selector: string) => css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)));
    for (const selector of ['.dsc-trace-box.is-amber {', '.dsc-trace-box.is-green {', '.dsc-trace-box.is-purple {']) expect(rule(selector), selector).toContain('color: var(--color-text-primary)');
    expect(rule('.dsc-trace-root-body,\n.dsc-trace-root-fix {')).toContain('color: var(--color-text-primary)');
  });

  it('a trace has a small secondary View in Inbox button at the top right of its header', () => {
    const parts = read('../trace/TraceParts.tsx');
    expect(parts).toContain('variant="secondary" size="mini"');
    expect(parts).toContain('View in Inbox');
    expect(parts).toContain('actions={');
  });
});
