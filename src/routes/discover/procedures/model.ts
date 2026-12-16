import type { WorkerId } from '../../../lib/studio';
import { appLogo } from '../jobs/AppMark';

/*
  A procedure is what a digital worker does when someone asks for something: a plain sentence saying when it applies, then steps
  written in plain language. Steps carry inline tokens (a value read from the ticket, an API call, a handoff). A step can branch
  with if / else. A job is only a label that groups procedures.
*/

/** The only three kinds of tag a procedure can carry: something it reads (knowledge), a tool it calls (a connector's action), or a Freshservice use case. */
export type TokenTone = 'knowledge' | 'connector' | 'fs';

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ICON: Record<TokenTone, string> = {
  knowledge: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2h4.8L12.5 5.2V14h-8z"/><path d="M9.3 2v3.2h3.2M6.5 8h4M6.5 10.5h4"/></svg>',
  connector: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5v3M10 2.5v3M4.5 5.5h7v2.2a3.5 3.5 0 0 1-7 0zM8 11.2v2.3"/></svg>',
  fs: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3" width="11" height="10" rx="2"/><path d="M5.5 6.5h5M5.5 9.5h3"/></svg>',
};
const PREFIX: Record<TokenTone, string> = { knowledge: 'Knowledge', connector: 'Tool', fs: 'Freshservice' };

/** The HTML of one inline token, as it sits in a step. It cannot be typed into: it is deleted whole. */
export const tok = (tone: TokenTone, label: string) => {
  // Every tag is the same chip: a small tile, then only the name. The logo says whose it is when there is one, the tint says what kind of thing it is,
  // and hovering gives the kind in words. A tool or an API call carries "System · name", and the chip shows the name under the system's logo.
  const joined = label.includes(' · ');
  const app = tone === 'connector' && joined ? label.split(' · ')[0]! : tone === 'fs' ? 'Freshservice' : '';
  const shown = tone === 'connector' && joined ? label.split(' · ').slice(1).join(' · ') : label;
  const logo = app ? appLogo(app) : undefined;
  return `<span class="pr-tok is-${tone}" contenteditable="false" data-tone="${tone}" data-label="${esc(label)}" data-app="${esc(app)}" title="${esc(PREFIX[tone])}: ${esc(label)}"><i class="pr-tok-ic${logo ? ' has-logo' : ''}">${logo ? `<img src="${logo}" alt="" />` : ICON[tone]}</i><b>${esc(shown)}</b></span>`;
};

export type Condition = { field: string; op: 'is' | 'isNot' | 'contains' | 'isEmpty'; value: string };
export const CONDITION_FIELDS = ['Priority', 'Category', 'Department', 'Source', 'Requester email', 'Group'] as const;
export const CONDITION_OPS: Record<Condition['op'], string> = { is: 'is', isNot: 'is not', contains: 'contains', isEmpty: 'is empty' };
export const CONDITION_VALUES: Record<string, string[]> = {
  Priority: ['Low', 'Medium', 'High', 'Urgent'],
  Category: ['Hardware', 'Software', 'Access', 'Network'],
  Department: ['Engineering', 'Sales', 'Finance', 'People'],
  Source: ['Portal', 'Email', 'Chat', 'Phone'],
  Group: ['Service desk', 'Network team', 'Security team'],
};

export type Branch = { id: string; kind: 'if' | 'elseif' | 'else'; cond: Condition | null; /** The condition in the person's own words, written in a box under IF or ELSE IF. */ when?: string; html: string; /** The branch finishes the procedure here. */ end?: boolean };

export type Block =
  | { id: string; type: 'step'; html: string; level: 0 | 1; list?: 'number' | 'bullet' }
  | { id: string; type: 'heading'; html: string; size: 1 | 2 }
  | { id: string; type: 'branch'; html: string; branches: Branch[] };

/** Something a procedure works with: a connector it calls or knowledge it reads. Picked from the worker's pool; who added it and when is kept. */
export type UsedItem = { kind: 'connector' | 'knowledge'; app: string; by: string; at: string };

export type Procedure = {
  id: string;
  worker: WorkerId;
  /** The job it is filed under. A label, never a prerequisite. */
  job: string;
  /** When it applies to some jobs, not one or all: the jobs. `job` is then the first of them. */
  jobs?: string[];
  name: string;
  /** "Trigger this skill when": the sentence the worker routes on. */
  trigger: string;
  blocks: Block[];
  /** What this skill works with, its own list: it is not bound by the job's default access. */
  uses?: UsedItem[];
  status: 'draft' | 'active';
  kind: 'custom';
  updated: string;
};

let counter = 0;
export const newId = (prefix = 'b') => `${prefix}-${Date.now().toString(36)}-${(counter += 1).toString(36)}`;
export const step = (html: string, level: 0 | 1 = 0): Block => ({ id: newId(), type: 'step', html, level });
export const branchBlock = (html: string, branches: Omit<Branch, 'id'>[]): Block => ({ id: newId(), type: 'branch', html, branches: branches.map((b) => ({ ...b, id: newId('br') })) });
export const emptyBranch = (kind: Branch['kind']): Branch => ({ id: newId('br'), kind, cond: null, when: '', html: '' });

/** A condition as a sentence, for the box under IF: "the priority is Urgent". */
export const condSentence = (cond: Condition | null): string => (cond ? `the ${cond.field.toLowerCase()} ${CONDITION_OPS[cond.op]}${cond.op === 'isEmpty' ? '' : ` ${cond.value}`}` : '');

/** The numbers shown beside blocks: 1, 2, 3 for steps and branches, 4.1, 4.2 for what is inside a branch. */
export function numbering(blocks: Block[]): string[] {
  let n = 0;
  let sub = 0;
  return blocks.map((block) => {
    if (block.type === 'heading') return '';
    if (block.type === 'step' && block.level === 1) { sub += 1; return `${n}.${sub}`; }
    n += 1; sub = 0;
    return `${n}.`;
  });
}

/** Plain text of some HTML, for summaries, tests and the assistant. */
export const textOf = (html: string) => html.replace(/<i>[\s\S]*?<\/i>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

export const conditionWords = (c: Condition) => `${c.field} ${CONDITION_OPS[c.op]}${c.op === 'isEmpty' ? '' : ` ${c.value || '…'}`}`;

/** Whether a procedure applies to a job: to all jobs, to that one, or to a set that includes it. */
export const appliesToJob = (p: Pick<Procedure, 'job' | 'jobs'>, jobName: string) => p.job === 'All jobs' || p.job === jobName || Boolean(p.jobs?.includes(jobName));
