import { beforeEach, describe, expect, it } from 'vitest';
import { allSkills, appGroups, choosableNeeds, needs, OPTIONAL_WORKERS, skillNeed, workerById, workers } from './content';
import {
  appFor, canDeploy, canMarkReady, currentStep, initialState, jobStatus, needsToChoose, requiredWorkers, studioProgress, studioSteps,
  deploySelection, waitingJobs, workerBadge, workerLive, workerProgress, workerStatus, type StudioState,
} from './model';
import { reduceStudio } from './store';
import { defaultSettings } from './settings';
import { workerNav } from './routes';
import type { SetupStepId, WorkerId } from './types';

const run = (state: StudioState, ...actions: Parameters<typeof reduceStudio>[1][]) => actions.reduce(reduceStudio, state);
const confirmSteps = (state: StudioState, worker: WorkerId) =>
  workerById(worker).setupSteps.filter((step): step is SetupStepId => step !== 'tools').reduce((s, step) => reduceStudio(s, { type: 'step', worker, step, done: true }), state);

describe('content', () => {
  it('is the v21 set, plus Freshworker, Automation Architect and Insights Finder: 8 workers, 28 jobs, 127 skills', () => {
    // The five workers of the content file keep their 23 jobs and 110 skills. Freshworker adds one job, Work assist, with the
    // 14 Freshservice AI capabilities as its skills (they stay on the three workers that run them as add-on skills too).
    expect(workers).toHaveLength(8);
    expect(workers.filter((w) => w.id !== 'mc' && w.id !== 'aa' && w.id !== 'if').reduce((n, w) => n + w.jobs.length, 0)).toBe(22);
    // Automation Architect adds two jobs, Discover opportunity and Recommend fixes, with four skills between them.
    expect(workerById('aa').jobs.map((job) => job.name)).toEqual(['Discover opportunity', 'Recommend fixes']);
    // Insights Finder adds three jobs, Signal detection, Systemic diagnosis and Action recommendation, with four skills between them.
    expect(workerById('if').jobs.map((job) => job.name)).toEqual(['Signal detection', 'Systemic diagnosis', 'Action recommendation']);
    expect(workers.reduce((n, w) => n + w.jobs.length, 0)).toBe(28);
    expect(allSkills).toHaveLength(127);
  });
  it('matches the skills sheet exactly: its jobs, in order, with only the skills it lists (Human Assistance is the add-on)', () => {
    const shape = (id: string) => workerById(id as 'wc').jobs.map((job) => `${job.name}:${job.skills.length}`);
    expect(shape('wc')).toEqual(['Intent Understanding:5', 'Context Retrieval:5', 'Worker Orchestration:4', 'Requester Engagement:4']);
    expect(shape('tr').slice(0, 4)).toEqual(['Incident Deflection:3', 'Context Enrichment:2', 'Incident Diagnosis:5', 'Incident Resolution:3']);
    expect(shape('sh').slice(0, 4)).toEqual(['Request Validation:5', 'Fulfillment Planning:2', 'Fulfillment Execution:2', 'Fulfillment Verification:0']);
    expect(shape('hh').slice(0, 4)).toEqual(['Request Validation:5', 'Fulfillment Planning:2', 'Fulfillment Execution:3', 'Fulfillment Verification:0']);
    expect(shape('kc')).toEqual(['Knowledge Creation:11', 'Knowledge Validation:4', 'Knowledge Maintenance:4']);
    for (const id of ['tr', 'sh', 'hh']) expect(workerById(id as 'tr').jobs[workerById(id as 'tr').jobs.length - 1]!.name).toBe('Human Assistance');
  });
  it('has Software Handler, Hardware Handler and Freshworker', () => {
    expect(workers.map((w) => w.id)).toEqual(['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa', 'if']);
  });
  it('Freshworker is optional, has one job, Work assist, with 14 skills, and holds nothing up', () => {
    expect(OPTIONAL_WORKERS).toContain('mc');
    expect(requiredWorkers).not.toContain('mc');
    expect(workerById('mc').jobs.map((job) => job.name)).toEqual(['Work assist']);
    expect(workerById('mc').jobs[0]!.short).toBe('Help me do some of my day-to-day tasks (reply suggestions, summarise tickets, etc.)');
    expect(workerById('mc').jobs[0]!.skills).toHaveLength(14);
    expect(workerById('mc').setupSteps).toEqual(['knowledge', 'jobs']);
  });
  it('skill ids are unique, and every knowledge reader and candidate exists', () => {
    const ids = allSkills.map((e) => e.skill.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const worker of workers) {
      for (const source of worker.knowledge) for (const id of source.readBy) expect(ids).toContain(id);
      for (const id of worker.knowledgeSkillCandidates) expect(ids).toContain(id);
    }
  });
  it('every skill app maps to a need', () => {
    for (const { skill } of allSkills) if (skill.tool) expect(skillNeed(skill), skill.tool.app).not.toBeNull();
  });
  it('apps and needs are loaded, and custom MCP servers are not offered', () => {
    expect(needs).toHaveLength(7);
    expect(choosableNeeds.map((n) => n.id)).toEqual(['dev']);
    expect(appGroups.map((g) => g.name)).toEqual(['Freshservice', 'Devices', 'Chat', 'Connectors']);
    expect(appGroups.some((g) => g.kind === 'mcp')).toBe(false);
  });
});

