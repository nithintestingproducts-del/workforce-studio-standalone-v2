import { useSyncExternalStore } from 'react';
import { AGENT_GROUPS, dispatchStudio, getStudioState, settingsPath, type ChainEvent, type StudioAction, type WorkerId } from '../../../../lib/studio';
import type { Block, Procedure } from '../model';
import { START_CHIPS } from '../examples';
import { recordChange, undoChange, type Diff } from './changes';
import { matchTool, type Tool, TOOLS } from './tools';
import { SETTINGS_TAB_LABEL, workerPath, type SettingsTab } from '../../../../lib/studio';
import type { Attachment } from '../../try/chat';
import { HANDOVER_WORKERS, afterChoice, fulfil, parseHandover, planBuild, planEdit, withSystem, workerName, type Choice, type DocPatch, type Plan } from './planner';

/*
  The assistant's conversation, one thread for each procedure (and one for the floating launcher). It follows the Try pane's shape: what the
  person said, the chain of what it did, then the reply, which streams. When it cannot tell what is meant it asks a question with
  answers to pick from, and it never guesses.
*/

export type Followup = { label: string; action: string };
export type Msg =
  | { id: number; role: 'user'; text: string; /** Files sent with it, shown under the bubble as in Test. */ files?: Attachment[] }
  | { id: number; role: 'run'; events: ChainEvent[]; done: number; endedAt: number | null; open: boolean }
  | { id: number; role: 'bot'; text: string; outline?: string[]; diff?: Diff[]; followUps: Followup[]; at: number }
  | { id: number; role: 'ask'; question: string; options: Choice[]; reason: 'too short' | 'unclear' | 'context' | 'worker' | 'team' | 'confirm' | 'where' | 'approve' | 'setting' | 'setting-worker' | 'open' | 'general' | 'setting-value'; picked: string | null };

type Pending = { tool: { id: string; args: Record<string, unknown>; kind: 'approve' | 'plan' } } | { intent: 'step' | 'trigger' | 'rename' } | { handover: { worker: WorkerId; group?: string } } | { build: Extract<Plan, { kind: 'build' }>; system?: string } | null;
/** `approval`: ask before changing anything shared, or go ahead. `plan`: write a plan and wait for it to be approved before changing anything. */
type Thread = { msgs: Msg[]; busy: boolean; pending: Pending; seeded: boolean; approval: 'ask' | 'auto'; plan: boolean };

/** What the assistant needs from the page it sits in: the open procedure, and how to change it or create one. */
export type Ctx = {
  worker: WorkerId;
  doc: Procedure | null;
  apply: (patch: DocPatch) => void;
  create: (draft: { name: string; trigger: string; blocks: Block[] }) => string;
  open: (id: string) => void;
  /** Take the person to another page. */
  go?: (path: string) => void;
};

