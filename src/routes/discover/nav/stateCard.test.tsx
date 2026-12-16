import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import StudioSidebar from './StudioSidebar';
import { NavItem } from './NavBits';
import WorkerSidebar from './WorkerSidebar';

// Both sidebars need the shell's context; the card is mounted by the shell, so these checks are on what the sidebars no longer hold.
describe('the sidebars are free of the display state', () => {
  it('has no Deploy group and no state selector in the Studio sidebar source', async () => {
    const src = (await import('./StudioSidebar?raw')).default as string;
    expect(src).not.toContain('/discover/deploy');
    expect(src).not.toContain('StageSelect');
    expect(src).not.toContain('Display state');
  });
  it('has no state selector in the worker sidebar source', async () => {
    const src = (await import('./WorkerSidebar?raw')).default as string;
    expect(src).not.toContain('StageSelect');
  });
  it('exports the sidebars', () => {
    expect(typeof StudioSidebar).toBe('function');
    expect(typeof WorkerSidebar).toBe('function');
    expect(renderToStaticMarkup(<MemoryRouter>{null}</MemoryRouter>)).toBe('');
  });
});

describe('status dots in the navigation', () => {
  const render = (badge: Parameters<typeof NavItem>[0]['badge']) => renderToStaticMarkup(<MemoryRouter><ul><NavItem to="/x" icon="Apps" label="Tools" badge={badge} /></ul></MemoryRouter>);

  it('a red dot, with its meaning for screen readers, replaces the "to choose" text', () => {
    const html = render({ label: '2 to choose', dot: 'red' });
    expect(html).toContain('dsc-nav-dot is-red');
    expect(html).toContain('aria-label="2 to choose"');
    expect(html).not.toContain('dsc-nav-badge');
  });

  it('a live worker is a green dot, with no numbers', () => {
    const html = render({ label: 'Live', dot: 'green' });
    expect(html).toContain('dsc-nav-dot is-green');
    expect(html).toContain('aria-label="Live"');
    expect(html).not.toContain('dsc-nav-text');
  });

  it('Human assist is no longer a navigation item: Freshworker is a worker in the navigation, and the old address goes to it', async () => {
    const src = (await import('./StudioSidebar?raw')).default as string;
    expect(src).not.toContain('Human assist"');
    expect(src).not.toContain('/discover/human-assist');
    // One Crew holds all six: a line separates the four that deploy together from the two that go live on their own.
    expect(src).toContain("const SEPARATE: WorkerId[] = ['mc', 'kc', 'aa', 'if'];");
    expect(src).toContain('<NavSep />');
    expect(src).not.toContain('Helpers');
    const app = (await import('../../../App?raw')).default as string;
    expect(app).toContain('path="human-assist" element={<Navigate to="/discover/agents/my-concierge/jobs" replace />}');
  });

  it('the Studio navigation says Digits, and View all Digits, and no longer has the worker counts when live', async () => {
    const src = (await import('./StudioSidebar?raw')).default as string;
    expect(src).toContain('label="Digits"');
    expect(src).toContain('label="View all Digits"');
    expect(src).not.toContain('label="Workers"');
    expect(src).toContain("dot: 'green'");
    expect(src).toContain("dot: 'red'");
  });
});

describe('the worker card in every navigation state', () => {
  it('keeps the name and the status words in the page for screen readers and the tooltip, and shows a dot in the rail', async () => {
    const tsx = (await import('./WorkerSidebar?raw')).default as string;
    const css = readFileSync(new URL('./nav.css', import.meta.url), 'utf8');
    expect(tsx).toContain('title={`${info.name}: ${statusText}`}');
    expect(tsx).toContain('className="dsc-wnav-status-text"');
    // 641 to 1099: the card is the avatar and a dot; the words stay in the page, only faded, and a peek puts them back.
    const rail = css.slice(css.indexOf('/* ---- Collapsed rail and peek'), css.indexOf('/* ---- The worker card, collapsed'));
    expect(rail).toMatch(/:not\(\.is-peek\) :is\(\.dsc-wnav-name, \.dsc-wnav-status-text\) \{ opacity: 0; \}/);
    expect(rail).toContain('.dsc-wnav-card .dsc-wnav-status');
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*\.dsc-sidebar-worker \.dsc-wnav-top[\s\S]*flex-direction: row/);
  });

  it('opens and closes the collapsed sidebar as one continuous move: one geometry, only the width and the words change', () => {
    const css = readFileSync(new URL('./nav.css', import.meta.url), 'utf8');
    // An explicit width at rest (nothing animates from auto), widened by the peek, over the page rather than into it.
    expect(css).toContain('width: var(--dsc-sidebar-rail); transition: width var(--pk)');
    expect(css).toContain('.dsc.is-rail .dsc-sidebar.is-peek { width: var(--dsc-sidebar);');
    // One left offset in both states: the same gutter and row padding, so the icons never move sideways.
    expect(css).toContain('.dsc.is-rail .dsc-sidebar .dsc-sidebar-scroll { padding: var(--spacing-150) var(--rail-gutter) var(--spacing-200);');
    expect(css).toContain('.dsc.is-rail .dsc-sidebar .dsc-nav-link { justify-content: flex-start; width: auto; padding: 0 var(--spacing-150); }');
    // Headings keep their height in the rail (faded, not removed), so no row jumps.
    expect(css).not.toMatch(/\(min-width: 641px\) and \(max-width: 1099px\) \{[\s\S]*dsc-nav-overline[^{]*\{ display: none/);
    // The avatar, card height and padding are interpolated, not swapped.
    expect(css).toContain('@property --wf');
    // The card follows the Figma card (439:15296): a 48px frame, the icon 24px high, 20px in from the top.
    expect(css).toContain('.dsc-wnav-card { --wf: 48px; --wi: 24px; }');
    expect(css).toMatch(/\.dsc-wnav-card \{[^}]*gap: var\(--spacing-100\);\s*padding: var\(--spacing-200\) var\(--spacing-200\) 0;/);
    // The card is flat; the frame has no fill or border, and its soft drop shadow follows the icon.
    expect(css).toMatch(/\.dsc-wnav-frame \{[^}]*filter: drop-shadow\(0 4px 8px var\(--color-shadow-10/);
    expect(css).toContain('--wf var(--pk), --wi var(--pk)');
    // Collapsed and live: a green dot on the worker, and a very small V3 (phones keep their own rules).
    expect(css).toContain('.dsc-wnav-card:has(.vs-live-btn)::after');
    expect(css).toMatch(/\.vs-live-btn \{[^}]*font-size: 12px/);
  });
});
