import { useEffect, useState, useSyncExternalStore } from 'react';
import { ADMIN } from '../insights/prd';
import { DRAFT_MS, HISTORY_RUNS, LATEST_RUN_DAYS_AGO, RUN_EVERY_DAYS, WORKFLOW_INSIGHTS, midMins, type WorkflowInsight } from './data';

/*
  What the admin has done with each workflow insight, kept in localStorage. All of it is mock.

  Open → (Create workflow) → Approved: drafting, then drafted but not published, then published
  in Workflow Automator. Or Open → Dismissed (not useful), which can be restored.
*/

export type Status = 'open' | 'approved' | 'dismissed';
export type Stage = 'open' | 'drafting' | 'drafted' | 'published' | 'dismissed';

export type Verdict = 'yes' | 'change' | 'no';
/** V1: what the admin thought of the recommendation while SOP suggestions are in test. */
export type Feedback = { verdict: Verdict; reasons: string[]; note?: string; talk?: boolean; at: number; by: string };

export type Record_ = {
  status: Status;
  readAt?: number;
  /** When "Create this workflow" was clicked. Drafting runs for DRAFT_MS from here. */
  approvedAt?: number;
  publishedAt?: number;
  dismissedAt?: number;
  by?: string;
  /** V1: the digital worker the built workflow was connected to. */
  connectedTo?: string;
  /** V1: the link to the workflow in Workflow Automator, pasted when it was connected. */
  workflowLink?: string;
  reason?: string;
  /** The SOP as the admin edited it. Absent means the one Automation Architect wrote. */
  sop?: string[];
  /** V1: the admin's verdict on the recommendation. */
  feedback?: Feedback;
  /** Starred as something to do later. */
  star?: boolean;
};

const DAY = 86_400_000;
const NOW = Date.now();

const SEED: Record<string, Record_> = {
  figma: { status: 'approved', readAt: NOW - 22 * DAY, approvedAt: NOW - 21 * DAY, publishedAt: NOW - 20 * DAY, by: 'Priya Nair' },
  L1: { status: 'approved', readAt: NOW - 30 * DAY, approvedAt: NOW - 29 * DAY, publishedAt: NOW - 28 * DAY, by: 'Priya Nair' },
  L2: { status: 'approved', readAt: NOW - 20 * DAY, approvedAt: NOW - 19 * DAY, publishedAt: NOW - 18 * DAY, by: 'Tinoop Thomas' },
  L3: { status: 'approved', readAt: NOW - 30 * DAY, approvedAt: NOW - 29 * DAY, publishedAt: NOW - 25 * DAY, by: 'Priya Nair' },
  // Unread: O14, O13 and K1 (no readAt). The rest have been looked at. O15 and K2 are starred.
  O15: { status: 'open', readAt: NOW - 1 * DAY, star: true },
  K2: { status: 'open', readAt: NOW - 1 * DAY, star: true },
  O8: { status: 'open', readAt: NOW - 1 * DAY },
  O16: { status: 'open', readAt: NOW - 1 * DAY },
  O17: { status: 'open', readAt: NOW - 1 * DAY },
  O18: { status: 'open', readAt: NOW - 1 * DAY },
  K3: { status: 'open', readAt: NOW - 1 * DAY },
};

const KEY = 'improve.workflows.v1';

const load = (): Record<string, Record_> => {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, Record_>) : {};
  } catch {
    return {};
  }
};

let records = load();
const listeners = new Set<() => void>();
const emit = () => {
  records = { ...records };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    /* private mode: keep it in memory only */
  }
  listeners.forEach((listener) => listener());
};

const recordFrom = (state: Record<string, Record_>, id: string): Record_ => state[id] ?? SEED[id] ?? { status: 'open' };
const patch = (id: string, next: Partial<Record_>) => {
  records = { ...records, [id]: { ...recordFrom(records, id), ...next } };
  emit();
};

export const stageOf = (record: Record_, now = Date.now()): Stage => {
  if (record.status === 'dismissed') return 'dismissed';
  if (record.status === 'open') return 'open';
  if (record.publishedAt) return 'published';
  return record.approvedAt && now - record.approvedAt < DRAFT_MS ? 'drafting' : 'drafted';
};

/**
 * V1 has no drafts: Improve cannot build anything. A record left drafting or drafted by V2 is an open recommendation in V1, and one marked
 * as created by the admin is "published" in the record, which V1 words as "Created".
 */
export const viewStage = (stage: Stage, v1: boolean): Stage => (v1 && (stage === 'drafting' || stage === 'drafted') ? 'open' : stage);
/** V1: the admin pasted the link to the workflow they built, so Improve can follow it. */
export const markCreated = (id: string, connectedTo?: string, workflowLink?: string) =>
  patch(id, { status: 'approved', approvedAt: Date.now(), publishedAt: Date.now(), by: ADMIN, connectedTo, workflowLink, reason: undefined });