const threads = new Map<string, Thread>();
const listeners = new Set<() => void>();
let nextId = 1_000_000;
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const blank = (): Thread => ({ msgs: [], busy: false, pending: null, seeded: false, approval: 'ask', plan: false });
const get = (key: string) => { let t = threads.get(key); if (!t) { t = blank(); threads.set(key, t); } return t; };
const mutate = (key: string, fn: (t: Thread) => Thread) => { threads.set(key, fn(get(key))); emit(); };
const push = (key: string, msg: Msg) => mutate(key, (t) => ({ ...t, msgs: [...t.msgs, msg] }));
const patchMsg = (key: string, id: number, change: Partial<Msg>) => mutate(key, (t) => ({ ...t, msgs: t.msgs.map((m) => (m.id === id ? ({ ...m, ...change } as Msg) : m)) }));
const sleep = (ms: number) => new Promise<void>((resolve) => { window.setTimeout(resolve, ms); });
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---- Chats. One assistant can hold many: each is its own thread, and a chat keeps working in the background while you look at another. ---- */
export type Session = { id: string; title: string; at: number };
const sessions = new Map<string, { list: Session[]; active: string }>();
let version = 0;
const bump = () => { version += 1; emit(); };
const ensure = (base: string) => {
  let s = sessions.get(base);
  if (!s) { s = { list: [{ id: '1', title: 'New chat', at: Date.now() }], active: '1' }; sessions.set(base, s); }
  return s;
};
const sKey = (base: string, id: string) => `${base}#${id}`;
/** The thread the person is in now. */
export const activeKey = (base: string) => sKey(base, ensure(base).active);
/** Start another chat and keep the others. The switches carry over. */
export function newChat(base: string) {
  const s = ensure(base);
  const from = get(sKey(base, s.active));
  // A chat with nothing said in it is reused, so the plus never piles up empty chats.
  if (!from.msgs.length) return;
  const id = String(Math.max(...s.list.map((x) => Number(x.id))) + 1);
  s.list = [{ id, title: 'New chat', at: Date.now() }, ...s.list];
  s.active = id;
  threads.set(sKey(base, id), { ...blank(), approval: from.approval, plan: from.plan });
  bump();
}
export function switchChat(base: string, id: string) { const s = ensure(base); if (s.list.some((x) => x.id === id)) { s.active = id; bump(); } }
export function deleteChat(base: string, id: string) {
  const s = ensure(base);
  threads.delete(sKey(base, id));
  s.list = s.list.filter((x) => x.id !== id);
  if (!s.list.length) s.list = [{ id: '1', title: 'New chat', at: Date.now() }];
  if (s.active === id) s.active = s.list[0]!.id;
  bump();
}
/** The chats of one assistant, newest first, with whether each is still working. */
export function useChats(base: string): { active: string; key: string; list: (Session & { busy: boolean; said: number })[] } {
  useSyncExternalStore(subscribe, () => version, () => version);
  const s = ensure(base);
  return { active: s.active, key: sKey(base, s.active), list: s.list.map((x) => { const t = threads.get(sKey(base, x.id)); return { ...x, busy: !!t?.busy, said: t?.msgs.filter((m) => m.role === 'user').length ?? 0 }; }) };
}
/** The first thing said in a chat names it. */
function nameChat(key: string, text: string) {
  const at = key.lastIndexOf('#');
  const s = sessions.get(key.slice(0, at));
  const entry = s?.list.find((x) => x.id === key.slice(at + 1));
  if (entry && entry.title === 'New chat') { entry.title = text.length > 48 ? `${text.slice(0, 47)}…` : text; }
  if (entry) entry.at = Date.now();
}

const EMPTY: Thread = blank();
export function useSop(key: string): Thread {
  return useSyncExternalStore(subscribe, () => threads.get(key) ?? EMPTY, () => EMPTY);
}

export const toggleRun = (key: string, id: number) => mutate(key, (t) => ({ ...t, msgs: t.msgs.map((m) => (m.id === id && m.role === 'run' ? { ...m, open: !m.open } : m)) }));
export function resetSop(key: string) { const old = threads.get(key); threads.delete(key); if (old) threads.set(key, { ...blank(), approval: old.approval, plan: old.plan }); emit(); }

/** The two switches under the message box. They stay when the chat is cleared. */
export const setMode = (key: string, change: Partial<Pick<Thread, 'approval' | 'plan'>>) => mutate(key, (t) => ({ ...t, ...change }));

/** The chain of what it does, one event at a time, ending with the answer. */
async function runChain(key: string, labels: string[]) {
  const events: ChainEvent[] = labels.map((label, i) => ({ kind: i === labels.length - 1 ? 'response' : 'tool', label, status: 'done' }));
  const id = nextId++;
  push(key, { id, role: 'run', events, done: 0, endedAt: null, open: true });
  for (let i = 0; i < events.length - 1; i += 1) { await sleep(reduced() ? 0 : 520 + ((i * 173) % 300)); patchMsg(key, id, { done: i + 1 }); }
  await sleep(reduced() ? 0 : 260);
  patchMsg(key, id, { done: events.length, endedAt: Date.now(), open: false });
}

