import { describe, expect, it } from 'vitest';
import { workerById, workers } from './content';
import { initialState, settingsDirty, stepDone, workerProgress } from './model';
import { ABOUT, AGENT_GROUPS, defaultSettings, settingsTabs, type ConciergeSettings, type HardwareSettings, type ResolverSettings, type SoftwareSettings } from './settings';
import { reduceStudio, type StudioAction } from './store';
import { workerNav } from './routes';
import type { WorkerId } from './types';

const IDS: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa', 'if'];
const run = (state: ReturnType<typeof initialState>, ...actions: StudioAction[]) => actions.reduce(reduceStudio, state);

describe('default settings', () => {
  it('start from our handover team and triggers', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh'] as const) {
      const s = defaultSettings(id);
      const content = workerById(id).handover!;
      expect(s.handover.group).toBe(content.team);
      expect(s.handover.triggers).toEqual(content.when.map((label) => ({ label, on: true })));
      expect(AGENT_GROUPS).toContain(s.handover.group);
    }
  });
  it('Ticket Resolver hands over to L1 Service Desk on its 5 triggers', () => {
    const s = defaultSettings('tr');
    expect(s.handover.group).toBe('L1 Service Desk');
    expect(s.handover.triggers).toHaveLength(5);
    expect(s.handover.triggers.every((t) => t.on)).toBe(true);
    expect(s.handover.message).toBe('I’m bringing in someone from the IT team to pick this up. They’ll have everything we’ve discussed.');
  });
  it('Knowledge Curator has no handover', () => {
    const s = defaultSettings('kc');
    expect('handover' in s).toBe(false);
    expect(workerById('kc').handover).toBeNull();
    expect(s).toMatchObject({ bootstrap: { lookbackDays: 90 }, insights: { language: 'English', citationThreshold: 5 }, batch: { frequency: 'weekly' }, notify: { people: [] } });
    // There is no expiry on unreviewed insights to configure.
    expect('proposals' in s).toBe(false);
    // How far it goes alone is gone: it only suggests.
    expect('approvals' in s).toBe(false);
  });
  it('Concierge carries the extra handover, conversation and profile settings', () => {
    const s = defaultSettings('wc') as ConciergeSettings;
    expect(s.handover).toMatchObject({ group: 'Service Desk', via: 'tr', hours: 'business', offline: 'ticket', questionsBefore: 2 });
    expect(s.handover.offlineMessage).toContain('offline');
    expect(s.conversations).toEqual({ resumeDays: 7, idleHours: 48, feedback: true, notifyStatus: true, notifyApproval: true, notifyComment: true, showOpen: true, autoResolve: true, autoResolveHours: 24, onIdle: 'resolve', feedbackStyle: 'thumbs', feedbackQuestion: 'Did this solve your problem?', survey: false, surveyId: 'csat', surveyWhen: 'resolved' });
    expect(s.profile).toMatchObject({ name: 'Employee Concierge', tone: 'Friendly', languages: ['English'], context: '', logo: null, accent: '#2C5CC5' });
    expect('approvals' in s).toBe(false);
  });
  it('the Handlers and Resolver take the prototype’s approvals and behaviour', () => {
    const sh = defaultSettings('sh') as SoftwareSettings;
    const hh = defaultSettings('hh') as HardwareSettings;
    const tr = defaultSettings('tr') as ResolverSettings;
    expect(sh.approvals).toEqual({ costThreshold: 500, noPolicy: 'person' });
    expect(hh.approvals).toEqual({ costThreshold: 1500, noPolicy: 'person' });
    expect(sh.behaviour).toEqual({ requestLimit: 5, closeAfterDays: 3, matchScore: 90, matchMargin: 10 });
    expect(hh.behaviour).toEqual({ requestLimit: 3, onBehalf: true, remindHours: 24, matchScore: 90, matchMargin: 10 });
    expect(tr.behaviour).toMatchObject({ waitHours: 24, onExpire: 'remind', slaHandBackPercent: 20, inconclusivePercent: 70 });
    expect(tr.approvals.needsPerson.length).toBeGreaterThan(0);
  });
  it('every call returns a fresh copy', () => {
    const a = defaultSettings('tr');
    a.handover.triggers[0].on = false;
    expect(defaultSettings('tr').handover.triggers[0].on).toBe(true);
  });
  it('About lists what each worker handles and leaves alone', () => {
    for (const id of IDS) {
      expect(ABOUT[id].handles.length).toBeGreaterThan(0);
      expect(ABOUT[id].wont.length).toBeGreaterThan(0);
    }
  });
  it('has no em-dashes in any copy', () => {
    for (const id of IDS) expect(JSON.stringify(defaultSettings(id)) + JSON.stringify(ABOUT[id])).not.toContain('—');
  });
});

describe('settings tabs and nav', () => {
  it('each worker gets only the tabs that apply', () => {
    expect(settingsTabs('wc')).toEqual(['branding', 'conversations', 'handover']);
    // The three working workers show one page: four settings, no tabs.
    for (const id of ['tr', 'sh', 'hh'] as const) expect(settingsTabs(id)).toEqual([]);
    expect(settingsTabs('kc')).toEqual([]);
  });
  it('no worker has a People group, live or not', () => {
    for (const id of IDS) for (const live of [false, true]) expect(workerNav(id, live).map((s) => s.id as string)).not.toContain('people');
  });
});

