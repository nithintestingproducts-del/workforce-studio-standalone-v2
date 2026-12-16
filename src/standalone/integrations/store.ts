import { useSyncExternalStore } from 'react';
import { setupStore, type SetupState } from '../store';
import { ARTICLE_COUNT, type HelpdeskId } from '../data';
import { INTEGRATIONS, byId, type Integration } from './data';

/**
 * What each integration is doing. Most of it lives here; the helpdesk and its Help Center come from Home's setup,
 * so connecting either place shows in both.
 */
export type Status = 'off' | 'connected' | 'attention' | 'syncing' | 'failed' | 'approved' | 'review' | 'fix' | 'blocked';
export type ToolMode = 'on' | 'ask' | 'off';

export interface IntegrationState {
  status: Record<string, Status>;
  tools: Record<string, ToolMode>;
  edited: Record<string, boolean>;
  added: Integration[];
}

/** The example workspace: Slack connected, Entra ID's sign-in expired, and three custom servers in review. */
export const EXAMPLE: IntegrationState = {
  status: { slack: 'connected', entra: 'attention', 'acme-ops': 'approved', 'software-catalog': 'review', procurement: 'fix' },
  tools: {},
  edited: {},
  added: [],
};

const HELPDESK_IDS = ['zendesk', 'freshservice'] as const;

let state: IntegrationState = EXAMPLE;
const listeners = new Set<() => void>();
const set = (next: IntegrationState) => { state = next; listeners.forEach((l) => l()); };

export const integrationStore = {
  get: () => state,
  subscribe: (l: () => void) => { listeners.add(l); const off = setupStore.subscribe(l); return () => { listeners.delete(l); off(); }; },
  setStatus: (id: string, status: Status) => {
    if ((HELPDESK_IDS as readonly string[]).includes(id)) {
      if (status === 'off') setupStore.undo('helpdesk');
      else setupStore.connectHelpdesk(id as HelpdeskId);
      return;
    }
    if (id === 'helpcenter') {
      if (status === 'off') setupStore.undo('knowledge');
      else setupStore.allowKnowledge();
      return;
    }
    set({ ...state, status: { ...state.status, [id]: status } });
  },
  setTool: (id: string, tool: string, mode: ToolMode) => set({ ...state, tools: { ...state.tools, [`${id}:${tool}`]: mode } }),
  setEdited: (id: string, digit: string, on: boolean) => set({ ...state, edited: { ...state.edited, [`${id}:${digit}`]: on } }),
  addCustom: (app: Integration) => set({ ...state, added: [...state.added, app], status: { ...state.status, [app.id]: 'review' } }),
  reset: () => set(EXAMPLE),
};

/** The status, with the helpdesk and Help Center read from Home's setup. */
export function statusOf(s: IntegrationState, setup: SetupState, id: string): Status {
  if ((HELPDESK_IDS as readonly string[]).includes(id)) return setup.helpdesk === id ? 'connected' : 'off';
  if (id === 'helpcenter') return setup.knowledge === 'allowed' ? 'connected' : 'off';
  if (id === 'portal') return setup.helpdesk ? s.status.portal ?? 'off' : 'off';
  return s.status[id] ?? 'off';
}

export const isConnected = (status: Status) => status === 'connected' || status === 'attention' || status === 'syncing' || status === 'failed' || status === 'approved';

/** Read tools are On, write tools ask first, until someone changes them. */
export const toolMode = (s: IntegrationState, id: string, tool: string, write?: boolean): ToolMode => s.tools[`${id}:${tool}`] ?? (write ? 'ask' : 'on');

export const allIntegrations = (s: IntegrationState) => [...INTEGRATIONS, ...s.added];
export const findIntegration = (s: IntegrationState, id: string) => byId(id) ?? s.added.find((a) => a.id === id);

export const HELP_CENTER_COUNT = ARTICLE_COUNT;

export function useIntegrations() {
  const s = useSyncExternalStore(integrationStore.subscribe, integrationStore.get, () => EXAMPLE);
  const setup = useSyncExternalStore(setupStore.subscribe, setupStore.get, setupStore.get);
  return { s, setup, status: (id: string) => statusOf(s, setup, id) };
}
