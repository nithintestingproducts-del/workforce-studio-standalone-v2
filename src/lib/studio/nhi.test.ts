import { describe, expect, it } from 'vitest';
import { initialState } from './model';
import { jobNhi, NHI_ADMIN, workerNhi } from './nhi';
import { workerById, workers } from './content';

const state = initialState();

describe('A worker identity', () => {
  it('is the worker itself, under its own role rather than a person', () => {
    const nhi = workerNhi(state, 'tr');
    expect(nhi).toMatchObject({ kind: 'worker', name: 'Ticket Resolver', subType: 'Digital worker', mode: 'Autonomous' });
    expect(nhi.worker).toEqual({ id: 'tr', name: 'Ticket Resolver' });
  });

  it('is not active until the worker is live, because nothing runs under it before that', () => {
    expect(workerNhi(state, 'tr').active).toBe(false);
    // Live means both: deployed, and marked ready. workerLive() wants the two together.
    const live = { ...state, liveWorkers: ['tr' as const], ready: { ...state.ready, tr: true } };
    expect(workerNhi(live, 'tr').active).toBe(true);
  });

  it('points at its own page in the admin app, never at a page in the Studio', () => {
    expect(workerNhi(state, 'tr').href).toBe(`${NHI_ADMIN}/ticket-resolver`);
  });

  it('Ticket Resolver and each of its four jobs have a page of their own; every other worker goes to the Agents list', () => {
    const slugs = ['incident-deflection', 'context-enrichment', 'incident-diagnosis', 'incident-resolution'];
    expect(workerById('tr').jobs.map((job, i) => ({ job, i })).filter(({ job }) => !job.addon).map(({ i }) => jobNhi(state, 'tr', i)!.href)).toEqual(slugs.map((slug) => `${NHI_ADMIN}/ticket-resolver/jobs/${slug}`));
    for (const id of ['wc', 'sh', 'hh', 'kc'] as const) {
      expect(workerNhi(state, id).href, id).toBe(NHI_ADMIN);
      workerById(id).jobs.forEach((_job, i) => expect(jobNhi(state, id, i)!.href, id).toBe(NHI_ADMIN));
    }
  });
});

describe('A job identity', () => {
  it('hangs off the worker and names it, the way the admin app does', () => {
    const nhi = jobNhi(state, 'tr', 0)!;
    expect(nhi.kind).toBe('job');
    expect(nhi.subType).toBe('Digital worker job');
    expect(nhi.name).toBe(`${workerById('tr').jobs[0]!.name} - Ticket Resolver`);
    expect(nhi.worker.name).toBe('Ticket Resolver');
  });

  it('carries a role named after the job, and says in it whether the job can change anything', () => {
    const job = workerById('tr').jobs.findIndex((item) => item.skills.some((skill) => skill.type === 'acts in a tool'));
    const reads = workerById('tr').jobs.findIndex((item) => !item.skills.some((skill) => skill.type === 'acts in a tool'));
    expect(jobNhi(state, 'tr', job)!.role).toMatch(/^JOB-TR-\w+-ReadWrite$/);
    expect(jobNhi(state, 'tr', job)!.readOnly).toBe(false);
    if (reads >= 0) {
      expect(jobNhi(state, 'tr', reads)!.role).toMatch(/^JOB-TR-\w+-ReadOnly$/);
      expect(jobNhi(state, 'tr', reads)!.readOnly).toBe(true);
    }
  });

  it('gives a read-only job one role, and a job that acts the supervising role too', () => {
    for (const worker of workers) {
      for (const [index] of workerById(worker.id).jobs.entries()) {
        const nhi = jobNhi(state, worker.id, index)!;
        expect(nhi.roles).toEqual(nhi.readOnly ? ['Service Agent'] : ['IT Supervisor', 'Service Agent']);
      }
    }
  });

  it('is nothing at all for a job that does not exist', () => {
    expect(jobNhi(state, 'tr', 99)).toBeNull();
  });
});

describe('Every identity', () => {
  it('names a workspace, its groups and a role, so the hover card never shows a gap', () => {
    for (const worker of workers) {
      const all = [workerNhi(state, worker.id), ...workerById(worker.id).jobs.map((_job, i) => jobNhi(state, worker.id, i)!)];
      for (const nhi of all) {
        expect(nhi.name.length, nhi.role).toBeGreaterThan(0);
        expect(nhi.workspace).toBe('IT Support');
        // Knowledge Curator names only the workspace; every other worker also names its groups.
        if (worker.id === 'kc') expect(nhi.groups).toEqual([]);
        else expect(nhi.groups.length).toBeGreaterThan(0);
        expect(nhi.role).not.toContain('undefined');
        expect(nhi.href.startsWith(NHI_ADMIN)).toBe(true);
      }
    }
  });
});
