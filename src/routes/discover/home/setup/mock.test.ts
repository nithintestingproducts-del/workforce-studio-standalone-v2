import { describe, expect, it } from 'vitest';
import * as mock from './mock';
import {
  ALL_TICKETS_LAST_MONTH, COPY, CONFIG, CONFIG_MINUTES, DATA_LABELS, DEMO, FACTS, HERO, LABEL_TEXT, MORE, PROBLEM,
  PROVENANCE, RELAY, REPLAY_SUMMARY, REPLAY_TICKETS, TOASTS, WORKERS,
} from './mock';

describe('setup mock numbers add up', () => {
  it('replay results: 386 + 109 + 26 = 521, 74% solved', () => {
    const { solved, toTeam, needInfo, total, solvedPct } = REPLAY_SUMMARY;
    expect(solved + toTeam + needInfo).toBe(total);
    expect([solved, toTeam, needInfo, total]).toEqual([386, 109, 26, 521]);
    expect(Math.round((solved / total) * 100)).toBe(solvedPct);
    expect(solvedPct).toBe(74);
  });

  it('chapter 1 rows: 241 + 184 + 96 = 521, the same 521 the replay runs', () => {
    expect(PROBLEM.rows.map((row) => row.tickets)).toEqual([241, 184, 96]);
    expect(PROBLEM.rows.reduce((sum, row) => sum + row.tickets, 0)).toBe(PROBLEM.total);
    expect(PROBLEM.total).toBe(521);
    expect(PROBLEM.total).toBe(REPLAY_SUMMARY.total);
  });

  it('26% is 521 of all 2040 tickets, rounded (25.5)', () => {
    expect(ALL_TICKETS_LAST_MONTH).toBe(2040);
    expect(PROBLEM.allTickets).toBe(2040);
    expect(PROBLEM.total / PROBLEM.allTickets).toBeCloseTo(0.2554, 3);
    expect(PROBLEM.sharePct).toBe(26);
  });

  it('bars come from the counts: the biggest is 100%', () => {
    expect(PROBLEM.rows.map((row) => row.barPct)).toEqual([100, 76, 40]);
  });

  it('waits are data, written out, and the average rounds to the "about 2 hours" in the headline', () => {
    expect(PROBLEM.rows.map((row) => row.wait)).toEqual(['2 h 10 min', '1 h 40 min', '1 h 50 min']);
    expect(PROBLEM.rows.map((row) => row.waitMinutes)).toEqual([130, 100, 110]);
    const average = PROBLEM.rows.reduce((sum, row) => sum + row.tickets * row.waitMinutes, 0) / PROBLEM.total / 60;
    expect(average).toBeCloseTo(1.93, 2);
    expect(PROBLEM.waitHours).toBe(2);
  });

  it('the headline and lead are built from the data', () => {
    expect(PROBLEM.title).toBe('Every month, 521 VPN, password and MFA tickets reach your team. People wait about 2 hours for each.');
    expect(PROBLEM.lead).toBe('That is 26% of all your tickets, and they are the same few problems every time. This is where a digital worker helps most.');
    expect(COPY.chapter1.title).toBe(PROBLEM.title);
    expect(COPY.chapter1.lead).toBe(PROBLEM.lead);
  });

  it('the three problem rows and the "Who takes it" box, word for word', () => {
    expect(PROBLEM.rows.map((row) => [row.label, row.example])).toEqual([
      ['VPN won’t connect', '“My VPN keeps dropping”'],
      ['Password resets', '“I’m locked out of my account”'],
      ['MFA problems', '“My MFA codes don’t work”'],
    ]);
    expect(PROBLEM.whoTakes).toEqual({
      eyebrow: 'Who takes it',
      worker: 'tr',
      body: 'It covers all three problems. It checks who is asking, runs your known fix, and hands over to your team when it isn’t sure.',
      action: 'Start setup',
    });
    expect(WORKERS[PROBLEM.whoTakes.worker].tagline).toBe('Fixes what’s broken');
    expect(COPY.chapter1.cardEyebrow).toBe('What your team sees most · last 30 days');
  });

  it('set-up takes 11 minutes in total, over three steps, and every copy that says so is built from it', () => {
    expect(CONFIG).toHaveLength(3);
    expect(CONFIG.map((item) => item.minutes)).toEqual([2, 7, 2]);
    expect(CONFIG_MINUTES).toBe(11);
    expect(COPY.ask.body).toBe('Setting up Ticket Resolver takes about 11 minutes.');
    expect(COPY.chapter2.config.lead).toBe('Three things, about 11 minutes. Everything else is set by default.');
    expect(COPY.endCta.body).toBe('About 11 minutes. It starts on “Ask me first”, so nothing happens without your yes.');
  });

  it('the three config rows, word for word', () => {
    expect(CONFIG.map((item) => [item.workerName, item.title, item.body, item.tags])).toEqual([
      ['Employee Concierge', 'Where employees ask', 'Choose where it listens: Slack, Teams or your portal.', ['Slack', 'Teams', 'Portal']],
      ['Ticket Resolver', 'What it can use', 'Connect your knowledge base and Microsoft Entra ID. Keep it on “Ask me first”.', ['Knowledge base', 'Entra ID', 'Ask me first']],
      ['Handoff', 'Who takes over', 'Pick the team that gets requests Ticket Resolver can’t finish. They arrive with a summary.', ['Service desk team']],
    ]);
  });

  it('every worker id is used by a known worker and ids are unique', () => {
    expect(REPLAY_TICKETS.every((ticket) => ticket.worker in WORKERS)).toBe(true);
    expect(MORE.every((card) => card.workerKey in WORKERS)).toBe(true);
    expect(new Set(CONFIG.map((item) => item.id)).size).toBe(CONFIG.length);
  });

  it('three replay tickets: INC-48213 and INC-48155 resolve, INC-48390 hands over', () => {
    expect(REPLAY_TICKETS.map((ticket) => ticket.id)).toEqual(['INC-48213', 'INC-48155', 'INC-48390']);
    expect(REPLAY_TICKETS.map((ticket) => ticket.title)).toEqual([
      'VPN keeps dropping on hotel Wi-Fi', 'Locked out after a password change', 'Laptop won’t boot after an update',
    ]);
    expect(REPLAY_TICKETS.map((ticket) => ticket.result)).toEqual(['resolved', 'resolved', 'handover']);
    expect(REPLAY_TICKETS.every((t) => t.worker === 'tr')).toBe(true);
    expect(REPLAY_TICKETS.every((t) => t.teamSteps.length > 0 && t.workerSteps.length > 0 && t.used.length > 0)).toBe(true);
    const sam = REPLAY_TICKETS[1];
    expect([sam.who, sam.teamTime, sam.workerTime]).toEqual(['Sam, Support · Monday', '1 h 38 min', '2 min']);
  });

  it('three more workers: Software 424, Hardware 142, Knowledge 195, each with the same button', () => {
    expect(MORE.map((card) => [card.workerKey, card.name, card.headline, card.wait])).toEqual([
      ['sh', 'Software Handler', '424 requests a month for software access and installs', 'People wait about 1 day 4 hours for access.'],
      ['hh', 'Hardware Handler', '142 laptop and accessory requests a month', 'People wait about 3 days for a device.'],
      ['kc', 'Knowledge Curator', '195 fixes last quarter with no article behind them', 'The same problems get solved from scratch.'],
    ]);
    expect(MORE.map((card) => card.action)).toEqual(Array(3).fill('Add after Ticket Resolver'));
    expect(MORE[0].body).toBe('Checks policy and licences, asks the approver, and grants access, so an approved request is done in minutes.');
  });

  it('uses the reference colours (Concierge darkened to #c13a33 for AA contrast)', () => {
    expect(Object.values(WORKERS).map((w) => w.color)).toEqual(['#0f7b7b', '#6d4fc2', '#b45f06', '#2f7d3b', '#c13a33']);
  });

  it('labels the data by kind', () => {
    expect(DATA_LABELS).toEqual({ example: 'Example data', estimate: 'estimate', replay: 'Replay, nothing was sent' });
    expect(LABEL_TEXT.example).toBe('Example data · Acme Corp, Freshservice');
    expect(LABEL_TEXT.estimate).toBe('estimate');
    expect(LABEL_TEXT.replay).toBe('replay, nothing was sent');
    expect(PROVENANCE.summary).toBe('replay');
    expect(PROVENANCE.config).toBe('estimate');
    expect(PROVENANCE.problem).toBe('example');
  });

  it('toasts, word for word', () => {
    expect(TOASTS.configDone('Ticket Resolver')).toBe('Ticket Resolver is set up (demo).');
    expect(TOASTS.reviewTickets).toBe('Opens every replayed ticket with what the worker would have done (demo)');
    expect(TOASTS.addAfter).toBe('Available after Ticket Resolver is live (demo)');
  });
});

