import type { WorkerId } from './types';

/**
 * The story of one request through a worker, left to right, kept to the bare minimum: where it starts, each job it passes through, where it ends.
 * A column holding more than one node is a fork. Job names come from the content, so the story and the Jobs page never disagree.
 */
export type FlowNode =
  | { kind: 'start'; label: string; title: string }
  | { kind: 'job'; job: number; label: string }
  | { kind: 'steps'; steps: { job: number; label: string }[] }
  | { kind: 'worker'; worker: WorkerId; label: string }
  | { kind: 'person'; label: string; title: string }
  | { kind: 'done'; label: string; title: string; branch?: string }
  | { kind: 'handoff'; label: string; branch?: string };

export type FlowColumn = FlowNode[];

const handoff: FlowNode = { kind: 'handoff', label: 'Hands off', branch: 'No' };

export const FLOW: Record<WorkerId, FlowColumn[]> = {
  wc: [
    [{ kind: 'start', label: 'When', title: 'An employee asks' }],
    [{ kind: 'steps', steps: [{ job: 0, label: 'Understands' }, { job: 1, label: 'Remembers' }, { job: 2, label: 'Routes' }] }],
    [
      { kind: 'worker', worker: 'tr', label: 'Sends to' },
      { kind: 'worker', worker: 'sh', label: 'Or to' },
      { kind: 'worker', worker: 'hh', label: 'Or to' },
    ],
    [{ kind: 'job', job: 3, label: 'Updates' }],
    [{ kind: 'done', label: 'Resolved', title: 'The employee hears back', branch: 'Yes' }, handoff],
  ],
  tr: [
    [{ kind: 'start', label: 'When', title: 'Concierge hands over a ticket' }],
    [{ kind: 'job', job: 0, label: 'Looks up' }],
    [{ kind: 'job', job: 1, label: 'Sorts' }],
    [{ kind: 'job', job: 2, label: 'Diagnoses' }],
    [{ kind: 'job', job: 3, label: 'Fixes' }],
    [{ kind: 'done', label: 'Fixed', title: 'Replies and resolves', branch: 'Yes' }, handoff],
  ],
  sh: [
    [{ kind: 'start', label: 'When', title: 'A software request comes in' }],
    [{ kind: 'job', job: 0, label: 'Checks' }],
    [{ kind: 'job', job: 1, label: 'Plans' }],
    [{ kind: 'job', job: 2, label: 'Installs' }],
    [{ kind: 'job', job: 3, label: 'Verifies' }],
    [{ kind: 'done', label: 'Installed', title: 'Confirms and closes', branch: 'Yes' }, handoff],
  ],
  hh: [
    [{ kind: 'start', label: 'When', title: 'A device request comes in' }],
    [{ kind: 'job', job: 0, label: 'Checks' }],
    [{ kind: 'job', job: 1, label: 'Plans' }],
    [{ kind: 'job', job: 2, label: 'Reserves' }],
    [{ kind: 'job', job: 3, label: 'Matches' }],
    [{ kind: 'done', label: 'Delivered', title: 'Confirms and closes', branch: 'Yes' }, handoff],
  ],
  kc: [
    [{ kind: 'start', label: 'When', title: 'A ticket is resolved' }],
    [
      { kind: 'job', job: 0, label: 'Drafts' },
      { kind: 'job', job: 1, label: 'Checks' },
      { kind: 'job', job: 2, label: 'Updates' },
      { kind: 'job', job: 3, label: 'Scores' },
    ],
    [{ kind: 'person', label: 'Asks a person', title: 'You approve each change' }],
    [{ kind: 'done', label: 'Published', title: 'The article is live' }],
  ],
  mc: [
    [{ kind: 'start', label: 'When', title: 'An agent opens a ticket' }],
    [
      { kind: 'job', job: 0, label: 'Summarises' },
      { kind: 'job', job: 1, label: 'Suggests' },
      { kind: 'job', job: 2, label: 'Fills in' },
      { kind: 'job', job: 3, label: 'Drafts' },
    ],
    [{ kind: 'person', label: 'The agent decides', title: 'They use it, edit it or ignore it' }],
    [{ kind: 'done', label: 'Done faster', title: 'The ticket moves on' }],
  ],
  aa: [
    [{ kind: 'start', label: 'When', title: 'You turn it on, then every week' }],
    [{ kind: 'job', job: 0, label: 'Discovers opportunity' }, { kind: 'job', job: 1, label: 'Recommends fixes' }],
    [{ kind: 'person', label: 'You decide', title: 'Each recommendation is yours to review' }],
    [{ kind: 'done', label: 'Time given back', title: 'The fix goes live in Improve' }],
  ],
  if: [
    [{ kind: 'start', label: 'When', title: 'You turn it on, then every week and month' }],
    [{ kind: 'job', job: 0, label: 'Detects signals' }, { kind: 'job', job: 1, label: 'Diagnoses causes' }, { kind: 'job', job: 2, label: 'Recommends actions' }],
    [{ kind: 'person', label: 'The owning team', title: 'The team that owns the area decides' }],
    [{ kind: 'done', label: 'Shown as an insight', title: 'In Improve, and to the team' }],
  ],
};
