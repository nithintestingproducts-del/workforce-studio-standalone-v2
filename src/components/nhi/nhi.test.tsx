import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { initialState } from '../../lib/studio/model';
import { jobNhi, NHI_ADMIN, workerNhi } from '../../lib/studio/nhi';
import { NhiCard } from './NhiCard';

const css = readFileSync(new URL('./nhi.css', import.meta.url), 'utf8');
const state = initialState();
const render = (nhi: Parameters<typeof NhiCard>[0]['nhi'], props: { label?: string; variant?: 'text' | 'icon' | 'nav' } = {}) => renderToStaticMarkup(<NhiCard nhi={nhi} {...props} />);

describe('The identity button', () => {
  it('is the Dew secondary button with the fingerprint, labelled Identity, in a page', () => {
    const out = render(workerNhi(state, 'tr'));
    expect(out).toContain('>Identity<');
    expect(out).toContain('aria-label="Identity for Ticket Resolver"');
    expect(out).not.toContain('nhi-badge');
  });

  it('is the bare fingerprint icon button in the left navigation, where there is no room for a label', () => {
    const out = render(workerNhi(state, 'tr'), { variant: 'icon' });
    expect(out).toContain('aria-label="Identity for Ticket Resolver"');
    expect(out).not.toContain('>Identity<');
  });

  it('is the small labelled button with the fingerprint in the worker card in the left navigation', () => {
    const out = render(workerNhi(state, 'tr'), { variant: 'nav' });
    expect(out).toContain('>Identity<');
    expect(out).toContain('aria-label="Identity for Ticket Resolver"');
    expect(readFileSync(new URL('../../routes/discover/nav/WorkerSidebar.tsx', import.meta.url), 'utf8')).toContain('variant="nav"');
  });

  it('calls the row Execution mode, not Runs as', () => {
    const src = readFileSync(new URL('./NhiCard.tsx', import.meta.url), 'utf8');
    expect(src).toContain('<Row label="Execution mode">');
    expect(src).not.toContain('Runs as');
  });

  it('takes a name of its own, so a job button says the job and not the worker', () => {
    expect(render(jobNhi(state, 'tr', 0)!, { label: 'Identity for Incident Deflection' })).toContain('aria-label="Identity for Incident Deflection"');
  });

  it('stays shut until it is hovered or focused, so the page is not covered on load', () => {
    const out = render(workerNhi(state, 'tr'));
    expect(out).not.toContain('nhi-card');
    expect(out).toContain('aria-expanded="false"');
  });
});

describe('The card it opens', () => {
  it('answers who it runs as, under which role, and what that lets it touch', () => {
    const nhi = workerNhi(state, 'tr');
    expect(nhi.mode).toBe('Autonomous');
    expect(nhi.role).toBe('DW-TR-ReadWrite');
    expect(nhi.workspace).toBe('IT Support');
  });

  it('sends you to the admin app rather than pretending the Studio can change a role', () => {
    expect(workerNhi(state, 'tr').href.startsWith(NHI_ADMIN)).toBe(true);
    expect(jobNhi(state, 'tr', 0)!.href.startsWith(NHI_ADMIN)).toBe(true);
  });

  it('is compact, with depth from two shadows: the card on the worker card shadow, the block on shadow-xs', () => {
    expect(css).toMatch(/\.nhi-card \{[^}]*width: 320px/);
    expect(css).toMatch(/\.nhi-card \{[^}]*max-width: calc\(100vw/);
    expect(css).toMatch(/\.nhi-card \{[^}]*box-shadow: 0 1px 0\.75px var\(--color-shadow-10\), 0 1px 0\.5px var\(--color-shadow-5\)/);
    expect(css).toMatch(/\.nhi-reach \{[^}]*box-shadow: 1px 1px 2px var\(--color-shadow-5\)/);
    expect(css).toMatch(/\.nhi-row code \{[^}]*overflow-wrap: anywhere/);
  });

  it('is the only surface: Dew\'s own wrapper is stripped so no second layer shows behind the card', () => {
    expect(css).toMatch(/\.nhi-pop\.nhi-pop \{[^}]*padding: 0[^}]*background: transparent[^}]*box-shadow: none/);
  });

  it('moves smoothly, on opacity and transform only, and gently under reduced motion', () => {
    expect(css).toMatch(/\.nhi-card \{[^}]*animation: nhi-in 190ms/);
    // The way out is the app's shared .is-closing fade, so this card leaves like every other popover.
    const motion = readFileSync(new URL('../../styles/motion.css', import.meta.url), 'utf8');
    expect(motion).toMatch(/\.is-closing \{[^}]*m-fade-out var\(--dur-exit\)/);
    expect(readFileSync(new URL('./NhiCard.tsx', import.meta.url), 'utf8')).toContain('const EXIT_MS = 160');
    const frames = css.match(/@keyframes nhi-in \{[\s\S]*?\n\}/g)!.join('');
    expect(frames).not.toMatch(/(width|height|top|left|margin|padding)\s*:/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*nhi-fade/);
  });

  it('lets go of the button once the card is gone, so a mouse click never leaves it lit', () => {
    const src = readFileSync(new URL('./NhiCard.tsx', import.meta.url), 'utf8');
    // Only keyboard focus opens it, because Dew hands focus back to the button after a click in the card.
    expect(src).toContain("matches(':focus-visible')) show()");
    // The blur waits a frame, since Dew restores focus after the card unmounts. It leaves keyboard focus alone.
    expect(src).toMatch(/requestAnimationFrame[\s\S]*document\.activeElement === el && !el\.matches\(':focus-visible'\)\) el\.blur\(\)/);
    // Clicking the button while the pointer is on it must not shut the card under the cursor.
    expect(src).toContain("button.current?.matches(':hover')");
  });

  it('has one primary button, "Take me there", and two blocks above it: no Copy role, no live status', () => {
    expect(css).toMatch(/\.nhi-foot \{[^}]*grid-template-columns: 1fr;/);
    const src = readFileSync(new URL('./NhiCard.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/variant="primary"[\s\S]{0,120}suffixIcon="ArrowSlantUp"/);
    expect(src).toContain('Take me there');
    expect(src).not.toContain('>{copied ?');
    expect(src).not.toContain('Not live yet</span>');
    expect(src).not.toContain('className={`nhi-state');
    expect(src).toContain('className="nhi-rows"');
    expect(src).toContain('className="nhi-reach"');
  });

  it('hangs at the far right of a job header, clear of the job title', () => {
    const jobs = readFileSync(new URL('../../routes/discover/jobs/jobs.css', import.meta.url), 'utf8');
    expect(jobs).toMatch(/\.jb-dhead \.jb-id \{[^}]*margin-left: auto/);
  });

  it('sits in the left navigation worker card, and drops under the avatar when the sidebar is icons only', () => {
    const nav = readFileSync(new URL('../../routes/discover/nav/nav.css', import.meta.url), 'utf8');
    // Figma 373:10007: a 24px button, 12px from the right edge, centred in the 40px status row.
    expect(nav).toMatch(/\.dsc-wnav-id \{ position: absolute; right: 12px; bottom: 8px/);
    expect(nav).toMatch(/\.dsc-wnav-id \{ position: static; margin-top: var\(--spacing-075\)/);
  });
});
