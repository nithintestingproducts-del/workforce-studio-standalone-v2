import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REPLAY_EMPTY, TicketReplay, TicketReplaySkeleton, type TicketReplayProps } from './TicketReplay';
import { COPY, LABEL_TEXT, REPLAY_TICKETS, WORKERS } from './mock';

const base: TicketReplayProps = {
  copy: COPY.replay,
  workers: WORKERS,
  tickets: REPLAY_TICKETS,
  selectedIndex: 0,
  replayKey: 0,
  replayRun: 'idle',
  summary: null,
  labels: LABEL_TEXT,
  onRun: () => undefined,
  onReview: () => undefined,
  onPick: () => undefined,
  onRetry: () => undefined,
};

const html = (patch: Partial<TicketReplayProps> = {}) => renderToStaticMarkup(<TicketReplay {...base} {...patch} />);

describe('TicketReplay', () => {
  it('has the sub heading and lead word for word', () => {
    const out = html();
    expect(out).toContain('Watch it handle your real tickets');
    expect(out).toContain('Pick one from last week. Left is what happened. Right is what Ticket Resolver would have done. Nothing is sent. It’s a replay.');
  });

  it('composes tabs, panel, trial and the note, under an h3 (the chapter owns the h2)', () => {
    const out = html();
    expect(out).toContain('<h3 class="ps-rp__sub" id="ps-replay-title">');
    expect(out).not.toContain('<h2');
    expect(out).toContain('role="tablist"');
    expect(out).toContain('role="tabpanel"');
    expect(out).toContain('Try it on the whole month');
    expect(out).toContain('Run the replay');
    expect(out).toContain('Replay on example tickets. Nothing was sent.');
    expect(out.indexOf('role="tabpanel"')).toBeLessThan(out.indexOf('ps-rp__trial'));
    expect(out.indexOf('ps-rp__trial')).toBeLessThan(out.indexOf('ps-rp__note'));
    expect(out).not.toContain(REPLAY_EMPTY.action);
  });

  it.each([undefined, []])('shows a friendly empty state with Try again for tickets = %j', (tickets) => {
    const out = html({ tickets });
    expect(out).toContain(REPLAY_EMPTY.title);
    expect(out).toContain('Try again');
    expect(out).not.toContain('role="tablist"');
  });
});

describe('TicketReplaySkeleton', () => {
  it('with copy keeps the heading and lead; tabs, two cards and the trial are grey blocks, the note stays', () => {
    const out = renderToStaticMarkup(<TicketReplaySkeleton copy={COPY.replay} />);
    expect(out).toContain('Watch it handle your real tickets');
    expect(out).toContain('aria-busy="true"');
    expect(out.match(/ps-rp__sk-tab/g)).toHaveLength(3);
    expect(out.match(/ps-rp__sk-card/g)).toHaveLength(2);
    expect(out).not.toContain('role="tab"');
    expect(out).toContain('ps-rp__trial--sk');
    expect(out).toContain('Replay on example tickets. Nothing was sent.');
    expect(out).not.toContain('Run the replay');
  });

  it('without copy the heading is a grey block too', () => {
    const out = renderToStaticMarkup(<TicketReplaySkeleton />);
    expect(out).not.toContain('Watch it handle your real tickets');
    expect(out).toContain('ps-rp__sk-sub');
  });
});
