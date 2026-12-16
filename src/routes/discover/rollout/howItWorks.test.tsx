import { beforeEach, describe, expect, it } from 'vitest';
import { RUNS, RUN_ENDS, RUN_SOURCES, dispatchStudio, workerById, workers } from '../../../lib/studio';

const ids = workers.map((worker) => worker.id);
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('How it works: the example requests', () => {
  it('every worker has requests that end well and one that goes to a person', () => {
    for (const id of ids) {
      const ends = RUNS[id].map((run) => run.end);
      expect(ends).toContain('resolved');
      // Freshworker works for an agent, who is the person, so nothing of its goes to one.
      if (id !== 'mc') expect(ends).toContain('person');
      for (const end of ends) expect(RUN_ENDS[id]).toContain(end);
    }
  });

  it('only uses the worker’s own jobs, never an add-on, and only sources it has', () => {
    for (const id of ids) {
      const jobs = workerById(id).jobs;
      for (const run of RUNS[id]) {
        expect(RUN_SOURCES[id].map((source) => source.key)).toContain(run.from);
        expect(run.steps.length).toBeGreaterThan(0);
        for (const step of run.steps) {
          expect(jobs[step.job]).toBeDefined();
          expect(jobs[step.job]!.addon).toBe(false);
        }
        // Steps run forwards: a request never goes back to a job it has passed.
        expect([...run.steps.map((s) => s.job)].sort((a, b) => a - b)).toEqual(run.steps.map((s) => s.job));
        if (run.end === 'worker') expect(run.to).toBeDefined();
      }
    }
  });

  it('Ticket Resolver takes its tickets from Concierge only, not from the portal or email', () => {
    expect(RUN_SOURCES.tr.map((source) => source.key)).toEqual(['wc']);
    for (const run of RUNS.tr) expect(run.from).toBe('wc');
  });

  it('only Concierge passes work to another worker', () => {
    for (const id of ids) expect(RUN_ENDS[id].includes('worker')).toBe(id === 'wc');
  });
});
