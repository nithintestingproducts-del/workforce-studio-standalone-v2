import { crewFlow } from '../../../../components/flow-scene';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  LAUNCH_GROUPS, LAUNCH_PEOPLE, LAUNCH_WHERE, parseEmails, personIdForEmail, resolvePerson, LAUNCH_SCENARIOS, LAUNCH_WORKERS, canDeploy, channelComplete, countLabel, deployingWorkers,
  dispatchStudio, estimateFor, getStudioState, launchHand, liveChoices, useCaseList, workerById, workerLive, workerStatus,
} from '../../../../lib/studio';
import { StudioSetupOverview } from '../StudioSetupOverview';
import { setOverviewStyle } from './overviewStyle';

const render = (url = '/') => renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><StudioSetupOverview /></MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
beforeEach(() => dispatchStudio({ type: 'reset' }));

// These check the goal-based Overview, so the demo setting is put to Goal-based for them and back to Simplest after.
describe('Overview: the goal, how the workers work together, and help', () => {
  beforeAll(() => setOverviewStyle('goals'));
  afterAll(() => setOverviewStyle('simple'));

  it('opens on what would you like to automate, with a row per use case', () => {
    const out = text(render());
    for (const phrase of ['Welcome, Nithin', 'What would you like to automate?', 'Choose one to start. Each comes with the digital workers it needs, already set up for Acme Corp.']) expect(out).toContain(phrase);
    for (const uc of useCaseList()) {
      expect(out).toContain(uc.title);
      expect(out).toContain(uc.outcome);
      expect(out).toContain(countLabel(uc.workers.length));
      expect(out).toContain(estimateFor(uc.workers.length));
    }
    // In order, with the all-in-one row last.
    const order = useCaseList().map((uc) => out.indexOf(uc.title));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(out.indexOf('Automate all of it')).toBeGreaterThan(order[order.length - 1]!);
    expect(out).toContain('Or do it all at once');
    expect(out).toContain('Most common');
    for (const gone of ['Help my team work faster', 'Four digital workers, ready to go']) expect(out).not.toContain(gone);
  });

  it('names the exact workers each choice comes with, in reading order', () => {
    const out = text(render());
    expect(out).toContain('3 digital workers · Employee Concierge, Ticket Resolver, Knowledge Curator');
    expect(out).toContain('2 digital workers · Employee Concierge, Software Handler');
    expect(out).toContain('2 digital workers · Employee Concierge, Hardware Handler');
    expect(out).toContain('1 digital worker · Knowledge Curator');
    expect(out).toContain('5 digital workers · Employee Concierge, Ticket Resolver, Software Handler, Hardware Handler, Knowledge Curator');
  });

  it('gives each row a button named for its choice, and the all-in-one row the only primary', () => {
    const html = render();
    for (const uc of useCaseList()) expect(html).toContain(`aria-label="Set up: ${uc.title}"`);
    expect(html).toContain('aria-label="Set up everything"');
    // Inside the choices, only "Set up everything" is primary; every row button is secondary.
    const picker = html.slice(html.indexOf('class="gp"'), html.indexOf('id="how"'));
    expect(picker.match(/data-variant="primary"/g)).toHaveLength(1);
    expect(picker).toMatch(/<button[^>]*data-variant="primary"[^>]*aria-label="Set up everything"/);
  });

  it('does not say the Studio is ready: it still needs setting up', () => {
    expect(text(render())).not.toContain('Ready for');
  });

  it('puts the example tabs in a row under the heading, at every width', () => {
    const css = readFileSync(new URL('./launch.css', import.meta.url), 'utf8');
    expect(css).toContain('.lc-map-head { display: flex; flex-direction: column;');
  });

  it('shows the map with an example picker and the legend under the choices', () => {
    const out = text(render());
    for (const phrase of ['How digital workers work together', 'Every request goes out and comes back.', 'Your knowledge', 'Request', 'Answer', 'Handover']) expect(out).toContain(phrase);
    for (const item of LAUNCH_SCENARIOS) expect(out).toContain(item.label);
    expect(out.indexOf('What would you like to automate?')).toBeLessThan(out.indexOf('How digital workers work together'));
  });

  it('marks a deployed choice Live, with Manage instead of Set up', () => {
    dispatchStudio({ type: 'useCases', ids: ['software'] });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    dispatchStudio({ type: 'deploy' });
    const html = render();
    expect(getStudioState().liveUseCases).toEqual(['software']);
    expect(html).toContain('aria-label="Manage: Handle software requests"');
    expect(text(html)).toContain('Live now');
    // The choices that are not live still say Set up.
    expect(html).toContain('aria-label="Set up: Fix VPN, password and access issues"');
  });

  it('draws the crew flow: the channels, the crew and the legend, never email', () => {
    const html = render();
    const out = text(html);
    for (const request of crewFlow.requests) expect(out).toContain(request.tab);
    for (const channel of crewFlow.channels) expect(out).toContain(channel.label);
    for (const phrase of ['Request', 'Answer', 'Handover']) expect(out).toContain(phrase);
    expect(html).toContain('aria-hidden="true"');
    expect(out).not.toMatch(/\bEmail\b/);
    expect(html).not.toContain('NaN');
  });

  it('ends with Need a hand?', () => {
    const out = text(render());
    for (const phrase of ['Need a hand?', 'Chat with support', 'Book a setup call', 'Learn how digital workers work', 'What is a digital worker?']) expect(out).toContain(phrase);
    // The assistant is hidden for now, so there is no Ask AI card.
    expect(out).not.toContain('Ask AI');
    expect(out).not.toContain('Ask a question');
  });

  it('tells a screen reader where handover and the channels stand', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    expect(text(render())).toContain('Handover is set to Service Desk. Employees ask in the portal.');
  });
});

