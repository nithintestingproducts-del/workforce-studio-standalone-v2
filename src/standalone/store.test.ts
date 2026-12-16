import { describe, expect, it } from 'vitest';
import { INITIAL, STORAGE_KEY, createSetupStore, currentStep, doneCount, isDone, lockedReason, parse } from './store';

const memory = (seed?: string) => {
  const data = new Map<string, string>(seed ? [[STORAGE_KEY, seed]] : []);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('standalone setup', () => {
  it('starts with nothing done and only the helpdesk open', () => {
    expect(doneCount(INITIAL)).toBe(0);
    expect(currentStep(INITIAL)).toBe('helpdesk');
    expect(lockedReason(INITIAL, 'knowledge')).toBe('Set up your helpdesk first.');
    expect(lockedReason(INITIAL, 'digits')).toBe('Set up your helpdesk first.');
    expect(lockedReason(INITIAL, 'test')).toBe('Set up your helpdesk first.');
  });

  it('offers the articles once the helpdesk is connected, and does not read them until allowed', () => {
    const store = createSetupStore();
    store.connectHelpdesk('zendesk');
    expect(isDone(store.get(), 'helpdesk')).toBe(true);
    expect(store.get().knowledge).toBe('idle');
    expect(isDone(store.get(), 'knowledge')).toBe(false);
    expect(currentStep(store.get())).toBe('knowledge');
  });

  it('moves on to hiring when the articles are declined, but keeps the test run locked', () => {
    const store = createSetupStore();
    store.connectHelpdesk('freshservice');
    store.declineKnowledge();
    expect(store.get().knowledge).toBe('declined');
    expect(doneCount(store.get())).toBe(1);
    expect(currentStep(store.get())).toBe('digits');
    store.hire(['concierge']);
    expect(lockedReason(store.get(), 'test')).toBe('Connect your articles first.');
    expect(currentStep(store.get())).toBeNull();
  });

  it('needs the articles and at least one Digit before the test run', () => {
    const store = createSetupStore();
    store.connectHelpdesk('freshdesk');
    store.allowKnowledge();
    expect(lockedReason(store.get(), 'test')).toBe('Hire at least one Digit first.');
    store.hire(['resolver', 'curator']);
    expect(lockedReason(store.get(), 'test')).toBeNull();
    expect(doneCount(store.get())).toBe(3);
    // The test run is coming soon: it never blocks setup.
    expect(currentStep(store.get())).toBeNull();
  });

  it('undoing a step also undoes what was built on it', () => {
    const store = createSetupStore();
    store.connectHelpdesk('jsm');
    store.allowKnowledge();
    store.hire(['concierge']);
    store.finishTest();
    store.undo('digits');
    expect(store.get().digits).toEqual([]);
    expect(store.get().test).toBe('idle');
    expect(store.get().knowledge).toBe('allowed');
    store.undo('helpdesk');
    expect(store.get()).toEqual(INITIAL);
  });

  it('keeps its state in storage and survives a bad value', () => {
    const storage = memory();
    const first = createSetupStore(storage);
    first.connectHelpdesk('servicenow');
    first.allowKnowledge();
    expect(createSetupStore(storage).get().knowledge).toBe('allowed');
    expect(parse('not json')).toEqual(INITIAL);
    expect(parse(JSON.stringify({ helpdesk: 'nope' }))).toEqual(INITIAL);
    // A test result without articles and a Digit cannot be real, so it is dropped.
    expect(parse(JSON.stringify({ helpdesk: 'zendesk', knowledge: 'idle', digits: [], test: 'done' })).test).toBe('idle');
  });
});