const say = (key: string, text: string, extra: { outline?: string[]; diff?: Diff[]; followUps?: Followup[] } = {}) => push(key, { id: nextId++, role: 'bot', text, outline: extra.outline, diff: extra.diff, followUps: extra.followUps ?? [], at: Date.now() });

const hasContent = (doc: Procedure | null) => !!doc && doc.blocks.some((b) => ('html' in b && b.html.replace(/<[^>]+>/g, '').trim()) || b.type === 'branch');

async function respond(key: string, plan: Plan, ctx: Ctx) {
  if (plan.kind === 'build') {
    await runChain(key, [...plan.read, 'Planning the steps', 'Generating a response']);
    mutate(key, (t) => ({ ...t, pending: { build: plan } }));
    say(key, "Got it. Based on what you wrote, here's the proposed workflow:", { outline: plan.outline, followUps: [{ label: 'Go ahead and generate', action: 'generate' }, { label: 'Add more context', action: 'context' }] });
  } else if (plan.kind === 'ask') {
    push(key, { id: nextId++, role: 'ask', question: plan.question, options: plan.options, reason: plan.reason as 'too short' | 'unclear', picked: null });
  } else if (plan.kind === 'need') {
    mutate(key, (t) => ({ ...t, pending: { intent: plan.intent } }));
    say(key, plan.message);
  } else {
    await runChain(key, plan.draft);
    ctx.apply(plan.patch);
    say(key, plan.message, { followUps: [{ label: 'Add an if / else', action: 'text:add an if else' }, { label: 'Assign to the service desk', action: 'text:hand off to the service desk team' }] });
  }
}

const pushAsk = (key: string, question: string, options: Choice[], reason: Extract<Msg, { role: 'ask' }>['reason']) => push(key, { id: nextId++, role: 'ask', question, options, reason, picked: null });
const currentGroup = (worker: WorkerId) => (getStudioState().settings[worker] as unknown as { handover: { group: string } }).handover.group;

const askWhere = (key: string) => pushAsk(key, 'Do you want to go there or stay here?', [{ label: 'Go to Handover settings', value: 'go' }, { label: 'Stay here', value: 'stay' }], 'where');

/** "Go to Ticket Resolver and change the handover settings": read them, list the teams, and ask which one. */
async function startHandover(key: string, worker: WorkerId | null) {
  if (!worker) { pushAsk(key, 'Which digital worker do you want to change?', HANDOVER_WORKERS.map((w) => ({ label: workerName(w), value: w })), 'worker'); return; }
  await runChain(key, [`Opening ${workerName(worker)} settings`, 'Reading the handover settings', 'Generating a response']);
  const now = currentGroup(worker);
  mutate(key, (t) => ({ ...t, pending: { handover: { worker } } }));
  pushAsk(key, `${workerName(worker)} hands over to ${now} today. Which team should pick up what it cannot finish?`, AGENT_GROUPS.map((g) => ({ label: g === now ? `${g} (current)` : g, value: g })), 'team');
}

const toolCtx = (ctx: Ctx) => ({ worker: ctx.worker, pathname: window.location.pathname, search: window.location.search, go: ctx.go });
const toolById = (id: string): Tool => TOOLS.find((t) => t.id === id)!;

/** Run a tool and say what happened: the steps it took, the answer, the before and after, and how to put it back. */
async function execTool(key: string, tool: Tool, args: Record<string, unknown>, ctx: Ctx) {
  const result = tool.run(args, toolCtx(ctx));
  await runChain(key, result.chain);
  // A tool that needs one more answer asks it, with choices, and never guesses.
  if (result.ask) { pushAsk(key, result.ask.question, result.ask.options, result.ask.reason); return; }
  say(key, result.message, { outline: result.outline, diff: result.diff, followUps: result.followUps });
}

