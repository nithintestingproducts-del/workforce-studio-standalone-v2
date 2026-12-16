import { allSkills, workerById } from './content';
import { connectorItems, WORKFLOWS_APP } from './connectorItems';
import type { StudioState } from './model';
import type { WorkerSettings } from './settings';
import type { KnowledgeSource, WorkerId } from './types';
import { APP_DOCS, appDocs, type KnowledgeFile } from './knowledge';
import { skillsUsingConnector } from './tools';

/*
  Versions. Once a worker is live, what employees get is its last published version. Every edit after that (knowledge,
  connector tools, jobs and skills, settings) is a draft: it is kept, listed as a change, and only reaches employees
  when someone publishes it. Publishing saves the draft as the next version. Going back to any version, including the
  live one, throws the draft away and starts a new one from that version.

  Connecting or disconnecting an app is set once for the whole Studio and takes effect now, because taking access away should
  never wait for a publish. It still counts as a change to every live worker whose skills use that app, so the worker is
  asked whether to push the update like for any other edit.
*/

/** Everything about one worker that a version holds. */
export type WorkerConfig = {
  sources: KnowledgeSource[];
  /** The worker's connector picks, by app. */
  picks: Record<string, string[]>;
  /** Jobs switched on or off, by job index. */
  jobs: Record<string, boolean>;
  /** Skills switched off, by skill id. */
  skillOff: Record<string, boolean>;
  /** The action a skill runs, where it was changed, by skill id. */
  skillAction: Record<string, string>;
  settings: WorkerSettings;
  assist: string[];
  /** Knowledge Curator's workspaces. Empty for everyone else. */
  kcSpaces: Record<string, string[]>;
  /** The files it reads. */
  files: KnowledgeFile[];
  /** The documents it reads in each connected app, by app. */
  docs: Record<string, string[]>;
  /** The apps connected that its skills use. Optional: versions made before this existed do not have it. */
  connected?: string[];
};

/** One entry in the audit log: who changed what, where, and when. */
export type VersionEdit = {
  at: number;
  by: string;
  area: ChangeArea | 'Version';
  label: string;
  detail?: string;
  /** The unpublished change this edit belongs to, so it can be undone from the log. */
  changeId?: string;
};

export type WorkerVersion = {
  n: number;
  /** When it was published, as a timestamp. */
  at: number;
  by: string;
  note: string;
  /** What this version changed, in words, against the one before it. */
  changes: string[];
  /** Every edit that went into this version, oldest first. */
  log: VersionEdit[];
  config: WorkerConfig;
};

/** The person using the Studio. Their edits and publishes are logged under this name. */
export const CURRENT_USER = 'Nithin';

export type ChangeArea = 'Knowledge' | 'Connectors' | 'Jobs' | 'Skills' | 'Settings';

/** What a change does to its item: brings it in, takes it out, or edits it in place. */
export type ChangeKind = 'added' | 'removed' | 'changed';
/** One field inside a changed item: what it was and what it is now, or which entries came and went. */
export type ChangeField = { label: string; from?: string; to?: string; added?: string[]; removed?: string[] };