/** V1: take it back to an open recommendation. */
export const unmarkCreated = (id: string) => patch(id, { status: 'open', approvedAt: undefined, publishedAt: undefined, by: undefined, connectedTo: undefined, workflowLink: undefined });

/** V1: save the admin's verdict on a recommendation. Sending again replaces it. */
export const sendFeedback = (id: string, feedback: Omit<Feedback, 'at' | 'by'>) => patch(id, { feedback: { ...feedback, at: Date.now(), by: ADMIN }, readAt: Date.now() });
export const clearFeedback = (id: string) => patch(id, { feedback: undefined });

/**
 * V1 pilot: the answer a recommendation counts as. Its own feedback first. Items connected before the pilot count as "Yes, as it is", and
 * dismissed ones as "No" with the dismiss reason. Undefined means it is still waiting for feedback.
 */
export const feedbackOf = (record: Record_, stage: Stage): Feedback | undefined => {
  if (record.feedback) return record.feedback;
  if (stage === 'published') return { verdict: 'yes', reasons: [], at: record.publishedAt ?? Date.now(), by: record.by ?? ADMIN };
  if (stage === 'dismissed') return { verdict: 'no', reasons: record.reason ? [record.reason] : [], at: record.dismissedAt ?? Date.now(), by: record.by ?? ADMIN };
  return undefined;
};

export function useWorkflowStore() {
  const state = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => records,
    () => records,
  );
  return (id: string) => recordFrom(state, id);
}

/** One insight's record right now, for code that is not a component (the assistant). */
export const recordFor = (id: string): Record_ => recordFrom(records, id);

/** Re-renders every `ms` while `on`, so a drafting workflow moves to drafted on its own. */
export function useTick(on: boolean, ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(timer);
  }, [on, ms]);
  return now;
}

export const markRead = (id: string) => {
  if (!recordFrom(records, id).readAt) patch(id, { readAt: Date.now() });
};
export const toggleStar = (id: string) => patch(id, { star: !recordFrom(records, id).star });
export const setRead = (id: string, read: boolean) => patch(id, { readAt: read ? Date.now() : undefined });
export const saveSop = (id: string, sop: string[]) => patch(id, { sop });
export const createWorkflow = (id: string, sop?: string[]) => patch(id, { status: 'approved', approvedAt: Date.now(), publishedAt: undefined, by: ADMIN, reason: undefined, ...(sop ? { sop } : {}) });
/** Publishing happens in Workflow Automator; the prototype marks it here. */
export const markPublished = (id: string) => patch(id, { publishedAt: Date.now() });
export const dismiss = (id: string, reason?: string) =>
  patch(id, { status: 'dismissed', dismissedAt: Date.now(), by: ADMIN, reason: reason?.trim() || undefined });
export const restore = (id: string) => patch(id, { status: 'open', dismissedAt: undefined, reason: undefined, by: undefined });
export const resetDemo = () => {
  records = {};
  emit();
};

const hash = (text: string) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 997, 7);

/**
 * A published workflow's numbers: executions per day for the last 7 days (only the days it was
 * live), and time saved = handling time per ticket × executions.
 */
export const executions = (insight: WorkflowInsight, record: Record_, now = Date.now()) => {
  if (!record.publishedAt) return null;
  const daysLive = Math.floor((now - record.publishedAt) / DAY);
  const perDay = (insight.perMonth / 30) * 0.85;
  const h = hash(insight.id);
  const daily = Array.from({ length: 7 }, (_, at) => {
    const daysAgo = 6 - at;
    if (daysAgo >= daysLive) return 0;
    return Math.max(0, Math.round(perDay * (0.75 + ((h + at * 13) % 9) / 16)));
  });
  const last7 = daily.reduce((sum, n) => sum + n, 0);
  const total = Math.round(perDay * daysLive);
  const minutes = midMins(insight);
  return {
    daysLive,
    daily,
    last7,
    total,
    minutes,
    hoursSaved7: Math.round((last7 * minutes) / 60),
    hoursSavedTotal: Math.round((total * minutes) / 60),
  };
};

export type Run = { daysAgo: number; at: number; found: WorkflowInsight[] };

/** The weekly runs, newest first, with the insights each one found. */
export const runs = (): Run[] =>
  Array.from({ length: HISTORY_RUNS }, (_, at) => {
    const daysAgo = LATEST_RUN_DAYS_AGO + at * RUN_EVERY_DAYS;
    return { daysAgo, at: NOW - daysAgo * DAY, found: WORKFLOW_INSIGHTS.filter((insight) => insight.foundDaysAgo === daysAgo) };
  });

export const foundAt = (insight: WorkflowInsight) => NOW - insight.foundDaysAgo * DAY;

export const dateLabel = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