describe('copy', () => {
  it('replay copy, word for word', () => {
    const { replay } = COPY;
    expect(replay.title).toBe('Watch it handle your real tickets');
    expect(replay.lead).toBe('Pick one from last week. Left is what happened. Right is what Ticket Resolver would have done. Nothing is sent. It’s a replay.');
    expect(replay.trialTitle).toBe('Try it on the whole month');
    expect(replay.trialBody).toBe('Replay last month’s 521 tickets through Ticket Resolver and see how many it would have solved.');
    expect(replay.runLabel).toBe('Run the replay');
    expect(replay.runningLabel).toBe('Replaying 521 tickets…');
    expect(replay.reviewLabel).toBe('Review the tickets');
    expect(replay.resultSolved(REPLAY_SUMMARY.solvedPct)).toBe('would be solved on its own (74%)');
    expect(replay.resultToTeam).toBe('would go to your team, with a summary');
    expect(replay.resultNeedInfo).toBe('need more information, so it would ask the employee');
    expect(replay.trialNote).toBe('Replay on example tickets. Nothing was sent.');
    expect(replay.withWorker('Ticket Resolver')).toBe('With Ticket Resolver');
  });

  it('ask bar, chapters 2 and 3, and the closing bar, word for word', () => {
    expect(COPY.ask).toEqual({ title: 'Want this for your team?', body: 'Setting up Ticket Resolver takes about 11 minutes.', action: 'Set up Ticket Resolver' });
    const c2 = COPY.chapter2;
    expect([c2.number, c2.eyebrow, c2.title, c2.lead]).toEqual([
      2, 'Set up Ticket Resolver', 'Three things to set up.',
      'Ticket Resolver works with the Concierge and learns from every fix. Here is how the pieces fit, and what you set up.',
    ]);
    expect(c2.relay.title).toBe('How do the pieces work together?');
    expect(c2.relay.lead).toBe('You aren’t setting up one bot. It’s a small crew, and each member has one job.');
    expect(c2.relay.loop).toBe('Each fix makes the next one faster. That loop is what makes the crew better every week.');
    expect(c2.config.title).toBe('What do I set up?');
    expect(c2.config.setUpLabel).toBe('Set up');
    expect(c2.config.allSet).toEqual({ strong: 'All set.', body: 'Ticket Resolver starts on “Ask me first”, so nothing happens without your yes.' });
    expect(COPY.chapter3).toEqual({
      number: 3,
      eyebrow: 'Then add more',
      title: 'Once Ticket Resolver works, the rest of the crew uses the same set-up.',
      lead: 'Your apps and knowledge are already connected, so each new worker takes minutes to add.',
    });
    expect(COPY.endCta).toEqual({
      title: 'Ready to start with Ticket Resolver?',
      body: 'About 11 minutes. It starts on “Ask me first”, so nothing happens without your yes.',
      action: 'Start the set-up',
    });
  });

  it('the relay has four steps, word for word', () => {
    expect(RELAY.map((step) => [step.actor, step.n, step.title])).toEqual([
      ['conc', 1, 'The Concierge is already here'],
      ['you', 2, 'A request comes in'],
      ['tr', 3, 'It goes to Ticket Resolver'],
      ['kc', 4, 'Knowledge Curator learns from it'],
    ]);
    expect(RELAY[1].body).toBe('“My VPN keeps dropping.” The Concierge understands it and checks who is asking.');
  });

  it('hero, demo and facts, word for word', () => {
    expect(HERO).toEqual({
      pill: 'Welcome to your digital workforce',
      title: 'Digital workers are AI teammates that take your repeat IT requests, from ask to done.',
      lead: 'Each one owns one kind of work: fixing problems, getting people software, getting people devices, keeping articles current. They work through your connectors, follow your rules, and hand over to your team when they’re not sure.',
    });
    expect(DEMO.ask).toEqual({ label: 'An employee asks in Slack', text: '“My VPN keeps dropping.”' });
    expect(DEMO.worker.steps).toEqual(['Checks who’s asking', 'Finds your known fix', 'Runs it and confirms']);
    expect(DEMO.done).toEqual({ label: '3 minutes later', title: 'Resolved', alt: 'Not sure? It hands over to your team with a summary.' });
    expect(FACTS.map((fact) => fact.title)).toEqual(['They take the repeat work', 'You stay in charge', 'Your team gets the hard work']);
    expect(FACTS.map((fact) => fact.body)).toEqual([
      'Password resets, VPN, access and laptops. The same requests your team solves the same way every day.',
      'They start on “Ask me first”. You see every action, and you decide when they can act alone.',
      'Anything new or unclear goes to a person, already summarised, so nobody asks twice.',
    ]);
  });
});

describe('copy rules', () => {
  const strings = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(strings);
    if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
    return [];
  };
  const everything = strings([
    PROBLEM, COPY, REPLAY_TICKETS, CONFIG, MORE, RELAY, HERO, DEMO, FACTS, TOASTS.reviewTickets, TOASTS.addAfter,
    TOASTS.configDone('x'),
  ]);

  it('has no em-dashes in any copy', () => {
    expect(everything.filter((text) => text.includes('—'))).toEqual([]);
  });

  it('holds none of the old copy: the Figma ticket, pilot, FAQ, the 20-minute line, the focus and next-worker copy', () => {
    const stale = ['Figma', 'REQ-30977', 'Marco', 'pilot', 'Pilot', 'FAQ', '20 minutes', 'rollout', 'roll it out', 'go-live',
      'Start with one problem', 'Your path to go-live', 'See it handle your tickets', 'Already part of your first crew',
      'Shared by every worker', 'It needs only two apps', 'not enough information'];
    for (const word of stale) expect(everything.filter((text) => text.includes(word))).toEqual([]);
  });

  it('exports none of the removed data', () => {
    for (const name of ['FOCUS', 'NEXT_WORKERS', 'FAQ', 'ROLLOUT']) expect(name in mock).toBe(false);
  });
});
