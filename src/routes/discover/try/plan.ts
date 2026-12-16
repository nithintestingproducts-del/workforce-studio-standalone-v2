import {
  appFor, snake, triggered, needById, skillIsOn, waitingJobs, workerById, workerStatus, workers,
  type ChainEvent, type NeedId, type StudioState, type WorkerId,
} from '../../../lib/studio';

/** What a dry run does for one message: the steps, who runs each, what it said, and how it ended. Pure, so it can be tested without a browser. */

export type ToolKind = 'identity' | 'hr' | 'device' | 'knowledge' | 'itam' | 'desk';
export type Tool = { app: string; filled: boolean; need: NeedId | null; kind: ToolKind };
export type StepStatus = 'ok' | 'blocked' | 'off';
export type Step = { worker: WorkerId; name: string; tool: Tool | null; detail: string; status: StepStatus };
export type Source = { title: string; from: string; snippet: string };
export type Approval = { question: string; options: { label: string; note?: string; recommended?: boolean }[] };
export type Assumed = { id: string; title: string; dept: string; loc: string; type: 'Employee' | 'Contractor'; mgr: string };
export type Outcome = 'Resolved' | 'Ongoing' | 'Waiting on requester' | 'Handed to human agent';

export type Plan = {
  kind: string;
  steps: Step[];
  /** What the run shows, event by event: Concierge first, then the worker, its tools and the answer. */
  chain: ChainEvent[];
  reply: string;
  outcome: string;
  status: Outcome;
  approval: Approval | null;
  sources: Source[];
  /** A few labelled facts about how the run ended, shown as a small table under the answer. */
  facts: [string, string][];
};

const REF: Record<string, string> = { vpn: 'INC-4821', mfa: 'INC-4833', hw: 'SR-3317', sw: 'SR-3318', sw2: 'SR-3322', contractor: 'SR-3325', admin: 'SR-3330', status: 'SR-3317' };

export const DEFAULT_ASSUMED: Assumed = { id: 'E-10482', title: 'Software Engineer', dept: 'Engineering', loc: 'Bengaluru', type: 'Employee', mgr: 'Kiran Rao' };

export const PROMPTS: Record<WorkerId, string[]> = {
  wc: ['My VPN won’t connect', 'I need a second monitor', 'I need access to Salesforce', 'What can Ticket Resolver do?'],
  tr: ['My VPN won’t connect', 'I forgot my password', 'My MFA codes aren’t working'],
  hh: ['I need a second monitor', 'I need a new laptop', 'I need a headset'],
  sh: ['I need access to Salesforce', 'Install Adobe Acrobat', 'I need a Figma licence'],
  kc: ['Draft an article from the resolved VPN tickets'],
  // Freshworker works inside an agent's ticket, not in a chat, so there is nothing to try from here.
  mc: [],
  // Automation Architect only reads and recommends: there is nothing to try from here.
  aa: [],
  if: [],
};

const ASK = /^(what|who|how|which|tell me|explain|describe|can you tell)\b|\b(what can|what do|what does|who are|how does|how do|tell me about|what is a|what are)\b/i;
const ABOUT_OF: [WorkerId, RegExp][] = [
  ['tr', /ticket resolver|resolver|incident/i], ['sh', /software handler/i], ['hh', /hardware handler/i],
  ['kc', /knowledge curator|curator|knowledge base|articles?|\bkb\b/i], ['wc', /concierge|front door|you\b/i],
];
/** A question about the workers themselves ("What can Ticket Resolver do?"), and which worker it is about. `null` when it is not one. */
export function aboutOf(text: string): WorkerId | 'all' | null {
  const named = ABOUT_OF.find(([, pattern]) => pattern.test(text))?.[0];
  if (/digital workers?|your workers|the workers|everyone|team of workers|how do you work/i.test(text)) return 'all';
  if (!ASK.test(text.trim())) return null;
  if (named) return named;
  if (/software/i.test(text) && !/install|licen|access|figma|adobe|salesforce/i.test(text)) return 'sh';
  if (/hardware|device/i.test(text) && !/need|request|order|broken|replace|new|second/i.test(text)) return 'hh';
  return /what can|what do|who are|how does|tell me about/i.test(text) ? 'all' : null;
}

