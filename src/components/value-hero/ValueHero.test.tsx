import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS as A } from '../../lib/roi/config';
import { crewHero, workerHero, type HeroView } from '../../lib/roi/heroView';
import { crewValue, spendView, workerSpendRows, workerValue } from '../../lib/roi/value';
import { ValueHero, type ValueHeroProps } from './ValueHero';

const css = readFileSync(new URL('./value-hero.css', import.meta.url), 'utf8');

const crewView = (): HeroView => crewHero(crewValue('30', A), A, spendView('30', A));
const workerView = (): HeroView => workerHero(workerValue('conc', '30', A), A, workerSpendRows('conc', '30', A));

function render(view: HeroView, props: Partial<ValueHeroProps> = {}): string {
  return renderToStaticMarkup(<ValueHero view={view} {...props} />);
}

describe('ValueHero structure', () => {
  it('the ledger is a real dl and is not hidden; the facts block is hidden', () => {
    const out = render(crewView());
    const dl = out.slice(out.indexOf('<dl'), out.indexOf('</dl>'));
    expect(dl.startsWith('<dl class="vh-ledger"')).toBe(true);
    expect(dl).toContain('<dt>');
    expect(dl).toContain('<dd>');
    expect(dl).not.toContain('aria-hidden');
    expect(out).toContain('class="vh-facts-row" data-count="2" aria-hidden="true"');
  });

  it('one polite, atomic summary covers only the hidden facts, never the ledger or meta', () => {
    const view = crewView();
    const out = render(view);
    expect(out).toContain('<p class="vh-sr" aria-live="polite" aria-atomic="true">');
    const summary = out.split('aria-atomic="true">')[1].split('</p>')[0];
    expect(summary).toBe(
      '487 hrs, your team got back to spend on other work. '
      + '3.0 FTE, about the same as 3.0 full-time people working for a month.',
    );
    for (const row of view.ledger) expect(summary).not.toContain(row.value.replace("'", '&#x27;'));
    for (const t of ['$17,302', '$5,100', '339%', 'Paid for itself']) expect(summary).not.toContain(t);
  });

  it('the ledger reads time saved, what the crew costed (no minus), then Saved with its own border and the success colour', () => {
    const out = render(crewView());
    expect(out).toContain('<div class="vh-ledger-row"><dt>Your team&#x27;s time saved<small>487 hours at $46 an hour</small></dt><dd>$22,402</dd></div>');
    expect(out).toContain('<div class="vh-ledger-row"><dt>What the crew costed<small>Plan fees for 3 workers</small></dt><dd>$5,100</dd></div>');
    expect(out).toContain('<div class="vh-ledger-row is-sum"><dt>Saved<small>after paying for the crew</small></dt><dd>$17,302</dd></div>');
    expect(out).not.toContain('−$');
    expect(crewView().ledger).toHaveLength(3);
    expect(out).not.toContain('<hr');
    expect(css).toMatch(/\.vh-ledger-row\.is-sum \{[^}]*border-top: 1px solid var\(--color-boundary-border-milder\)/);
    expect(css).toMatch(/\.vh-ledger-row\.is-sum dd \{[^}]*color: var\(--color-text-semantic-success\)/);
  });

  it('two facts, hours then full-time people, side by side with no rule between them', () => {
    expect(crewView().facts.map((f) => f.accent)).toEqual(['gradient', 'ink']);
    expect(workerView().facts).toHaveLength(2);
    expect(css).toMatch(/\.vh-body \{[^}]*display: flex/);
    expect(css).toMatch(/\.vh-facts-row \{[^}]*display: flex/);
    expect(css).toMatch(/\.vh-ledger-panel \{[^}]*flex: 0 0 380px/);
    expect(css).not.toMatch(/border-left/);
    expect(css).not.toContain('--tint-line');
    // The small brand glow stays: decoration only, never takes a click, and sits under the content.
    expect(css).toMatch(/\.vh::before \{[^}]*radial-gradient/);
    expect(css).toMatch(/\.vh::before \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.vh > \* \{ position: relative; \}/);
  });

  it('the card matches Figma: 24/36 padding, gap 40, gradient at 106.6deg', () => {
    expect(css).toMatch(/\.vh \{[^}]*padding: var\(--spacing-300\) 36px/);
    expect(css).toMatch(/\.vh-body \{[^}]*gap: var\(--spacing-500\)/);
    expect(css).toContain('linear-gradient(106.6deg');
    expect(css).not.toContain('--fs-fact');
  });

  it('stacks below the container breakpoints: panel under the column, then the facts', () => {
    expect(css).toMatch(/@container \(max-width: 830px\)[\s\S]*flex-direction: column[\s\S]*\.vh-ledger-panel \{ flex: none; width: 100%/);
    expect(css).toMatch(/@container \(max-width: 490px\)[\s\S]*\.vh-facts-row \{ flex-direction: column/);
  });

  it('the figure can never overflow its column: it wraps instead of using nowrap', () => {
    const rule = css.match(/\.vh-fact-figure \{[^}]*\}/)?.[0] ?? '';
    expect(rule).not.toContain('nowrap');
    expect(rule).toContain('overflow-wrap: anywhere');
    expect(rule).toContain('max-width: 100%');
  });
});

describe('ValueHero name and actions', () => {
  it('names itself from the view label by default', () => {
    const out = render(crewView());
    expect(out).toContain('aria-label="What your crew saved"');
    expect(out).not.toContain('aria-labelledby');
  });

  it('labelledBy swaps aria-label for aria-labelledby', () => {
    const out = render(crewView(), { labelledBy: 'home-heading' });
    expect(out).toContain('aria-labelledby="home-heading"');
    expect(out).not.toContain('aria-label=');
  });

  it('shows "How we calculate this" only when onExplain, in the left column and not the ledger', () => {
    expect(render(crewView())).not.toContain('How we calculate this');
    const out = render(crewView(), { onExplain: () => undefined });
    expect(out).toContain('How we calculate this');
    const main = out.slice(out.indexOf('vh-main'), out.indexOf('vh-ledger-panel'));
    expect(main).toContain('How we calculate this');
    expect(out.slice(out.indexOf('vh-ledger-panel'))).not.toContain('How we calculate this');
  });

  it('renders badge and links in a row above the card', () => {
    const out = render(crewView(), { badge: <b>Estimate</b>, links: <a href="/v">See Value</a> });
    expect(out).toContain('<div class="vh-badge"><b>Estimate</b></div>');
    expect(out).toContain('<a href="/v">See Value</a>');
    expect(out.indexOf('See Value')).toBeLessThan(out.indexOf('<section'));
    expect(out.indexOf('vh-badge')).toBeLessThan(out.indexOf('<section'));
  });

  it('no badge or links, no header row', () => {
    expect(render(crewView())).not.toContain('vh-head');
  });
});

describe('ValueHero meta line', () => {
  it('sits outside and directly under the card', () => {
    const out = render(crewView());
    expect(out).toContain('<p class="vh-meta">339% return on investment · Paid for itself in 7 days</p>');
    expect(out.indexOf('</section>')).toBeLessThan(out.indexOf('vh-meta'));
    const card = out.slice(out.indexOf('<section'), out.indexOf('</section>'));
    expect(card).not.toContain('339%');
    expect(out).not.toContain('vh-foot');
  });

  it('is absent when the view has no meta', () => {
    const { meta: _meta, ...rest } = crewView();
    expect(render(rest)).not.toContain('vh-meta');
  });
});

describe('ValueHero with the real builders', () => {
  it('crew view', () => {
    const out = render(crewView());
    for (const t of ['487 hrs', '3.0 FTE', 'What your crew saved', '$22,402', 'Plan fees for 3 workers', '$17,302']) {
      expect(out).toContain(t);
    }
  });

  it('worker view', () => {
    const out = render(workerView());
    for (const t of ['aria-label="What Employee Concierge saved"', '219 hrs', 'this worker got back for your team',
      'What it costed', 'Plan fee', 'Saved', 'after paying for this worker', '$7,674']) {
      expect(out).toContain(t);
    }
  });
});
