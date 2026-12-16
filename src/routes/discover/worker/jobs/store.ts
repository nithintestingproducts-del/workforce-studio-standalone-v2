import { useSyncExternalStore } from 'react';
import { allIds, skillOf, TOOLS, type ToolId, type WorkerKey } from './catalog';

export type Mode = 'suggest' | 'ask' | 'do';
export type Cfg = { tool: ToolId; extra: ToolId[]; mode: Mode; limit: boolean; n: number };
export type Fail = { n: number; tool: ToolId; msg: string };
export type JobsState = { conn: Record<ToolId, boolean>; cfg: Record<string, Cfg>; fail: Record<string, Fail> };

const NOT_CONNECTED: ToolId[] = ['workday', 'okta', 'sp', 'slack', 'jamf', 'snow', 'fshr', 'conf'];

function seed(): JobsState {
  const conn = Object.fromEntries((Object.keys(TOOLS) as ToolId[]).map((tool) => [tool, !NOT_CONNECTED.includes(tool)])) as Record<ToolId, boolean>;
  const cfg: Record<string, Cfg> = {};
  for (const worker of ['tr', 'cc'] as WorkerKey[]) {
    for (const id of allIds(worker)) {
      const skill = skillOf(id);
      if (skill.tool) cfg[id] = { tool: skill.tool, extra: [], mode: skill.acts ? 'ask' : 'suggest', limit: false, n: 3 };
    }
  }
  const fail: Record<string, Fail> = {
    'tr:3:1': { n: 6, tool: 'entra', msg: 'Microsoft Entra ID said “insufficient privileges” 6 times. The connection can read accounts but not reset passwords.' },
  };
  return { conn, cfg, fail };
}

let state = seed();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export const getJobsState = () => state;
export function setJobsState(next: JobsState) { state = next; emit(); }
export function resetJobsState() { setJobsState(seed()); }
export function useJobsState(): JobsState {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, getJobsState, getJobsState);
}