describe('before any choice', () => {
  const s = initialState();
  it('one need is still to choose', () => expect(needsToChoose(s).map((n) => n.id)).toEqual(['dev']));
  it('no worker has a job waiting on an app: there is no people directory, and no skill needs a device app', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) expect(waitingJobs(s, id)).toEqual([]);
    expect(jobStatus(s, 'sh', 0)).toEqual({ kind: 'ready' });
    expect(jobStatus(s, 'hh', 0)).toEqual({ kind: 'ready' });
  });
  it('add-on jobs are off by default, and never wait', () => {
    expect(jobStatus(s, 'tr', 4)).toEqual({ kind: 'off' });
    expect(jobStatus(s, 'sh', 4)).toEqual({ kind: 'off' });
  });
  it('sidebar badges count the tools step as done: everything it needs ships with Freshservice', () => {
    expect(workers.map((w) => workerBadge(s, w.id))).toEqual(['0/3', '1/4', '1/4', '1/4', '0/2', '0/2', '0/1', '0/1']);
  });
  it('the Studio has three steps, none done, and cannot deploy', () => {
    expect(studioSteps(s).map((x) => x.done)).toEqual([false, false, false]);
    expect(studioProgress(s)).toEqual({ done: 0, total: 3 });
    expect(canDeploy(s)).toBe(false);
  });
  it('included needs are filled by their Freshservice app', () => {
    for (const need of needs.filter((n) => n.included)) expect(appFor(s, need)).toBe(need.included);
  });
});

describe('choosing apps', () => {
  it('Intune fills Device management, and the jobs stay Ready', () => {
    const s = run(initialState(), { type: 'choose', need: 'dev', app: 'Intune' });
    for (const id of ['sh', 'hh'] as const) {
      expect(waitingJobs(s, id)).toEqual([]);
      expect(jobStatus(s, id, 0)).toEqual({ kind: 'ready' });
    }
    expect(appFor(s, needs.find((n) => n.id === 'dev')!)).toBe('Intune');
    expect(needsToChoose(s)).toEqual([]);
    expect(studioSteps(s)[0]!.done).toBe(true);
  });
  it('one choice fills one need only', () => {
    const s = run(initialState(), { type: 'choose', need: 'dev', app: 'Jamf' });
    expect(waitingJobs(s, 'sh')).toEqual([]);
    expect(s.chosen).toEqual({ dev: 'Jamf' });
  });
  it('ignores an app the need does not offer', () => {
    expect(run(initialState(), { type: 'choose', need: 'dev', app: 'Okta' }).chosen).toEqual({});
  });
});