/** Run a message through the tools as if it were typed, without another bubble from the person: they already picked it. */
async function runText(key: string, text: string, ctx: Ctx) {
  const found = matchTool(text, toolCtx(ctx));
  if (found) await handleTool(key, found.tool, found.args, ctx);
}

/** What a message that matches nothing gets: not a procedure question, but a way into the whole product. */
function lookLikeProcedure(text: string) {
  const t = text.toLowerCase();
  const words = t.split(/\s+/).filter(Boolean).length;
  return /\b(procedure|sop|steps?|playbook|workflow)\b/.test(t) || (/^(when|if|after|whenever)\b/.test(t) && words >= 6) || (/\b(build|create|draft|write|generate)\b/.test(t) && /\b(procedure|sop|steps?|playbook)\b/.test(t));
}
async function general(key: string) {
  await runChain(key, ['Thinking about what you need', 'Generating a response']);
  pushAsk(key, 'I can help across the whole product. What do you want to do?', [
    { label: 'Open a page', value: 'open' }, { label: 'Change a setting', value: 'settings' }, { label: 'Add knowledge', value: 'knowledge' },
    { label: 'Ask about an insight', value: 'insight' }, { label: 'Build a skill', value: 'build' },
  ], 'general');
}

/** Decide how a tool runs, by how risky it is: read and draft go ahead; shared asks first; in plan mode every change waits for the plan to be approved. */
async function handleTool(key: string, tool: Tool, args: Record<string, unknown>, ctx: Ctx) {
  const t = get(key);
  const tc = toolCtx(ctx);
  if (t.plan && tool.risk !== 'read') {
    mutate(key, (x) => ({ ...x, pending: { tool: { id: tool.id, args, kind: 'plan' } } }));
    say(key, 'Here is my plan. Nothing changes until you approve it.', { outline: [tool.summary(args, tc), tool.risk === 'shared' ? 'It changes something other people rely on' : 'It is easy to put back with Undo', 'I will show you what changed'], followUps: [{ label: 'Approve plan', action: 'plan:approve' }, { label: 'Reject', action: 'plan:reject' }] });
    return;
  }
  if (tool.risk === 'shared' && t.approval === 'ask') {
    mutate(key, (x) => ({ ...x, pending: { tool: { id: tool.id, args, kind: 'approve' } } }));
    pushAsk(key, `${tool.summary(args, tc)}. This changes something other people rely on. Go ahead?`, [{ label: 'Approve', value: 'yes' }, { label: 'Not now', value: 'no' }], 'approve');
    return;
  }
  await execTool(key, tool, args, ctx);
}

/** The person wrote something. */
export async function sendUser(key: string, text: string, ctx: Ctx, files: Attachment[] = []) {
  const clean = text.trim();
  if (!clean || get(key).busy) return;
  push(key, { id: nextId++, role: 'user', text: clean, ...(files.length ? { files } : {}) });
  nameChat(key, clean);
  mutate(key, (t) => ({ ...t, busy: true }));
  bump();
  try {
    const { pending } = get(key);
    const handover = parseHandover(clean, ctx.worker);
    if (handover !== undefined) await startHandover(key, handover);
    else if (pending && 'intent' in pending) { mutate(key, (t) => ({ ...t, pending: null })); await respond(key, fulfil(pending.intent, clean), ctx); }
    else {
      const found = matchTool(clean, toolCtx(ctx));
      if (found) await handleTool(key, found.tool, found.args, ctx);
      else if (ctx.doc || lookLikeProcedure(clean)) await respond(key, hasContent(ctx.doc) ? planEdit(clean) : planBuild(clean), ctx);
      else await general(key);
    }
  } finally { mutate(key, (t) => ({ ...t, busy: false })); bump(); }
}

/** The first message of a procedure that was started from the blank page: send it once. */
export function seedOnce(key: string, text: string, ctx: Ctx) {
  const t = get(key);
  if (t.seeded) return;
  mutate(key, (x) => ({ ...x, seeded: true }));
  void sendUser(key, text, ctx);
}