describe('Review, test, deploy', () => {
  it('lists the four steps, with the three things we need first', () => {
    const out = text(render('/?view=setup'));
    for (const phrase of ['Review, test, deploy', '4 digital workers, already set up with everything Freshservice ships.', 'What we need from you', '1 of 3 needs you', 'Three things. Only the first one is required.', 'Where should we hand over if something goes wrong?', 'Applies to all 4 workers.', 'Choose a group', 'Suggested: Service Desk', 'Want the workers to do more on their own?', 'Connect apps', 'When is your team around?', 'Review your worker setup', 'Ready once you finish step 1', 'Knowledge', 'Connectors', 'Add knowledge', 'Add connectors', 'Test it', 'Choose a handover first', 'Deploy', 'Workers going live now', 'What happens when someone asks', 'You stay in control', 'Need some help?']) expect(out).toContain(phrase);
    expect(out).toContain('Overview');
  });

  it('Test it is locked, and Go live is off, until a handover is set', () => {
    const html = render('/?view=setup');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*id="lc-test-btn"/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*id="lc-golive-btn"/);
    expect(text(html)).toContain('Choose a handover first');
  });

  it('after handover, the review needs a Looks good before Test it opens', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Desktop Support' });
    const html = render('/?view=setup');
    expect(html).toMatch(/<button[^>]*data-variant="primary"[^>]*id="lc-review-btn"/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*id="lc-test-btn"/);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*id="lc-golive-btn"/);
    for (const phrase of ['Needs your review', 'Review your worker setup first']) expect(text(html)).toContain(phrase);
  });

  it('once reviewed: Test it is a primary design-system button, and Deploy is ready', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Desktop Support' });
    dispatchStudio({ type: 'reviewed', on: true });
    const html = render('/?view=setup');
    expect(text(html)).toContain('Handover group Desktop Support');
    expect(text(html)).toContain('Change');
    expect(text(html)).toContain('Based on what you told us');
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*id="lc-test-btn"/);
    expect(html).toMatch(/<button[^>]*data-variant="primary"[^>]*id="lc-test-btn"/);
    expect(html).toMatch(/<button[^>]*data-variant="primary"[^>]*id="lc-golive-btn"/);
    expect(text(html)).toContain('Not tested yet. We recommend a quick test first.');
  });

  it('after a good test: Passed, Test again becomes secondary, and Go live stays primary', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Desktop Support' });
    dispatchStudio({ type: 'reviewed', on: true });
    dispatchStudio({ type: 'tested', on: true });
    const html = render('/?view=setup');
    expect(text(html)).toContain('Passed');
    expect(text(html)).toContain('Test again');
    expect(text(html)).toContain('Tested. You can pause any time.');
    expect(html).toMatch(/<button[^>]*data-variant="secondary"[^>]*id="lc-test-btn"/);
    expect(html).toMatch(/<button[^>]*data-variant="primary"[^>]*id="lc-golive-btn"/);
  });

  it('shows the channel chosen, and the four workers as Ready once handover is set', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Someone asks in the employee portal');
    expect(out).toContain('Employee portal · Everyone can ask');
    for (const id of LAUNCH_WORKERS) expect(out).toContain(workerById(id).name);
    expect(out.match(/Ready/g)!.length).toBeGreaterThanOrEqual(4);
  });
});

