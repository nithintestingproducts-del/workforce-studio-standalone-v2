import { beforeEach, describe, expect, it } from 'vitest';
import {
  ASSIST_CAPABILITIES, ASSIST_CATALOG, ASSIST_GROUPS, ASSIST_WORKERS, assistCapabilityById, assistOn, assistSkillInfo, assistWorkersOf, dispatchStudio, getStudioState, jobIsOn,
  skillIsOn, workerById, type WorkerId,
} from '.';

beforeEach(() => dispatchStudio({ type: 'reset' }));

const addonSkills = (worker: WorkerId) => workerById(worker).jobs.filter((job) => job.addon).flatMap((job) => job.skills);

describe('Human assist catalogue', () => {
  it('merges the three workers’ add-on skills into 14 capabilities, each with a unique id', () => {
    expect(ASSIST_CATALOG).toHaveLength(14);
    expect(new Set(ASSIST_CATALOG.map((cap) => cap.id)).size).toBe(14);
  });

  it('every add-on skill of every worker belongs to exactly one capability, and every capability skill exists', () => {
    for (const worker of ASSIST_WORKERS) {
      const skills = addonSkills(worker);
      expect(skills.length).toBeGreaterThan(0);
      for (const skill of skills) expect(assistSkillInfo(skill.id)).toEqual({ worker, cap: expect.any(String) });
    }
    for (const cap of ASSIST_CATALOG) for (const worker of assistWorkersOf(cap)) expect(addonSkills(worker).some((skill) => skill.id === cap.skills[worker])).toBe(true);
  });

  it('the shared capabilities cover all three workers; three belong to Ticket Resolver only', () => {
    const only = ASSIST_CATALOG.filter((cap) => assistWorkersOf(cap).length === 1);
    expect(only.map((cap) => cap.id).sort()).toEqual(['intelligent-related-changes', 'post-incident-report-generator', 'test-case-generator']);
    expect(only.every((cap) => assistWorkersOf(cap)[0] === 'tr')).toBe(true);
    expect(ASSIST_CATALOG.filter((cap) => assistWorkersOf(cap).length === 3)).toHaveLength(11);
  });

  it('every capability sits in a group, and groups come out in order', () => {
    const groups = ASSIST_GROUPS.map((group) => group.id);
    expect(ASSIST_CATALOG.every((cap) => groups.includes(cap.group))).toBe(true);
    const order = ASSIST_CATALOG.map((cap) => groups.indexOf(cap.group));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('the capabilities offered when setting up a goal are real catalogue ids', () => {
    for (const cap of ASSIST_CAPABILITIES) expect(assistCapabilityById(cap.id)).not.toBeNull();
  });
});

describe('switching Human assist on and off', () => {
  it('is off everywhere by default', () => {
    const state = getStudioState();
    for (const worker of ASSIST_WORKERS) {
      expect(assistOn(state, worker)).toBe(false);
      expect(jobIsOn(state, worker, workerById(worker).jobs.findIndex((job) => job.addon))).toBe(false);
      for (const skill of addonSkills(worker)) expect(skillIsOn(state, skill.id)).toBe(false);
    }
  });

  it('one capability on for every worker turns each worker’s own skill on, and nothing else', () => {
    const cap = assistCapabilityById('resolution-notes-generator')!;
    dispatchStudio({ type: 'assistCap', cap: cap.id, workers: assistWorkersOf(cap), on: true });
    const state = getStudioState();
    for (const worker of ASSIST_WORKERS) {
      expect(skillIsOn(state, cap.skills[worker]!)).toBe(true);
      expect(assistOn(state, worker)).toBe(true);
      expect(addonSkills(worker).filter((skill) => skillIsOn(state, skill.id))).toHaveLength(1);
    }
  });

  it('can be on for one worker only', () => {
    const cap = assistCapabilityById('translator')!;
    dispatchStudio({ type: 'assistCap', cap: cap.id, workers: ['hh'], on: true });
    const state = getStudioState();
    expect(skillIsOn(state, cap.skills.hh!)).toBe(true);
    expect(skillIsOn(state, cap.skills.tr!)).toBe(false);
    expect(skillIsOn(state, cap.skills.sh!)).toBe(false);
    expect(state.assist.tr).toBeUndefined();
  });

  it('turning the last capability off turns the worker’s add-on job off, and on twice does not duplicate', () => {
    const cap = assistCapabilityById('translator')!;
    dispatchStudio({ type: 'assistCap', cap: cap.id, workers: ['tr'], on: true });
    dispatchStudio({ type: 'assistCap', cap: cap.id, workers: ['tr'], on: true });
    expect(getStudioState().assist.tr).toEqual(['translator']);
    dispatchStudio({ type: 'assistCap', cap: cap.id, workers: ['tr'], on: false });
    expect(assistOn(getStudioState(), 'tr')).toBe(false);
    expect(getStudioState().assist.tr).toBeUndefined();
  });

  it('the setup flow and this page share one state', () => {
    dispatchStudio({ type: 'assist', worker: 'sh', caps: ['ticket-summariser', 'reply-suggester'] });
    const state = getStudioState();
    expect(skillIsOn(state, assistCapabilityById('ticket-summariser')!.skills.sh!)).toBe(true);
    expect(skillIsOn(state, assistCapabilityById('reply-suggester')!.skills.hh!)).toBe(false);
  });

  it('other skills still follow their own switch', () => {
    const skill = workerById('tr').jobs[0]!.skills[0]!;
    expect(skillIsOn(getStudioState(), skill.id)).toBe(true);
    dispatchStudio({ type: 'skill', skillId: skill.id, on: false });
    expect(skillIsOn(getStudioState(), skill.id)).toBe(false);
  });
});
