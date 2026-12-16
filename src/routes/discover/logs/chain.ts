import { callOf, snake, triggered, workerById, workers, type ChainEvent, type Citation, type WorkerId } from '../../../lib/studio';
import type { ConversationLog, LogStep } from './conversations';

/*
  A log's work between two messages, as the shared chain (the same events Try shows): Concierge first, who it looped in, each tool
  triggered, then the answer. The log data keeps its richer detail (what each tool was given and returned); here it becomes the rows
  and the JSON under an event. The planner's own steps (Freshservice AI) are not events. A handoff to a person is always the last one.
*/

const AI = 'Freshservice AI';
const WF = 'Freshservice workflows';
const idOf = (name: string): WorkerId | undefined => workers.find((worker) => worker.name === name)?.id;

export function chainOf(steps: LogStep[], opts: { /** The first piece of work in the conversation. */ first: boolean; /** A worker reply follows, so the answer is the last event. */ respond: boolean }): ChainEvent[] {
  const out: ChainEvent[] = [];
  let at: WorkerId | null = opts.first ? null : 'wc';
  const concierge = (rows?: [string, string][]) => { out.push({ kind: 'concierge', label: 'Triggered Employee Concierge', status: 'done', worker: 'wc', rows }); at = 'wc'; };

  for (const step of steps) {
    // Concierge understands the request: this is the "Triggered Employee Concierge" event, with what it understood.
    if (step.job === 'Intent Understanding') { concierge(step.tools.find((tool) => tool.app === AI)?.meta); continue; }
    if (at === null) concierge();
    // Concierge hands the request on: "Looped in Ticket Resolver", with the ticket and what was passed.
    if (step.job === 'Worker Orchestration') {
      const to = idOf(step.title.replace(/^Handed the request to /, '')) ?? step.worker;
      out.push({ kind: 'worker', label: `Looped in ${workerById(to).name}`, status: 'done', worker: to, rows: step.tools[0]?.meta });
      at = to;
      continue;
    }
    if (step.handoff) {
      out.push({ kind: 'handoff', label: `Handed over to ${step.handoff.to}`, status: 'done', rows: step.tools[0]?.meta });
      continue;
    }
    if (step.worker !== 'wc' && step.worker !== at) { out.push({ kind: 'worker', label: `Looped in ${workerById(step.worker).name}`, status: 'done', worker: step.worker }); at = step.worker; }
    for (const tool of step.tools) {
      if (tool.app === AI) continue;
      const fn = snake(tool.action);
      const workflow = tool.app === WF;
      out.push({ kind: workflow ? 'workflow' : 'tool', label: workflow ? 'Triggered Freshservice workflows' : triggered(tool.app, fn), status: 'done', app: tool.app, worker: step.worker, fn, rows: tool.meta, ...callOf(tool.meta, { action: tool.action }) });
    }
  }
  if (opts.respond && !out.some((event) => event.kind === 'handoff')) out.push({ kind: 'response', label: 'Generating a response', status: 'done' });
  return out;
}

/** Every piece of work in a log as chain events, by the index of its entry. */
export function chainsOf(log: ConversationLog): Map<number, ChainEvent[]> {
  const map = new Map<number, ChainEvent[]>();
  let first = true;
  log.entries.forEach((entry, i) => {
    if (entry.type !== 'internal') return;
    map.set(i, chainOf(entry.steps, { first, respond: log.entries[i + 1]?.type === 'worker' }));
    first = false;
  });
  return map;
}

/** The articles a reply was written from: the ones the work before it read. Example data. */
export function citationsOf(events: ChainEvent[]): Citation[] {
  const out: Citation[] = [];
  for (const event of events) {
    if (event.app !== 'Freshservice knowledge base') continue;
    const title = event.rows?.find(([label]) => /^(closest article|article)$/i.test(label))?.[1];
    if (!title || out.some((item) => item.title === title)) continue;
    const section = event.rows?.find(([label]) => /^(section|collection)$/i.test(label))?.[1];
    out.push({ title, app: event.app, snippet: section ? `From ${section}. Used to write this answer.` : 'Used to write this answer.', url: `https://acme.freshservice.com/support/solutions/${snake(title, 8).replace(/_/g, '-')}` });
  }
  return out;
}