describe('the flow in the Studio', () => {
  it('Deploy needs a handover and a channel, and a test is recommended, never required', () => {
    dispatchStudio({ type: 'preconfigure' });
    expect(canDeploy(getStudioState())).toBe(false);
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    expect(canDeploy(getStudioState())).toBe(true);
    // Without a channel there is nowhere to reach them.
    dispatchStudio({ type: 'channel', channel: 'portal', on: false });
    expect(canDeploy(getStudioState())).toBe(false);
    dispatchStudio({ type: 'channel', channel: 'portal', on: true });
    expect(getStudioState().tested).toBe(false);
    dispatchStudio({ type: 'deploy' });
    expect(getStudioState().deployed).toBe(true);
  });

  it('knows the handover group once chosen, and not before', () => {
    expect(launchHand(getStudioState())).toBeNull();
    dispatchStudio({ type: 'handoverAll', group: 'Access and Identity' });
    expect(launchHand(getStudioState())).toBe('Access and Identity');
  });

  it('a good test is remembered, and cleared with the rest on reset', () => {
    dispatchStudio({ type: 'tested', on: true });
    expect(getStudioState().tested).toBe(true);
    dispatchStudio({ type: 'reset' });
    expect(getStudioState().tested).toBe(false);
  });

  it('You’re live names where employees ask and who gets what the workers can’t finish', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Desktop Support' });
    const out = text(render('/?view=live'));
    for (const phrase of ['You’re live', 'Employees can ask in the portal now.', 'Desktop Support', 'Try it in Slack', 'Ask in #it-help.', 'Watch live activity', 'Every conversation, step by step.', 'Add Teams or the portal', 'Same workers, more places.', 'Back to overview']) expect(out).toContain(phrase);
    expect(out).not.toContain('Pause');
  });

  it('has no em dashes in anything it says', () => {
    for (const url of ['/', '/?view=setup', '/?view=live']) expect(render(url)).not.toMatch(/—/);
  });
});

describe('design-system buttons and a clear handover choice', () => {
  it('every action button in the flow is a Dew button', () => {
    for (const url of ['/', '/?view=setup', '/?view=live']) {
      const html = render(url);
      expect(html).not.toMatch(/class="lc-btn /);
      expect(html).toContain('data-dew="true"');
    }
    expect(render('/')).toMatch(/<button[^>]*data-variant="primary"[^>]*>[\s\S]*?Connect Zendesk/);
  });

  it('asks for the handover with one selection card that opens the full list on the side', () => {
    const html = render('/?view=setup');
    expect(html).toMatch(/<button[^>]*id="lc-hand-card"[^>]*aria-haspopup="dialog"/);
    expect(text(html)).toContain(`${LAUNCH_GROUPS.length} groups in Freshservice`);
    // The list itself lives in the side picker, not inline.
    expect(text(html)).not.toContain('Desktop Support');
    expect(LAUNCH_GROUPS.length).toBeGreaterThanOrEqual(20);
  });

  it('shows the saved group on the card, with Change', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Desktop Support' });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Handover group Desktop Support');
    expect(out).toContain('6 people. Devices and hardware.');
    expect(out).not.toContain('Choose a group');
  });
});

