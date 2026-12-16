import { beforeEach, describe, expect, it } from 'vitest';
import { initialState, reduceStudio, type StudioState } from '../../../lib/studio';
import { DEFAULT_ASSUMED, kindOf, planRun } from './plan';

const withTools = (): StudioState => reduceStudio(initialState(), { type: 'choose', need: 'dev', app: 'Intune' });
const run = (state: StudioState, worker: Parameters<typeof planRun>[1], text: string, assumed = DEFAULT_ASSUMED) => planRun(state, worker, text, assumed);

describe('what a message is about', () => {
  it('reads the same intents as the prototype', () => {
    expect(kindOf('My VPN won’t connect')).toBe('vpn');
    expect(kindOf('I forgot my password')).toBe('pwd');
    expect(kindOf('My MFA codes aren’t working')).toBe('mfa');
    expect(kindOf('I need a second monitor')).toBe('hw');
    expect(kindOf('Install Adobe Acrobat')).toBe('sw2');
    expect(kindOf('I need access to Salesforce')).toBe('sw');
    expect(kindOf('What’s the status of my monitor request?')).toBe('status');
    expect(kindOf('hello')).toBe('greet');
    expect(kindOf('blue sky')).toBe('clar');
  });
});

describe('a dry run for each worker', () => {
  it('Ticket Resolver fixes a VPN problem with the device app that was chosen', () => {
    const plan = run(withTools(), 'tr', 'My VPN won’t connect');
    expect(plan.steps.every((step) => step.worker === 'tr' && step.status === 'ok')).toBe(true);
    expect(plan.steps.map((step) => step.name)).toContain('Fix device state');
    expect(plan.steps.find((step) => step.name === 'Fix device state')?.detail).toContain('Intune');
    expect(plan.status).toBe('Resolved');
    expect(plan.sources[0]?.title).toBe('VPN client troubleshooting');
  });

  it('Hardware Handler asks who approves before it finishes', () => {
    const plan = run(withTools(), 'hh', 'I need a second monitor');
    expect(plan.approval?.question).toBe('Who should approve this request?');
    expect(plan.approval?.options[0]?.recommended).toBe(true);
    expect(plan.steps.some((step) => step.name === 'Verify requester')).toBe(false);
  });

  it('Software Handler installs through the device app, and sends an admin-rights request to a person', () => {
    expect(run(withTools(), 'sh', 'Install Adobe Acrobat').outcome).toBe('Fulfilled');
    expect(run(withTools(), 'sh', 'I need admin rights on my laptop').status).toBe('Handed to human agent');
  });

  it('a contractor cannot order a laptop', () => {
    const plan = run(withTools(), 'hh', 'I need a new laptop', { ...DEFAULT_ASSUMED, type: 'Contractor' });
    expect(plan.status).toBe('Handed to human agent');
    expect(plan.reply).toContain('contractor');
  });

  it('Knowledge Curator drafts and waits for an owner', () => {
    const plan = run(withTools(), 'kc', 'Draft an article from the resolved VPN tickets');
    expect(plan.outcome).toBe('Draft proposed');
    expect(plan.reply).toContain('Nothing is published');
  });

  it('a worker says so when the message is not its job', () => {
    expect(run(withTools(), 'tr', 'I need a second monitor').reply).toContain('Employee Concierge');
  });
});

describe('the run follows what is set up', () => {
  it('stops at the first step whose app is not chosen, and says which', () => {
    const plan = run(initialState(), 'sh', 'Install Adobe Acrobat');
    const blocked = plan.steps[plan.steps.length - 1]!;
    expect(blocked.status).toBe('blocked');
    expect(blocked.detail).toContain('Device management');
    expect(plan.reply).toContain('Device management isn’t connected');
    expect(plan.approval).toBeNull();
  });

  it('a skill switched off goes to a person', () => {
    const plan = run(reduceStudio(withTools(), { type: 'skill', skillId: 'tr3', on: false }), 'tr', 'My VPN won’t connect');
    expect(plan.steps.some((step) => step.status === 'off')).toBe(true);
    expect(plan.status).toBe('Handed to human agent');
  });

  it('Concierge routes to the Digit even with no app chosen, because no job waits on a people directory any more', () => {
    const plan = run(initialState(), 'wc', 'I need a second monitor');
    expect(plan.reply).not.toContain('bringing in someone from the IT team');
    expect(plan.steps.some((step) => step.worker === 'hh')).toBe(true);
  });

  it('Concierge routes to the Digit once its tools are chosen', () => {
    const plan = run(withTools(), 'wc', 'I need a second monitor');
    expect(new Set(plan.steps.map((step) => step.worker))).toEqual(new Set(['wc', 'hh']));
  });
});