export function kindOf(text: string): string {
  if (aboutOf(text)) return 'about';
  if (/^(hi|hello|hey|good (morning|afternoon)|thanks|thank you)\b/i.test(text.trim())) return 'greet';
  if (/status|update on|where is|any news/i.test(text)) return 'status';
  if (/mfa|authenticator|2fa|verification code/i.test(text)) return 'mfa';
  if (/password|forgot|locked out|can.?t log ?in/i.test(text)) return 'pwd';
  if (/vpn|wi-?fi|network|connect/i.test(text)) return 'vpn';
  if (/print|scanner|outlook|e-?mail|mailbox|calendar|teams call|zoom call/i.test(text)) return 'app';
  if (/monitor|laptop|keyboard|mouse|dock|headset|phone|tablet|mobile|device/i.test(text)) return 'hw';
  if (/install|adobe|acrobat|zoom|slack/i.test(text)) return 'sw2';
  if (/access|software|licen[cs]e|salesforce|figma/i.test(text)) return 'sw';
  return 'clar';
}

const CONFIDENCE: Record<string, number> = { app: 93, vpn: 96, pwd: 98, mfa: 95, hw: 97, sw: 96, sw2: 95, contractor: 97, admin: 92, status: 99 };

const SOURCES: Record<string, Source[]> = {
  vpn: [{ title: 'VPN client troubleshooting', from: 'Freshservice knowledge base', snippet: 'Re-push the VPN profile, then reconnect. Hotel and guest Wi-Fi often block the default port.' }],
  pwd: [{ title: 'Reset your password yourself', from: 'Freshservice knowledge base', snippet: 'Use the self-service reset link. It expires after 30 minutes.' }],
  hw: [{ title: 'Peripheral requests policy', from: 'Freshservice knowledge base', snippet: 'One extra monitor per employee. Approval needed above $300.' }],
  sw: [{ title: 'Software access policy', from: 'Freshservice knowledge base', snippet: 'Sales tools are allowed for Sales and Engineering. The manager approves new seats.' }],
  sw2: [{ title: 'Approved software list', from: 'Freshservice knowledge base', snippet: 'Adobe Acrobat is managed. 40 licences are free.' }],
  kc: [{ title: 'VPN client troubleshooting', from: 'Freshservice knowledge base', snippet: 'Existing article. The expired certificate fix is missing.' }],
};

type Raw = [WorkerId, string, ToolKind | null, string];