describe('draft, save and discard', () => {
  it('the draft starts equal to the saved settings, so nothing is dirty', () => {
    const s = initialState();
    for (const id of IDS) {
      expect(s.settingsDraft[id]).toEqual(s.settings[id]);
      expect(settingsDirty(s, id)).toBe(false);
    }
  });
  it('editing changes only the draft, and only that worker', () => {
    const s = run(initialState(), { type: 'settingsDraft', worker: 'tr', patch: { handover: { group: 'App Support' } } });
    expect((s.settingsDraft.tr as ResolverSettings).handover).toMatchObject({ group: 'App Support', message: defaultSettings('tr').handover.message });
    expect(s.settings.tr).toEqual(defaultSettings('tr'));
    expect(settingsDirty(s, 'tr')).toBe(true);
    expect(settingsDirty(s, 'sh')).toBe(false);
  });
  it('editing back to the saved value is not dirty', () => {
    const s = run(initialState(), { type: 'settingsDraft', worker: 'sh', patch: { approvals: { costThreshold: 900 } } }, { type: 'settingsDraft', worker: 'sh', patch: { approvals: { costThreshold: 500 } } });
    expect(settingsDirty(s, 'sh')).toBe(false);
  });
  it('save keeps the change and clears dirty', () => {
    const s = run(initialState(), { type: 'settingsDraft', worker: 'hh', patch: { approvals: { costThreshold: 2000 }, behaviour: { onBehalf: false } } }, { type: 'settingsSave', worker: 'hh' });
    expect(s.settings.hh).toMatchObject({ approvals: { costThreshold: 2000, noPolicy: 'person' }, behaviour: { onBehalf: false, requestLimit: 3 } });
    expect(settingsDirty(s, 'hh')).toBe(false);
  });
  it('discard puts the draft back to the last save', () => {
    let s = run(initialState(), { type: 'settingsDraft', worker: 'kc', patch: { insights: { citationThreshold: 8 } } }, { type: 'settingsSave', worker: 'kc' });
    s = run(s, { type: 'settingsDraft', worker: 'kc', patch: { batch: { frequency: 'monthly' } } });
    expect(settingsDirty(s, 'kc')).toBe(true);
    s = run(s, { type: 'settingsDiscard', worker: 'kc' });
    expect(s.settingsDraft.kc).toEqual(s.settings.kc);
    expect(s.settings.kc).toMatchObject({ insights: { citationThreshold: 8 }, batch: { frequency: 'weekly' } });
  });
  it('a list in a patch replaces the whole list', () => {
    const triggers = defaultSettings('wc').handover.triggers.map((t, i) => ({ ...t, on: i !== 0 }));
    const s = run(initialState(), { type: 'settingsDraft', worker: 'wc', patch: { handover: { triggers } } });
    expect((s.settingsDraft.wc as ConciergeSettings).handover.triggers[0].on).toBe(false);
    expect((s.settings.wc as ConciergeSettings).handover.triggers[0].on).toBe(true);
  });
  it('reset restores the defaults, including the draft and the saved marks', () => {
    const edited = run(initialState(), { type: 'settingsDraft', worker: 'tr', patch: { behaviour: { waitHours: 4 } } }, { type: 'settingsSave', worker: 'tr' });
    const s = reduceStudio(edited, { type: 'reset' });
    expect(s.settings.tr).toEqual(defaultSettings('tr'));
    expect(s.settingsDraft.tr).toEqual(defaultSettings('tr'));
    expect(s.settingsSaved).toEqual({});
  });
});

describe('setup steps follow Settings', () => {
  it('Handover counts done once that worker’s settings are saved', () => {
    let s = initialState();
    expect(stepDone(s, 'sh', 'handover')).toBe(false);
    s = run(s, { type: 'settingsDraft', worker: 'sh', patch: { handover: { group: 'App Support' } } });
    expect(stepDone(s, 'sh', 'handover')).toBe(false); // editing is not saving
    s = run(s, { type: 'settingsSave', worker: 'sh' });
    expect(stepDone(s, 'sh', 'handover')).toBe(true);
    expect(stepDone(s, 'hh', 'handover')).toBe(false);
    expect(workerProgress(s, 'sh').done).toBe(workerProgress(initialState(), 'sh').done + 1);
  });
  it('Concierge’s Branding step follows its save, and has no Knowledge or Tools step; no worker has an Approvals step', () => {
    expect(workerById('wc').setupSteps).toEqual(['jobs', 'branding', 'handover']);
    expect(workerById('tr').setupSteps).toEqual(['knowledge', 'tools', 'jobs', 'handover']);
    expect(workerById('hh').setupSteps).toEqual(['knowledge', 'tools', 'jobs', 'handover']);
    expect(workerById('sh').setupSteps).toEqual(['knowledge', 'tools', 'jobs', 'handover']);
    expect(workerById('kc').setupSteps).toEqual(['knowledge', 'jobs']);
    for (const w of ['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa'] as const) expect(workerById(w).setupSteps).not.toContain('approvals');
    expect(stepDone(initialState(), 'wc', 'branding')).toBe(false);
    expect(stepDone(run(initialState(), { type: 'settingsSave', worker: 'wc' }), 'wc', 'branding')).toBe(true);
  });
  it('Knowledge Curator’s Approvals step follows its save, and it still has no Handover step', () => {
    expect(workerById('kc').setupSteps).not.toContain('handover');
    const s = run(initialState(), { type: 'settingsSave', worker: 'kc' });
    expect(stepDone(s, 'kc', 'approvals')).toBe(true);
  });
  it('confirming the steps the old way still works', () => {
    const s = run(initialState(), { type: 'step', worker: 'sh', step: 'handover', done: true });
    expect(stepDone(s, 'sh', 'handover')).toBe(true);
    expect(stepDone(s, 'sh', 'approvals')).toBe(false);
  });
  it('covers every worker in the content', () => {
    expect(workers.map((w) => w.id)).toEqual(IDS);
  });
});
