import { describe, expect, it } from 'vitest';
import { SOLVED_AFTER_MS, attribute, curatorMinutes, isSolved, type RequestRecord } from './attribution';
import { workerById } from './mock';
import { roi } from './engine';
import { DEFAULT_ASSUMPTIONS } from './config';

const T0 = 1_000_000_000;
const MIN = 60_000;
const confirmed = (r: Omit<RequestRecord, 'id' | 'confirmed'>): RequestRecord => ({ id: 'r1', confirmed: true, ...r });

describe('attribution', () => {
  it('a single worker earns all of the request', () => {
    const r = attribute(confirmed({ humanMinutes: 12, jobs: [{ worker: 'conc', minutes: 8, doneAt: T0 }] }), T0);
    expect(r.solved).toBe(true);
    expect(r.minutes).toEqual({ conc: 8, tr: 0, kc: 0 });
    expect(r.total).toBe(8);
    expect(r.capped).toBe(false);
  });

  it('a chain of workers: each earns its own jobs', () => {
    const r = attribute(
      confirmed({ humanMinutes: 20, jobs: [{ worker: 'conc', minutes: 4, doneAt: T0 }, { worker: 'tr', minutes: 4, doneAt: T0 + MIN }, { worker: 'tr', minutes: 10, doneAt: T0 + 2 * MIN }] }),
      T0 + 3 * MIN,
    );
    expect(r.minutes).toEqual({ conc: 4, tr: 14, kc: 0 });
    expect(r.total).toBe(18);
    expect(r.capped).toBe(false);
  });

  it('over the cap, every share scales down in proportion', () => {
    const r = attribute(
      confirmed({ humanMinutes: 12, jobs: [{ worker: 'conc', minutes: 6, doneAt: T0 }, { worker: 'tr', minutes: 18, doneAt: T0 + MIN }] }),
      T0 + 2 * MIN,
    );
    expect(r.capped).toBe(true);
    expect(r.total).toBe(12);
    expect(r.minutes.conc).toBeCloseTo(3, 10);
    expect(r.minutes.tr).toBeCloseTo(9, 10);
    expect(r.minutes.conc / r.minutes.tr).toBeCloseTo(6 / 18, 10);
  });

  it('a request handed to a person earns only the jobs done before the handoff', () => {
    const r = attribute(
      confirmed({
        humanMinutes: 30, handoffAt: T0 + 5 * MIN,
        jobs: [{ worker: 'conc', minutes: 4, doneAt: T0 }, { worker: 'tr', minutes: 4, doneAt: T0 + 2 * MIN }, { worker: 'tr', minutes: 10, doneAt: T0 + 5 * MIN }, { worker: 'tr', minutes: 6, doneAt: T0 + 9 * MIN }],
      }),
      T0 + 20 * MIN,
    );
    expect(r.minutes).toEqual({ conc: 4, tr: 4, kc: 0 });
    expect(r.total).toBe(8);
  });

  it('reopened requests earn nothing, even when confirmed', () => {
    const r = attribute(confirmed({ humanMinutes: 12, reopened: true, jobs: [{ worker: 'conc', minutes: 8, doneAt: T0 }] }), T0 + MIN);
    expect(r.solved).toBe(false);
    expect(r.total).toBe(0);
    expect(r.minutes).toEqual({ conc: 0, tr: 0, kc: 0 });
  });

  describe('solved', () => {
    const answered: RequestRecord = { id: 'r2', humanMinutes: 12, lastAnswerAt: T0, jobs: [{ worker: 'conc', minutes: 8, doneAt: T0 }] };
    it('is confirmed by the person right away', () => {
      expect(isSolved({ ...answered, confirmed: true }, T0 + MIN)).toBe(true);
    });
    it('is not solved before 24 hours of silence, and is solved at 24 hours', () => {
      expect(isSolved(answered, T0 + SOLVED_AFTER_MS - 1)).toBe(false);
      expect(attribute(answered, T0 + SOLVED_AFTER_MS - 1).total).toBe(0);
      expect(isSolved(answered, T0 + SOLVED_AFTER_MS)).toBe(true);
      expect(attribute(answered, T0 + SOLVED_AFTER_MS).total).toBe(8);
    });
    it('is not solved when the requester replied after the answer, unless confirmed', () => {
      const replied = { ...answered, requesterRepliedAt: T0 + MIN };
      expect(isSolved(replied, T0 + 2 * SOLVED_AFTER_MS)).toBe(false);
      expect(isSolved({ ...replied, confirmed: true }, T0 + 2 * SOLVED_AFTER_MS)).toBe(true);
    });
    it('is not solved when the crew never answered', () => {
      expect(isSolved({ id: 'r3', humanMinutes: 12, jobs: [] }, T0 + 5 * SOLVED_AFTER_MS)).toBe(false);
    });
  });

  describe('Knowledge Curator', () => {
    it('earns from reopens it prevents and from answers by its articles', () => {
      expect(curatorMinutes({ reopensBefore: 100, reopensAfter: 30, minutesPerReopen: 12, answers: 5, minutesPerAnswer: 8 })).toBe(70 * 12 + 40);
    });
    it('never earns a negative amount when reopens went up', () => {
      expect(curatorMinutes({ reopensBefore: 10, reopensAfter: 25, minutesPerReopen: 12, answers: 0, minutesPerAnswer: 8 })).toBe(0);
    });
    it('matches the mock: 70 reopens prevented at 12 min, no article answers, is the 14 hrs in the dataset', () => {
      const minutes = curatorMinutes({ reopensBefore: 70, reopensAfter: 0, minutesPerReopen: 12, answers: 0, minutesPerAnswer: 8 });
      const item = workerById('kc').items.find((i) => i.id === 'reo')!;
      expect(minutes / 60).toBe((item.count30 * item.minutes) / 60);
      expect(roi({ hours: minutes / 60, rate: DEFAULT_ASSUMPTIONS.rate, cost: 0, hoursPerMonth: 160, days: 30, humanMin: 12 }).saved).toBeCloseTo(644, 6);
    });
  });
});