/** Build the plan for a message sent to one worker, given what the Studio has set up right now. */
export function planRun(state: StudioState, worker: WorkerId, message: string, assumed: Assumed): Plan {
  let kind = worker === 'kc' ? 'kc' : kindOf(message);
  if (assumed.type === 'Contractor' && kind === 'hw' && /laptop/i.test(message)) kind = 'contractor';
  if (/admin (rights|access)/i.test(message)) kind = 'admin';

  const tool = (kindOfTool: ToolKind | null): Tool | null => {
    if (!kindOfTool) return null;
    if (kindOfTool === 'knowledge') return { app: 'Freshservice knowledge base', filled: true, need: null, kind: 'knowledge' };
    if (kindOfTool === 'itam') return { app: 'Freshservice ITAM', filled: true, need: null, kind: 'itam' };
    if (kindOfTool === 'desk') return { app: 'Freshservice', filled: true, need: null, kind: 'desk' };
    // There is no people-directory need: the identity provider is simply the app that runs the identity steps.
    if (kindOfTool === 'identity' || kindOfTool === 'hr') return { app: 'Entra ID', filled: true, need: null, kind: kindOfTool };
    const need = needById('dev');
    const app = appFor(state, need);
    return { app: app ?? need.name, filled: app !== null, need: need.id, kind: kindOfTool };
  };
  const confidence = CONFIDENCE[kind] ?? 96;
  const I = (t: string): Raw => ['wc', 'Identify intent and goal', null, t];
  const F = (name: string): Raw => ['wc', 'Find the right Digit', null, `${name}, confidence ${confidence}%`];
  const idApp = tool('identity')!.app;
  const devApp = tool('device')!.app;

  let raw: Raw[] = [];
  let reply = '';
  let outcome = 'Resolved';
  let status: Outcome = 'Resolved';
  let approval: Approval | null = null;
  switch (kind) {
    case 'vpn':
      raw = [I('Incident · VPN connection problem'), F('Ticket Resolver'), ['tr', 'Find similar tickets', null, '3 resolved tickets match, best 86%'], ['tr', 'Match known resolution', 'knowledge', '“VPN client troubleshooting”, confidence 82%'], ['tr', 'Classify and prioritize ticket', 'desk', 'Created incident INC-4821. Category Network › VPN, priority Medium'], ['tr', 'Fix device state', 'device', `Re-push the VPN profile to the laptop via ${devApp}`], ['tr', 'Update resolution notes', 'desk', 'Notes saved on INC-4821']];
      reply = 'I found a likely fix for your VPN problem and re-sent your VPN profile. Please disconnect and reconnect in a minute, and tell me if it still doesn’t work.';
      break;
    case 'pwd':
      raw = [I('Incident · password reset'), F('Ticket Resolver'), ['tr', 'Match known resolution', 'knowledge', '“Reset your password yourself”, confidence 91%'], ['tr', 'Execute resolution path', 'desk', 'Sent the self-service reset link']];
      reply = 'You can reset your password yourself. I’ve sent the reset link to your email. Tell me if it doesn’t work and I’ll take it further.';
      break;
    case 'mfa':
      raw = [I('Incident · MFA not working'), F('Ticket Resolver'), ['tr', 'Find similar tickets', null, '5 resolved tickets match, best 79%'], ['tr', 'Classify and prioritize ticket', 'desk', 'Created incident INC-4833. Category Account › MFA'], ['tr', 'Fix account access', 'identity', `Reset the MFA method in ${idApp}`], ['tr', 'Update resolution notes', 'desk', 'Notes saved on INC-4833']];
      reply = 'I’ve reset your MFA method. You’ll be asked to set it up again the next time you sign in.';
      break;
    case 'hw':
      raw = [I('Service request · hardware (monitor)'), F('Hardware Handler'), ['hh', 'Check entitlement and policy', 'knowledge', 'One extra monitor allowed. Approval needed above $300'], ['hh', 'Find candidate workflows', null, 'Peripheral request (monitor, dock), score 94%'], ['hh', 'Run workflow and track', 'desk', 'Approval ready to send']];
      reply = 'I’ve raised SR-3317 for a second monitor. It needs approval first, and I’ll let you know as soon as it’s approved.';
      outcome = 'Waiting on approval'; status = 'Ongoing';
      approval = { question: 'Who should approve this request?', options: [{ label: `${assumed.mgr}, your manager`, note: 'Usual route for peripherals', recommended: true }, { label: 'Department head', note: 'Faster above $300' }, { label: 'IT approver', note: 'Skips the manager' }] };
      break;
    case 'sw':
      raw = [I('Service request · software access (Salesforce)'), F('Software Handler'), ['sh', 'Identify software model', 'itam', 'Salesforce · SaaS · Managed'], ['sh', 'Create service request', 'desk', 'Created SR-3318'], ['sh', 'Check entitlement, policy and licences', 'knowledge', `Allowed for ${assumed.dept}. 12 licences free`], ['sh', 'Find candidate workflows', null, 'Application access (SaaS), score 96%'], ['sh', 'Run workflow and track', 'identity', `Approval ready. Account is provisioned in ${idApp} once approved`]];
      reply = 'I’ve requested Salesforce access (SR-3318). It needs approval, and you’ll get access as soon as it’s given.';
      outcome = 'Waiting on approval'; status = 'Ongoing';
      approval = { question: 'Who should approve this request?', options: [{ label: `${assumed.mgr}, your manager`, note: 'Usual route for software access', recommended: true }, { label: 'Sales operations', note: 'Owns the Salesforce seats' }] };
      break;
    case 'sw2':
      raw = [I('Service request · software install (Adobe Acrobat)'), F('Software Handler'), ['sh', 'Identify software model', 'itam', 'Adobe Acrobat · installed · Managed'], ['sh', 'Create service request', 'desk', 'Created SR-3322'], ['sh', 'Check entitlement, policy and licences', 'knowledge', 'Allowed. 40 licences free'], ['sh', 'Find candidate workflows', null, 'Install software via device management, score 92%'], ['sh', 'Run workflow and track', 'device', `Pushed the install through ${devApp}`], ['sh', 'Verify outcome', 'device', 'Installed, version 24.2']];
      reply = 'Adobe Acrobat is installed on your laptop. Let me know if you can’t open it.';
      outcome = 'Fulfilled';
      break;
    case 'contractor':
      raw = [I('Service request · hardware (laptop)'), F('Hardware Handler'), ['hh', 'Check entitlement and policy', 'knowledge', 'Contractors can’t request laptops'], ['hh', 'Hand over to a person', 'desk', 'Handed over to Service Desk, tagged to the IT workspace']];
      reply = 'I can’t order a laptop for a contractor, so I’ve asked the Service Desk to look at this with you.';
      outcome = 'Handed to a person'; status = 'Handed to human agent';
      break;
    case 'admin':
      raw = [I('Service request · admin rights'), F('Software Handler'), ['sh', 'Create service request', 'desk', 'Created SR-3330'], ['sh', 'Check entitlement, policy and licences', 'knowledge', 'Admin rights need a person'], ['sh', 'Hand over to a person', 'desk', 'Handed over to Service Desk, tagged to the IT workspace']];
      reply = 'Admin rights are approved by a person, so I’ve passed this to the Service Desk.';
      outcome = 'Handed to a person'; status = 'Handed to human agent';
      break;
    case 'status':
      raw = [I('Follow-up · status of an open request'), ['wc', 'Answer status questions', 'desk', 'Waiting for manager approval since yesterday']];
      reply = 'Your monitor request SR-3317 is waiting for your manager’s approval. It was sent yesterday afternoon.';
      outcome = 'Answered';
      break;
    case 'about': {
      const target = aboutOf(message)!;
      const group = (state.settings.wc as { handover?: { group?: string } }).handover?.group ?? 'the Service Desk';
      const one = (id: WorkerId) => {
        const info = workerById(id);
        const jobs = info.jobs.filter((job) => !job.addon).map((job) => job.name);
        const list = jobs.length < 2 ? jobs.join('') : `${jobs.slice(0, -1).join(', ')} and ${jobs[jobs.length - 1]}`;
        return `${info.name}: ${info.about} Its jobs are ${list}. ${info.handover ? `If it can’t finish, it hands over to ${group} with a summary of what it tried.` : 'Nothing is published until a person approves it.'}`;
      };
      raw = [['wc', 'Identify intent and goal', null, 'Question · how the digital workers help'], ['wc', 'Search knowledge sources', 'knowledge', '“How digital workers work together”, confidence 94%']];
      reply = target === 'all'
        ? `Four digital workers handle requests together. Employee Concierge is the front door: it understands what an employee needs and sends it to the right worker. Ticket Resolver fixes incidents like VPN, password and MFA problems. Software Handler fulfils software requests, and Hardware Handler fulfils device requests. Knowledge Curator works in the background, drafting and fixing articles for you to approve. Anything they can’t finish goes to ${group}, with a summary of what was tried.`
        : one(target);
      outcome = 'Answered';
      break;
    }
    case 'app':
      raw = [I('Incident · app or peripheral problem'), F('Ticket Resolver'), ['tr', 'Find similar tickets', null, '4 resolved tickets match, best 81%'], ['tr', 'Match known resolution', 'knowledge', '“Fix common app and printer problems”, confidence 84%'], ['tr', 'Classify and prioritize ticket', 'desk', 'Created incident INC-4840. Category Applications'], ['tr', 'Update resolution notes', 'desk', 'Notes saved on INC-4840']];
      reply = 'I’ve logged this as INC-4840 and found the usual fix: restart the app, then sign out and back in. If it still fails, tell me and I’ll bring in the Service Desk.';
      break;
    case 'greet':
      raw = [['wc', 'Identify intent and goal', null, 'Greeting']];
      reply = 'Hi! I’m Employee Concierge. Tell me what you need, like a VPN problem, a new monitor or software access, and I’ll get the right worker on it.';
      outcome = 'Answered';
      break;
    case 'kc':
      raw = [['kc', 'Ingest learning signal', null, 'Resolved ticket INC-4102'], ['kc', 'Find related knowledge', 'knowledge', 'Existing article “VPN client troubleshooting”'], ['kc', 'Draft cited article', null, 'Proposed edit with 2 citations (INC-4102, INC-4177)'], ['kc', 'Route for review and publish', 'desk', 'Sent to the article owner for review']];
      reply = 'Draft ready for review: add the expired certificate fix to “VPN client troubleshooting”, citing INC-4102 and INC-4177. Nothing is published until an owner approves it.';
      outcome = 'Draft proposed'; status = 'Ongoing';
      break;
    default:
      raw = [['wc', 'Identify intent and goal', null, 'Not clear enough to route'], ['wc', 'Ask clarifying questions', null, 'Asked one question']];
      reply = 'Could you tell me a bit more? Is something not working, or is there something you need?';
      outcome = 'Waiting for the employee'; status = 'Waiting on requester';
  }

  let steps: Step[] = raw.map(([w, name, kindOfTool, detail]) => ({ worker: kind === 'about' || kind === 'greet' ? worker : w, name, tool: tool(kindOfTool), detail, status: 'ok' as StepStatus }));

  if (worker === 'wc') {
    // Concierge hands over when the Digit it would pick is not ready to work.
    const needed = [...new Set(steps.map((step) => step.worker))].filter((w) => w !== 'wc' && w !== 'kc');
    const missing = needed.find((w) => waitingJobs(state, w).length > 0 && workerStatus(state, w) !== 'live');
    // A worker the admin has switched off for this deploy is left out of the test too, so the preview shows what employees will get.
    const off = needed.find((w) => state.deferred[w]);
    if (missing || off) {
      const who = (missing ?? off)!;
      steps = steps.filter((step) => step.worker === 'wc');
      steps.push({ worker: 'wc', name: 'Decide when to hand off', tool: null, detail: missing ? `${workerById(who).name} isn’t set up yet. Handing over to the default queue` : `${workerById(who).name} is switched off for this deploy. Handing over to the default queue`, status: 'ok' });
      reply = 'I’m bringing in someone from the IT team to help with this.';
      outcome = 'Handed to a person'; status = 'Handed to human agent'; approval = null;
    }
  } else {
    steps = steps.filter((step) => step.worker === worker);
    if (!steps.length) {
      steps = [{ worker, name: 'Check the request', tool: null, detail: 'Not something this Digit handles', status: 'ok' }];
      reply = 'That isn’t something I handle. Employee Concierge would send it to the right Digit.';
      outcome = 'Not handled'; status = 'Resolved'; approval = null;
    }
  }

  // The dry run honours what is set up: a step whose app is not chosen cannot run, and a skill that is off goes to a person.
  const stop = steps.findIndex((step) => (step.tool && !step.tool.filled) || !skillOn(state, step));
  if (stop >= 0) {
    const step = steps[stop]!;
    const blocked = Boolean(step.tool && !step.tool.filled);
    steps = steps.slice(0, stop + 1).map((item, i) => (i === stop ? { ...item, status: blocked ? 'blocked' : 'off', detail: blocked ? `Can’t run yet. Choose a ${needById(item.tool!.need!).name} app on Tools` : 'Off, so a person does this step' } : item));
    reply = blocked
      ? `I can’t finish this yet because ${needById(step.tool!.need!).name} isn’t connected. I’ve handed it to the IT team with what I found.`
      : `I’ve passed this to the IT team because “${step.name}” is switched off.`;
    outcome = 'Handed to a person'; status = 'Handed to human agent'; approval = null;
  }

  const facts: [string, string][] = [...(REF[kind] && stop < 0 ? [['Reference', REF[kind]!] as [string, string]] : []), ['Outcome', outcome], ['Steps', String(steps.length)]];
  return { kind, steps, chain: chainOf(worker, steps, message, assumed, stop >= 0, status === 'Handed to human agent'), reply, outcome, status, approval, facts, sources: stop >= 0 ? [] : SOURCES[kind] ?? [] };
}

