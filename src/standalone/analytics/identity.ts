import { useSyncExternalStore } from 'react';
import type { WorkerId } from '../../lib/studio';

/**
 * Digital worker identities, after "NHI · Digital Workers in Admin › Agents" (Figma). Each Digit acts in the helpdesk as its own
 * identity, with a role and a scope; a job can inherit them or be overridden. Names, groups and people are example data.
 */
export type Scope = 'global' | 'group' | 'invoked';
export type Mode = 'Autonomous' | 'Intersection' | 'Invoking user';

export interface IdJob { name: string; mode: Mode; role?: string; scope?: Scope; groups?: string[]; overridden?: boolean; createdBy: string; updatedBy: string }
export interface Identity { id: WorkerId; role: string; scope: Scope; groups: string[]; createdBy: string; updatedBy: string; jobs: IdJob[] }

export const ROLES = ['Agent', 'Ticket Handler', 'Supervisor', 'Read-only'];
export const GROUPS = ['Billing Support', 'Tier 1 CX', 'Returns', 'IT Service Desk', 'Facilities'];
export const SCOPE_LABEL: Record<Scope, string> = { global: 'Global', group: 'Group', invoked: 'Invoked tickets' };
export const SCOPE_LINE: Record<Scope, string> = { global: 'Access all tickets', group: 'Access tickets in the selected groups', invoked: "Access only tickets where it's invoked" };

const P = 'Priya Raman';
const K = 'Karthik S';

const INITIAL: Identity[] = [
  { id: 'wc', role: 'Agent', scope: 'global', groups: [], createdBy: P, updatedBy: P, jobs: [
    { name: 'Answer questions', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'Route requests', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'Hand over to a person', mode: 'Autonomous', createdBy: P, updatedBy: P },
  ] },
  { id: 'tr', role: 'Agent', scope: 'group', groups: ['Billing Support', 'Tier 1 CX', 'Returns'], createdBy: P, updatedBy: K, jobs: [
    { name: 'Check for existing ticket and merge', mode: 'Autonomous', role: 'Ticket Handler', scope: 'global', createdBy: P, updatedBy: K },
    { name: 'Resolve using knowledge', mode: 'Intersection', createdBy: P, updatedBy: P },
    { name: 'Human in the loop', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'Hand-off to human', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'VIP refund handler', mode: 'Autonomous', role: 'Ticket Handler', scope: 'group', groups: ['Returns'], overridden: true, createdBy: K, updatedBy: K },
    { name: 'VIP billing triage', mode: 'Invoking user', createdBy: K, updatedBy: K },
  ] },
  { id: 'sh', role: 'Agent', scope: 'group', groups: ['IT Service Desk'], createdBy: P, updatedBy: P, jobs: [
    { name: 'Install approved software', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'Licence requests', mode: 'Intersection', createdBy: P, updatedBy: P },
  ] },
  { id: 'hh', role: 'Agent', scope: 'group', groups: ['IT Service Desk', 'Facilities'], createdBy: P, updatedBy: P, jobs: [
    { name: 'Laptop replacement', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'Return a device', mode: 'Autonomous', createdBy: P, updatedBy: P },
  ] },
  { id: 'mc', role: 'Agent', scope: 'invoked', groups: [], createdBy: K, updatedBy: K, jobs: [
    { name: 'Summarise a ticket', mode: 'Invoking user', createdBy: K, updatedBy: K },
    { name: 'Draft a reply', mode: 'Invoking user', createdBy: K, updatedBy: K },
    { name: 'Ask AI', mode: 'Autonomous', createdBy: K, updatedBy: K },
  ] },
  { id: 'kc', role: 'Agent', scope: 'global', groups: [], createdBy: P, updatedBy: K, jobs: [
    { name: 'Find gaps in articles', mode: 'Autonomous', createdBy: P, updatedBy: P },
    { name: 'Draft new articles', mode: 'Autonomous', createdBy: P, updatedBy: K },
    { name: 'Retire stale articles', mode: 'Autonomous', createdBy: P, updatedBy: P },
  ] },
];

let state = INITIAL;
const listeners = new Set<() => void>();
export const identityStore = {
  get: () => state,
  subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  update: (id: WorkerId, patch: Pick<Identity, 'role' | 'scope' | 'groups'>, inheritAll: boolean) => {
    state = state.map((i) => (i.id === id ? { ...i, ...patch, updatedBy: 'Nithin', jobs: inheritAll ? i.jobs.map((j) => ({ name: j.name, mode: j.mode, createdBy: j.createdBy, updatedBy: 'Nithin' })) : i.jobs } : i));
    listeners.forEach((l) => l());
  },
};
export const useIdentities = () => useSyncExternalStore(identityStore.subscribe, identityStore.get, identityStore.get);

/** "Mixed (3)" when the jobs run in more than one mode, counting the modes in use. */
export function modeSummary(i: Identity): string {
  const modes = new Set(i.jobs.map((j) => j.mode));
  return modes.size === 1 ? [...modes][0]! : `Mixed (${modes.size})`;
}