describe('questions about the workers and everyday problems get a real answer', () => {
  let state = initialState();
  const ask = (worker: Parameters<typeof planRun>[1], text: string) => planRun(state, worker, text, DEFAULT_ASSUMED);
  beforeEach(() => { state = initialState(); });

  it('what each worker does, from its own content', () => {
    for (const [text, name, phrase] of [
      ['What can Ticket Resolver do?', 'Ticket Resolver', 'Incident Deflection'],
      ['What does the Software Handler do?', 'Software Handler', 'Request Validation'],
      ['Tell me about the Hardware Handler', 'Hardware Handler', 'Fulfillment Planning'],
      ['What is Knowledge Curator?', 'Knowledge Curator', 'Nothing is published until a person approves it'],
      ['What can Concierge do for me?', 'Employee Concierge', 'Intent Understanding'],
    ] as const) {
      const plan = ask('wc', text);
      expect(plan.kind).toBe('about');
      expect(plan.reply).toContain(name);
      expect(plan.reply).toContain(phrase);
      expect(plan.status).toBe('Resolved');
    }
  });

  it('how the workers fit together, and where handover goes', () => {
    const plan = ask('wc', 'How do the digital workers work together?');
    expect(plan.reply).toContain('Employee Concierge is the front door');
    expect(plan.reply).toContain('Service Desk');
    state = reduceStudio(state, { type: 'handoverAll', group: 'App Support' });
    expect(ask('wc', 'What can you do?').reply).toContain('App Support');
  });

  it('printers and mail go to Ticket Resolver, hellos get a greeting', () => {
    const printer = ask('wc', 'My printer is not working');
    expect(printer.kind).toBe('app');
    expect(printer.steps.some((step) => step.worker === 'tr')).toBe(true);
    expect(ask('wc', 'hello').reply).toContain('Employee Concierge');
  });

  it('a worker answers a question about itself in its own pane', () => {
    const plan = ask('tr', 'What can Ticket Resolver do?');
    expect(plan.steps.every((step) => step.worker === 'tr')).toBe(true);
    expect(plan.reply).toContain('Ticket Resolver');
  });
});

describe('the preview follows what is switched on for this deploy', () => {
  it('Concierge hands over to the team when the worker a request needs is switched off', () => {
    const on = run(withTools(), 'wc', 'My VPN won’t connect');
    expect(on.steps.some((step) => step.worker === 'tr')).toBe(true);
    const off = run(reduceStudio(withTools(), { type: 'defer', worker: 'tr', on: true }), 'wc', 'My VPN won’t connect');
    expect(off.steps.some((step) => step.worker === 'tr')).toBe(false);
    expect(off.outcome).toBe('Handed to a person');
    expect(off.steps[off.steps.length - 1]?.detail).toContain('Ticket Resolver is switched off for this deploy');
  });
});

describe('the chain a run shows, the same events as a log', () => {
  const labels = (plan: ReturnType<typeof planRun>) => plan.chain.map((event) => event.label);

  it('always starts with Concierge, even in a single worker\'s preview, then loops the worker in', () => {
    for (const worker of ['wc', 'tr'] as const) {
      const out = labels(run(withTools(), worker, 'My VPN won’t connect'));
      expect(out[0]).toBe('Triggered Employee Concierge');
      expect(out[1]).toBe('Looped in Ticket Resolver');
    }
  });

  it('names each tool it triggers, ends with the answer, and keeps the planner and confidence out', () => {
    const plan = run(withTools(), 'wc', 'My VPN won’t connect');
    const out = labels(plan);
    expect(out).toContain('Triggered Freshservice knowledge base');
    expect(out[out.length - 1]).toBe('Generating a response');
    for (const gone of ['Identify intent', 'Find the right Digit', 'confidence', 'Find similar tickets', 'Classify and prioritize']) expect(out.join(' | '), gone).not.toContain(gone);
    expect(JSON.stringify(plan.chain)).not.toMatch(/confidence/i);
  });

  it('gives a tool its function name and the input and output behind it', () => {
    const tool = run(withTools(), 'tr', 'My VPN won’t connect').chain.find((event) => event.kind === 'tool' && event.fn === 'search_articles')!;
    expect(tool.input).toBeTruthy();
    expect(tool.output).toBeTruthy();
  });

  it('ends a handoff with the handoff, and a run that cannot run a tool with a failed event', () => {
    const plan = run(initialState(), 'tr', 'My VPN won’t connect');
    expect(plan.chain.some((event) => event.status === 'failed')).toBe(true);
    expect(plan.chain[plan.chain.length - 1]!.kind).toBe('handoff');
  });
});
