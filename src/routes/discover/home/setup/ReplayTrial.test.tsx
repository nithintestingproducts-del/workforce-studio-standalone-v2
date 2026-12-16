import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COUNT_UP_MS, ReplayTrial, countAt, easeOutCubic } from './ReplayTrial';
import { COPY, LABEL_TEXT, REPLAY_SUMMARY } from './mock';
import type { ReplayRun } from './types';

const html = (run: ReplayRun) =>
  renderToStaticMarkup(
    <ReplayTrial
      copy={COPY.replay}
      run={run}
      summary={run === 'done' ? REPLAY_SUMMARY : null}
      labels={LABEL_TEXT}
      onRun={() => undefined}
      onReview={() => undefined}
    />,
  );

describe('count-up helpers', () => {
  it('start at 0, end exactly on the target, never overshoot', () => {
    expect(countAt(386, 0)).toBe(0);
    expect(countAt(386, COUNT_UP_MS)).toBe(386);
    expect(countAt(386, COUNT_UP_MS * 5)).toBe(386);
    const mid = countAt(386, COUNT_UP_MS / 2);
    expect(mid).toBeGreaterThan(193);
    expect(mid).toBeLessThan(386);
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });
});

describe('ReplayTrial', () => {
  it('idle: title (an h4), body, play button; the result slot is closed', () => {
    const out = html('idle');
    expect(out).toContain('<h4 class="ps-rp__trial-title">Try it on the whole month</h4>');
    expect(out).toContain('Replay last month’s 521 tickets through Ticket Resolver and see how many it would have solved.');
    expect(out).toContain('Run the replay');
    expect(out).toContain('ps-btn--primary');
    expect(out).toContain('class="ps-rp__results"');
    expect(out).not.toContain('is-open');
    expect(out).not.toContain('Review the tickets');
    expect(out).toContain('aria-live="polite"');
  });

  it('running: spinner and status in place of the button', () => {
    const out = html('running');
    expect(out).toContain('ps-spinner');
    expect(out).toContain('role="status"');
    expect(out).toContain('Replaying 521 tickets…');
    expect(out).not.toContain('Run the replay');
    expect(out).not.toContain('is-open');
  });

  it('done: white review button, three tiles with their wording and the replay label', () => {
    const out = html('done');
    expect(out).toContain('Review the tickets');
    expect(out).toContain('ps-btn--white');
    expect(out).not.toContain('Run the replay');
    expect(out).toContain('ps-rp__results is-open');
    for (const text of ['386', '109', '26', 'would be solved on its own (74%)', 'would go to your team, with a summary',
      'need more information, so it would ask the employee', 'replay, nothing was sent']) {
      expect(out).toContain(text);
    }
    expect(out).toContain('ps-num');
  });
});
