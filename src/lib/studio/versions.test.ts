import { describe, expect, it } from 'vitest';
import { WORKFLOWS_APP, connectorItems, selectedIds } from './connectorItems';
import { initialState } from './model';
import { reduceStudio as reducer } from './store';
import { CURRENT_USER, configOf, liveVersion, unpublishedChanges } from './versions';

const example = () => reducer(initialState(), { type: 'loadLive' });
/** The live example without the edit left waiting on Ticket Resolver. */
const live = () => reducer(example(), { type: 'revertTo', worker: 'tr' });

describe('Versions', () => {
  it('gives every live worker a first version, and nothing before it is live', () => {
    expect(initialState().versions).toEqual({});
    const state = live();
    for (const worker of state.liveWorkers) expect(liveVersion(state, worker), worker).not.toBeNull();
    expect(liveVersion(state, 'sh')!.n).toBe(1);
    // The live example's Ticket Resolver comes with a short history to go back to.
    expect(state.versions.tr!.map((version) => version.n)).toEqual([1, 2, 3]);
    expect(unpublishedChanges(state, 'tr')).toEqual([]);
  });

  it('keeps an edit as an unpublished change until it is published', () => {
    const state = live();
    const ids = connectorItems(WORKFLOWS_APP).filter((item) => item.workers.includes('tr')).map((item) => item.id).slice(1);
    const edited = reducer(state, { type: 'picks', worker: 'tr', app: WORKFLOWS_APP, ids });
    const changes = unpublishedChanges(edited, 'tr');
    expect(changes).toHaveLength(1);
    expect(changes[0]!.area).toBe('Connectors');
    expect(changes[0]!.label).toMatch(/Removed 1 workflow/);
    // The live version has not moved.
    expect(liveVersion(edited, 'tr')!.n).toBe(3);

    const published = reducer(edited, { type: 'publish', worker: 'tr', note: 'Fewer workflows' });
    expect(liveVersion(published, 'tr')!.n).toBe(4);
    expect(liveVersion(published, 'tr')!.note).toBe('Fewer workflows');
    expect(unpublishedChanges(published, 'tr')).toEqual([]);
    // Publishing with nothing to publish makes no version.
    expect(reducer(published, { type: 'publish', worker: 'tr' }).versions.tr).toHaveLength(4);
  });

  it('lists knowledge, jobs, skills and settings changes, and undoes one at a time', () => {
    let state = live();
    state = reducer(state, { type: 'job', worker: 'sh', index: 0, on: false });
    state = reducer(state, { type: 'srcRemove', worker: 'sh', index: 0 });
    const changes = unpublishedChanges(state, 'sh');
    expect(changes.map((change) => change.area).sort()).toEqual(['Jobs', 'Knowledge']);
    const job = changes.find((change) => change.area === 'Jobs')!;
    state = reducer(state, { type: 'revertChange', worker: 'sh', id: job.id });
    expect(unpublishedChanges(state, 'sh').map((change) => change.area)).toEqual(['Knowledge']);
  });

  it('discards everything by starting a new draft from the live version or an older one', () => {
    let state = live();
    state = reducer(state, { type: 'job', worker: 'tr', index: 0, on: false });
    expect(unpublishedChanges(state, 'tr').length).toBeGreaterThan(0);

    const discarded = reducer(state, { type: 'revertTo', worker: 'tr' });
    expect(unpublishedChanges(discarded, 'tr')).toEqual([]);

    // Going back to v1 drops the job change too, and shows how v1 differs from the live v3.
    const back = reducer(state, { type: 'revertTo', worker: 'tr', n: 1 });
    expect(configOf(back, 'tr').jobs).toEqual(state.versions.tr![0]!.config.jobs);
    const left = unpublishedChanges(back, 'tr');
    expect(left).toHaveLength(1);
    expect(left[0]!.label).toMatch(/Removed 3 workflows/);
    // Still v3 live until it is published as v4.
    expect(liveVersion(back, 'tr')!.n).toBe(3);
    expect(liveVersion(reducer(back, { type: 'publish', worker: 'tr' }), 'tr')!.n).toBe(4);
  });

  it('publishes every live worker with changes at once', () => {
    let state = live();
    state = reducer(state, { type: 'job', worker: 'sh', index: 0, on: false });
    state = reducer(state, { type: 'job', worker: 'hh', index: 0, on: false });
    const all = reducer(state, { type: 'publishAll' });
    expect(liveVersion(all, 'sh')!.n).toBe(2);
    expect(liveVersion(all, 'hh')!.n).toBe(2);
    expect(liveVersion(all, 'tr')!.n).toBe(3);
  });

  it('counts connecting an app as a change for every live worker whose skills use it, and undoes it with one tap', () => {
    let state = live();
    state = reducer(state, { type: 'chat', app: 'Asana', on: true });
    expect(unpublishedChanges(state, 'tr').map((change) => change.label)).toEqual(['Connected Asana']);
    // A worker none of whose skills use the app has nothing to update.
    expect(unpublishedChanges(state, 'kc')).toEqual([]);
    const undone = reducer(state, { type: 'revertChange', worker: 'tr', id: 'conn:Asana' });
    expect(undone.chatConnected.Asana).toBe(false);
    expect(unpublishedChanges(undone, 'tr')).toEqual([]);
    expect(liveVersion(reducer(state, { type: 'publish', worker: 'tr' }), 'tr')!.n).toBe(4);
  });

  it('opens the live example with a knowledge edit made by the person using the Studio, waiting to be published', () => {
    const state = example();
    const changes = unpublishedChanges(state, 'tr');
    expect(changes.map((change) => change.label)).toEqual(['Added Confluence']);
    expect(state.edits.tr!.map((edit) => [edit.by, edit.area, edit.label])).toEqual([[CURRENT_USER, 'Knowledge', 'Added Confluence']]);
  });

  it('logs who changed what and when, carries the log into the version, and starts again on going back', () => {
    let state = live();
    state = reducer(state, { type: 'job', worker: 'sh', index: 0, on: false });
    state = reducer(state, { type: 'srcRemove', worker: 'sh', index: 0 });
    expect(state.edits.sh!.map((edit) => edit.area)).toEqual(['Jobs', 'Knowledge']);
    expect(state.edits.sh!.every((edit) => edit.by === CURRENT_USER && edit.at > 0 && edit.changeId)).toBe(true);
    // Undoing one change takes its entry out of the log.
    state = reducer(state, { type: 'revertChange', worker: 'sh', id: state.edits.sh![0]!.changeId! });
    expect(state.edits.sh!.map((edit) => edit.area)).toEqual(['Knowledge']);
    const published = reducer(state, { type: 'publish', worker: 'sh' });
    expect(liveVersion(published, 'sh')!.log.map((edit) => edit.area)).toEqual(['Knowledge']);
    expect(published.edits.sh).toEqual([]);
    // Every version of the example keeps its own timeline, with who did what.
    expect(example().versions.tr!.map((version) => version.log.length)).toEqual([1, 3, 1]);
    // Going back to an older version says so at the top of the new draft's log.
    const back = reducer(example(), { type: 'revertTo', worker: 'tr', n: 1 });
    expect(back.edits.tr![0]!.label).toBe('Started a new draft from v1');
  });

  it('turning tools off on a live worker is an unpublished change, and turning them back on clears it', () => {
    let state = live();
    const all = connectorItems('Asana').map((item) => item.id);
    state = reducer(state, { type: 'picks', worker: 'tr', app: 'Asana', ids: all.slice(2) });
    expect(selectedIds(state, 'tr', 'Asana')).toHaveLength(all.length - 2);
    const changes = unpublishedChanges(state, 'tr');
    expect(changes).toHaveLength(1);
    expect(changes[0]!.label).toBe('Asana: Removed 2 tools');
    expect(state.edits.tr!.slice(-1)[0]!.area).toBe('Connectors');
    // Another worker keeps all of them.
    expect(selectedIds(state, 'sh', 'Asana')).toHaveLength(all.length);
    state = reducer(state, { type: 'picks', worker: 'tr', app: 'Asana', ids: all });
    expect(unpublishedChanges(state, 'tr')).toEqual([]);
  });

  it('adding or deleting a file, or choosing documents in an app, is an unpublished knowledge change that can be undone', () => {
    let state = live();
    state = reducer(state, { type: 'fileAdd', worker: 'tr', files: [{ id: 'f9', name: 'Offboarding checklist.pdf', kind: 'PDF', size: '1.4 MB', added: 'just now', by: CURRENT_USER }] });
    state = reducer(state, { type: 'fileRemove', worker: 'tr', id: 'vpn' });
    state = reducer(state, { type: 'docPicks', worker: 'tr', app: 'Confluence', ids: ['c-vpn', 'c-mfa'] });
    const changes = unpublishedChanges(state, 'tr').filter((change) => change.area === 'Knowledge');
    expect(changes.map((change) => change.label).sort()).toEqual(['Added Offboarding checklist.pdf', 'Confluence: Added 2 pages', 'Deleted VPN setup guide.pdf'].sort());
    for (const change of changes) state = reducer(state, { type: 'revertChange', worker: 'tr', id: change.id });
    expect(unpublishedChanges(state, 'tr').filter((change) => change.area === 'Knowledge')).toEqual([]);
  });

  it('forgets versions when the Studio goes back to setup', () => {
    expect(reducer(live(), { type: 'undeploy' }).versions).toEqual({});
    expect(reducer(live(), { type: 'reset' }).versions).toEqual({});
  });
});

