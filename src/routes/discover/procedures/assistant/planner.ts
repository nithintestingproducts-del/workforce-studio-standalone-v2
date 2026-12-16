import { branchBlock, step, textOf, tok, type Block } from '../model';
import { START_CHIPS, genericBlocks } from '../examples';
import { workerById, type WorkerId } from '../../../../lib/studio';

/*
  The assistant's brain, as a pure function so it can be tested: what to do with what the person typed. It is a scripted planner, not a
  live model. It builds a procedure from a description, edits the open one, and, when it cannot tell what is meant, asks instead of guessing.
*/

export type DocPatch = { blocks?: Block[]; append?: Block[]; name?: string; trigger?: string };
export type Choice = { label: string; value: string };

export type Plan =
  | { kind: 'build'; name: string; trigger: string; blocks: Block[]; outline: string[]; read: string[]; draft: string[] }
  | { kind: 'edit'; patch: DocPatch; message: string; draft: string[] }
  | { kind: 'ask'; question: string; options: Choice[]; reason: string }
  | { kind: 'need'; intent: 'step' | 'trigger' | 'rename'; message: string };

const has = (text: string, ...words: RegExp[]) => words.some((w) => w.test(text));

/** The first line of each top-level block, for the outline the assistant shows before it writes anything. */
export const outlineOf = (blocks: Block[]): string[] => blocks.filter((b) => b.type !== 'heading' && !(b.type === 'step' && b.level === 1)).map((b) => textOf(b.html).replace(/\s+([.,])/g, '$1'));

const template = (text: string) => {
  const key = has(text, /\b(password|sign ?in|log ?in|locked|mfa|access)\b/i) ? 0 : has(text, /\b(laptop|monitor|hardware|equipment|device|keyboard)\b/i) ? 1 : has(text, /\b(software|install|app|licen[cs]e)\b/i) ? 2 : has(text, /\bemail\b|follow-?up|message/i) ? 3 : -1;
  return key < 0 ? null : START_CHIPS[key]!;
};

/** What to build from a description, or a question when it is too thin to build from. */
export function planBuild(text: string): Plan {
  const t = text.trim();
  const words = t.split(/\s+/).filter(Boolean).length;
  const tpl = template(t);
  if (tpl) {
    const blocks = tpl.blocks();
    return { kind: 'build', name: tpl.name, trigger: tpl.trigger, blocks, outline: outlineOf(blocks), read: ['Reading your description', 'Checking connected tools'], draft: draftLabels(blocks) };
  }
  if (words < 7) {
    return { kind: 'ask', reason: 'too short', question: 'What should this skill help with?', options: [{ label: 'A password reset', value: 'Password reset' }, { label: 'A laptop or monitor', value: 'Laptop or monitor request' }, { label: 'A software request', value: 'Software request' }, { label: 'A follow-up message', value: 'Follow-up message' }] };
  }
  const blocks = genericBlocks(t);
  const name = t.replace(/^(when|if)\s+(a|an|the)?\s*(user|customer|requester|employee)?\s*/i, '').split(/[.,]/)[0]!.trim();
  return { kind: 'build', name: name ? name.charAt(0).toUpperCase() + name.slice(1, 60) : 'New skill', trigger: t.split(/[.]/)[0]!.slice(0, 120), blocks, outline: outlineOf(blocks), read: ['Reading your description', 'Checking connected tools'], draft: draftLabels(blocks) };
}

/** The steps the assistant says it takes while writing, drawn from what it is about to write. */
export function draftLabels(blocks: Block[]): string[] {
  const labels = ['Drafting the steps'];
  const html = blocks.map((b) => ('html' in b ? b.html : '') + (b.type === 'branch' ? b.branches.map((x) => x.html).join('') : '')).join('');
  if (html.includes('is-knowledge')) labels.push('Linking the knowledge it reads');
  if (html.includes('is-connector')) labels.push('Choosing the connector tools');
  if (html.includes('is-fs')) labels.push('Adding the Freshservice use cases');
  if (blocks.some((b) => b.type === 'branch')) labels.push('Adding the if / else');
  labels.push('Generating a response');
  return labels;
}

const INPUT_NEEDED: { intent: 'step' | 'trigger' | 'rename'; message: string }[] = [
  { intent: 'step', message: 'What should the step say? Write it the way you would tell a new colleague.' },
  { intent: 'trigger', message: 'When should this skill run? Complete the sentence: "When the user…".' },
  { intent: 'rename', message: 'What should it be called?' },
];

