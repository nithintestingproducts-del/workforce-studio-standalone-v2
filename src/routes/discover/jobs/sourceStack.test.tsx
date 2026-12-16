import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { newSource } from '../../../lib/studio';
import { SourceStack } from './SourceStack';

const make = (...apps: string[]) => apps.map((app) => newSource(app));

describe('SourceStack', () => {
  it('shows a mark per source and both names for two sources', () => {
    const out = renderToStaticMarkup(<SourceStack sources={make('Freshservice', 'Confluence')} />);
    expect(out).toContain('Knowledge');
    expect(out.match(/jb-mark/g)?.length).toBeGreaterThanOrEqual(2);
    expect(out).not.toContain('jb-more');
  });
  it('collapses extra sources to +N', () => {
    const out = renderToStaticMarkup(<SourceStack sources={make('Freshservice', 'Confluence', 'Google Drive', 'Public website', 'SharePoint')} />);
    expect(out).toContain('+2');
    expect(out).toContain('and 4 more');
  });
  it('says nothing when there is none', () => {
    expect(renderToStaticMarkup(<SourceStack sources={[]} />)).not.toContain('No tool');
  });
});
