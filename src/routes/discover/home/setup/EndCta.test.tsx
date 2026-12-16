import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EndCta } from './EndCta';
import { COPY } from './mock';

const html = renderToStaticMarkup(<EndCta {...COPY.endCta} onStart={() => undefined} />);

describe('EndCta', () => {
  it('has the closing copy word for word and one primary button', () => {
    expect(html).toContain('Ready to start with Ticket Resolver?');
    expect(html).toContain('About 11 minutes. It starts on “Ask me first”, so nothing happens without your yes.');
    expect(html.match(/<button[^>]*ps-btn--primary[^>]*>Start the set-up<\/button>/g)).toHaveLength(1);
  });

  it('is a section labelled by its h2', () => {
    expect(html).toContain('aria-labelledby="ps-endcta-title"');
    expect(html).toMatch(/<h2 id="ps-endcta-title"/);
  });
});
