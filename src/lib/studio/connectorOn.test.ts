import { describe, expect, it } from 'vitest';
import { connectorItems, initialState, jobsUsingTool, selectedIds, workerHasConnector } from './index';

describe('a connector switched on or off for one worker', () => {
  it('is on unless it was switched off, and a switched-off worker has none of its tools', () => {
    const state = initialState();
    expect(workerHasConnector(state, 'sh', 'Asana')).toBe(true);
    const off = { ...state, connectorOn: { 'sh:Asana': false } };
    expect(workerHasConnector(off, 'sh', 'Asana')).toBe(false);
    expect(selectedIds(off, 'sh', 'Asana')).toEqual([]);
    expect(selectedIds(off, 'tr', 'Asana').length).toBe(connectorItems('Asana').length);
  });
});

describe('which jobs a tool applies to', () => {
  const read = { name: 'Get task', kind: 'read' as const };
  const act = { name: 'Add comment', kind: 'act' as const };
  it('lets a tool that only reads apply to every job', () => {
    expect(jobsUsingTool('tr', 'Asana', read)).toEqual(['Incident Deflection', 'Context Enrichment', 'Incident Diagnosis', 'Incident Resolution']);
  });
  it('keeps a tool that acts out of jobs with no skill that acts in a tool', () => {
    const jobs = jobsUsingTool('tr', 'Asana', act);
    expect(jobs).not.toContain('Incident Diagnosis');
    expect(jobs).toContain('Incident Resolution');
    expect(jobsUsingTool('sh', 'Asana', act)).not.toContain('Fulfillment Planning');
  });
});

describe('a tool no job can use', () => {
  it('applies to no job at all, rather than falling back to every job', () => {
    expect(jobsUsingTool('tr', 'Freshservice workflows', { name: 'A workflow no skill runs', kind: 'act' })).toEqual([]);
  });
});