describe('the full path', () => {
  let s: StudioState;
  beforeEach(() => { s = initialState(); });

  it('Software Handler is ready on Freshservice alone: a job waiting on a third-party app no longer blocks it', () => {
    s = confirmSteps(s, 'sh');
    expect(waitingJobs(s, 'sh')).toEqual([]);
    expect(canMarkReady(s, 'sh')).toBe(true);
    expect(run(s, { type: 'markReady', worker: 'sh' }).ready.sh).toBe(true);
  });

  it('choose tools, set up 4 workers, mark ready, then Deploy is enabled', () => {
    s = run(s, { type: 'choose', need: 'dev', app: 'Intune' });
    for (const id of requiredWorkers) {
      s = confirmSteps(s, id);
      expect(canMarkReady(s, id)).toBe(true);
      s = reduceStudio(s, { type: 'markReady', worker: id });
      expect(workerStatus(s, id)).toBe('ready');
      expect(workerBadge(s, id)).toBe('Ready');
    }
    expect(studioSteps(s).map((x) => x.done)).toEqual([true, true, false]);
    expect(canDeploy(s)).toBe(true);
    // A ready worker under Concierge starts switched off on Deploy; the person switches each one on.
    for (const id of ['tr', 'sh', 'hh'] as const) s = reduceStudio(s, { type: 'defer', worker: id, on: false });
    s = reduceStudio(s, { type: 'deploy' });
    expect(s.deployed).toBe(true);
    expect(workerStatus(s, 'wc')).toBe('live');
    expect(workerBadge(s, 'sh')).toBe('2');
  });

  it('Knowledge Curator is optional for deploy', () => {
    s = run(s, { type: 'choose', need: 'dev', app: 'Intune' });
    for (const id of requiredWorkers) s = run(confirmSteps(s, id), { type: 'markReady', worker: id });
    expect(workerStatus(s, 'kc')).toBe('setting-up');
    expect(canDeploy(s)).toBe(true);
  });

  it('clearing the chosen device app leaves a ready worker ready, since no skill needs it', () => {
    s = run(s, { type: 'choose', need: 'dev', app: 'Intune' });
    s = run(confirmSteps(s, 'sh'), { type: 'markReady', worker: 'sh' });
    expect(workerStatus(s, 'sh')).toBe('ready');
    s = reduceStudio(s, { type: 'clear', need: 'dev' });
    expect(workerStatus(s, 'sh')).toBe('ready');
  });

  it('progress counts the Tools step as done for workers that need no choice', () => {
    expect(workerProgress(initialState(), 'tr')).toEqual({ done: 1, total: 4 });
    expect(workerProgress(initialState(), 'wc')).toEqual({ done: 0, total: 3 });
    expect(workerProgress(initialState(), 'kc')).toEqual({ done: 0, total: 2 });
    expect(currentStep(initialState(), 'wc')).toBe('jobs');
  });

  it('cannot deploy early', () => {
    expect(reduceStudio(initialState(), { type: 'deploy' }).deployed).toBe(false);
  });
});

describe('Automation Architect', () => {
  it('is a standalone worker beside Knowledge Curator and Freshworker: two jobs, one switch, set up from its jobs', () => {
    const aa = workerById('aa');
    expect(aa.name).toBe('Automation Architect');
    expect(aa.jobs.map((job) => job.name)).toEqual(['Discover opportunity', 'Recommend fixes']);
    expect(aa.setupSteps).toEqual(['jobs']);
    expect(aa.handover).toBeNull();
    expect(OPTIONAL_WORKERS).toContain('aa');
    expect(defaultSettings('aa')).toEqual({ worker: 'aa', notify: { people: [], channel: 'email' } });
    expect(JSON.stringify(aa)).not.toContain('—');
  });
  it('goes live on its own, like Knowledge Curator: never in the crew deploy, with its own Go live page, and a crew deploy keeps it live', () => {
    expect(workerNav('aa', false).find((section) => section.id === 'deploy')?.pages).toEqual(['go-live']);
    let state = initialState();
    state = reduceStudio(state, { type: 'step', worker: 'aa', step: 'jobs', done: true });
    state = reduceStudio(state, { type: 'markReady', worker: 'aa' });
    expect(state.ready.aa).toBe(true);
    expect(deploySelection(state)).not.toContain('aa');
    state = reduceStudio(state, { type: 'goLive', worker: 'aa', on: true });
    expect(workerLive(state, 'aa')).toBe(true);
    state = reduceStudio(state, { type: 'goLive', worker: 'aa', on: false });
    expect(workerLive(state, 'aa')).toBe(false);
  });
});

