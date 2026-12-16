import { describe, expect, it } from 'vitest';
import { handoffAt, isReturn, participants, tagsAt } from './derive';
import { storyById } from './stories';

const figma = storyById('figma');
const vpn = storyById('vpn');

describe('participants', () => {
  it('lists each actor once, in the order they first appear', () => {
    const names = participants(figma, 3).map((item) => item.actor.name);
    expect(names).toEqual(['Sam', 'Concierge', 'Ticket Resolver', 'Software Handler']);
    expect(new Set(names).size).toBe(names.length);
  });

  it('marks who has it, who is done, and who comes back', () => {
    const rows = participants(figma, 3);
    expect(rows.find((item) => item.actor.id === 'sh')?.label).toBe('Has it now');
    expect(rows.find((item) => item.actor.id === 'sam')?.label).toBe('Done');
    expect(rows.find((item) => item.actor.id === 'tr')?.label).toBe('Done for now · comes back');
    expect(participants(figma, -1).every((item) => item.label === 'Not yet')).toBe(true);
  });
});

describe('return detection', () => {
  it('treats a later visit as a return', () => {
    expect(isReturn(figma, 4)).toBe(true);
    expect(handoffAt(figma, 4)).toEqual({ back: true, before: '↩ Back to ', emphasis: 'Ticket Resolver' });
    expect(handoffAt(figma, 5)?.emphasis).toBe('Concierge');
  });

  it('uses the forward lines the first time someone appears', () => {
    expect(handoffAt(figma, 1)).toEqual({ back: false, before: '→ Arrives at the ', emphasis: 'Concierge' });
    expect(handoffAt(figma, 2)).toEqual({
      back: false,
      before: '→ Concierge passes it to ',
      emphasis: 'Ticket Resolver',
    });
    expect(handoffAt(vpn, 2)).toEqual({ back: false, before: '→ Concierge checks the ', emphasis: 'Library' });
    expect(handoffAt(figma, 0)).toBeNull();
  });
});

describe('tags', () => {
  it('accumulates tags up to the current frame and ignores the start', () => {
    expect(tagsAt(figma, -1)).toEqual([]);
    expect(tagsAt(figma, 2)).toEqual(['Software request', 'Manager approved']);
    expect(tagsAt(figma, 5)).toEqual([
      'Software request',
      'Manager approved',
      'Licence assigned',
      'Checked',
      'Sam told',
    ]);
  });
});