describe('Step order, and the links to Knowledge and Tools', () => {
  it('lists What we need from you before Review your worker setup, then Test it, then Deploy', () => {
    const out = text(render('/?view=setup'));
    expect(out.indexOf('What we need from you')).toBeLessThan(out.indexOf('Review your worker setup'));
    expect(out.indexOf('Review your worker setup')).toBeLessThan(out.indexOf('Test it'));
    expect(out.indexOf('Test it')).toBeLessThan(out.lastIndexOf('Deploy'));
  });

  it('numbers the steps 1 to 4 in that order', () => {
    const html = render('/?view=setup');
    const dots = [...html.matchAll(/<span class="lc-dotn[^"]*">(\d)<span class="lc-sr">([^<]*)/g)].map((m) => [m[1], m[2]!.replace(/, (done|current step)$/, '')]);
    expect(dots).toEqual([['1', 'What we need from you'], ['2', 'Review your worker setup'], ['3', 'Test it'], ['4', 'Deploy']]);
  });

  it('links Knowledge and Tools to their pages as Add knowledge and Add connectors, and says Connectors, not Apps', () => {
    const html = render('/?view=setup');
    expect(html).toMatch(/href="\/discover\/knowledge"[^>]*>Add knowledge</);
    expect(html).toMatch(/href="\/discover\/tools"[^>]*>Add connectors</);
    expect(text(html)).toContain('Connectors');
    expect(text(html)).not.toContain('Apps,');
  });
});

describe('Step 1: the three things we need', () => {
  it('asks for handover first, then optional apps, then anything else', () => {
    const html = render('/?view=setup');
    const items = [...html.matchAll(/<li class="lc-need-list[^"]*"|<li class="is-(now|done|optional)"[^>]*>[\s\S]{0,400}?<h3[^>]*>([^<]+)/g)].map((m) => m[2]).filter(Boolean);
    const out = text(html);
    expect(out.indexOf('Where should we hand over')).toBeLessThan(out.indexOf('Want the workers to do more on their own?'));
    expect(out.indexOf('Want the workers to do more on their own?')).toBeLessThan(out.indexOf('When is your team around?'));
    expect(items.length).toBeGreaterThan(0);
    expect(out).toContain('Only the first one is required');
  });

  it('marks the apps and hours rows optional, and keeps the apps question to one line', () => {
    const html = render('/?view=setup');
    const out = text(html);
    expect(out.match(/Optional/g)!.length).toBeGreaterThanOrEqual(2);
    expect(out).toContain('Connect an app and the steps that need it run on their own, instead of going to your handover group.');
    // One card, not a row per app: the apps and what they unlock live in the side picker.
    expect(html).toMatch(/<button[^>]*id="lc-apps-card"[^>]*aria-haspopup="dialog"/);
    expect(out).toContain('4 apps available');
    expect(out).toContain('Entra ID and Intune unlock the most steps.');
    expect(out).not.toContain('Unlock accounts, reset MFA');
    expect(out).toContain('Add more in Connectors');
  });

  it('asks for support hours with a dropdown, and custom hours open their own fields', () => {
    let html = render('/?view=setup');
    expect(html).toMatch(/<select[^>]*aria-labelledby="lc-hours-h"/);
    for (const label of ['Always on (24/7)', 'Working hours, Mon to Fri, 9:00 to 18:00', 'Custom hours']) expect(html).toContain(label);
    expect(html).not.toContain('type="time"');
    dispatchStudio({ type: 'supportHours', patch: { mode: 'custom' } });
    html = render('/?view=setup');
    expect(html.match(/type="time"/g)).toHaveLength(2);
  });

  it('gives every app mark in the list the same squircle tile, not a stretched one', () => {
    const css = readFileSync(new URL('./launch.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/\.lc-connect li > span \{ flex: 1/);
    expect(css).toMatch(/\.lc-connect \.jb-mark[^{]*\{[^}]*width: 40px; height: 40px;[^}]*corner-shape: squircle/);
  });

  it('names the apps you connected on the card, and counts them in the review step', () => {
    dispatchStudio({ type: 'connectSet', apps: ['entra', 'intune'] });
    const out = text(render('/?view=setup'));
    expect(out).toContain('2 of 4 connected');
    expect(out).toContain('Entra ID and Intune');
    expect(out).toContain('plus 2 you connected');
  });
});

describe('Live means this worker was deployed', () => {
  const setUp = (ids: Parameters<typeof dispatchStudio>[0] extends infer A ? A extends { type: 'useCases'; ids: infer I } ? I : never : never) => {
    dispatchStudio({ type: 'useCases', ids });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
  };

  it('deploying one choice makes only its workers live, not a worker that was set up and left', () => {
    // Set up the access team (Concierge, Ticket Resolver, Knowledge Curator) and do not deploy it.
    setUp(['access']);
    expect(getStudioState().ready.tr).toBe(true);
    // Then set up and deploy software requests (Concierge, Software Handler).
    setUp(['software']);
    dispatchStudio({ type: 'deploy' });
    const st = getStudioState();
    expect(st.liveWorkers.sort()).toEqual(['sh', 'wc']);
    expect(workerStatus(st, 'sh')).toBe('live');
    expect(workerStatus(st, 'wc')).toBe('live');
    // Ticket Resolver is ready, but it was never deployed, so it is not live.
    expect(workerStatus(st, 'tr')).toBe('ready');
    expect(workerLive(st, 'tr')).toBe(false);
    expect(workerStatus(st, 'hh')).not.toBe('live');
  });

  it('a choice reads Live only when every worker it needs went live', () => {
    setUp(['software']);
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    dispatchStudio({ type: 'deploy' });
    // Concierge is live, but Software Handler was held back, so "Handle software requests" is not live yet.
    expect(liveChoices(getStudioState())).toEqual([]);
    expect(render()).not.toContain('aria-label="Manage: Handle software requests"');
    dispatchStudio({ type: 'defer', worker: 'sh', on: false });
    dispatchStudio({ type: 'deploy' });
    expect(liveChoices(getStudioState())).toEqual(['software']);
  });

  it('a worker held back stays off, and the setup page does not call it Live', () => {
    setUp(['software']);
    dispatchStudio({ type: 'reviewed', on: true });
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    dispatchStudio({ type: 'deploy' });
    expect(getStudioState().liveWorkers).toEqual(['wc']);
    const out = text(render('/?view=setup'));
    // Only Concierge went live; Software Handler is still just ready.
    expect(out.match(/Live/g)?.length ?? 0).toBeLessThan(3);
    expect(workerStatus(getStudioState(), 'sh')).toBe('ready');
  });

  it('un-readying a live worker takes it off the live list', () => {
    setUp(['software']);
    dispatchStudio({ type: 'deploy' });
    dispatchStudio({ type: 'unmarkReady', worker: 'sh' });
    expect(getStudioState().liveWorkers).toEqual(['wc']);
    expect(getStudioState().deployed).toBe(true);
    dispatchStudio({ type: 'unmarkReady', worker: 'wc' });
    expect(getStudioState().deployed).toBe(false);
  });

  it('nothing is live before the first deploy, however much is set up', () => {
    setUp(['access', 'software', 'device', 'kb']);
    const st = getStudioState();
    expect(st.liveWorkers).toEqual([]);
    expect(['wc', 'tr', 'sh', 'hh', 'kc'].some((w) => workerStatus(st, w as 'wc') === 'live')).toBe(false);
    expect(text(render('/')).includes('Live')).toBe(false);
  });
});

describe('Setup follows the choice made on the Overview', () => {
  it('sets up only the workers that choice needs, and says so in the header', () => {
    dispatchStudio({ type: 'useCases', ids: ['device'] });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Get people the devices they need');
    expect(out).toContain('2 digital workers, already set up');
    expect(out).toContain('Hardware Handler');
    expect(out).toContain('Applies to all 2 workers.');
    for (const gone of ['Ticket Resolver', 'Software Handler', 'Knowledge Curator']) expect(out).not.toContain(gone);
  });

  it('joins the names when more than one choice is set up, and says Automate all of it for every choice', () => {
    dispatchStudio({ type: 'useCases', ids: ['software', 'device'] });
    expect(text(render('/?view=setup'))).toContain('Software requests, Devices');
    dispatchStudio({ type: 'useCases', ids: ['access', 'software', 'device', 'kb'] });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Automate all of it');
    expect(out).toContain('5 digital workers, already set up');
  });

  it('asks a Knowledge Curator choice for nothing: no handover, no channel, just who approves', () => {
    dispatchStudio({ type: 'useCases', ids: ['kb'] });
    const html = render('/?view=setup');
    const out = text(html);
    expect(out).toContain('Keep your knowledge base accurate');
    expect(out).toContain('Nothing is required here.');
    expect(out).toContain('Who approves knowledge drafts?');
    expect(out).toContain('Knowledge managers');
    for (const gone of ['Where should we hand over', 'When is your team around?', 'Choose where employees reach Concierge']) expect(out).not.toContain(gone);
    expect(out).toContain('Knowledge Curator works inside Freshservice, so there is nowhere for employees to reach it.');
    expect(out).toContain('Nothing publishes until Knowledge managers approve the draft.');
    // Nothing is needed from the person, so the review can be confirmed and the test run straight away.
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*id="lc-review-btn"/);
    dispatchStudio({ type: 'reviewed', on: true });
    expect(render('/?view=setup')).not.toMatch(/<button[^>]*disabled=""[^>]*id="lc-test-btn"/);
    expect(canDeploy(getStudioState())).toBe(true);
  });

  it('You’re live for a Knowledge Curator choice says it is watching the knowledge base, not that employees can ask', () => {
    dispatchStudio({ type: 'useCases', ids: ['kb'] });
    dispatchStudio({ type: 'reviewed', on: true });
    dispatchStudio({ type: 'deploy' });
    const out = text(render('/?view=live'));
    expect(out).toContain('1 digital worker is watching your knowledge base now. Nothing publishes until Knowledge managers approve it.');
    expect(out).toContain('Knowledge Curator');
    for (const gone of ['Employees can ask', 'Try it in Slack', 'Concierge']) expect(out).not.toContain(gone);
    expect(out).toContain('Automate something else');
  });

  it('keeps the handover question for a choice that talks to employees', () => {
    dispatchStudio({ type: 'useCases', ids: ['access'] });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Where should we hand over if something goes wrong?');
    expect(out).toContain('Applies to all 2 workers.');
    expect(out).toContain('Who approves knowledge drafts?');
    expect(canDeploy(getStudioState())).toBe(false);
  });
});

describe('Step 2 is honest about when it is ready', () => {
  it('waits on step 1, then says what we set up from your answers', () => {
    let out = text(render('/?view=setup'));
    expect(out.match(/Waiting on step 1/g)!.length).toBeGreaterThanOrEqual(4);
    expect(out).not.toContain('Based on what you told us');
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    out = text(render('/?view=setup'));
    expect(out).not.toContain('Waiting on step 1');
    for (const phrase of ['Based on what you told us', 'Hands over to Service Desk', 'Support hours Always on (24/7)', 'Looks good']) expect(out).toContain(phrase);
    // Apps are already in step 1, so the review does not repeat them.
    expect(out).not.toContain('Apps you connected');
  });

  it('stacks Knowledge and Tools one under the other', () => {
    const css = readFileSync(new URL('./launch.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.lc-conn \{ grid-template-columns: 1fr;/);
  });
});

describe('Step 2 shows only what Freshservice ships', () => {
  it('sums up knowledge and tools in one line each, with nothing third-party until you connect it', () => {
    const out = text(render('/?view=setup'));
    expect(out).toContain('Freshservice knowledge base, synced today');
    expect(out).toContain('5 included with Freshservice');
    // The five names are behind the line, not listed in the card.
    expect(out).not.toContain('Freshservice ITAM');
    const review = out.slice(out.indexOf('Review your worker setup'), out.indexOf('Test it'));
    for (const name of ['SharePoint', 'Google Drive', 'Confluence']) expect(review).not.toContain(name);
  });
});

describe('Step 4: Deploy, with the channel setup', () => {
  it('offers the three channels with the portal first and on, and no tag', () => {
    const out = text(render('/?view=setup'));
    const deploy = out.slice(out.indexOf('Choose where employees reach Concierge'));
    for (const phrase of ['Slack', 'Teams', 'Portal', 'Employee portal · Everyone can ask']) expect(deploy).toContain(phrase);
    expect(deploy).not.toContain('Recommended');
    expect(deploy.indexOf('Portal')).toBeLessThan(deploy.indexOf('Slack'));
    expect(getStudioState().channels.portal).toBe(true);
    expect(getStudioState().channels.slack).toBe(false);
  });

  it('is an accordion: one header per channel opens its settings, with no Edit or Remove in the header', () => {
    const html = render('/?view=setup');
    // Teams is not connected yet, so it has a Connect button and no accordion. Slack and the portal are open already.
    for (const id of ['slack', 'portal']) expect(html).toMatch(new RegExp(`<button[^>]*id="lc-chb-${id}"[^>]*aria-expanded="false"`));
    expect(html).not.toContain('id="lc-chb-teams"');
    expect(text(html)).toContain('Connect Microsoft Teams to deploy there');
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>[^<]*<span[^>]*>Connect<\/span>/);
    // Once it is connected through the marketplace, it opens like the others.
    dispatchStudio({ type: 'chat', app: 'Microsoft Teams', on: true });
    expect(render('/?view=setup')).toMatch(/<button[^>]*id="lc-chb-teams"[^>]*aria-expanded="false"/);
    dispatchStudio({ type: 'chat', app: 'Microsoft Teams', on: false });
    const out = text(html);
    // The header carries the summary and, once saved, one on/off switch: no status pill, no Add or Change word, no Edit or Remove button.
    expect(out).toContain('Employee portal · Everyone can ask');
    expect(html).toMatch(/aria-label="Include [^"]*Portal[^"]* in the deploy"/i);
    for (const gone of ['Change', 'Not added', 'Pending', 'Done']) expect(out).not.toContain(gone);
    expect(html).not.toContain('aria-label="Edit Portal"');
    expect(html).not.toContain('aria-label="Remove Portal"');
    expect(html).not.toContain('Remove Portal');
  });

  it('says which workers go live, keeps Concierge locked on, and lets Hardware Handler wait', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    dispatchStudio({ type: 'reviewed', on: true });
    let out = text(render('/?view=setup'));
    expect(out).toContain('Workers going live now 4 of 4');
    expect(out).toContain('Always goes: it is the front door');

    dispatchStudio({ type: 'defer', worker: 'hh', on: true });
    out = text(render('/?view=setup'));
    expect(out).toContain('Workers going live now 3 of 4');
    expect(out).toContain('Stays off. Start it from the live screen any time.');
    expect(out).toContain('Hardware Handler stays off until you start it.');
    // A worker that is waiting never blocks the deploy.
    expect(canDeploy(getStudioState())).toBe(true);
    expect(deployingWorkers(getStudioState())).not.toContain('hh');

    // Concierge is the front door, so it cannot be held back.
    dispatchStudio({ type: 'defer', worker: 'wc', on: true });
    expect(deployingWorkers(getStudioState())).toContain('wc');
  });

  it('sums up what a real request will do, from the choices above it', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Desktop Support' });
    dispatchStudio({ type: 'channel', channel: 'slack', on: true });
    dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { where: 'Acme EU', audience: 'pilot', people: ['mei-lin'] } });
    dispatchStudio({ type: 'supportHours', patch: { mode: 'work' } });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Someone asks in Slack, Acme EU and the employee portal');
    expect(out).toContain('Concierge works out what they need');
    expect(out).toContain('Ticket Resolver, Software Handler and Hardware Handler act within your Freshservice approvals.');
    expect(out).toContain('goes to Desktop Support with a summary of what was tried.');
    expect(out).toContain('Outside working hours, Mon to Fri, 9:00 to 18:00, people are told when your team is back.');
  });

  it('a channel counts only once it knows where and who: everyone, or at least one person', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    dispatchStudio({ type: 'reviewed', on: true });
    expect(canDeploy(getStudioState())).toBe(true);
    dispatchStudio({ type: 'channel', channel: 'slack', on: true });
    expect(canDeploy(getStudioState())).toBe(false);
    expect(text(render('/?view=setup'))).toContain('Finish setting up Slack');
    dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { where: 'Acme Corp', audience: 'pilot' } });
    expect(channelComplete(getStudioState().channelSettings.slack)).toBe(false);
    dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { people: LAUNCH_PEOPLE.slice(0, 6).map((p) => p.id) } });
    expect(canDeploy(getStudioState())).toBe(true);
    const out = text(render('/?view=setup'));
    for (const phrase of ['Acme Corp · 6 people can ask', 'Someone asks in Slack, Acme Corp and the employee portal']) expect(out).toContain(phrase);
  });

  it('a portal pilot is summed up on its card', () => {
    dispatchStudio({ type: 'channelSetup', channel: 'portal', patch: { audience: 'pilot', people: ['priya-raman'] } });
    expect(text(render('/?view=setup'))).toContain('Employee portal · 1 person can ask');
  });

  it('the channel form asks where, then who, and saves only when both are answered', () => {
    const src = readFileSync(new URL('./ChannelCards.tsx', import.meta.url), 'utf8');
    for (const phrase of ['Include ${name} in the deploy', 'Choose who gets it first', 'Choose at least one person', 'Who should try it first?', 'Nobody is chosen yet.', 'Save {name}', 'Private channel for them']) expect(src).toContain(phrase);
  });

  it('says whether it has been tested next to the button, and calls the button Deploy', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    dispatchStudio({ type: 'reviewed', on: true });
    const out = text(render('/?view=setup'));
    expect(out).toContain('Not tested yet.');
    expect(out).toMatch(/Deploy/);
    expect(out).not.toContain('Go live');
  });
});