/** Does the skill behind a step stay switched on? Steps with no matching skill (routing, ticket notes) always run. */
function skillOn(state: StudioState, step: Step): boolean {
  const skill = workerById(step.worker).jobs.flatMap((job) => job.skills).find((item) => item.name === step.name);
  return skill ? skillIsOn(state, skill.id) : true;
}

export const mono = (worker: WorkerId) => ({ wc: 'WC', tr: 'TR', sh: 'SH', hh: 'HH', kc: 'KC', mc: 'MC', aa: 'AA', if: 'IF' })[worker];
export const workerName = (worker: WorkerId) => workers.find((item) => item.id === worker)!.name;

/** The tool's function name, as an admin would see it on the connector. */
const FN: Record<ToolKind, string> = { identity: 'get_user', hr: 'get_employee_profile', device: 'push_configuration_profile', knowledge: 'search_articles', itam: 'get_asset', desk: 'create_ticket' };
const WORKFLOW = /workflow|resolution path/i;
/** Figures about how sure the planner was are not shown: only what was found. */
const plain = (detail: string) => detail.replace(/,?\s*(confidence|score|best)\s*\d+%/gi, '').trim();

/**
 * The run, as the chain: Concierge is always first (a worker's preview goes through it too), then the worker it loops in, then each tool
 * it triggers, then the answer. Steps that are only the planner thinking (no tool) are not events, and neither are confidence figures.
 * A run a person takes over ends with the handoff.
 */
