import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { KcEditContent } from './KcEditContent';
import { KcInsightsSetup } from './KcInsightsSetup';
import { ctaFor, kcRecs } from './kcRecs';
import { isExternalEdit } from './kcExternal';

const office = () => kcRecs().find((rec) => rec.title.includes('Office Bays'))!;

describe('Edit content for a document outside Freshservice', () => {
  it('makes Office Bays a Confluence edit, reviewed in Studio, with one change for each thing the article needs', () => {
    const rec = office();
    expect(rec.kind).toBe('edit');
    expect(rec.source).toBe('Confluence');
    expect(isExternalEdit(rec)).toBe(true);
    expect(ctaFor(rec)).toBe('Review content');
    expect(rec.edits!.map((change) => change.kind)).toEqual(['remove', 'remove', 'add', 'add', 'edit', 'edit']);
  });

  it('keeps Go to article for Freshservice articles, and for new content', () => {
    const others = kcRecs().filter((rec) => rec.kind === 'edit' && rec.source === 'Freshservice');
    expect(others.length).toBeGreaterThan(0);
    for (const rec of others) expect(ctaFor(rec)).toBe('Go to article');
    expect(ctaFor({ kind: 'new', source: 'Freshservice' })).toBe('Go to article');
  });

  it('shows the page as in the design: the article, where it lives, then each change with its reasoning', () => {
    const html = renderToStaticMarkup(<KcEditContent rec={office()} onBack={() => undefined} />);
    for (const word of ['Edit content - Troubleshooting Network Connectivity Issues in Office Bays', 'Confluence', 'Go to document', 'Change 1', 'Change 6', 'Suggested removal', 'Suggested addition', 'Suggested edit', 'Copy', 'Reasoning', 'Suggestion based on', '14 tickets']) expect(html).toContain(word);
    expect(html).not.toContain('—');
  });
});

describe('Recommendations before go-live', () => {
  it('is called Recommendations, with the picture and a line on what will appear', () => {
    const html = renderToStaticMarkup(<KcInsightsSetup />);
    expect(html).toContain('Recommendations are on their way');
    expect(html).not.toContain('Insights are on their way');
    expect(html).toContain('<img');
  });
});
