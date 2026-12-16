import { useSyncExternalStore } from 'react';
import { getStudioState, type WorkerId } from '../../../lib/studio';
import { DEFAULT_ASSUMED, planRun, type Approval, type Assumed, type Plan, type Source } from './plan';

/** Must match TryPane's stream: one word every 65ms. Send stays off until the answer has finished writing itself. */
const STREAM_WORD_MS = 65;
const words = (text: string) => text.match(/\S+\s*/g)?.length ?? 0;

/** Tests for one worker live in threads. A thread is one conversation: ask, watch it work, ask a follow-up.
 *  A new query starts a new thread, and Recent brings an old one back. Runs live here, not in the pane,
 *  so closing the pane (or starting another thread) does not stop one halfway. */

/** A file sent with a message. Images carry a local preview URL; the rest show as a named chip. */
export type Attachment = { id: number; name: string; kind: 'image' | 'pdf' | 'video' | 'file'; url?: string };

export type Msg =
  | { id: number; role: 'user'; text: string; files?: Attachment[] }
  | { id: number; role: 'run'; plan: Plan; done: number; startedAt: number; endedAt: number | null; open: boolean }
  | { id: number; role: 'approval'; approval: Approval; picked: number | null }
  | { id: number; role: 'bot'; text: string; sources: Source[]; facts: [string, string][]; at: number };

export type Thread = { id: number; title: string; msgs: Msg[]; busy: boolean; startedAt: number; outcome: string | null; steps: number };
export type Chat = { threads: Thread[]; current: Thread | null; assumed: Assumed; busy: boolean; msgs: Msg[] };

type Store = { threads: Thread[]; currentId: number | null; assumed: Assumed };

const stores = new Map<WorkerId, Store>();
const listeners = new Set<() => void>();
let version = 0;
let nextId = 1;
const pending = new Map<number, (pick: number) => void>();

const emit = () => { version += 1; listeners.forEach((fn) => fn()); };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const storeOf = (worker: WorkerId): Store => { let s = stores.get(worker); if (!s) { s = { threads: [], currentId: null, assumed: { ...DEFAULT_ASSUMED } }; stores.set(worker, s); } return s; };
const mutate = (worker: WorkerId, fn: (s: Store) => Store) => { stores.set(worker, fn(storeOf(worker))); emit(); };

export function useChat(worker: WorkerId): Chat {
  useSyncExternalStore(subscribe, () => version);
  const s = storeOf(worker);
  const current = s.threads.find((t) => t.id === s.currentId) ?? null;
  return { threads: s.threads, current, assumed: s.assumed, busy: current?.busy ?? false, msgs: current?.msgs ?? [] };
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, reduced() ? 0 : ms));

const editThread = (worker: WorkerId, threadId: number, fn: (t: Thread) => Thread) =>
  mutate(worker, (s) => ({ ...s, threads: s.threads.map((t) => (t.id === threadId ? fn(t) : t)) }));
const patch = (worker: WorkerId, threadId: number, id: number, change: Partial<Msg>) =>
  editThread(worker, threadId, (t) => ({ ...t, msgs: t.msgs.map((m) => (m.id === id ? ({ ...m, ...change } as Msg) : m)) }));
const push = (worker: WorkerId, threadId: number, msg: Msg) => editThread(worker, threadId, (t) => ({ ...t, msgs: [...t.msgs, msg] }));

/** Send into the open thread, or start a new one when none is open. */
export async function sendMessage(worker: WorkerId, text: string, files: Attachment[] = []) {
  const message = text.trim();
  const s = storeOf(worker);
  const open = s.threads.find((t) => t.id === s.currentId) ?? null;
  if (!message || open?.busy) return;
  const plan = planRun(getStudioState(), worker, message, s.assumed);
  const runId = nextId++;
  const userMsg: Msg = { id: nextId++, role: 'user', text: message, ...(files.length ? { files } : {}) };
  const runMsg: Msg = { id: runId, role: 'run', plan, done: 0, startedAt: Date.now(), endedAt: null, open: true };
  let threadId: number;
  if (open) {
    threadId = open.id;
    editThread(worker, threadId, (t) => ({ ...t, busy: true, msgs: [...t.msgs, userMsg, runMsg] }));
  } else {
    threadId = nextId++;
    const thread: Thread = { id: threadId, title: message, msgs: [userMsg, runMsg], busy: true, startedAt: Date.now(), outcome: null, steps: 0 };
    mutate(worker, (st) => ({ ...st, threads: [thread, ...st.threads], currentId: threadId }));
  }

  // The chain runs event by event; the last one (the answer, or the handoff) is working while the others finish.
  const total = plan.chain.length;
  for (let i = 0; i < total - 1; i += 1) {
    await sleep(650 + ((i * 211) % 450));
    patch(worker, threadId, runId, { done: i + 1 });
  }
  // The last step ("Generating a response") works for a moment, so the run reads as finished only when it is.
  await sleep(plan.chain[total - 1]!.kind === 'response' ? 900 : 300);
  // One thing moves at a time, the way ChatGPT, Claude and Gemini do it: the steps finish and fold into their one-line summary, and only
  // then does the answer start to write itself. A run that stopped keeps its trace open, so the reason is in view.
  const settle = () => patch(worker, threadId, runId, { done: total, endedAt: Date.now(), open: plan.chain.some((event) => event.status === 'failed') });
  /** Long enough for the trace to fold away (its height transition is 400ms) before the answer begins. */
  const FOLD_MS = 450;

  let reply = plan.reply;
  settle();
  if (plan.approval) {
    const approvalId = nextId++;
    push(worker, threadId, { id: approvalId, role: 'approval', approval: plan.approval, picked: null });
    const pick = await new Promise<number>((resolve) => pending.set(threadId, resolve));
    patch(worker, threadId, approvalId, { picked: pick });
    const who = plan.approval.options[pick]?.label.split(',')[0] ?? 'the approver';
    reply = `${plan.reply} I’ve sent it to ${who}.`;
    await sleep(250);
  } else {
    await sleep(FOLD_MS);
  }
  push(worker, threadId, { id: nextId++, role: 'bot', text: reply, sources: plan.sources, facts: plan.facts, at: Date.now() });
  // One answer at a time: the next question waits until this one has been written out.
  // Not `sleep`: the answer streams under reduced motion too, so this wait always runs.
  await new Promise<void>((resolve) => setTimeout(resolve, words(reply) * STREAM_WORD_MS + 150));
  editThread(worker, threadId, (t) => ({ ...t, busy: false, outcome: plan.outcome, steps: plan.steps.length }));
}

/** Answer the open approval card in the open thread. Skip takes the recommended option. */
export function answerApproval(worker: WorkerId, pick: number) {
  const id = storeOf(worker).currentId;
  if (id === null) return;
  pending.get(id)?.(pick);
  pending.delete(id);
}

export function toggleRun(worker: WorkerId, id: number) {
  mutate(worker, (s) => ({ ...s, threads: s.threads.map((t) => ({ ...t, msgs: t.msgs.map((m) => (m.id === id && m.role === 'run' ? { ...m, open: !m.open } : m)) })) }));
}

export function setAssumed(worker: WorkerId, assumed: Assumed) { mutate(worker, (s) => ({ ...s, assumed })); }

/** The start view: no thread open. Old threads stay in Recent. */
export function newThread(worker: WorkerId) { mutate(worker, (s) => ({ ...s, currentId: null })); }
export function openThread(worker: WorkerId, id: number) { mutate(worker, (s) => ({ ...s, currentId: id })); }

/** For tests. */
export function resetChats() { stores.clear(); pending.clear(); emit(); }
