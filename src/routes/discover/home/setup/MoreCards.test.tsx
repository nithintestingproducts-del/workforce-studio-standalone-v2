import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COPY, MORE, WORKERS } from './mock';
import { MORE_TITLE_ID, MoreCards, MoreCardsSkeleton } from './MoreCards';
import { textOf } from './setup-path.fixture';

const html = renderToStaticMarkup(<MoreCards copy={COPY.chapter3} items={MORE} workers={WORKERS} onAdd={() => undefined} />);
const text = textOf(html);

describe('MoreCards (chapter 3)', () => {
  it('is a section labelled by its h2, with the chip, eyebrow and lead word for word', () => {
    expect(html).toContain(`aria-labelledby="${MORE_TITLE_ID}"`);
    expect(html).toContain(`<h2 id="${MORE_TITLE_ID}"`);
    expect([...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]))).toEqual([2]);
    expect(html).toMatch(/ps-chapter__num[^>]*>3</);
    for (const s of [COPY.chapter3.eyebrow, COPY.chapter3.title, COPY.chapter3.lead]) expect(text).toContain(s);
    expect(text).toContain('Then add more');
  });

  it('shows three cards, each with a name, headline, wait line, body and the add button', () => {
    expect(html.match(/ps-more__card/g)).toHaveLength(3);
    for (const item of MORE) {
      for (const s of [item.name, item.headline, item.wait, item.body]) expect(text).toContain(s);
    }
    expect(text).toContain('424 requests a month for software access and installs');
    expect(text).toContain('People wait about 1 day 4 hours for access.');
    expect(html.match(/<button[^>]*>Add after Ticket Resolver<\/button>/g)).toHaveLength(3);
  });

  it('names the worker for each button, and uses the secondary (white) button', () => {
    for (const item of MORE) expect(html).toContain(`aria-describedby="ps-more-name-${item.workerKey}"`);
    expect(html.match(/ps-btn ps-btn--white/g)).toHaveLength(3);
    expect(html).not.toContain('ps-btn--primary');
  });

  it('has a skeleton that is hidden from assistive tech and has no heading', () => {
    const sk = renderToStaticMarkup(<MoreCardsSkeleton />);
    expect(sk).toContain('aria-hidden="true"');
    expect(sk).not.toMatch(/<h[1-6]/);
    expect(sk.match(/ps-path-sk--more/g)).toHaveLength(3);
  });
});