describe('The page ends in two cards, nothing more', () => {
  it('has a help card and a "You stay in control" card, side by side at the bottom', () => {
    const html = render('/?view=setup');
    const out = text(html);
    expect(out).toContain('Need some help? We’re here to support.');
    expect(out).toContain('You stay in control');
    expect(out.indexOf('Need some help?')).toBeGreaterThan(out.indexOf('Deploy'));
    expect(out.indexOf('You stay in control')).toBeGreaterThan(out.indexOf('Need some help?'));
    expect(html.match(/class="lc-card lc-bcard/g)).toHaveLength(2);
  });

  it('drops the three Talk to us cards, the second-pair-of-eyes strip and the side column', () => {
    const html = render('/?view=setup');
    const out = text(html);
    for (const gone of ['Talk to us', 'Learn how digital workers work', 'Want a second pair of eyes?']) expect(out).not.toContain(gone);
    expect(html).not.toContain('lc-aside');
    expect(html).not.toContain('class="lc-help"');
  });
});

describe('Quick fixes from review', () => {
  const src = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

  it('choosing a handover group keeps the person in step 1, on the apps question, not down at the review', () => {
    const code = src('LaunchSetup.tsx');
    expect(code).toContain("if (!was) focus('lc-apps-card');");
    expect(code).not.toContain("focus('lc-review-btn', true)");
  });

  it('the apps slider ends with Add more in Connectors, with the arrow that says it leaves the flow', () => {
    const code = src('LaunchSetup.tsx');
    expect(code).toMatch(/after=\{<Link[^>]*to="\/discover\/tools">Using something we don’t list\? Add more in Connectors<NavArrow \/><\/Link>\}/);
    expect(src('SidePicker.tsx')).toContain('className="lc-pick-after"');
  });

  it('Add knowledge, Add connectors, Add more in Connectors and Edit settings all carry the leaving arrow', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Service Desk' });
    const html = render('/?view=setup');
    for (const label of ['Add knowledge', 'Add connectors', 'Add more in Connectors']) expect(html).toMatch(new RegExp(`${label}<svg class="lc-out"`));
  });

  it('a wide row button does not shrink while pressed, so a click on its carat is not lost', () => {
    const css = src('launch.css');
    expect(css).toMatch(/\.lc :is\(\.lc-wrow, \.lc-chhead, \.lc-conn-sum, \.lc-selcard\):not\(:disabled\):active \{ scale: none; \}/);
  });

  it('every channel that can be set up has the same on/off switch; Teams has Connect until it is connected', () => {
    const switches = (h: string) => h.match(/aria-label="Include [^"]* in the deploy"/g) ?? [];
    let html = render('/?view=setup');
    // Portal and Slack have a switch from the start, Teams has Connect instead.
    expect(switches(html)).toHaveLength(2);
    const out = text(html);
    for (const gone of ['Portal is set up.', 'Not added', 'Pending']) expect(out).not.toContain(gone);
    expect(html).not.toContain('lc-chcta');
    expect(html).not.toContain('lc-chdone');
    dispatchStudio({ type: 'chat', app: 'Microsoft Teams', on: true });
    html = render('/?view=setup');
    expect(switches(html)).toHaveLength(3);
  });
});

describe('Channel setup: the portal and who gets it first', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('the portal is the primary one, picked for you: a Change button that stays off, and no portal to choose', () => {
    expect(LAUNCH_WHERE.portal.options).toEqual(['Employee portal']);
    const cards = read('./ChannelCards.tsx');
    expect(cards).toContain("disabled={id === 'portal'}");
    expect(cards).toContain('Primary portal');
    expect(cards).not.toContain('Pick the portal employees already use');
  });

  it('choosing people starts from a search, not from a list of everyone, and the added people can be removed', () => {
    const cards = read('./ChannelCards.tsx');
    expect(cards).toContain('<PeoplePicker');
    const src = read('./PeoplePicker.tsx');
    // Results only appear once something is typed; the added people are their own list, each with a Remove button.
    expect(src).toContain('const found = needle ?');
    expect(src).toContain(': [];');
    // No count or Clear in the footer; a pasted list is added at once.
    expect(src).not.toContain('lc-pick-count');
    expect(src).not.toContain('>Clear<');
    expect(src).toContain('onPaste={onPaste}');
    expect(src).toContain('aria-label={`Remove ${user.name}`}');
    expect(src).toContain('Search by name or email');
    expect(src).not.toContain('FS_ACCOUNT_USERS.map');
  });
});