/** One unpublished change, with an id that can undo just that change. `kind` and `fields` say exactly what moved, for the update summary. */
export type VersionChange = { id: string; area: ChangeArea; label: string; detail?: string; kind?: ChangeKind; fields?: ChangeField[]; /** The app it is about, so the summary can show its logo. */ app?: string };

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const prefixed = <T>(record: Record<string, T>, prefix: string) =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), value]));
const skillIds = (worker: WorkerId) => new Set(allSkills.filter((entry) => entry.worker === worker).map((entry) => entry.skill.id));
const skillName = (id: string) => allSkills.find((entry) => entry.skill.id === id)?.skill.name ?? id;
const itemName = (app: string, id: string) => connectorItems(app).find((item) => item.id === id)?.name ?? id;
const words = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()).replace(/\s(\S)/g, (m) => m.toLowerCase());
/** Settings values as the Settings page words them, where the stored value is a code. */
const VALUE_WORDS: Record<string, string> = {
  ticket: 'Create a ticket', wait: 'Wait for working hours', tell: 'Tell the employee', resolve: 'Close the conversation', handover: 'Hand to a person',
  person: 'Hand to a person', business: 'Business hours', always: 'Always',
};
/** Settings fields as the Settings page names them. Anything else is spelled out from its key. */
const FIELD_WORDS: Record<string, string> = {
  afterHours: 'After hours', inactivity: 'If they go quiet', fallback: 'If it can’t answer', hours: 'Working hours', then: 'Then', timezone: 'Time zone',
  group: 'Hands over to', 'inactivity.hours': 'Wait for a reply', 'inactivity.then': 'Then', 'hours.days': 'Working days', 'hours.start': 'Starts', 'hours.end': 'Ends', 'hours.always': 'Always on', message: 'Handover message', triggers: 'Hands over when', tone: 'Tone', intro: 'Introduction', context: 'Instructions',
};
const fieldName = (key: string) => FIELD_WORDS[key] ?? words(key);
/** A setting's value in a few words, or null when it is too long or too nested to show inline (then the field just reads "Changed"). */
function shown(value: unknown, key = ''): string | null {
  if (value === null || value === undefined || value === '') return 'None';
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (typeof value === 'number') return key === 'hours' || key === 'idleHours' || key === 'autoResolveHours' ? `${value} hours` : String(value);
  if (typeof value === 'string') return VALUE_WORDS[value] ?? (value.length <= 28 ? value.replace(/^./, (c) => c.toUpperCase()) : null);
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value.length ? (value.join(', ').length <= 28 ? value.join(', ') : `${value.length} selected`) : 'None';
  return null;
}
/** Each field that differs between two values of one settings section. One level of nesting is opened up ("If they go quiet, then"). */
function settingFields(from: unknown, to: unknown, prefix = '', parent = ''): ChangeField[] {
  const a = (from ?? {}) as Record<string, unknown>;
  const b = (to ?? {}) as Record<string, unknown>;
  if (typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) || Array.isArray(b)) return [{ label: 'Value', to: 'Changed' }];
  const out: ChangeField[] = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (same(a[key], b[key])) continue;
    const nested = parent ? FIELD_WORDS[`${parent}.${key}`] : undefined;
    const label = prefix ? (nested ?? `${prefix}, ${fieldName(key).toLowerCase()}`) : fieldName(key);
    const was = a[key]; const now = b[key];
    const isRecord = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
    if (!prefix && isRecord(was) && isRecord(now)) { out.push(...settingFields(was, now, label, key)); continue; }
    if (Array.isArray(was) && Array.isArray(now) && [...was, ...now].every((item) => typeof item === 'string')) {
      out.push({ label, added: (now as string[]).filter((item) => !was.includes(item)), removed: (was as string[]).filter((item) => !now.includes(item)) });
      continue;
    }
    const x = shown(was, key); const y = shown(now, key);
    out.push(x !== null && y !== null ? { label, from: x, to: y } : { label, to: 'Changed' });
  }
  return out;
}
const onNames = (source: KnowledgeSource) => source.contentTypes.filter((type) => type.on).map((type) => type.name);
const picked = (source: KnowledgeSource) => source.folders.flatMap((group) => group.items.filter((item) => item.selected).map((item) => item.name));
/** What moved inside one knowledge source: its folders, its content types, who reads it, whether it keeps permissions. */
function sourceFields(was: KnowledgeSource, now: KnowledgeSource): ChangeField[] {
  const out: ChangeField[] = [];
  const f0 = picked(was); const f1 = picked(now);
  const fa = f1.filter((n) => !f0.includes(n)); const fr = f0.filter((n) => !f1.includes(n));
  if (fa.length || fr.length) out.push({ label: 'Folders', added: fa, removed: fr });
  const c0 = onNames(was); const c1 = onNames(now);
  if (!same(c0, c1)) out.push({ label: 'Content types', added: c1.filter((n) => !c0.includes(n)), removed: c0.filter((n) => !c1.includes(n)) });
  const ra = now.readBy.filter((id) => !was.readBy.includes(id)).map(skillName); const rr = was.readBy.filter((id) => !now.readBy.includes(id)).map(skillName);
  if (ra.length || rr.length) out.push({ label: 'Read by', added: ra, removed: rr });
  if (was.respectPermissions !== now.respectPermissions) out.push({ label: 'Permissions', from: was.respectPermissions ? 'Respected' : 'Ignored', to: now.respectPermissions ? 'Respected' : 'Ignored' });
  return out;
}
const list = (items: string[]) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, 2).join(', ')} and ${items.length - 2} more`);

/** What the worker is set to right now: the draft once it is live. */
export function configOf(state: StudioState, worker: WorkerId): WorkerConfig {
  const own = skillIds(worker);
  const pick = <T>(record: Record<string, T>) => Object.fromEntries(Object.entries(record).filter(([id]) => own.has(id)));
  return {
    sources: state.sources[worker] ?? [],
    picks: prefixed(state.connectorPicks, `${worker}:`),
    jobs: prefixed(state.jobOn, `${worker}:`),
    skillOff: pick(state.skillOff),
    skillAction: pick(state.skillAction),
    settings: state.settings[worker],
    assist: state.assist[worker] ?? [],
    kcSpaces: worker === 'kc' ? state.kcSpaces : {},
    files: state.files?.[worker] ?? [],
    docs: prefixed(state.docPicks ?? {}, `${worker}:`),
    connected: Object.entries(state.chatConnected ?? {}).filter(([app, on]) => on && skillsUsingConnector(app).some((use) => use.worker === worker)).map(([app]) => app).sort(),
  };
}

/** Puts a whole config back: the draft becomes exactly that version. Saved and unsaved settings both follow it. */
export function applyConfig(state: StudioState, worker: WorkerId, config: WorkerConfig): StudioState {
  const own = skillIds(worker);
  const without = <T>(record: Record<string, T>, keep: (key: string) => boolean) => Object.fromEntries(Object.entries(record).filter(([key]) => keep(key)));
  const withPrefix = <T>(record: Record<string, T>) => Object.fromEntries(Object.entries(record).map(([key, value]) => [`${worker}:${key}`, value]));
  return {
    ...state,
    sources: { ...state.sources, [worker]: config.sources },
    connectorPicks: { ...without(state.connectorPicks, (key) => !key.startsWith(`${worker}:`)), ...withPrefix(config.picks) },
    jobOn: { ...without(state.jobOn, (key) => !key.startsWith(`${worker}:`)), ...withPrefix(config.jobs) },
    skillOff: { ...without(state.skillOff, (id) => !own.has(id)), ...config.skillOff },
    skillAction: { ...without(state.skillAction, (id) => !own.has(id)), ...config.skillAction },
    settings: { ...state.settings, [worker]: config.settings },
    settingsDraft: { ...state.settingsDraft, [worker]: config.settings },
    assist: { ...state.assist, [worker]: config.assist },
    kcSpaces: worker === 'kc' ? config.kcSpaces : state.kcSpaces,
    files: { ...state.files, [worker]: config.files ?? [] },
    docPicks: { ...without(state.docPicks ?? {}, (key) => !key.startsWith(`${worker}:`)), ...withPrefix(config.docs ?? {}) },
  };
}

/** Every difference between two configs, as changes a person can read, oldest thinking first: knowledge, connectors, jobs, skills, settings. */
export function diffConfig(worker: WorkerId, from: WorkerConfig, to: WorkerConfig): VersionChange[] {
  const out: VersionChange[] = [];

  const before = new Map(from.sources.map((source) => [source.name, source]));
  const after = new Map(to.sources.map((source) => [source.name, source]));
  for (const [name, source] of after) {
    if (!before.has(name)) out.push({ id: `src+:${name}`, area: 'Knowledge', label: `Added ${name}`, detail: source.app, kind: 'added', app: source.app });
    else if (!same(before.get(name), source)) {
      const fields = sourceFields(before.get(name)!, source);
      out.push({ id: `src~:${name}`, area: 'Knowledge', label: `Changed ${name}`, detail: 'Folders, content types or skills', kind: 'changed', fields: fields.length ? fields : undefined });
    }
  }
  for (const [name, source] of before) if (!after.has(name)) out.push({ id: `src-:${name}`, area: 'Knowledge', label: `Removed ${name}`, kind: 'removed', app: source.app });

  // A connector with no picks yet uses its starting list, so compare what the worker actually has.
  const apps = new Set([...Object.keys(from.picks), ...Object.keys(to.picks)]);
  for (const app of apps) {
    const start = connectorItems(app).filter((item) => item.workers.includes(worker)).map((item) => item.id);
    const was = from.picks[app] ?? start;
    const now = to.picks[app] ?? start;
    const added = now.filter((id) => !was.includes(id));
    const removed = was.filter((id) => !now.includes(id));
    if (!added.length && !removed.length) continue;
    const noun = app === WORKFLOWS_APP ? 'workflow' : 'tool';
    const part = (n: number, verb: string) => (n ? `${verb} ${n} ${noun}${n === 1 ? '' : 's'}` : '');
    out.push({
      id: `pick:${app}`, area: 'Connectors',
      label: `${app}: ${[part(added.length, 'added'), part(removed.length, 'removed')].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase())}`,
      detail: [added.length ? `Added ${list(added.map((id) => itemName(app, id)))}` : '', removed.length ? `Removed ${list(removed.map((id) => itemName(app, id)))}` : ''].filter(Boolean).join('. '),
      kind: 'changed', fields: [{ label: app === WORKFLOWS_APP ? 'Workflows' : 'Tools', added: added.map((id) => itemName(app, id)), removed: removed.map((id) => itemName(app, id)) }],
    });
  }

  const info = workerById(worker);
  for (const index of new Set([...Object.keys(from.jobs), ...Object.keys(to.jobs)])) {
    const start = !info.jobs[Number(index)]?.offByDefault;
    const was = from.jobs[index] ?? start;
    const now = to.jobs[index] ?? start;
    if (was !== now) out.push({ id: `job:${index}`, area: 'Jobs', label: `${now ? 'Turned on' : 'Turned off'} ${info.jobs[Number(index)]?.name ?? `job ${Number(index) + 1}`}`, kind: 'changed', fields: [{ label: 'Status', from: was ? 'On' : 'Off', to: now ? 'On' : 'Off' }] });
  }

  for (const id of new Set([...Object.keys(from.skillOff), ...Object.keys(to.skillOff)])) {
    if (Boolean(from.skillOff[id]) !== Boolean(to.skillOff[id])) out.push({ id: `skillOff:${id}`, area: 'Skills', label: `${to.skillOff[id] ? 'Turned off' : 'Turned on'} ${skillName(id)}`, kind: 'changed', fields: [{ label: 'Status', from: from.skillOff[id] ? 'Off' : 'On', to: to.skillOff[id] ? 'Off' : 'On' }] });
  }
  for (const id of new Set([...Object.keys(from.skillAction), ...Object.keys(to.skillAction)])) {
    if (from.skillAction[id] !== to.skillAction[id]) out.push({ id: `skillAction:${id}`, area: 'Skills', label: `${skillName(id)} now runs ${to.skillAction[id] ?? 'its default action'}`, kind: 'changed', fields: [{ label: 'Action', from: from.skillAction[id] ?? 'Default', to: to.skillAction[id] ?? 'Default' }] });
  }
  if (!same(from.assist, to.assist)) out.push({ id: 'assist', area: 'Skills', label: 'Changed which agent assist skills are on', kind: 'changed', fields: [{ label: 'Agent assist', added: to.assist.filter((id) => !from.assist.includes(id)).map(skillName), removed: from.assist.filter((id) => !to.assist.includes(id)).map(skillName) }] });

  const sections = new Set([...Object.keys(from.settings ?? {}), ...Object.keys(to.settings ?? {})].filter((key) => key !== 'worker'));
  for (const key of sections) {
    if (!same((from.settings as Record<string, unknown>)?.[key], (to.settings as Record<string, unknown>)?.[key])) {
      const fields = settingFields((from.settings as Record<string, unknown>)?.[key], (to.settings as Record<string, unknown>)?.[key]);
      out.push({ id: `set:${key}`, area: 'Settings', label: `Changed ${words(key).toLowerCase()} settings`, kind: 'changed', fields: fields.length ? fields : undefined });
    }
  }
  if (!same(from.kcSpaces, to.kcSpaces)) out.push({ id: 'kc', area: 'Knowledge', label: 'Changed the workspaces it reads', kind: 'changed' });

  // Files, one change each, so a single upload or delete can be undone on its own.
  const fileIds = new Set((from.files ?? []).map((file) => file.id));
  const nowIds = new Set((to.files ?? []).map((file) => file.id));
  for (const file of to.files ?? []) if (!fileIds.has(file.id)) out.push({ id: `file+:${file.id}`, area: 'Knowledge', label: `Added ${file.name}`, detail: `${file.kind} · ${file.size}`, kind: 'added' });
  for (const file of from.files ?? []) if (!nowIds.has(file.id)) out.push({ id: `file-:${file.id}`, area: 'Knowledge', label: `Deleted ${file.name}`, kind: 'removed' });

  // Documents in a connected app: one change per app.
  for (const app of new Set([...Object.keys(from.docs ?? {}), ...Object.keys(to.docs ?? {})])) {
    const was = from.docs?.[app] ?? [];
    const now = to.docs?.[app] ?? [];
    const added = now.filter((id) => !was.includes(id));
    const removed = was.filter((id) => !now.includes(id));
    if (!added.length && !removed.length) continue;
    const noun = APP_DOCS[app]?.noun ?? { one: 'document', many: 'documents' };
    const name = (id: string) => appDocs(app).find((item) => item.id === id)?.name ?? id;
    const part = (n: number, verb: string) => (n ? `${verb} ${n} ${n === 1 ? noun.one : noun.many}` : '');
    out.push({
      id: `doc:${app}`, area: 'Knowledge',
      label: `${app}: ${[part(added.length, 'added'), part(removed.length, 'removed')].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase())}`,
      detail: [added.length ? `Added ${list(added.map(name))}` : '', removed.length ? `Removed ${list(removed.map(name))}` : ''].filter(Boolean).join('. '),
      kind: 'changed', fields: [{ label: noun.many.replace(/^./, (c) => c.toUpperCase()), added: added.map(name), removed: removed.map(name) }],
    });
  }

  // An app connected or disconnected since the live version, for a worker whose skills use it. Versions made earlier have no list: nothing to compare.
  if (from.connected && to.connected) {
    for (const app of to.connected.filter((item) => !from.connected!.includes(item))) out.push({ id: `conn:${app}`, area: 'Connectors', label: `Connected ${app}`, detail: 'Its tools are available to this worker', kind: 'added', app });
    for (const app of from.connected.filter((item) => !to.connected!.includes(item))) out.push({ id: `conn:${app}`, area: 'Connectors', label: `Disconnected ${app}`, kind: 'removed', app });
  }

  return out;
}

/** The live version: the newest one published. Null before the worker has ever gone live. */
export const liveVersion = (state: StudioState, worker: WorkerId): WorkerVersion | null => state.versions[worker]?.slice(-1)[0] ?? null;

/** What has changed since the live version. Empty before the worker is live: then everything is still being set up. */
export function unpublishedChanges(state: StudioState, worker: WorkerId): VersionChange[] {
  const live = liveVersion(state, worker);
  return live ? diffConfig(worker, live.config, configOf(state, worker)) : [];
}

/** Undoes one change: that one part of the draft goes back to how the live version has it. */
export function revertChange(state: StudioState, worker: WorkerId, id: string): StudioState {
  const live = liveVersion(state, worker);
  if (!live) return state;
  const draft = configOf(state, worker);
  const from = live.config;
  const [kind, ...rest] = id.split(':');
  const key = rest.join(':');
  const next: WorkerConfig = { ...draft };
  const keyed = <T>(record: Record<string, T>, base: Record<string, T>) => {
    const copy = { ...record };
    if (key in base) copy[key] = base[key]!; else delete copy[key];
    return copy;
  };
  if (kind === 'src+') next.sources = draft.sources.filter((source) => source.name !== key);
  else if (kind === 'src-') next.sources = [...draft.sources, ...from.sources.filter((source) => source.name === key)];
  else if (kind === 'src~') next.sources = draft.sources.map((source) => (source.name === key ? from.sources.find((item) => item.name === key) ?? source : source));
  else if (kind === 'pick') next.picks = keyed(draft.picks, from.picks);
  else if (kind === 'job') next.jobs = keyed(draft.jobs, from.jobs);
  else if (kind === 'skillOff') next.skillOff = keyed(draft.skillOff, from.skillOff);
  else if (kind === 'skillAction') next.skillAction = keyed(draft.skillAction, from.skillAction);
  else if (kind === 'assist') next.assist = from.assist;
  else if (kind === 'kc') next.kcSpaces = from.kcSpaces;
  else if (kind === 'file+') next.files = draft.files.filter((file) => file.id !== key);
  else if (kind === 'file-') next.files = [...draft.files, ...from.files.filter((file) => file.id === key)];
  else if (kind === 'doc') next.docs = keyed(draft.docs, from.docs);
  else if (kind === 'set') next.settings = { ...draft.settings, [key]: (from.settings as Record<string, unknown>)[key] } as WorkerSettings;
  const applied = applyConfig(state, worker, next);
  // A connection is set for the whole Studio: undoing it puts that one app back as the live version had it.
  if (kind === 'conn') {
    const wasOn = Boolean(from.connected?.includes(key));
    const reverted = { ...applied, chatConnected: { ...applied.chatConnected, [key]: wasOn } };
    return { ...reverted, edits: { ...reverted.edits, [worker]: (reverted.edits[worker] ?? []).filter((edit) => edit.changeId !== id) } };
  }
  return { ...applied, edits: { ...applied.edits, [worker]: (applied.edits[worker] ?? []).filter((edit) => edit.changeId !== id) } };
}

/** Saves the draft as the next version. Does nothing when there is nothing to publish. */
export function publish(state: StudioState, worker: WorkerId, note = '', now = Date.now()): StudioState {
  const live = liveVersion(state, worker);
  if (!live) return state;
  const changes = unpublishedChanges(state, worker);
  if (!changes.length) return state;
  const log = state.edits[worker]?.length ? state.edits[worker]! : changes.map((change) => ({ at: now, by: CURRENT_USER, area: change.area, label: change.label, detail: change.detail, changeId: change.id }));
  const version: WorkerVersion = { n: live.n + 1, at: now, by: CURRENT_USER, note: note.trim(), changes: changes.map((change) => change.label), log, config: configOf(state, worker) };
  return { ...state, versions: { ...state.versions, [worker]: [...(state.versions[worker] ?? []), version] }, edits: { ...state.edits, [worker]: [] } };
}

/** Throws the draft away and starts a new one from a version. The live version stays live until something is published. */
export function revertTo(state: StudioState, worker: WorkerId, n: number, now = Date.now()): StudioState {
  const version = state.versions[worker]?.find((item) => item.n === n);
  if (!version) return state;
  const next = applyConfig(state, worker, version.config);
  const live = liveVersion(state, worker)!;
  // Back to the live version: nothing is left to publish, so the draft's log is cleared too.
  if (n === live.n) return { ...next, edits: { ...next.edits, [worker]: [] } };
  const start: VersionEdit = { at: now, by: CURRENT_USER, area: 'Version', label: `Started a new draft from v${n}`, detail: `Your earlier unpublished changes were discarded.` };
  const left = unpublishedChanges(next, worker).map((change): VersionEdit => ({ at: now, by: CURRENT_USER, area: change.area, label: change.label, detail: change.detail, changeId: change.id }));
  return { ...next, edits: { ...next.edits, [worker]: [start, ...left] } };
}

/** The log entries an action made: what changed for this worker between the state before and after it. */
export function editsBetween(before: StudioState, after: StudioState, worker: WorkerId, by = CURRENT_USER, now = Date.now()): VersionEdit[] {
  return diffConfig(worker, configOf(before, worker), configOf(after, worker)).map((change) => ({ at: now, by, area: change.area, label: change.label, detail: change.detail, changeId: change.id }));
}

/**
 * The first version, made when a worker goes live. Ticket Resolver in the live example comes with a short history,
 * so there is something to look back at: two earlier versions with fewer workflows, each with who did what. Example data.
 */
export function firstVersions(state: StudioState, worker: WorkerId, example: boolean, now = Date.now()): WorkerVersion[] {
  // What goes live is what was switched on (or last pushed), not edits made since: those wait as updates once it is live.
  const config = (!example ? state.markedDone?.[worker]?.config : undefined) ?? configOf(state, worker);
  const went = (at: number, by: string): VersionEdit[] => [{ at, by, area: 'Version', label: 'Went live', detail: 'First deploy, with Employee Concierge.' }];
  if (!example || worker !== 'tr') return [{ n: 1, at: now, by: CURRENT_USER, note: 'First deploy', changes: ['Went live'], log: went(now, CURRENT_USER), config }];
  const day = 86_400_000;
  const hour = 3_600_000;
  const all = connectorItems(WORKFLOWS_APP).filter((item) => item.workers.includes('tr')).map((item) => item.id);
  const at = (count: number): WorkerConfig => ({ ...config, picks: { ...config.picks, [WORKFLOWS_APP]: all.slice(0, count) } });
  const v1 = at(all.length - 3);
  const v2 = at(all.length - 1);
  const each = (from: number, to: number, when: number, by: string): VersionEdit[] => all.slice(from, to).map((id, i) => ({
    at: when + i * 40 * 60_000, by, area: 'Connectors', label: `Added the ${itemName(WORKFLOWS_APP, id)} workflow`, detail: 'Freshservice workflows',
  }));
  return [
    { n: 1, at: now - 21 * day, by: CURRENT_USER, note: 'First deploy', changes: ['Went live'], log: went(now - 21 * day, CURRENT_USER), config: v1 },
    { n: 2, at: now - 9 * day, by: CURRENT_USER, note: 'More fixes it can run itself', changes: diffConfig('tr', v1, v2).map((change) => change.label), log: [...each(all.length - 3, all.length - 1, now - 10 * day, CURRENT_USER), { at: now - 10 * day + 3 * hour, by: 'Marcus Lee', area: 'Settings', label: 'Changed handover settings', detail: 'Hands over to L1 Service Desk after two tries' }], config: v2 },
    { n: 3, at: now - 1 * day, by: 'Daniel Okafor', note: 'Last workflow for password resets', changes: diffConfig('tr', v2, config).map((change) => change.label), log: each(all.length - 1, all.length, now - 1 * day - 2 * hour, 'Daniel Okafor'), config },
  ];
}