describe('What each change says moved, for the update summary', () => {
  it('marks added and removed items, and opens an edit to its fields, before and after', () => {
    let state = live();
    state = reducer(state, { type: 'srcItem', worker: 'tr', index: 0, group: 0, item: 1 });
    state = reducer(state, { type: 'settingsDraft', worker: 'tr', patch: { core: { ...(state.settings.tr as { core: object }).core, afterHours: 'wait', inactivity: { hours: 48, then: 'handover' } } } });
    state = reducer(state, { type: 'settingsSave', worker: 'tr' });
    state = reducer(state, { type: 'job', worker: 'tr', index: 1, on: false });
    const changes = unpublishedChanges(state, 'tr');

    const kb = changes.find((change) => change.id.startsWith('src~:'))!;
    expect(kb.kind).toBe('changed');
    expect(kb.fields?.find((field) => field.label === 'Folders')?.added?.length).toBe(1);

    const core = changes.find((change) => change.id === 'set:core')!;
    expect(core.fields).toEqual([
      { label: 'After hours', from: 'Create a ticket', to: 'Wait for working hours' },
      { label: 'Wait for a reply', from: '24 hours', to: '48 hours' },
      { label: 'Then', from: 'Close the conversation', to: 'Hand to a person' },
    ]);

    const job = changes.find((change) => change.id === 'job:1')!;
    expect(job.fields).toEqual([{ label: 'Status', from: 'On', to: 'Off' }]);
  });
});