describe('Pasting a list of people', () => {
  it('finds every address in a pasted list, however it is laid out, once each', () => {
    const pasted = 'Priya Raman <Priya.Raman@acme.com>,\nyuki.tanaka@acme.com; dana.lee@partner.io\nPRIYA.RAMAN@acme.com\nnot an address';
    expect(parseEmails(pasted)).toEqual(['priya.raman@acme.com', 'yuki.tanaka@acme.com', 'dana.lee@partner.io']);
    expect(parseEmails('no addresses here')).toEqual([]);
  });

  it('knows a directory person by their sample address, and names anyone else from theirs', () => {
    const priya = LAUNCH_PEOPLE.find((p) => p.name === 'Priya Raman')!;
    expect(personIdForEmail('Priya.Raman@acme.com')).toBe(priya.id);
    expect(resolvePerson(priya.id)).toMatchObject({ name: 'Priya Raman', email: 'priya.raman@acme.com', known: true });
    expect(personIdForEmail('dana.lee@partner.io')).toBe('dana.lee@partner.io');
    expect(resolvePerson('dana.lee@partner.io')).toMatchObject({ name: 'Dana Lee', email: 'dana.lee@partner.io', known: false });
    // A pilot of one directory person and one outside address counts as two people.
    dispatchStudio({ type: 'channelSetup', channel: 'portal', patch: { audience: 'pilot', people: [priya.id, 'dana.lee@partner.io'] } });
    expect(text(render('/?view=setup'))).toContain('Employee portal · 2 people can ask');
  });
});

