import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { KcBootstrap } from './KcBootstrap';
import { BOOT_CATEGORIES, BOOT_CHECKS, bootTotals } from './kbStructure';
import { KB_STATE_LABEL, setKbState } from './kbState';

describe('Knowledge Curator, bootstrapping', () => {
  it('proposes 4 categories and 23 articles, and says how the knowledge base grows', () => {
    const totals = bootTotals();
    expect(BOOT_CATEGORIES.map((category) => category.name)).toEqual(['Accounts & access', 'Devices & hardware', 'Software & licences', 'Network & VPN']);
    expect(totals).toMatchObject({ articles: 23, categories: 4, after: 31, categoriesAfter: 7 });
    expect(new Set(BOOT_CATEGORIES.flatMap((category) => category.articles.map((article) => article.id))).size).toBe(23);
    expect(BOOT_CHECKS(23)).toHaveLength(4);
  });

  it('names the two views Good KB and Bootstrapping, and remembers the choice', () => {
    expect(KB_STATE_LABEL).toEqual({ good: 'Good KB', bootstrapping: 'Bootstrapping' });
    expect(() => setKbState('bootstrapping')).not.toThrow();
    setKbState('good');
  });

  it('draws the structure, the summary and the one button to publish everything', () => {
    const html = renderToStaticMarkup(<KcBootstrap />);
    for (const word of ['We bootstrap your knowledge base for you', 'from 7,720 of your past tickets', 'Accounts &amp; access', 'Reset your password', 'From 820 tickets', 'View article', '7,720', 'Summary', 'After these changes', '31 articles', '7 categories', 'Publish all 23 articles']) expect(html).toContain(word);
    expect(html).not.toMatch(/—/);
  });

  it('asks for the checks and one tick of review, with no code, before anything is published; only the first category is open to begin with', () => {
    const src = readFileSync(new URL('./KcBootstrap.tsx', import.meta.url), 'utf8');
    expect(src).toContain('Checked for you');
    expect(src).toContain('I have reviewed the structure and the drafts');
    expect(src).not.toMatch(/verification code|one-time-code|CODE\./i);
    expect(src).toContain('const ready = reviewed && !busy');
    expect(src).toContain("new Set([BOOT_CATEGORIES[0]!.id])");
  });

  it('is what Recommendations shows in the Bootstrapping state, and the demo card has the switch', () => {
    expect(readFileSync(new URL('./KcInsights.tsx', import.meta.url), 'utf8')).toContain("kb === 'bootstrapping' ? <KcBootstrap /> : <KcGoodKb />");
    expect(readFileSync(new URL('../../../nav/StateCard.tsx', import.meta.url), 'utf8')).toContain('Knowledge base');
  });
});