/** The person picked an answer to a question the assistant asked. */
export async function choose(key: string, id: number, value: string, ctx: Ctx) {
  const ask = get(key).msgs.find((m) => m.id === id);
  if (!ask || ask.role !== 'ask' || ask.picked !== null || get(key).busy) return;
  const label = ask.options.find((o) => o.value === value)?.label ?? value;
  patchMsg(key, id, { picked: value } as Partial<Msg>);
  push(key, { id: nextId++, role: 'user', text: label });
  mutate(key, (t) => ({ ...t, busy: true }));
  try {
    const h = get(key).pending && 'handover' in get(key).pending! ? (get(key).pending as { handover: { worker: WorkerId; group?: string } }).handover : null;
    if (ask.reason === 'general') {
      if (value === 'open') pushAsk(key, 'Where do you want to go?', [{ label: 'Improve', value: '/discover/improve' }, { label: 'Value', value: '/discover/value' }, { label: 'Monitor', value: '/discover/monitor' }, { label: 'Service Quality', value: '/discover/monitor/performance' }, { label: 'Setup', value: '/discover/overview' }], 'open');
      else if (value === 'settings') await runText(key, 'change a setting', ctx);
      else if (value === 'knowledge') say(key, 'Tell me which source and which digit, for example “Add Confluence to Ticket Resolver”. I will ask you before I add it.', { followUps: [{ label: 'Add Confluence to Ticket Resolver', action: 'text:Add Confluence as a knowledge source for Ticket Resolver' }] });
      else if (value === 'insight') await runText(key, 'What should I fix first?', ctx);
      else say(key, 'Describe what it should do in plain words, for example: “When an employee cannot sign in, check who they are and unlock their account.”');
    } else if (ask.reason === 'open') {
      ctx.go?.(value);
      say(key, 'Opened it.');
    } else if (ask.reason === 'setting-worker') {
      await runText(key, `change the settings of ${workerName(value as WorkerId)}`, ctx);
    } else if (ask.reason === 'setting') {
      const [w, field] = value.split(':') as [WorkerId, string];
      const who = workerName(w);
      const core = (getStudioState().settings[w] as unknown as { core?: { hours: { always: boolean }; inactivity: { hours: number }; fallback: string } }).core;
      if (field === 'handover') await startHandover(key, w);
      else if (field === 'page') { ctx.go?.(workerPath(w, 'settings')); say(key, `Opened ${who}'s settings.`); }
      else if (field === 'hours') pushAsk(key, `${who} works ${core?.hours.always ? 'around the clock' : 'during business hours'} today. When should it work?`, [{ label: 'Around the clock', value: `${w}:hours:always` }, { label: 'Business hours', value: `${w}:hours:business` }], 'setting-value');
      else if (field === 'inactivity') pushAsk(key, `${who} waits ${core?.inactivity.hours ?? 24} hours for a reply today. How long should it wait?`, [4, 8, 12, 24, 48, 72].map((h) => ({ label: `${h} hours`, value: `${w}:inactivity:${h}` })), 'setting-value');
      else if (field === 'fallback') pushAsk(key, `When ${who} cannot finish, it ${core?.fallback === 'ticket' ? 'creates a ticket' : 'hands the conversation to a person'} today. What should it do?`, [{ label: 'Hand to a person', value: `${w}:fallback:person` }, { label: 'Create a ticket', value: `${w}:fallback:ticket` }], 'setting-value');
      else {
        // A worker with tabs: open the tab.
        const tab = field as SettingsTab;
        ctx.go?.(settingsPath(w, tab));
        say(key, `Opened ${who}'s ${SETTINGS_TAB_LABEL[tab]} settings.`);
      }
    } else if (ask.reason === 'setting-value') {
      const [w, field, v] = value.split(':') as [WorkerId, 'hours' | 'inactivity' | 'fallback', string];
      const who = workerName(w);
      const read = () => (getStudioState().settings[w] as unknown as { core: { hours: Record<string, unknown>; inactivity: Record<string, unknown>; fallback: string } }).core;
      const before = read();
      const patchFor = (core: ReturnType<typeof read>, val: string) => (field === 'hours' ? { core: { hours: { ...core.hours, always: val === 'always' } } } : field === 'inactivity' ? { core: { inactivity: { ...core.inactivity, hours: Number(val) } } } : { core: { fallback: val } });
      const was = field === 'hours' ? (before.hours.always ? 'always' : 'business') : field === 'inactivity' ? String(before.inactivity.hours) : before.fallback;
      const set = (val: string) => { dispatchStudio({ type: 'settingsDraft', worker: w, patch: patchFor(read(), val) } as StudioAction); dispatchStudio({ type: 'settingsSave', worker: w } as StudioAction); };
      const nice = (val: string) => (field === 'hours' ? (val === 'always' ? 'Around the clock' : 'Business hours') : field === 'inactivity' ? `${val} hours` : val === 'ticket' ? 'Create a ticket' : 'Hand to a person');
      const label = field === 'hours' ? 'When it works' : field === 'inactivity' ? 'How long it waits for a reply' : 'When it cannot finish';
      if (was === v) say(key, `${who} is already set to ${nice(v).toLowerCase()}, so nothing changes.`);
      else {
        set(v);
        const change = recordChange({ tool: 'settings.core', area: 'settings', summary: `Changed ${who}: ${label.toLowerCase()} to ${nice(v).toLowerCase()}`, diff: [{ label: `${who}: ${label.toLowerCase()}`, before: nice(was), after: nice(v) }], undo: () => set(was) });
        say(key, `Done. ${who}: ${label.toLowerCase()} is now ${nice(v).toLowerCase()}. It is saved.`, { diff: change.diff, followUps: [{ label: 'Undo', action: `undo:${change.id}` }, { label: 'Open the Settings page', action: `go:${workerPath(w, 'settings')}` }] });
      }
    } else if (ask.reason === 'approve') {
      const p = get(key).pending;
      mutate(key, (t) => ({ ...t, pending: null }));
      if (value === 'yes' && p && 'tool' in p) await execTool(key, toolById(p.tool.id), p.tool.args, ctx);
      else say(key, 'Okay, I left it as it was.');
    } else if (ask.reason === 'worker') await startHandover(key, value as WorkerId);
    else if (ask.reason === 'team' && h) {
      if (value === currentGroup(h.worker)) { say(key, `${workerName(h.worker)} already hands over to ${value}, so nothing changes.`); askWhere(key); }
      else {
        mutate(key, (t) => ({ ...t, pending: { handover: { worker: h.worker, group: value } } }));
        pushAsk(key, `Change ${workerName(h.worker)}'s handover team from ${currentGroup(h.worker)} to ${value}? This saves right away.`, [{ label: 'Confirm the change', value: 'yes' }, { label: 'Cancel', value: 'no' }], 'confirm');
      }
    } else if (ask.reason === 'confirm' && h) {
      if (value === 'yes' && h.group) {
        const was = currentGroup(h.worker); const to = h.group; const who = workerName(h.worker);
        const setGroup = (group: string) => { dispatchStudio({ type: 'settingsDraft', worker: h.worker, patch: { handover: { group } } } as StudioAction); dispatchStudio({ type: 'settingsSave', worker: h.worker } as StudioAction); };
        setGroup(to);
        const change = recordChange({ tool: 'settings.handover', area: 'settings', summary: `Changed ${who}'s handover team to ${to}`, diff: [{ label: `${who}: handover team`, before: was, after: to }], undo: () => setGroup(was) });
        say(key, `Done. ${who} now hands over to ${to}.`, { diff: change.diff, followUps: [{ label: 'Undo', action: `undo:${change.id}` }] });
        askWhere(key);
      } else { say(key, 'Okay, I left it as it was.'); mutate(key, (t) => ({ ...t, pending: null })); }
    } else if (ask.reason === 'where' && h) {
      if (value === 'go' && ctx.go) { say(key, `Taking you to ${workerName(h.worker)}'s handover settings.`); ctx.go(settingsPath(h.worker, 'handover')); }
      else say(key, 'Okay, staying here.');
      mutate(key, (t) => ({ ...t, pending: null }));
    } else if (ask.reason === 'context') {
      const build = get(key).pending && 'build' in get(key).pending! ? (get(key).pending as { build: Extract<Plan, { kind: 'build' }> }).build : null;
      if (build) mutate(key, (t) => ({ ...t, pending: { build, system: value } }));
      say(key, `Thanks. I will use ${value} for the lookups.`, { followUps: [{ label: 'Go ahead and generate', action: 'generate' }] });
    } else if (ask.reason === 'too short') {
      const chip = START_CHIPS.find((c) => c.label === value);
      await respond(key, planBuild(chip?.prompt ?? value), ctx);
    } else await respond(key, afterChoice(value), ctx);
  } finally { mutate(key, (t) => ({ ...t, busy: false })); }
}

