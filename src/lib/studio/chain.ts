import type { WorkerId } from './types';

/*
  The chain of what happened, one model for Try (the preview) and Logs. Both show the same events, in the same words:

    Triggered Employee Concierge          the front door takes the request; nothing else shows until it has control
    Looped in Ticket Resolver              the Concierge hands over to a digital worker
    Triggered Freshservice knowledge base  a tool, with the app named (a connector adds its tool name: "Triggered Asana get_task_details")
    Triggered Freshservice workflows       a workflow ran
    Generating a response                  the answer, streaming while it is written
    Handed over to HR Operations           the last event when a person takes over

  Every tool event can carry the input it was given and the output it returned, shown as JSON from a small icon on the row.
  Skills, confidence scores and the planner's own reasoning are not events.
*/

export type ChainStatus = 'processing' | 'done' | 'failed';
export type ChainKind = 'concierge' | 'worker' | 'tool' | 'workflow' | 'response' | 'handoff';

export type ChainEvent = {
  kind: ChainKind;
  label: string;
  status: ChainStatus;
  /** The app a tool event used. */
  app?: string;
  /** The worker a concierge or worker event is about. On a failed tool event, the worker whose tool could not run. */
  worker?: WorkerId;
  /** The tool's function name, as an admin would see it in the connector (get_task_details). */
  fn?: string;
  /** A small label and value list under the row: what it was given, what it found. */
  rows?: [string, string][];
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  /** One line under the label, or why it failed. */
  note?: string;
};

/** A source an answer was written from. */
export type Citation = { title: string; app: string; snippet: string; url?: string };

/** "Match known resolution" becomes match_known_resolution: the name a tool is called by. */
export const snake = (text: string, words = 3) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, words).join('_');

const isFreshservice = (app: string) => /^Freshservice/.test(app);

/** The label of a tool event. Freshservice's own apps are named; a connector also says which of its tools was called. */
export const triggered = (app: string, fn?: string) => (isFreshservice(app) || !fn ? `Triggered ${app}` : `Triggered ${app} ${fn}`);

const GIVEN = /^(searched for|asked about|query|ticket|user|requester|device|intent|context passed|goes to|sent|given|to|for|request)$/i;

/** What a tool was given and what came back, from the label and value pairs a log keeps. Example data only. */
export function callOf(rows: [string, string][], fallbackInput: Record<string, unknown> = {}): { input: Record<string, unknown>; output: Record<string, unknown> } {
  const input: Record<string, unknown> = {};
  const output: Record<string, unknown> = {};
  rows.forEach(([label, value], i) => {
    const key = snake(label, 4) || `field_${i}`;
    if (GIVEN.test(label.trim())) input[key] = value; else output[key] = value;
  });
  if (!Object.keys(input).length) Object.assign(input, rows.length > 1 ? { [snake(rows[0]![0], 4)]: rows[0]![1] } : fallbackInput);
  if (!Object.keys(output).length && rows.length === 1) Object.assign(output, input);
  return { input, output };
}

/** The numbered markers after a reply: [1] [2]. */
export const citeMarks = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