function chainOf(host: WorkerId, steps: Step[], message: string, assumed: Assumed, stopped: boolean, handedOver: boolean): ChainEvent[] {
  const out: ChainEvent[] = [{ kind: 'concierge', label: 'Triggered Employee Concierge', status: 'done', worker: 'wc' }];
  let at: WorkerId = 'wc';
  for (const step of steps) {
    if (step.worker !== 'wc' && step.worker !== at) {
      out.push({ kind: 'worker', label: `Looped in ${workerById(step.worker).name}`, status: 'done', worker: step.worker });
      at = step.worker;
    }
    if (!step.tool) continue;
    const workflow = step.tool.app === 'Freshservice' && WORKFLOW.test(step.name);
    const fn = workflow ? 'run_workflow' : /Update resolution notes/.test(step.name) ? 'update_ticket' : FN[step.tool.kind];
    const failed = step.status === 'blocked';
    out.push({
      kind: workflow ? 'workflow' : 'tool',
      label: failed ? `Could not trigger ${step.tool.app}` : workflow ? 'Triggered Freshservice workflows' : triggered(step.tool.app, fn),
      status: failed ? 'failed' : 'done',
      app: workflow ? 'Freshservice workflows' : step.tool.app,
      worker: step.worker,
      fn,
      note: failed ? plain(step.detail) : undefined,
      input: { requester: assumed.id, request: message.slice(0, 80) },
      output: failed ? { error: plain(step.detail) } : { [snake(step.name, 2)]: plain(step.detail) },
    });
  }
  if (stopped || handedOver) {
    out.push({ kind: 'handoff', label: 'Handed over to the IT team', status: 'done', note: 'A person takes it from here with what was found.' });
  } else {
    out.push({ kind: 'response', label: 'Generating a response', status: 'done' });
  }
  void host;
  return out;
}