/** A button under a reply. */
export async function followUp(key: string, action: string, label: string, ctx: Ctx) {
  if (get(key).busy) return;
  if (action.startsWith('text:')) { await sendUser(key, action.slice(5), ctx); return; }
  if (action.startsWith('open:')) { ctx.open(action.slice(5)); return; }
  if (action.startsWith('go:')) { ctx.go?.(action.slice(3)); return; }
  if (action.startsWith('undo:')) {
    const done = undoChange(Number(action.slice(5)));
    say(key, done ? `Put back: ${done.summary}.` : 'That change is already put back.', done ? { diff: done.diff.map((d) => ({ label: d.label, before: d.after, after: d.before })) } : {});
    return;
  }
  if (action === 'plan:approve' || action === 'plan:reject') {
    const p = get(key).pending;
    mutate(key, (t) => ({ ...t, pending: null }));
    if (action === 'plan:reject' || !p || !('tool' in p)) { say(key, 'Okay, I will not do that. Tell me what you would rather change.'); return; }
    mutate(key, (t) => ({ ...t, busy: true }));
    try { await execTool(key, toolById(p.tool.id), p.tool.args, ctx); } finally { mutate(key, (t) => ({ ...t, busy: false })); }
    return;
  }
  const pending = get(key).pending;
  push(key, { id: nextId++, role: 'user', text: label });
  mutate(key, (t) => ({ ...t, busy: true }));
  try {
    if (action === 'context') {
      push(key, { id: nextId++, role: 'ask', question: 'Which system holds the data it needs?', options: [{ label: 'Jira', value: 'Jira' }, { label: 'Freshservice', value: 'Freshservice' }, { label: 'Another system', value: 'Your system' }], reason: 'context', picked: null });
    } else if (action === 'generate' && pending && 'build' in pending) {
      const { build, system } = pending;
      const blocks = system ? withSystem(build.blocks, system) : build.blocks;
      await runChain(key, build.draft);
      if (ctx.doc) {
        ctx.apply({ blocks, name: build.name, trigger: build.trigger });
        say(key, `Done. I wrote ${build.outline.length} steps${blocks.some((b) => b.type === 'branch') ? ' with an if / else' : ''}. Read them on the left and tell me what to change.`, { followUps: [{ label: 'Add an if / else', action: 'text:add an if else' }, { label: 'Add a handoff', action: 'text:hand off to the support team' }] });
      } else {
        const id = ctx.create({ name: build.name, trigger: build.trigger, blocks });
        say(key, `Done. I created “${build.name}” as a draft.`, { followUps: [{ label: 'Open the skill', action: `open:${id}` }] });
      }
      mutate(key, (t) => ({ ...t, pending: null }));
    } else say(key, 'Tell me what you would like to change.');
  } finally { mutate(key, (t) => ({ ...t, busy: false })); }
}
