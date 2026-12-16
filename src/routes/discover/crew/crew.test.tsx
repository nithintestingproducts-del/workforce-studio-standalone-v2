import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { dispatchStudio } from '../../../lib/studio';
import RosterPage from '../pages/RosterPage';

const render = (view?: 'cards' | 'tree' | 'marketplace') => renderToStaticMarkup(<MemoryRouter><RosterPage initialView={view} /></MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('The Crew page is a tree: Concierge on top, three working workers below, and Knowledge Curator apart', () => {
  it('the Org view has Concierge as the root and the three working workers in one level under it', () => {
    const html = render('cards');
    expect(html).toContain('class="ct-levels"');
    const root = html.indexOf('class="ct-level is-root"');
    const kids = html.indexOf('class="ct-level is-kids"');
    expect(root).toBeGreaterThan(-1);
    expect(kids).toBeGreaterThan(root);
    expect(text(html.slice(root, kids))).toContain('Employee Concierge');
    const support = html.indexOf('class="ct-support"');
    const level = text(html.slice(kids, support));
    for (const name of ['Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(level).toContain(name);
    expect(html.match(/class="ct-card is-portrait/g)).toHaveLength(8);
  });

  it('puts Knowledge Curator and Freshworker on their own below, as supporting, with no wire to the tree', () => {
    const html = render('cards');
    const kids = html.slice(html.indexOf('class="ct-level is-kids"'), html.indexOf('class="ct-support"'));
    expect(kids).not.toContain('Knowledge Curator');
    expect(kids).not.toContain('Freshworker');
    const support = text(html.slice(html.indexOf('class="ct-support"')));
    expect(support).toContain('Supporting');
    expect(support).toContain('Knowledge Curator');
    expect(support).toContain('Freshworker');
    expect(support).toContain('Take no work from Employee Concierge');
    expect(support).toContain('helps your agents inside their tickets');
    // Both are reached from their cards.
    expect(html).toContain('href="/discover/agents/my-concierge/overview"');
  });

  it('offers Cards and Tree, hides the classic spine, and drops the old map', () => {
    const out = text(render());
    for (const view of ['Cards', 'Tree']) expect(out).toContain(view);
    for (const hidden of ['Browse', 'Org', 'List']) expect(out).not.toContain(hidden);
    expect(out).not.toContain('Map');
  });

  it('removes the eyebrow, the fleet line, the status counts and the long roster', () => {
    const html = render();
    const out = text(html);
    expect(html).not.toContain('ui-page-eyebrow');
    for (const gone of ['Working fleet', 'hrs this month', 'ready to start', 'setting up', 'on Enterprise', 'On your plan, not started', 'Problem Finder', 'Upgrade to Enterprise']) expect(out).not.toContain(gone);
  });

  it('keeps hover behind a hover-capable pointer and respects reduced motion', () => {
    const css = readFileSync(new URL('./crew.css', import.meta.url), 'utf8');
    const outside = css.replace(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/g, '').replace(/@media \(hover: hover\) and \(pointer: fine\) \{[^\n]*\}\s*\}/g, '');
    expect(outside).not.toMatch(/:hover/);
    expect(css).toContain('prefers-reduced-motion: no-preference');
    expect(render()).not.toMatch(/—/);
    // Flat colour behind every portrait: no gradients on the cards.
    expect(css.slice(css.indexOf('.ct-art {'), css.indexOf('.ct-art > *'))).not.toContain('gradient');
  });
});