describe('the Overview style setting', () => {
  it('opens on Simplest, and the demo card has no Overview setting', async () => {
    const { readFileSync } = await import('node:fs');
    const out = text(render('/'));
    expect(out).toContain('Your helpdesk stays. The queue gets shorter.');
    expect(out).not.toContain('What would you like to automate?');
    expect(out).not.toContain('Choose a goal');
    const hook = readFileSync(new URL('./overviewStyle.ts', import.meta.url), 'utf8');
    // Simplest is the default, and the demo card no longer offers a choice.
    expect(hook).toContain("const read = (): OverviewStyle => 'simple'");
    const card = readFileSync(new URL('../../nav/StateCard.tsx', import.meta.url), 'utf8');
    expect(card).not.toContain('Goal-based');
    expect(card).not.toContain('useOverviewStyle');
  });

  it('shows the goal list when the demo setting says Goal-based', async () => {
    const { setOverviewStyle } = await import('./overviewStyle');
    setOverviewStyle('goals');
    try {
      const out = text(render('/'));
      expect(out).toContain('What would you like to automate?');
      expect(out).not.toContain('Your helpdesk stays. The queue gets shorter.');
    } finally {
      setOverviewStyle('simple');
    }
  });

  it('Setup shows the workspace checklist, access panel, connect call to action and guided help', () => {
    const out = text(render('/'));
    for (const phrase of ['Welcome, Nithin. Let\'s get your workers settled into Zendesk.', 'Before the first shift: 0 of 6 ready', 'Step 1: Connect your helpdesk', 'Step 6: Put them to work', 'Locked until the first five steps are complete.', 'What your workers can access', 'Can read', 'Can&#x27;t access', 'Just looking? Start with your help center address.', 'About 8 minutes. Read-only until you say otherwise. Nothing goes live until you deploy.', 'Need a hand?', 'Walk me through it.', 'What can you see in your helpdesk?', 'Will workers change my tickets before I allow them to?'].map((x) => x.replace('&#x27;', "'"))) expect(out.replace(/&#x27;/g, "'")).toContain(phrase);
    expect(render('/')).toContain('Connect Zendesk');
  });
});

describe('the assistant', () => {
  it('is hidden everywhere for now, and kept in the code behind one switch', async () => {
    const { readFileSync } = await import('node:fs');
    const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
    expect(read('../../assistantFlag.ts')).toContain('export const SHOW_ASSISTANT = false;');
    // Each way in reads the one switch, so flipping it brings them all back together.
    for (const file of ['../../nav/NavBits.tsx', './TalkToUs.tsx', '../WorkerSetupOverview.tsx']) {
      expect(read(file), file).toContain('SHOW_ASSISTANT');
    }
    expect(read('../../nav/NavBits.tsx')).toContain('{SHOW_ASSISTANT ? (');
  });
});

describe('Setup overview progress', () => {
  it('marks a worker chip as set up and the next one to set up', () => {
    for (const step of workerById('wc').setupSteps) dispatchStudio({ type: 'step', worker: 'wc', step, done: true });
    dispatchStudio({ type: 'markReady', worker: 'wc' });
    const html = render();
    expect(html).toContain('Employee Concierge, set up. Meet Employee Concierge');
    expect(html).toContain('Ticket Resolver, next to set up');
  });
});
