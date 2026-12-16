import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PATH_ID } from './derive';
import { GoLivePath, GoLivePathSkeleton } from './GoLivePath';
import { COPY } from './mock';
import { makePathProps, textOf } from './setup-path.fixture';

const html = renderToStaticMarkup(<GoLivePath {...makePathProps()} />);

describe('GoLivePath', () => {
  it('is the scroll target and labelled by its h2', () => {
    expect(html).toContain(`id="${PATH_ID}"`);
    expect(html).toContain('aria-labelledby="ps-path-title"');
  });

  it('orders headings h2 chapter, h3 questions A and B', () => {
    const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => Number(m[1]));
    expect(levels).toEqual([2, 3, 3]);
  });

  it('shows the chapter copy and the question copy word for word', () => {
    const text = textOf(html);
    const chapter = COPY.chapter2;
    for (const s of [chapter.eyebrow, chapter.title, chapter.lead]) expect(text).toContain(s);
    for (const q of [chapter.relay, chapter.config]) {
      expect(text).toContain(q.title);
      expect(text).toContain(q.lead);
    }
    expect(html).toMatch(/ps-chapter__num[^>]*>2</);
    for (const letter of ['A', 'B']) expect(html).toContain(`ps-pq__chip" aria-hidden="true">${letter}</span>`);
    expect(html).not.toContain('ps-pq__chip" aria-hidden="true">C</span>');
  });

  it('shows the “All set” note only when every step is done, in a polite live slot that is always there', () => {
    expect(html).toContain('class="ps-allset" aria-live="polite"><div class="ps-allset__clip"></div>');
    expect(html).not.toContain('ps-allset__note');
    expect(textOf(html)).not.toContain('All set.');
    const done = renderToStaticMarkup(<GoLivePath {...makePathProps(['conc', 'tr', 'hand'])} />);
    expect(done).toContain('class="ps-allset__clip"><p class="ps-allset__note"><strong>All set.</strong> Ticket Resolver starts on “Ask me first”, so nothing happens without your yes.</p>');
    const partly = renderToStaticMarkup(<GoLivePath {...makePathProps(['conc', 'tr'])} />);
    expect(partly).not.toContain('ps-allset__note');
  });

  it('has exactly three set-up rows and a “0 of 3 done” counter', () => {
    expect(html.match(/ps-cfg__row/g)).toHaveLength(3);
    expect(textOf(html)).toContain('0 of 3 done');
    expect(textOf(renderToStaticMarkup(<GoLivePath {...makePathProps(['tr'])} />))).toContain('1 of 3 done');
  });

  it('no longer holds the problem card or the next workers (chapters 1 and 3 own them)', () => {
    const text = textOf(html);
    expect(text).not.toContain('Software Handler');
    expect(text).not.toContain('Your biggest problem');
    expect(html).not.toContain('<h4');
    expect(html).not.toContain('ps-next');
    expect(html).not.toContain('ps-focus');
  });

  it('has a skeleton that is hidden from assistive tech and has no heading', () => {
    const sk = renderToStaticMarkup(<GoLivePathSkeleton />);
    expect(sk).toContain('aria-hidden="true"');
    expect(sk).not.toMatch(/<h[1-6]/);
    expect(sk).not.toContain(`id="${PATH_ID}"`);
  });
});
