import type { FlowIconKey } from './flowIcons';

/*
  The crew flow ("How digital workers work together") as data: an employee asks in a channel, Employee Concierge understands and routes the
  request to the right worker with the brief, the worker hands the result back, and Concierge replies in the same chat. If the worker cannot
  finish, it hands over to your team with a summary. It is the same picture as a worker's flow, drawn from the crew's point of view.
*/

export type CrewChannel = { key: string; label: string; icon: FlowIconKey };
export type CrewMember = { key: string; icon: FlowIconKey; title: string; sub: string };

export type CrewRequest = {
  key: string;
  tab: string;
  channel: string;
  /** The worker that takes it. */
  worker: string;
  /** Concierge reads your knowledge while it understands the request. */
  knowledge?: boolean;
  /** The worker cannot finish: your team gets it, with a summary. */
  team?: boolean;
  header: string;
  initials: string;
  name: string;
  text: string;
  reply: string;
  /** The lines of the summary the team gets. */
  summary?: string[];
  /** One line under the picture for each of the four moments: asks, routes, works, comes back. */
  captions: [string, string, string, string];
};

export type CrewConfig = {
  id: string;
  title: string;
  rings: string[];
  idle: string;
  working: string;
  handedBack: string;
  stopped: string;
  teamGot: string;
  channels: CrewChannel[];
  /** Concierge's four steps, in order. */
  steps: string[];
  crew: CrewMember[];
  requests: CrewRequest[];
};
