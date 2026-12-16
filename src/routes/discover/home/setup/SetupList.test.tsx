import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CONFIG, HANDOFF_AVATAR, LABEL_TEXT, WORKERS } from './mock';
import { SetupCounter, SetupList } from './SetupList';
import { makeState, textOf } from './setup-path.fixture';
import { progressLabel } from './derive';
import type { ConfigId } from './types';

const list = (done: ConfigId[]) =>
  renderToStaticMarkup(
    <SetupList
      items={CONFIG}
      workers={WORKERS}
      handoffAvatar={HANDOFF_AVATAR}
      isDone={(id) => done.includes(id)}
      onSetUp={() => undefined}
      doneLabel="Done"
      setUpLabel="Set up"
      estimateLabel={LABEL_TEXT.estimate}
    />,
  );

const counter = (done: ConfigId[]) =>
  renderToStaticMarkup(<SetupCounter doneCount={done.length} total={3} progress={progressLabel(makeState(done))} />);

describe('SetupCounter', () => {
  it('is a polite live region that reads "N of 3 done"', () => {
    const html = counter(['conc', 'tr']);
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain('<span class="ps-sr">2 of 3 done</span>');
    expect(textOf(html)).toContain('2 of 3 done');
  });

  it('keeps the animated number out of the live region text', () => {
    expect(counter([])).toContain('<span aria-hidden="true">');
  });

  it('is blue until 3 of 3, then green', () => {
    expect(counter(['conc'])).toContain('ps-pill--blue');
    expect(counter(['conc'])).not.toContain('ps-pill--ok');
    expect(counter(['conc', 'tr', 'hand'])).toContain('ps-pill--ok');
  });
});

describe('SetupList', () => {
  it('shows three rows with eyebrow, body, tags and estimated minutes', () => {
    const html = list([]);
    expect(html.match(/ps-cfg__row/g)).toHaveLength(3);
    const text = textOf(html);
    expect(text).toContain('Ticket Resolver · What it can use');
    expect(text).toContain('Connect your knowledge base and Microsoft Entra ID. Keep it on “Ask me first”.');
    expect(text).toContain('Knowledge base');
    expect(text).toContain('7 min');
    expect(text).toContain('estimate');
  });

  it('shows Set up buttons and no Done pill when nothing is done', () => {
    const html = list([]);
    expect(html.match(/>Set up</g)).toHaveLength(3);
    expect(html).not.toContain('ps-cfg__done');
    expect(html).toContain('aria-label="Set up Ticket Resolver"');
  });

  it('flips a done row to a Done pill and mutes it', () => {
    const html = list(['tr']);
    expect(html.match(/ps-cfg__done/g)).toHaveLength(1);
    expect(html).toContain('is-done');
    expect(html.match(/is-done/g)).toHaveLength(1);
    expect(textOf(html)).toContain('Done');
    expect(html.match(/>Set up</g)).toHaveLength(2);
  });

  it('uses the handoff avatar on the Handoff row', () => {
    expect(list([])).toContain(HANDOFF_AVATAR.glyph);
  });
});
