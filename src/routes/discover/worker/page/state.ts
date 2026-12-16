import { SELECTION_LIVE } from './kc/scopeTree';
import { KC_LIVE } from './mocks/knowledgeCuratorLive';
import type { Period, WorkerKind, WorkerProfile } from './types';

export type KcCfg = { lookback: number; minTickets: number; every: Record<string, 'daily' | 'weekly'> };

export type WorkerSnapshot = {
  kind: WorkerKind;
  stage: 'setup' | 'firstWeek' | 'live';
  issue: boolean;
  entraFixed: boolean;
  done: Record<string, boolean>;
  openStep: string | null;
  apps: Record<string, boolean>;
  wf: Record<string, boolean>;
  wfOpen: string | null;
  drawer: { q: string; cat: string; sel: string | null } | null;
  am: Record<string, 'ask' | 'auto'>;
  period: Period;
  wk: Record<number, boolean>;
  dep: string | null;
  chan: Record<string, boolean>;
  kn: Record<string, boolean>;
  /** Knowledge Curator only: every folder or file it may read, by id. `kn` mirrors which groups have any. */
  kcSel: Record<string, boolean>;
  /** Knowledge Curator only: worker-wide job settings, edited from a skill's panel on Jobs. */
  kcCfg: KcCfg;
  collections: { id: string; name: string; articles: number; sourceId: string; sensitive?: boolean }[];
  conn: Record<string, boolean>;
  idp: string | null;
  au: 'ask' | 'auto';
  audience: 'it' | 'all';
  chat: { me?: boolean; text: string }[];
  job: number;
  grade: Record<number, 'y' | 'n'>;
  logf: string;
  fix: Record<string, boolean>;
  busy: string | null;
  sheet: 'golive' | 'learn' | 'bulkPublish' | null;
  learnId: number;
  toast: string | null;
  focus: string | null;
  simProgress: number | null;
  emailMode: 'draft' | 'reply';
  channelSettings: Record<string, boolean>;
  /** Knowledge Curator settings. Present for every worker, read only by Knowledge Curator. */
  kcAuth: { bulkPublish: boolean; notify: { portal: boolean; slack: boolean; teams: boolean } };
};

const SETUP_KN = { it: true, net: true, acct: true, email: true, company: true, hr: false, leave: false };

/** Knowledge Curator starts Setup with nothing in scope until the admin enables a collection; Live keeps the profile's seed. */
function seedKn(profile: WorkerProfile, live: boolean): Record<string, boolean> {
  if (!profile.kn) return { ...SETUP_KN };
  if (profile.kind === 'curator' && !live) return Object.fromEntries(Object.keys(profile.kn).map((id) => [id, false]));
  return { ...profile.kn };
}

export function createSnapshot(profile: WorkerProfile, stage: WorkerSnapshot['stage'], issue: boolean): WorkerSnapshot {
  const live = stage !== 'setup';
  const { bulkPublish, notifications } = KC_LIVE.workflows;
  const base: WorkerSnapshot = {
    kind: profile.kind,
    stage: issue ? 'live' : stage,
    issue,
    entraFixed: false,
    done: live
      ? Object.fromEntries(profile.steps.map((step) => [step.id, true]))
      : { know: true, auth: true },
    openStep: live ? null : profile.kind === 'curator' ? 'scope' : 'apps',
    apps: live ? { fs: true, wd: true, m365: true, intune: true } : { fs: true },
    wf: profile.kind === 'curator'
      ? Object.fromEntries(profile.workflows.map((workflow) => [workflow.id, true]))
      : live
        ? { pw: true, sw: true, mfa: true, vpn: true, unlock: true, leave: true, comp: true }
        : { pw: true, sw: true, mfa: true, vpn: true },
    wfOpen: live ? null : 'sw',
    drawer: null,
    am: {},
    period: '30',
    wk: {},
    dep: null,
    chan: live ? { teams: true, slack: true, portal: true } : {},
    kn: seedKn(profile, live),
    kcSel: profile.kind === 'curator' && live ? { ...SELECTION_LIVE } : {},
    kcCfg: { lookback: KC_LIVE.scope.lookbackMonths, minTickets: KC_LIVE.scope.minTicketsPerTopic, every: { create: 'weekly', edit: 'weekly', conflicts: 'daily' } },
    collections: [],
    conn: {},
    idp: live ? 'Microsoft Entra ID' : null,
    au: 'ask',
    audience: live ? 'all' : 'it',
    chat: [],
    job: 0,
    grade: {},
    logf: 'all',
    fix: {},
    busy: null,
    sheet: null,
    learnId: 0,
    toast: null,
    focus: null,
    simProgress: null,
    emailMode: 'draft',
    channelSettings: {
      'teams.dm': true, 'teams.chn': true, 'teams.mention': true, 'teams.cards': true, 'teams.notify': true,
      'slack.dm': true, 'slack.chn': true, 'slack.mention': true, 'slack.thread': true, 'slack.emoji': true, 'slack.notify': true,
      'portal.home': true, 'portal.form': true, 'portal.kb': false, 'portal.sugg': true, 'portal.notify': true,
      'email.attach': true, 'email.once': true,
    },
    kcAuth: { bulkPublish: bulkPublish.enabled, notify: { portal: notifications.agentPortal, slack: notifications.slack, teams: notifications.teams } },
  };
  return base;
}
