import { workerById } from './content';
import { workerLive } from './model';
import type { StudioState } from './model';
import type { Skill, WorkerId } from './types';

/*
  Non-human identities (NHI). A digital worker acts under its own identity, never a person's, and
  every job it does carries an identity of its own. That is what decides what the worker may touch,
  so the Studio shows it read-only and sends you to Global Settings to change it.

  The identity itself lives in the admin app; the Studio only mirrors it.
*/

/** Where the identities live: the Agents list in Global Settings. One place to change when the admin app moves. */
export const NHI_ADMIN = 'https://nhi-digit.deploygenie.org/settings/agents';

/**
  Only Ticket Resolver has its identity ready in the admin app, so only it has pages of its own (the worker, and one per
  job). Every other worker goes to the Agents list, which shows all five. The value is the worker's slug in the admin app.
*/
const ADMIN_PAGE: Partial<Record<WorkerId, string>> = { tr: 'ticket-resolver' };

/*
  Example values, the same ones the admin app shows for Acme. The workspace, groups and roles are
  set up by the deployment flow, so the Studio has no say in them and nothing here is derived.
*/
const WORKSPACE = 'IT Support';
const GROUPS = ['Service Desk Tier 1', 'IT Support'];
/** Knowledge Curator works in the one workspace and names no groups. */
const groupsFor = (worker: WorkerId) => (worker === 'kc' ? [] : GROUPS);

export type Nhi = {
  kind: 'worker' | 'job';
  /** What the identity is called in Global Settings. */
  name: string;
  /** "Digital worker" or "Digital worker job". */
  subType: string;
  /** The worker it belongs to. A job identity names its worker; a worker identity is its own. */
  worker: { id: WorkerId; name: string };
  /** Active once the worker is live. Until then the identity exists but nothing runs under it. */
  active: boolean;
  /** How it runs: under its own role, never a person's. */
  mode: string;
  /** The one role that decides what it may do. */
  role: string;
  /** True when nothing under this identity acts in a tool, so it can only read. */
  readOnly: boolean;
  workspace: string;
  groups: string[];
  /** What the role adds up to across the workspace. */
  roles: string[];
  /** The identity's page in the admin app. */
  href: string;
};

/** A name the admin app can carry in a URL: "Incident Deflection" becomes "incident-deflection". */
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The same name with the dashes taken out, the way a role spells it: "IncidentDeflection". */
const camel = (name: string) => name.replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').map((word) => word[0]!.toUpperCase() + word.slice(1)).join('');

/** Only a skill that acts in a tool can change anything. Everything else reads or reasons. */
const acts = (skills: Skill[]) => skills.some((skill) => skill.type === 'acts in a tool');

/** Read-only identities get the one role; an identity that can act also supervises what it changes. */
const rolesFor = (readOnly: boolean) => (readOnly ? ['Service Agent'] : ['IT Supervisor', 'Service Agent']);

/** A job's page in the admin app. An add-on job is not one of the worker's own four, so it has none and goes to the worker's page. */
function jobHref(worker: WorkerId, name: string, addon: boolean): string {
  const page = ADMIN_PAGE[worker];
  if (!page) return NHI_ADMIN;
  return addon ? `${NHI_ADMIN}/${page}` : `${NHI_ADMIN}/${page}/jobs/${slug(name)}`;
}

/** The worker's own identity: what it is in Global Settings, and what it may do there. */
export function workerNhi(state: StudioState, worker: WorkerId): Nhi {
  const info = workerById(worker);
  const readOnly = !info.jobs.some((job) => acts(job.skills));
  return {
    kind: 'worker',
    name: info.name,
    subType: 'Digital worker',
    worker: { id: worker, name: info.name },
    active: workerLive(state, worker),
    mode: 'Autonomous',
    role: `DW-${info.initials}-${readOnly ? 'ReadOnly' : 'ReadWrite'}`,
    readOnly,
    workspace: WORKSPACE,
    groups: groupsFor(worker),
    roles: rolesFor(readOnly),
    href: ADMIN_PAGE[worker] ? `${NHI_ADMIN}/${ADMIN_PAGE[worker]}` : NHI_ADMIN,
  };
}

/** One job's identity. It hangs off the worker's, and is the one that carries the job's permissions. */
export function jobNhi(state: StudioState, worker: WorkerId, index: number): Nhi | null {
  const info = workerById(worker);
  const job = info.jobs[index];
  if (!job) return null;
  const readOnly = !acts(job.skills);
  return {
    kind: 'job',
    name: `${job.name} - ${info.name}`,
    subType: 'Digital worker job',
    worker: { id: worker, name: info.name },
    active: workerLive(state, worker),
    mode: 'Autonomous',
    role: `JOB-${info.initials}-${camel(job.name)}-${readOnly ? 'ReadOnly' : 'ReadWrite'}`,
    readOnly,
    workspace: WORKSPACE,
    groups: groupsFor(worker),
    roles: rolesFor(readOnly),
    href: jobHref(worker, job.name, job.addon),
  };
}
