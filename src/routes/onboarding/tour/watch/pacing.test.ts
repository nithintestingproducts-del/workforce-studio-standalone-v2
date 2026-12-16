import { describe, expect, it } from 'vitest';
import { clockLabel, dwellMs, gapSeconds, secondsOf, timeSkipLabel } from './derive';
import { storyById } from './stories';

describe('pacing', () => {
  it('parses step times', () => {
    expect(secondsOf('0:41')).toBe(41);
    expect(secondsOf('21:50')).toBe(1310);
    expect(secondsOf('nonsense')).toBe(0);
  });

  it('formats a clock', () => {
    expect(clockLabel(41)).toBe('0:41');
    expect(clockLabel(1310)).toBe('21:50');
  });

  it('measures the gap between steps', () => {
    const figma = storyById('figma');
    expect(gapSeconds(figma, 0)).toBe(0);
    expect(gapSeconds(figma, 2)).toBe(39);
  });

  it('keeps every dwell inside a watchable range', () => {
    for (const id of ['figma', 'vpn', 'laptop', 'lockout', 'email']) {
      const story = storyById(id);
      for (let index = 1; index < story.steps.length; index += 1) {
        const ms = dwellMs(story, index);
        expect(ms).toBeGreaterThanOrEqual(1400);
        expect(ms).toBeLessThanOrEqual(3000);
      }
    }
  });

  it('labels only long waits', () => {
    const email = storyById('email');
    expect(timeSkipLabel(email, 4)).toBe('15 minutes later');
    expect(timeSkipLabel(storyById('figma'), 3)).toBeNull();
  });
});
