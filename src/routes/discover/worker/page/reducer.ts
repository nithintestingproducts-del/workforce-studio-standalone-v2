import { groupsOn, setLeaves } from './kc/scopeTree';
import { createSnapshot, type KcCfg, type WorkerSnapshot } from './state';
import type { WorkerProfile } from './types';
import { missingFor } from './derive';

export type WorkerAction =
  | { type: 'replace'; snapshot: WorkerSnapshot }
  | { type: 'stage'; stage: WorkerSnapshot['stage']; issue: boolean; profile: WorkerProfile }
  | { type: 'toast'; text: string | null }
  | { type: 'open-step'; id: string }
  | { type: 'done'; id: string }
  | { type: 'kn'; id: string }
  | { type: 'kc-cfg'; cfg: KcCfg }
  | { type: 'kc-scope'; ids: string[]; on: boolean; label: string }
  | { type: 'kn-add'; name: string; sourceId: string }
  | { type: 'conn'; id: string }
  | { type: 'wf'; id: string }
  | { type: 'wf-open'; id: string }
  | { type: 'wf-remove'; id: string }
  | { type: 'connect'; ids: string[] }
  | { type: 'idp' }
  | { type: 'au'; value: 'ask' | 'auto' }
  | { type: 'am'; label: string; value: 'ask' | 'auto' }
  | { type: 'audience'; value: 'it' | 'all' }
  | { type: 'period'; value: WorkerSnapshot['period'] }
  | { type: 'sheet'; sheet: WorkerSnapshot['sheet']; learnId?: number }
  | { type: 'drawer'; drawer: WorkerSnapshot['drawer'] }
  | { type: 'add-wf'; id: string }
  | { type: 'help'; id: string }
  | { type: 'undo-help'; id: string }
  | { type: 'week'; id: number }
  | { type: 'skip-week' }
  | { type: 'pause' }
  | { type: 'go-live' }
  | { type: 'pause-note' }
  | { type: 'job'; id: number }
  | { type: 'logf'; id: string }
  | { type: 'sim-start' }
  | { type: 'sim-tick' }
  | { type: 'grade'; id: number; value: 'y' | 'n' }
  | { type: 'chat'; text: string; reply: string }
  | { type: 'dep'; id: string | null }
  | { type: 'chan'; id: string }
  | { type: 'chan-off'; id: string }
  | { type: 'cfg'; key: string }
  | { type: 'email-mode'; value: 'draft' | 'reply' }
  | { type: 'focus'; id: string | null }
  | { type: 'busy'; id: string | null }
  | { type: 'kc-bulk' }
  | { type: 'kc-notify'; key: keyof WorkerSnapshot['kcAuth']['notify']; value: boolean }
  | { type: 'kc-bulk-confirm'; count: number };

const KC_TOAST = {
  live: 'Knowledge Curator is live. It will propose drafts for your review.',
  pause: 'Knowledge Curator is paused. It will not draft anything until you go live.',
  sim: 'Replay done. Nothing was created or sent.',
};

