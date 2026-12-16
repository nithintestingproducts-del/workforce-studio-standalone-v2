import { describe, expect, it } from 'vitest';
import { labelFor, nextIndex } from './select';

describe('nextIndex', () => {
  const cases: Array<[string, number, string, number, number]> = [
    ['ArrowRight moves forward', 2, 'ArrowRight', 7, 3],
    ['ArrowLeft moves back', 2, 'ArrowLeft', 7, 1],
    ['ArrowRight wraps from the last to the first', 6, 'ArrowRight', 7, 0],
    ['ArrowLeft wraps from the first to the last', 0, 'ArrowLeft', 7, 6],
    ['Home jumps to the first', 4, 'Home', 7, 0],
    ['End jumps to the last', 2, 'End', 7, 6],
    ['an unhandled key keeps the current index', 3, 'ArrowDown', 7, 3],
    ['Enter is not a move', 3, 'Enter', 7, 3],
    ['a single option stays put on ArrowRight', 0, 'ArrowRight', 1, 0],
    ['an empty list keeps the current index', 0, 'End', 0, 0],
  ];
  it.each(cases)('%s', (_name, current, key, count, expected) => {
    expect(nextIndex(current, key, count)).toBe(expected);
  });
});

describe('labelFor', () => {
  it('joins name and description as the announcement', () => {
    expect(
      labelFor({ name: 'Ticket Resolver', description: 'Works your queue end to end, following your SOPs.' }),
    ).toBe('Ticket Resolver selected. Works your queue end to end, following your SOPs.');
  });
});