/** What to do with a message while a procedure is open. */
export function planEdit(text: string): Plan {
  const t = text.trim();
  if (/\b(if ?\/? ?else|if else|condition|branch)\b/i.test(t)) {
    const field = /\bpriority|urgent\b/i.test(t) ? 'Priority' : /\bdepartment|team\b/i.test(t) ? 'Department' : 'Category';
    const value = field === 'Priority' ? 'High' : field === 'Department' ? 'Engineering' : 'Hardware';
    const block = branchBlock(`Check the ${field.toLowerCase()} ${tok('fs', field)}.`, [
      { kind: 'if', cond: { field, op: 'is', value }, html: 'tell the user what that means for them' },
      { kind: 'else', cond: null, html: `continue as normal, or assign the ticket to the service desk ${tok('connector', 'Freshservice · Assign a ticket')} if you cannot tell` },
    ]);
    return { kind: 'edit', patch: { append: [block] }, message: `I added an if / else on ${field.toLowerCase()} at the end. Change the condition or the text in either branch.`, draft: ['Adding the if / else', 'Generating a response'] };
  }
  const named = /\b(?:add|append)(?: a)? step[:,]?\s+(.+)$/i.exec(t);
  if (named) return { kind: 'edit', patch: { append: [step(named[1]!.replace(/^["“]|["”.]$/g, ''))] }, message: 'Added the step at the end.', draft: ['Drafting the step', 'Generating a response'] };
  const handoff = /\b(?:hand ?off|escalate|transfer)\b.*?\b(?:to )?(?:the )?([A-Za-z ]*(?:team|support|IT|HR))\b/i.exec(t);
  if (handoff) {
    const team = handoff[1]!.trim().replace(/^./, (c) => c.toUpperCase());
    return { kind: 'edit', patch: { append: [step(`If you cannot finish, assign the ticket to ${team} ${tok('connector', 'Freshservice · Assign a ticket')} with what you found.`)] }, message: `Added a step that assigns the ticket to ${team} as the last step.`, draft: ['Choosing the connector tools', 'Generating a response'] };
  }
  const rename = /\brename(?: it| this)?(?: to)?[:,]?\s+(.+)$/i.exec(t);
  if (rename) return { kind: 'edit', patch: { name: rename[1]!.replace(/^["“]|["”.]$/g, '') }, message: `Renamed it to “${rename[1]!.replace(/^["“]|["”.]$/g, '')}”.`, draft: ['Generating a response'] };
  const trigger = /\b(?:trigger|when to use|run when)(?: is| it| to| as)?[:,]?\s+(.+)$/i.exec(t);
  if (trigger) return { kind: 'edit', patch: { trigger: trigger[1]!.replace(/^["“]|["”]$/g, '') }, message: 'Updated when this skill runs.', draft: ['Generating a response'] };
  return { kind: 'ask', reason: 'unclear', question: 'I am not sure what you would like to change. What do you want to do?', options: [{ label: 'Add a step', value: 'step' }, { label: 'Add an if / else', value: 'if else' }, { label: 'Change when it runs', value: 'trigger' }, { label: 'Rename it', value: 'rename' }] };
}

/** An answer from the "what do you want to do" question, turned into the next move. */
export function afterChoice(value: string): Plan {
  const need = INPUT_NEEDED.find((n) => n.intent === value);
  if (need) return { kind: 'need', ...need };
  return planEdit(value);
}

/** The next message, when the assistant asked for one specific thing. */
export function fulfil(intent: 'step' | 'trigger' | 'rename', text: string): Plan {
  const clean = text.trim().replace(/^["“]|["”]$/g, '');
  if (intent === 'step') return { kind: 'edit', patch: { append: [step(clean)] }, message: 'Added it as the last step.', draft: ['Drafting the step', 'Generating a response'] };
  if (intent === 'trigger') return { kind: 'edit', patch: { trigger: clean }, message: 'Updated when this skill runs.', draft: ['Generating a response'] };
  return { kind: 'edit', patch: { name: clean }, message: `Renamed it to “${clean}”.`, draft: ['Generating a response'] };
}

/** Put a system name on the lookups when the person says where the data lives. */
export function withSystem(blocks: Block[], system: string): Block[] {
  const swap = (html: string) => html.replace(/(Freshservice) · (Search tickets|Read a ticket)/g, `${system} · $2`);
  return blocks.map((b) => (b.type === 'branch' ? { ...b, html: swap(b.html), branches: b.branches.map((x) => ({ ...x, html: swap(x.html) })) } : { ...b, html: swap(b.html) }));
}

/* ---- Changing a worker's handover settings from the assistant ---- */

/** The digital workers that have a handover team to set. */
export const HANDOVER_WORKERS: WorkerId[] = ['wc', 'tr', 'sh', 'hh'];

/**
 * Is this a request to look at or change a worker's handover settings? Gives the worker it names, the one the person is already in when
 * they name none, or `null` when it is not clear which. `undefined` means it is not this kind of request at all.
 */
export function parseHandover(text: string, current: WorkerId): WorkerId | null | undefined {
  const t = text.toLowerCase();
  if (!/\b(hand ?over|hand-over)\b/.test(t) || !/\b(setting|settings|change|update|edit|switch|set|go to|open)\b/.test(t) || /\bstep\b|\bprocedure\b/.test(t)) return undefined;
  const named: WorkerId | null = /ticket resolver|resolver/.test(t) ? 'tr' : /software/.test(t) ? 'sh' : /hardware/.test(t) ? 'hh' : /employee concierge|workforce concierge|\bconcierge\b/.test(t) && !/my concierge/.test(t) ? 'wc' : null;
  if (named && HANDOVER_WORKERS.includes(named)) return named;
  return HANDOVER_WORKERS.includes(current) ? current : null;
}

export const workerName = (worker: WorkerId) => workerById(worker).name;