export function reduceWorker(state: WorkerSnapshot, action: WorkerAction): WorkerSnapshot {
  switch (action.type) {
    case 'replace':
      return action.snapshot;
    case 'stage':
      return createSnapshot(action.profile, action.stage, action.issue);
    case 'toast':
      return { ...state, toast: action.text };
    case 'open-step':
      return { ...state, openStep: state.openStep === action.id ? null : action.id };
    case 'done':
      return { ...state, done: { ...state.done, [action.id]: true }, openStep: null };
    case 'kn': {
      const kn = { ...state.kn, [action.id]: !state.kn[action.id] };
      return { ...state, kn, done: { ...state.done, know: Object.values(kn).some(Boolean), scope: true } };
    }
    case 'kc-cfg':
      return { ...state, kcCfg: action.cfg, toast: 'Saved. The settings apply to every job.' };
    case 'kc-scope': {
      const kcSel = setLeaves(state.kcSel, action.ids, action.on);
      const kn = { ...state.kn, ...groupsOn(kcSel) };
      return {
        ...state,
        kcSel,
        kn,
        done: { ...state.done, know: Object.values(kn).some(Boolean), scope: true },
        toast: `${action.label} ${action.on ? 'added to' : 'removed from'} scope.`,
      };
    }
    case 'kn-add': {
      const name = action.name.trim();
      if (!name) return state;
      const id = `custom-${state.collections.length + 1}`;
      return {
        ...state,
        collections: [...state.collections, { id, name, articles: 0, sourceId: action.sourceId }],
        kn: { ...state.kn, [id]: true },
        done: { ...state.done, know: true, scope: true },
        toast: `“${name}” is on.`,
      };
    }
    case 'conn':
      return { ...state, conn: { ...state.conn, [action.id]: true }, busy: null, toast: 'Connected. Switch on what it should use.' };
    case 'wf':
      return { ...state, wf: { ...state.wf, [action.id]: !state.wf[action.id] } };
    case 'wf-open':
      return { ...state, wfOpen: state.wfOpen === action.id ? null : action.id };
    case 'wf-remove': {
      const wf = { ...state.wf };
      delete wf[action.id];
      return { ...state, wf, wfOpen: null, toast: 'Removed. Those requests go to your team.' };
    }
    case 'connect': {
      const apps = { ...state.apps };
      action.ids.forEach((id) => {
        if (id !== 'id') apps[id] = true;
      });
      return { ...state, apps, busy: null, toast: 'Connected. Shared with every worker.' };
    }
    case 'idp':
      return { ...state, idp: 'Microsoft Entra ID', entraFixed: true, busy: null, done: { ...state.done, id: true }, toast: 'Entra ID connected. It can check who’s asking.' };
    case 'au':
      return { ...state, au: action.value, done: { ...state.done, auth: true } };
    case 'am':
      return { ...state, am: { ...state.am, [action.label]: action.value } };
    case 'audience':
      return { ...state, audience: action.value, done: { ...state.done, aud: true } };
    case 'period':
      return { ...state, period: action.value };
    case 'sheet':
      return { ...state, sheet: action.sheet, learnId: action.learnId ?? state.learnId };
    case 'drawer':
      return { ...state, drawer: action.drawer };
    case 'add-wf':
      return { ...state, wf: { ...state.wf, [action.id]: true }, wfOpen: action.id, drawer: null, fix: action.id === 'lic' ? { ...state.fix, lic: true } : state.fix, toast: 'Workflow added.' };
    case 'help':
      if (action.id === 'auto') {
        return { ...state, am: { ...state.am, 'Reset a password': 'auto' }, fix: { ...state.fix, auto: true }, toast: 'It now resets passwords on its own, after checking who’s asking.' };
      }
      if (action.id === 'lic') return { ...state, drawer: { q: '', cat: 'all', sel: 'lic' } };
      return { ...state, fix: { ...state.fix, [action.id]: true }, toast: 'Knowledge Curator is drafting this for your approval.' };
    case 'undo-help': {
      const fix = { ...state.fix };
      delete fix[action.id];
      const am = { ...state.am };
      if (action.id === 'auto') delete am['Reset a password'];
      return { ...state, fix, am, toast: null };
    }
    case 'week':
      return { ...state, wk: { ...state.wk, [action.id]: !state.wk[action.id] } };
    case 'skip-week':
      return { ...state, stage: 'live' };
    case 'pause':
      return { ...state, stage: 'setup', toast: state.kind === 'curator' ? KC_TOAST.pause : 'Paused. You can disconnect a channel now.' };
    case 'go-live':
      if (state.kind === 'curator') return { ...state, stage: 'live', sheet: null, toast: KC_TOAST.live };
      return { ...state, stage: 'firstWeek', sheet: null, toast: state.audience === 'it' ? 'The Concierge is live for your IT team.' : 'The Concierge is live for everyone.' };
    case 'job':
      return { ...state, job: state.job === action.id ? -1 : action.id };
    case 'logf':
      return { ...state, logf: action.id };
    case 'sim-start':
      return { ...state, simProgress: 0 };
    case 'sim-tick': {
      const next = (state.simProgress ?? 0) + 20;
      if (next >= 100) return { ...state, simProgress: null, done: { ...state.done, sim: true }, toast: state.kind === 'curator' ? KC_TOAST.sim : 'Simulated. It would solve 520 of 1,240 requests.' };
      return { ...state, simProgress: next };
    }
    case 'grade':
      return { ...state, grade: { ...state.grade, [action.id]: action.value } };
    case 'chat':
      return { ...state, chat: [...state.chat, { me: true, text: action.text }, { text: action.reply }] };
    case 'dep':
      return { ...state, dep: action.id };
    case 'chan':
      return { ...state, chan: { ...state.chan, [action.id]: true }, busy: null, done: { ...state.done, chan: true }, toast: 'Connected. Change how it behaves there below.' };
    case 'chan-off': {
      const chan = { ...state.chan };
      delete chan[action.id];
      return { ...state, chan, dep: null, done: { ...state.done, chan: Object.keys(chan).length > 0 }, toast: 'Disconnected.' };
    }
    case 'cfg':
      return { ...state, channelSettings: { ...state.channelSettings, [action.key]: !state.channelSettings[action.key] } };
    case 'email-mode':
      return { ...state, emailMode: action.value };
    case 'focus':
      return { ...state, focus: action.id };
    case 'busy':
      return { ...state, busy: action.id };
    case 'kc-bulk':
      return { ...state, kcAuth: { ...state.kcAuth, bulkPublish: !state.kcAuth.bulkPublish } };
    case 'kc-notify':
      return { ...state, kcAuth: { ...state.kcAuth, notify: { ...state.kcAuth.notify, [action.key]: action.value } } };
    case 'kc-bulk-confirm':
      return { ...state, sheet: null, toast: `Published ${action.count} article${action.count === 1 ? '' : 's'} (demo)` };
    default:
      return state;
  }
}

export function workflowMissing(profile: WorkerProfile, state: WorkerSnapshot, id: string) {
  const workflow = profile.workflows.find((item) => item.id === id);
  return workflow ? missingFor(state, workflow).filter((app) => app !== 'id') : [];
}
