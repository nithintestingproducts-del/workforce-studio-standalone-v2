import { describe, expect, it } from 'vitest';
import { appGroups, workers } from './content';
import { connectorItems, hasEveryTool, itemNoun, selectedIds, selectedItems, WORKFLOWS_APP } from './connectorItems';
import { initialState } from './model';
import { reduceStudio as reducer } from './store';

const state = initialState();

describe('Connector items', () => {
  it('has 30 sample Freshservice workflows, with unique ids and a line each', () => {
    const items = connectorItems(WORKFLOWS_APP);
    expect(items).toHaveLength(30);
    expect(new Set(items.map((item) => item.id)).size).toBe(30);
    for (const item of items) {
      expect(item.name.length, item.id).toBeGreaterThan(0);
      expect(item.does.endsWith('.'), item.id).toBe(true);
      expect(item.does, item.id).not.toContain('—');
    }
  });

  it('gives every digital worker its own starting list of workflows, and no two lists are the same', () => {
    const lists = (['wc', 'tr', 'sh', 'hh', 'kc'] as const).map((id) => selectedIds(state, id, WORKFLOWS_APP));
    for (const list of lists) expect(list.length).toBeGreaterThan(0);
    expect(new Set(lists.map((list) => list.join())).size).toBe(5);
  });

  it('keeps the names the skills already call, so "Used by" still lines up', () => {
    const names = connectorItems(WORKFLOWS_APP).map((item) => item.name);
    for (const action of ['Reset password', 'Licence request', 'Create installation record', 'New laptop request']) expect(names).toContain(action);
  });

  it('lists what every Freshservice and third-party connector can do', () => {
    for (const group of appGroups.filter((item) => item.kind === 'fs' || item.kind === 'connector')) {
      for (const app of group.apps) {
        const items = connectorItems(app);
        expect(items.length, app).toBeGreaterThan(0);
        expect(new Set(items.map((item) => item.id)).size, app).toBe(items.length);
      }
    }
  });

  it('gives every worker all of a third-party connector’s tools, with nothing to pick', () => {
    for (const app of ['Asana', 'Jira', 'Okta']) {
      expect(hasEveryTool(app)).toBe(true);
      for (const worker of workers) expect(selectedIds(state, worker.id, app), `${app} ${worker.id}`).toEqual(connectorItems(app).map((item) => item.id));
    }
    expect(connectorItems('Asana')).toHaveLength(23);
    expect(hasEveryTool('Freshservice workflows')).toBe(false);
  });

  it('keeps each worker’s choice separate and in the connector’s own order', () => {
    const next = reducer(state, { type: 'picks', worker: 'tr', app: WORKFLOWS_APP, ids: ['reset-password', 'check-ticket-status'] });
    expect(selectedItems(next, 'tr', WORKFLOWS_APP).map((item) => item.id)).toEqual(['check-ticket-status', 'reset-password']);
    expect(selectedIds(next, 'kc', WORKFLOWS_APP)).not.toContain('reset-password');
  });

  it('calls it workflows for Freshservice workflows and tools for everything else', () => {
    expect(itemNoun(WORKFLOWS_APP).many).toBe('workflows');
    expect(itemNoun('Asana').many).toBe('tools');
  });
});
