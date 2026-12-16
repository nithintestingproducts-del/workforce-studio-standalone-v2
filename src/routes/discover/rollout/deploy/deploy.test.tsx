import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  CUSTOM_CONDITIONS, rejoiningUpdates, WORKER_ORDER, channelComplete, deployBlocker, deployChanges, pendingElsewhere, workerPending, undoAllDeployChanges, undoDeployChange, deploySelection, dispatchStudio, getStudioState, hasUndeployedChanges, ruleSentence, rulesSummary, workerLive,
  type AudienceRule,
} from '../../../../lib/studio';
import { ChannelCards } from '../launch/ChannelCards';
import { DeployMaster } from './DeployMaster';
import { ChannelsSummary, WorkersSummary } from './WorkersSummary';
import { defaultChannelSettings } from '../../../../lib/studio';
import { setDeployLayout } from './deployLayout';

const render = (url = '/') => renderToStaticMarkup(<MemoryRouter initialEntries={[url]}><DeployMaster onDeployed={() => undefined} /></MemoryRouter>);
/** Step 2 of the deploy: Channels, with Deploy. */
const CH = '/?step=channels';
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/** What the page does on arrival, then a handover group for everyone, so every worker is ready. */
const ready = () => {
  dispatchStudio({ type: 'prepare' });
  dispatchStudio({ type: 'handoverAll', group: 'Service Desk', workers: [...WORKER_ORDER] });
};
// Most tests here were written for the two-step layout (V1), so they pin it; the V2 and V3 tests set their own.
beforeEach(() => { dispatchStudio({ type: 'reset' }); setDeployLayout('steps'); });

describe('Concierge Deploy: one page for the whole release', () => {
  it('is two steps: Digital workers, then Channels, where you deploy; Channels waits until a worker is on', () => {
    // Step 1 first, and the wizard names both steps.
    let html = render();
    expect(html).toContain('aria-label="Deploy in two steps"');
    let out = text(html);
    for (const phrase of ['Digital workers', 'Channels', 'Choose your digital workers', 'Next: Channels']) expect(out).toContain(phrase);
    expect(out).not.toContain('Choose your channels');
    // Before a worker is on, asking for Channels stays on step 1, and Next is off with the reason beside it.
    expect(text(render(CH))).toContain('Choose your digital workers');
    const nextTag = (h: string) => h.match(/<button[^>]*id="dp-next"[^>]*>/)?.[0] ?? '';
    expect(nextTag(render())).toContain('aria-disabled="true"');
    // With a worker on, Next is live and Channels opens: the portal leads, then Slack, then Teams.
    ready();
    expect(nextTag(render())).toContain('aria-disabled="false"');
    html = render(CH);
    out = text(html);
    for (const phrase of ['Choose your channels', 'Deploying', 'Change', 'Portal', 'Slack', 'Teams', 'Back']) expect(out).toContain(phrase);
    expect(out).not.toContain('Choose your digital workers');
    expect(out.indexOf('Portal')).toBeLessThan(out.indexOf('Slack'));
    expect(out.indexOf('Slack')).toBeLessThan(out.indexOf('Teams'));
    expect(out).not.toContain('Recommended');
    for (const gone of ['Front door · Employee Concierge answers here', 'Straight to a specialist', 'it@acme.com', 'Assess performance']) expect(out).not.toContain(gone);
  });

  it('once something is live it is one page, not steps: what is live on top, then workers and channels, and a bar only when something changed', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    expect(getStudioState().deployedAt).toEqual(expect.any(Number));
    for (const url of ['/', CH]) {
      const html = render(url);
      const out = text(html);
      // No wizard, no Next, no Back: both sections are on the page.
      expect(html).not.toContain('Deploy in two steps');
      for (const phrase of ['Live', '4 digital workers', 'in the employee portal', 'Deployed today at', 'Digital workers', 'Portal']) expect(out).toContain(phrase);
      // Channels has no edit mode: it is always the list of channels, each opened on its own.
      expect(out).toContain('Open a channel to change it');
      expect(out).not.toContain('Next: Channels');
      expect(out).not.toContain('Test it first');
      // Nothing changed: the bar stays, with Update deployment switched off.
      expect(html).toContain('id="dp-deploy"');
      expect(out).toContain('Update deployment');
    }
    // A change brings the bar up, and the collapsed workers card says what the update will do.
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    const out = text(render());
    for (const phrase of ['Update deployment', '1 change not live yet', 'Software Handler goes off on update']) expect(out).toContain(phrase);
    // One place to review and discard: the changes list, not a second button.
    expect(out).not.toContain('Discard changes');
    // Undeploy goes back to the first-time steps.
    dispatchStudio({ type: 'undeploy' });
    expect(getStudioState().deployedAt).toBeNull();
    expect(render()).toContain('Deploy in two steps');
  });

  it('lists the four crew workers, each with a switch once it is ready; Knowledge Curator goes live on its own', () => {
    ready();
    const html = render();
    for (const name of ['Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(html).toContain(`aria-label="${name} goes live"`);
    expect(html).not.toContain('aria-label="Knowledge Curator goes live"');
    // The bar is clean: no worker count, no avatars, no tested line.
    expect(text(html)).not.toContain('digital workers on');
    expect(html).not.toContain('dp-stack');
    // The button just says Deploy; the bar beside it counts the workers.
    expect(render(CH)).toMatch(/>Deploy 4 workers</);
  });

  it('has no single handover card: every worker hands over in its own way', () => {
    dispatchStudio({ type: 'prepare' });
    const out = text(render());
    for (const gone of ['Needed before you deploy', 'Choose a handover group', 'When a worker can’t finish, it goes to']) expect(out).not.toContain(gone);
    expect(readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8')).not.toContain('SidePicker');
  });
});

describe('Turning workers on and off', () => {
  it('Knowledge Curator is not part of the crew’s Deploy: it goes live on its own, and a crew deploy leaves it as it is', () => {
    ready();
    expect(deploySelection(getStudioState())).toEqual(['wc', 'tr', 'sh', 'hh']);
    expect(text(render())).not.toContain('Knowledge Curator');
    dispatchStudio({ type: 'deploySelection' });
    expect(workerLive(getStudioState(), 'kc')).toBe(false);
    // Its own go-live, from its Overview.
    dispatchStudio({ type: 'goLive', worker: 'kc', on: true });
    expect(workerLive(getStudioState(), 'kc')).toBe(true);
    // Deploying the crew again keeps it live.
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    dispatchStudio({ type: 'deploySelection' });
    expect(getStudioState().liveWorkers).toEqual(['wc', 'tr', 'hh', 'kc']);
  });

  it('a worker that is off says in its row where its requests go instead', () => {
    ready();
    dispatchStudio({ type: 'defer', worker: 'hh', on: true });
    const out = text(render());
    expect(out).toContain('Not in this deploy. Requests go to Service Desk.');
    expect(out).toContain('Not included');
  });

  it('keeps Concierge on and locked once it is set up: only the workers under it can be switched off', () => {
    ready();
    // Even a stale "off" for Concierge cannot take it out of the deploy.
    dispatchStudio({ type: 'defer', worker: 'wc', on: true });
    expect(deploySelection(getStudioState())).toContain('wc');
    expect(render()).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="true"[^>]*aria-label="Employee Concierge goes live"[^>]*disabled=""/);
    // A worker under it can be switched off, and its switch is live.
    expect(render()).toMatch(/<button[^>]*role="switch"[^>]*aria-label="Ticket Resolver goes live"(?![^>]*disabled)/);
    // With every worker under it off, Concierge stays on but cannot go alone.
    for (const w of ['tr', 'sh', 'hh'] as const) dispatchStudio({ type: 'defer', worker: w, on: true });
    expect(deploySelection(getStudioState())).toEqual(['wc']);
    expect(deployBlocker(getStudioState())).toBe('Turn on at least one worker under Concierge');
  });

  it('has no separate Undeploy button: the one button becomes Undeploy only when your changes would leave nothing live, and the setup is kept', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    // Live and unchanged: the bar stays, with Update deployment switched off, and no Undeploy anywhere.
    let out = text(render());
    expect(out).toContain('Update deployment');
    expect(out).toContain('Concierge is up to date');
    expect(render().match(/<button[^>]*id="dp-deploy"[^>]*>/)?.[0]).toMatch(/disabled/);
    expect(out).not.toContain('Undeploy');
    // One channel off while another stays on is an update.
    dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { where: 'Acme Corp', audience: 'everyone' } });
    dispatchStudio({ type: 'channel', channel: 'slack', on: true });
    dispatchStudio({ type: 'deploySelection' });
    dispatchStudio({ type: 'channel', channel: 'slack', on: false });
    out = text(render());
    expect(out).toContain('Update deployment');
    expect(out).not.toContain('Undeploy');
    // Every channel off leaves nothing live: the button becomes a red Undeploy.
    dispatchStudio({ type: 'channel', channel: 'portal', on: false });
    const html = render();
    expect(text(html)).toContain('Nothing would stay live');
    expect(html).toMatch(/<button[^>]*id="dp-deploy"[^>]*>[^<]*<span[^>]*>Undeploy<\/span>/);
    expect(text(html)).not.toContain('Update deployment');
    // The same goes for every worker under Concierge switched off.
    dispatchStudio({ type: 'channel', channel: 'portal', on: true });
    for (const w of ['tr', 'sh', 'hh'] as const) dispatchStudio({ type: 'defer', worker: w, on: true });
    expect(text(render())).toContain('Nothing would stay live');
    // Undeploy keeps every setting.
    const config = getStudioState().channelSettings.portal;
    dispatchStudio({ type: 'undeploy' });
    expect(getStudioState().liveWorkers).toHaveLength(0);
    expect(getStudioState().channelSettings.portal).toEqual(config);
  });

  it('confirms Undeploy in words that name what employees lose, and keeps the setup', () => {
    const master = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    for (const phrase of ['Undeploy these digital workers?', 'will no longer be part of', 'Your setup is kept, so you can deploy again whenever you like.']) expect(master).toContain(phrase);
    expect(master).not.toContain('trailing=');
    expect(master).not.toContain('Take down');
  });

  it('lists what changed since the last deploy, undoes one change or all of them, and keeps the live deploy as it was', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    expect(deployChanges(getStudioState())).toEqual([]);
    expect(text(render())).not.toContain('not live yet');
    // Two changes: a worker goes off, and Slack is added.
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { where: 'Acme Corp', audience: 'everyone' } });
    dispatchStudio({ type: 'channel', channel: 'slack', on: true });
    const changes = deployChanges(getStudioState());
    expect(changes.map((item) => `${item.title}: ${item.line}`)).toEqual(['Software Handler: Goes off', 'Slack: Added, Everyone']);
    const html = render();
    expect(text(html)).toContain('2 changes not live yet');
    expect(text(html)).toContain('Update deployment');
    expect(text(html)).not.toContain('Discard changes');
    // Undo only the Slack change: the worker change stays.
    undoDeployChange(getStudioState(), changes[1]!);
    expect(getStudioState().channels.slack).toBe(false);
    expect(deployChanges(getStudioState()).map((item) => item.target)).toEqual(['sh']);
    // Undo the rest: nothing differs from what is live, and the bar is quiet again.
    undoAllDeployChanges(getStudioState);
    expect(deployChanges(getStudioState())).toEqual([]);
    expect(hasUndeployedChanges(getStudioState())).toBe(false);
    expect(text(render())).not.toContain('not live yet');
  });

  it('a deploy that turns a live worker off takes it off, and the page knows when there are changes', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    expect(hasUndeployedChanges(getStudioState())).toBe(false);
    expect(text(render())).not.toContain('Everything here is live');
    expect(text(render())).not.toContain('tested');
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    expect(hasUndeployedChanges(getStudioState())).toBe(true);
    const out = text(render());
    // The banner is gone: the bar at the foot says what will change, and the button says Update deployment.
    expect(out).not.toContain('Changes not deployed');
    expect(out).not.toContain('You changed something since the last deploy');
    expect(out).toContain('1 change not live yet');
    expect(out).toContain('Update deployment');
    expect(out).not.toContain('Deploy changes');
    dispatchStudio({ type: 'deploySelection' });
    expect(getStudioState().liveWorkers).not.toContain('sh');
    expect(hasUndeployedChanges(getStudioState())).toBe(false);
  });

  it('a channel change after deploying is a change too', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    dispatchStudio({ type: 'channelSetup', channel: 'portal', patch: { audience: 'pilot', people: ['priya-raman'] } });
    expect(hasUndeployedChanges(getStudioState())).toBe(true);
  });
});

describe('The crew list and the confirmation', () => {
  it('is the hierarchy itself: the front door and the workers it hands to on a branch each, with no Supporting row', () => {
    ready();
    const html = render();
    const out = text(html);
    for (const phrase of ['Front door', 'Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(out).toContain(phrase);
    for (const gone of ['Knowledge Curator', 'Supporting', 'Learns from the tickets the crew closes']) expect(out).not.toContain(gone);
    // The same spine and arrows as the Crew page, with no way to collapse the crew away.
    expect(html).toContain('class="ct-classic"');
    expect(html).toContain('class="ct-elbow"');
    expect(html).not.toContain('ct-toggle');
    expect(html).toContain('ct-knot');
    // One branch for each worker Concierge hands to, and the curator is not on a branch.
    expect(html.match(/<span class="ct-elbow"/g)).toHaveLength(3);
    expect(html).not.toContain('class="ct-support"');
  });

  it('gives every worker a toggle, even one still being set up, which sits off with the way to finish beside it', () => {
    const fresh = render();
    for (const name of ['Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Hardware Handler']) {
      expect(fresh, name).toContain(`aria-label="${name} goes live"`);
    }
    // Not ready, so each of those four toggles is off and cannot be turned on from here.
    const unready = fresh.match(/<button[^>]*role="switch"[^>]*aria-label="(?:Employee Concierge|Ticket Resolver|Software Handler|Hardware Handler) goes live"[^>]*>/g) ?? [];
    expect(unready).toHaveLength(4);
    for (const toggle of unready) {
      expect(toggle).toContain('aria-checked="false"');
      expect(toggle).toContain('disabled');
    }
    expect(text(fresh)).toContain('Continue setup');
  });

  it('keeps every card inside the Concierge card, on one right edge, with every branch curved', () => {
    const css = readFileSync(new URL('./deploy.css', import.meta.url), 'utf8');
    // The branches start an indent in, so the indent comes off their width and nothing pokes past the front door.
    expect(css).toMatch(/\.dp-crew \.ct-branches \{ width: calc\(100% - var\(--ct-x\)\); \}/);
    // The Crew page squares off its last branch; this page rounds it like the others.
    expect(css).toMatch(/\.dp-crew \.ct-branches li:last-child \.ct-elbow \{ border-bottom-left-radius: var\(--border-radius-large\); \}/);
    // The last spine stops where its curve begins, so no straight line runs through the bend.
    expect(css).toMatch(/\.dp-crew \.ct-branches li:last-child::before \{ bottom: auto; height: calc\(10px \+ var\(--dp-mid\) - 12px\); \}/);
  });

  it('the button says how many workers it deploys, and the bar says nothing about counts or tests', () => {
    ready();
    // Concierge and one worker: "Deploy 2 workers"; with another, "Deploy 3 workers".
    for (const id of ['tr', 'sh', 'hh', 'kc'] as const) dispatchStudio({ type: 'defer', worker: id, on: true });
    // Concierge alone cannot go: step 2 is not open, so the count is checked with one worker under it.
    dispatchStudio({ type: 'defer', worker: 'tr', on: false });
    const one = render(CH);
    expect(one).toContain('>Deploy 2 workers<');
    expect(one).not.toContain('>Deploy Concierge<');
    dispatchStudio({ type: 'defer', worker: 'sh', on: false });
    expect(render(CH)).toContain('>Deploy 3 workers<');
  });

  it('shows the handover as a line, not as a worker sitting beside the crew', () => {
    ready();
    const html = render();
    // The step's header is just its title now: no front-door paragraph under it.
    expect(text(html)).not.toContain('hand anything they can’t finish to their own group');
    expect(text(html)).not.toContain('Concierge is the front door');
    // "Your team" was a person listed as a peer of the workers. It is gone from the crew.
    const crew = html.slice(html.indexOf('class="dp-crew"'), html.indexOf('class="sf-bar"'));
    expect(crew).not.toContain('Your team');
    expect(crew).not.toContain('A person');
  });

  it('says nothing about being set up twice: the switch carries the state, or the way to set it up does', () => {
    // Before anything is ready every row offers Set up, and no row repeats it as a status line.
    const fresh = render();
    expect(text(fresh)).toContain('Continue setup');
    expect(text(fresh)).not.toContain('Not set up');
    // Once ready, every row has a switch instead.
    ready();
    const html = render();
    for (const name of ['Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(html).toContain(`aria-label="${name} goes live"`);
    expect(text(html)).not.toContain('Continue setup');
  });

  it('deploys straight away and shows a full page that says so, in place of a confirm dialog', () => {
    const src = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    // No dialog stands between Deploy and the result. The one dialog on the page is for Undeploy.
    expect(src.match(/<Modal /g)).toHaveLength(1);
    expect(src).toContain('Undeploy these digital workers?');
    expect(src).toContain('variant="destructive"');
    expect(src).toContain(': deploy}');
    expect(src).toContain('<DeployCelebration');
    const page = readFileSync(new URL('./DeployCelebration.tsx', import.meta.url), 'utf8');
    for (const phrase of ['Your workers have been deployed.', 'What happens now', 'Go to Overview', 'Back to Deploy', 'Test', 'Escape']) expect(page).toContain(phrase);
    expect(page).not.toMatch(/—/);
    // The confetti steps aside for reduced motion, and the page's own motion only uses opacity and transform.
    expect(readFileSync(new URL('./Confetti.tsx', import.meta.url), 'utf8')).toContain('reduced');
    const css = readFileSync(new URL('./deploy-celebration.css', import.meta.url), 'utf8');
    expect(css).toContain('prefers-reduced-motion');
    for (const frames of css.match(/@keyframes[^{]+\{[\s\S]*?\}\s*\}/g) ?? []) expect(frames).not.toMatch(/(width|height|top|left|margin|stroke-dashoffset)\s*:/);
  });

  it('has no em dashes, and every hover sits behind a hover-capable pointer', () => {
    ready();
    expect(render()).not.toMatch(/—/);
    const css = readFileSync(new URL('./deploy.css', import.meta.url), 'utf8');
    const outside = css.replace(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/g, '');
    expect(outside).not.toMatch(/:hover/);
    expect(css).toContain('prefers-reduced-motion');
  });
});

describe('What the merge left behind', () => {
  it('draws no separate tree: the Classic tree and its own card are gone from the page', () => {
    ready();
    const html = render();
    // The tree is the worker list now, so its own card and the dotted stage around it are gone.
    for (const gone of ['dp-tree', 'dp-how', 'dp-sum']) expect(html).not.toContain(gone);
    expect(readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8')).not.toContain('DeployMap');
  });

  it('drops the line asking about other channels', () => {
    expect(text(render())).not.toContain('Need email or another place?');
  });
});

describe('Custom conditions on a channel', () => {
  const rule = (field: string, op: 'is' | 'endsWith', value: string, outcome: AudienceRule['outcome']): AudienceRule => ({ id: field, match: 'all', conditions: [{ id: `${field}c`, field, op, value }], outcome });
  const cards = (allowRules: boolean) => text(renderToStaticMarkup(<MemoryRouter><ChannelCards onNote={() => undefined} allowRules={allowRules} /></MemoryRouter>));

  it('is a complete channel only once every rule has its property and value', () => {
    const base = getStudioState().channelSettings.slack;
    const half: AudienceRule = { id: 'a', match: 'all', conditions: [{ id: 'c', field: 'email', op: 'endsWith', value: '' }], outcome: { kind: 'concierge' } };
    expect(channelComplete({ ...base, where: 'Acme EU', audience: 'rules', rules: [] })).toBe(false);
    expect(channelComplete({ ...base, where: 'Acme EU', audience: 'rules', rules: [half] })).toBe(false);
    expect(channelComplete({ ...base, where: 'Acme EU', audience: 'rules', rules: [rule('email', 'endsWith', '@acme-eu.com', { kind: 'concierge' })] })).toBe(true);
  });

  it('reads each rule as a sentence and sums them up with everyone else', () => {
    const a = rule('email', 'endsWith', '@acme-eu.com', { kind: 'concierge' });
    const b = rule('location', 'is', 'Berlin', { kind: 'group', group: 'Service Desk, EMEA' });
    expect(ruleSentence(a)).toBe('People whose email ends with @acme-eu.com: Concierge answers.');
    expect(ruleSentence(b)).toBe('People whose location is Berlin: goes to Service Desk, EMEA.');
    expect(rulesSummary([a, b], { kind: 'none' })).toBe('2 rules · everyone else: does not reach Concierge');
  });

  it('shows the rules on the portal card, and a rule change counts as something to deploy', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    dispatchStudio({ type: 'channelSetup', channel: 'portal', patch: { audience: 'rules', rules: [rule('department', 'is', 'Engineering', { kind: 'concierge' })], otherwise: { kind: 'none' } } });
    expect(hasUndeployedChanges(getStudioState())).toBe(true);
    expect(cards(true)).toContain('Employee portal · 1 condition decides who can ask');
    expect(text(render(CH))).toContain('1 condition');
  });

  it('Custom conditions are switched off: every channel offers only Everyone and Specific people, and one switch brings them back', () => {
    expect(CUSTOM_CONDITIONS).toBe(false);
    const src = readFileSync(new URL('../launch/ChannelCards.tsx', import.meta.url), 'utf8');
    expect(src).toContain('const showRules = allowRules && CUSTOM_CONDITIONS;');
    expect(readFileSync(new URL('./ChannelEditor.tsx', import.meta.url), 'utf8')).toContain("...(CUSTOM_CONDITIONS ? [{ id: 'rules', label: 'Custom conditions' }] : [])");
    // Nowhere on the Deploy page, in any channel, is the third answer offered.
    ready();
    expect(cards(true)).not.toContain('Custom conditions');
    // Where it is offered when the switch is on is unchanged: Concierge's Deploy page, never the setup flow.
    expect(readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8')).toMatch(/<ChannelCards[^>]*allowRules/);
    expect(readFileSync(new URL('../launch/LaunchSetup.tsx', import.meta.url), 'utf8')).not.toMatch(/<ChannelCards[^>]*allowRules/);
  });
});

describe('Deploy: what stops a release, and how an unfinished worker shows', () => {
  it('an unfinished worker card follows the design: its own row, a line, then an amber marker, the steps to finish, and Continue setup', () => {
    const html = render();
    const out = text(html);
    expect(out).toContain('Talks to employees, routes the work');
    for (const name of ['Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Hardware Handler']) expect(out).toMatch(new RegExp(`(Finish one step|Finish \\d steps) to turn on ${name}\\.`));
    expect(html.match(/class="ct-more ct-action-row"/g)!.length).toBe(4);
    expect(out.match(/Continue setup/g)!.length).toBe(4);
    // The summary row and the second sentence are not part of the design.
    expect(out).not.toContain('Tools, knowledge and skills');
    expect(out).not.toContain('This is an action item');
    expect(html).not.toContain('ct-card is-off');
    expect(html.match(/<button[^>]*role="switch"[^>]*disabled/g)!.length).toBeGreaterThanOrEqual(4);
  });

  it('the step has a short description under its title, then the one rule as a tip, always in view', () => {
    const html = render();
    expect(text(html)).toContain('Switch on the workers you want to deploy.');
    expect(html).toContain('class="dp-tip"');
    expect(text(html)).toContain('Concierge needs at least one worker under it to go live.');
    // The tip sits under the workers it is about, in grey, and the description is not squeezed into a narrow column.
    expect(html.indexOf('class="dp-crew"')).toBeLessThan(html.indexOf('class="dp-tip"'));
    const css = readFileSync(new URL('./deploy.css', import.meta.url), 'utf8');
    expect(css).toContain('.dp-sh p { margin-top: var(--spacing-075); font-size');
    expect(css).not.toMatch(/\.dp \.dp-tip \{[^}]*semantic-info/);
  });

  it('the line goes away once the worker is ready, and its card is just its own row', () => {
    ready();
    dispatchStudio({ type: 'markReady', worker: 'tr' });
    const after = render();
    expect(text(after)).not.toContain('to turn on Ticket Resolver');
  });

  it('Concierge cannot go live alone: one of the workers under it has to be on', () => {
    ready();
    for (const id of ['tr', 'sh', 'hh'] as const) dispatchStudio({ type: 'defer', worker: id, on: true });
    expect(deploySelection(getStudioState())).toContain('wc');
    expect(deployBlocker(getStudioState())).toBe('Turn on at least one worker under Concierge');
    expect(text(render())).toContain('Concierge needs at least one worker under it to go live.');
    expect(render()).toContain('class="dp-tip"');
    dispatchStudio({ type: 'defer', worker: 'sh', on: false });
    expect(deployBlocker(getStudioState())).not.toBe('Turn on at least one worker under Concierge');
  });

  it('setting up Slack or Teams creates no private channel: a pilot is only the people who may ask', () => {
    const src = readFileSync(new URL('../launch/ChannelCards.tsx', import.meta.url), 'utf8');
    expect(src).toContain('const CREATE_PILOT_CHANNEL = false;');
    expect(src).toContain('Nothing is created');
  });
});

describe('Select deployment channels: an open channel', () => {
  it('reads Select your portal, then Choose your deployment strategy, with the buttons first and the note on the right', () => {
    const src = readFileSync(new URL('../launch/ChannelCards.tsx', import.meta.url), 'utf8');
    expect(src).toContain('Select your ${noun}');
    expect(src).toContain('Choose your deployment strategy');
    expect(src).not.toContain('Which {where.label');
    // Primary first, secondary second, then the right-hand group holding the note.
    expect(src.indexOf('variant="primary"')).toBeLessThan(src.indexOf('variant="secondary" type="button" onClick={onClose}'));
    expect(src.indexOf('variant="secondary" type="button" onClick={onClose}')).toBeLessThan(src.indexOf('lc-chfoot-r'));
    // It opens with a spring on transform and opacity, the cards below glide, and reduced motion turns both off.
    expect(src).toContain("type: 'spring'");
    expect(src).toContain('useReducedMotion');
  });

  it('the open channel has a shadow, its steps line up under the channel name with 16px between them', () => {
    const css = readFileSync(new URL('../launch/launch.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.lc-chcard\.is-edit \{[^}]*box-shadow: var\(--shadow-lg\)/);
    expect(css).toContain('.lc-chcard .lc-chset { gap: var(--spacing-200); padding: var(--spacing-075) 18px var(--spacing-200) 68px; }');
  });
});

describe('Deploy: try it first', () => {
  it('is a third, optional step after the channels, and never holds up Deploy', () => {
    ready();
    const out = text(render(CH));
    for (const phrase of ['Test it first', 'Optional', 'Send a few requests the way an employee would, with your current choices. No need to deploy first.', 'Test', 'Not tried yet.']) expect(out).toContain(phrase);
    expect(out.indexOf('Choose your channels')).toBeLessThan(out.indexOf('Test it first'));
    expect(deployBlocker(getStudioState()) ?? '').not.toContain('Try');
  });

  it('shows Tested once the Try panel has said Looks good, and offers Try again', () => {
    ready();
    dispatchStudio({ type: 'tested', on: true });
    const out = text(render(CH));
    expect(out).toContain('Tested. It looked good to you.');
    expect(out).toContain('Test again');
  });
});

describe('Confetti and saving a channel', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('celebrates the first deploy in full: an update says what went live, and the sidebar card plays its own small confetti when you include changes or update', () => {
    const master = read('./DeployMaster.tsx');
    expect(master).toContain('const first = !live;');
    expect(master).toContain('if (first) setDone(');
    expect(master).toContain('Deployment updated.');
    expect(read('../../../../components/versions/WorkerVersions.tsx')).toContain('<Confetti');
    // It starts quickly: a short wait before it, a faster burst, and a short life.
    expect(master).toMatch(/first \? 500 : 700/);
    expect(read('./DeployCelebration.tsx')).toContain('speed={1.7} life={3000}');
  });

  it('saving a channel keeps its setup and never turns it on; only the switch does', () => {
    const src = read('../launch/ChannelCards.tsx');
    const save = src.slice(src.indexOf('const save = () => {'), src.indexOf('/** The switch:'));
    expect(save).toContain("type: 'channelSetup'");
    expect(save).not.toContain("type: 'channel'");
    // The switch is the whole decision: it is never disabled, and switching on a channel with no setup opens the setup.
    expect(src).toContain('switchChannel(id, name, next, ready)');
    expect(src).not.toContain('disabled={!ready');
  });
});

describe('The word beside a channel switch', () => {
  it('says Included or Not included, and the step says to switch channels on', () => {
    const src = readFileSync(new URL('../launch/ChannelCards.tsx', import.meta.url), 'utf8');
    for (const word of ["'Included'", "'Not included'"]) expect(src).toContain(word);
    for (const gone of ["'Live'", "'Needs setup'", "'Goes live'"]) expect(src).not.toContain(gone);
    const master = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    expect(master).toContain('Switch on the channels where employees can ask. Open a channel to set it up.');
    expect(master).not.toContain('then save it.');
  });
});

describe('Every worker switch carries the same word as the channels', () => {
  it('says Included or Not included beside every worker', () => {
    ready();
    expect(text(render())).toContain('Included');
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    expect(text(render())).toContain('Not included');
    for (const gone of ['Live now', 'Always on', 'Needs Concierge']) expect(text(render())).not.toContain(gone);
  });
});

describe('Deploy layout V2: one page', () => {
  it('shows the workers, the channels and Try it on one page with Deploy at the foot; once live it is the same live page as V1', () => {
    setDeployLayout('page');
    try {
      ready();
      const html = render();
      const out = text(html);
      expect(html).toContain('aria-label="Steps to deploy"');
      expect(html).not.toContain('Deploy in two steps');
      for (const phrase of ['Choose your digital workers', 'Choose your channels', 'Test it first', 'Deploy 4 workers']) expect(out).toContain(phrase);
      // One step is open at a time: the channels wait, as a title only, until the workers are done.
      expect(html).toContain('dp-card is-upcoming');
      expect(out).not.toContain('Requests come from the Employee portal');
      expect(out.indexOf('Choose your digital workers')).toBeLessThan(out.indexOf('Choose your channels'));
      expect(out).not.toContain('Next: Channels');
      expect(out).not.toMatch(/\bBack\b/);
      dispatchStudio({ type: 'deploySelection' });
      const live = render();
      expect(live).not.toContain('Steps to deploy');
      expect(text(live)).toContain('Deployed today at');
    } finally {
      setDeployLayout('steps');
    }
  });

  it('is no longer a choice on the demo card: the Deploy page is always V4', () => {
    const card = readFileSync(new URL('../../nav/StateCard.tsx', import.meta.url), 'utf8');
    for (const phrase of ['Deploy layout', 'useDeployLayout']) expect(card).not.toContain(phrase);
    const layout = readFileSync(new URL('./deployLayout.ts', import.meta.url), 'utf8');
    expect(layout).toContain("const read = (): DeployLayout => 'v4';");
  });
});

describe('Deploy layout V3: the deployment as one sentence', () => {
  it('says what employees get in one sentence of chips, marks what a deploy would change, and deploys in one press', () => {
    setDeployLayout('v3');
    try {
      ready();
      let html = render();
      let out = text(html);
      for (const phrase of ['Not deployed yet', 'Concierge', 'answers employees in', 'Portal', 'and passes requests to', 'Ticket Resolver', 'Software Handler', 'Hardware Handler', 'Anything they can’t finish goes to', 'Service Desk', 'Click any part of the sentence to change it.']) expect(out).toContain(phrase);
      expect(html).toMatch(/id="d3-deploy"[^>]*>(<[^>]+>)*Deploy</);
      // No steps, tables, counts or list of workers not started on the page.
      for (const gone of ['Next: Channels', 'Deploy in two steps', 'Deploy in three steps', 'role="table"', 'Incident Resolver', 'Not started']) expect(html).not.toContain(gone);
      // Deployed and unchanged: the sentence says Live and there is nothing to press.
      dispatchStudio({ type: 'deploySelection' });
      out = text(render());
      expect(out).toContain('Live');
      expect(out).toContain('Everything above is live.');
      expect(render()).not.toContain('id="d3-deploy"');
      // Take one worker away: it stays in the sentence, struck through with Undo, and the button deploys that one change.
      dispatchStudio({ type: 'defer', worker: 'hh', on: true });
      html = render();
      out = text(html);
      for (const phrase of ['Changes not deployed', 'Deploy 1 change', 'Discard']) expect(out).toContain(phrase);
      expect(html).toContain('d3-chip is-gone');
      expect(html).toContain('aria-label="Hardware Handler: comes off on deploy. Keep it?"');
      // The preview follows the sentence: the removed worker's request goes to the team instead.
      expect(out).toContain('What employees see');
      expect(out).toContain('I’ve passed this to Service Desk');
      // The handover is a chip too, so every part of the sentence can be changed.
      expect(html).toContain('aria-label="Handover team: Service Desk. Change it"');
      // Add Slack (set up): it is marked New.
      dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { where: 'Acme Corp', audience: 'everyone' } });
      dispatchStudio({ type: 'channel', channel: 'slack', on: true });
      expect(render()).toContain('d3-chip is-new');
      expect(text(render())).toContain('Deploy 2 changes');
    } finally {
      setDeployLayout('steps');
    }
  });
});

describe('V2 workers card: Done collapses it to a summary', () => {
  it('opens expanded with a Done button that waits for at least one worker', () => {
    setDeployLayout('page');
    let html = render();
    expect(html).toContain('id="dp-done"');
    expect(render().match(/<button[^>]*id="dp-done"[^>]*>/)?.[0]).toMatch(/disabled/);
    ready();
    html = render();
    expect(render().match(/<button[^>]*id="dp-done"[^>]*>/)?.[0]).toContain('aria-disabled="false"');
  });
  it('summarises only who is in, as pills: no count of the rest', () => {
    const html = renderToStaticMarkup(<WorkersSummary included={['wc', 'tr']} />);
    const out = text(html);
    for (const phrase of ['Employee Concierge', 'Ticket Resolver']) expect(out).toContain(phrase);
    expect(out).not.toContain('not selected');
    for (const phrase of ['needs setup', 'switched off']) expect(out).not.toContain(phrase);
    expect(html).not.toContain('<button');
  });
});

describe('V2 channels summary', () => {
  it('is a settings list: each channel on one line with where and who, and the rest as a count', () => {
    const s = defaultChannelSettings();
    const slack = { ...s.slack, where: 'Acme Corp', audience: 'pilot' as const, people: ['priya.shah@acme.com', 'marcus.lee@acme.com'] };
    const html = renderToStaticMarkup(<ChannelsSummary rows={[
      { id: 'portal', name: 'Portal', app: 'portal', on: true, setup: s.portal },
      { id: 'slack', name: 'Slack', app: 'slack', on: true, setup: slack },
      { id: 'teams', name: 'Teams', app: 'teams', on: false, setup: s.teams },
    ]} />);
    const out = text(html);
    for (const phrase of ['Portal', 'Employee portal · Everyone', 'Slack', 'Acme Corp · 2 people', '1 channel not selected']) expect(out).toContain(phrase);
    // Each row is the way into that channel's setup.
    expect(html).toContain('aria-label="Slack: Acme Corp, 2 people. Open its setup"');
  });
});

describe('V2 readiness line', () => {
  it('lists everything that is left at once, each with its fix, and says Ready to deploy when nothing is', async () => {
    const { deployIssues } = await import('../../../../lib/studio');
    setDeployLayout('page');
    dispatchStudio({ type: 'prepare' });
    const before = deployIssues(getStudioState());
    expect(before.length).toBeGreaterThan(1);
    expect(before.every((i) => i.text && i.fix && i.target)).toBe(true);
    expect(text(render())).toContain(`${before.length} things left`);
    ready();
    expect(deployIssues(getStudioState())).toEqual([]);
    expect(text(render())).toContain('Ready to deploy');
    // One thing left is said in place, with its fix beside it.
    dispatchStudio({ type: 'channelSetup', channel: 'slack', patch: { where: 'Acme Corp', audience: 'pilot', people: [] } });
    dispatchStudio({ type: 'channel', channel: 'slack', on: true });
    // The list is closed until you open it, and the line says how much is left.
    expect(text(render())).toContain('1 thing left');
    const issues = deployIssues(getStudioState());
    expect(issues.map((i) => i.text)).toEqual(['Finish setting up Slack']);
    expect(issues[0]).toMatchObject({ hint: 'Choose who can ask', subject: { kind: 'channel', id: 'slack' } });
  });
});

describe('Live Deploy page: the same summaries as before the first deploy', () => {
  it('opens with workers as a summary with Edit, and channels as their own list with no Edit, and no numbers', () => {
    ready();
    dispatchStudio({ type: 'deploySelection' });
    const html = render();
    const out = text(html);
    expect(html).toContain('dp-steps is-live');
    expect((html.match(/dp-card is-done/g) ?? []).length).toBe(1);
    expect((html.match(/dp-card is-active/g) ?? []).length).toBe(1);
    expect(html).not.toMatch(/class="dp-n( |")/);
    for (const phrase of ['Digital workers', 'Concierge', 'Ticket Resolver', 'Channels', 'Portal']) expect(out).toContain(phrase);
    // No Edit and no Done: the workers card's header row opens and closes it, and every worker shows while it is closed.
    expect(out).not.toMatch(/\bEdit\b/);
    expect(html).toContain('class="dp-disc" aria-expanded="false"');
    expect(html).not.toContain('id="dp-save"');
    // An old link to the Channels step opens the channels card.
    expect(render('/?step=channels')).toContain('dp-card is-active');
  });
});

describe('each worker updates on its own; Concierge is only its own deployment', () => {
  const change = () => {
    dispatchStudio({ type: 'loadLive' });
    dispatchStudio({ type: 'settingsDraft', worker: 'tr', patch: { core: { inactivity: { hours: 36, then: 'resolve' } } } });
    dispatchStudio({ type: 'settingsSave', worker: 'tr' });
  };
  it('a change to Ticket Resolver is Ticket Resolver\'s: it is not in Concierge\'s list, and it shows as waiting elsewhere', () => {
    dispatchStudio({ type: 'reset' });
    change();
    expect(deployChanges(getStudioState()).some((c) => c.kind === 'setting')).toBe(false);
    expect(workerPending(getStudioState(), 'tr').map((c) => c.title)).toContain('Changed core settings');
    expect(pendingElsewhere(getStudioState()).map((item) => item.worker)).toEqual(['tr']);
  });
  it('a change to Concierge itself is in Concierge\'s list', () => {
    dispatchStudio({ type: 'reset' });
    dispatchStudio({ type: 'loadLive' });
    dispatchStudio({ type: 'settingsDraft', worker: 'wc', patch: { profile: { name: 'Concierge two' } } });
    dispatchStudio({ type: 'settingsSave', worker: 'wc' });
    expect(deployChanges(getStudioState()).some((c) => c.kind === 'setting' && c.target.startsWith('wc|'))).toBe(true);
  });
  it('can discard a worker\'s change on its own, back to what is live', () => {
    dispatchStudio({ type: 'reset' });
    change();
    const before = workerPending(getStudioState(), 'tr');
    const one = before.find((c) => c.title === 'Changed core settings')!;
    undoDeployChange(getStudioState(), one);
    const after = workerPending(getStudioState(), 'tr');
    expect(after.some((c) => c.id === one.id)).toBe(false);
    expect(after.length).toBe(before.length - 1);
  });
  it('Update deployment (Concierge) does not push another worker; publishing that worker does', () => {
    dispatchStudio({ type: 'reset' });
    change();
    const trBefore = getStudioState().versions.tr!.length;
    dispatchStudio({ type: 'updateDeployment' });
    expect(getStudioState().versions.tr!.length).toBe(trBefore);
    expect(pendingElsewhere(getStudioState()).map((item) => item.worker)).toEqual(['tr']);
    dispatchStudio({ type: 'publish', worker: 'tr' });
    expect(getStudioState().versions.tr!.length).toBe(trBefore + 1);
    expect(pendingElsewhere(getStudioState())).toEqual([]);
  });
  it('the Deploy page notes other workers\' updates without making them part of the deploy', () => {
    dispatchStudio({ type: 'reset' });
    change();
    const html = render();
    // One quiet grey line, in the style of "goes live on update", under the workers you picked: no card, no button.
    expect(html).toMatch(/dp-rest dp-pending is-changed dp-waiting[^>]*><i[^>]*><\/i><span>Ticket Resolver has 2 updates waiting\. Employees still get what is live\.<\/span>/);
    expect(text(html)).toContain('Update Ticket Resolver');
    expect(html).not.toContain('dp-else');
  });
});

describe('Switching a worker back on after changing it while it was off', () => {
  const go = () => { ready(); dispatchStudio({ type: 'deploySelection' }); };
  it('says, in one line, that its updates will also go live, and only then', () => {
    go();
    expect(rejoiningUpdates(getStudioState(), 'sh')).toBeNull();
    // It comes off Concierge and the deploy is saved: it is no longer live.
    dispatchStudio({ type: 'defer', worker: 'sh', on: true });
    dispatchStudio({ type: 'deploySelection' });
    expect(getStudioState().liveWorkers).not.toContain('sh');
    // Changed on its own pages while it is off.
    dispatchStudio({ type: 'srcAdd', worker: 'sh', app: 'Confluence' });
    // Still switched off for this deploy: nothing to say yet.
    expect(rejoiningUpdates(getStudioState(), 'sh')).toBeNull();
    // Switched back on: the line.
    dispatchStudio({ type: 'defer', worker: 'sh', on: false });
    expect(rejoiningUpdates(getStudioState(), 'sh')).toBe('Some updates were made to Software Handler that will also go live with this deployment.');
    // The workers that stayed live have no such line: their changes are an update of their own.
    expect(rejoiningUpdates(getStudioState(), 'tr')).toBeNull();
    // Deployed, it is gone.
    dispatchStudio({ type: 'deploySelection' });
    expect(rejoiningUpdates(getStudioState(), 'sh')).toBeNull();
  });

  it('a worker that never went live has no such line, and a worker that is not live is never asked to Update deployment', () => {
    ready();
    dispatchStudio({ type: 'srcAdd', worker: 'sh', app: 'Confluence' });
    expect(rejoiningUpdates(getStudioState(), 'sh')).toBeNull();
    const versions = readFileSync(new URL('../../../../components/versions/WorkerVersions.tsx', import.meta.url), 'utf8');
    expect(versions).toContain('if (!live || !state.liveWorkers.includes(worker)) return { chip: null, card: null, overlays: toast };');
  });
});

describe('Deploy layout V4: no opt-in gate', () => {
  it('no longer asks for opt-in: DW Opt-in / Opt-out (Settings, AI preferences) decides whether workers may run at all', () => {
    setDeployLayout('v4');
    try {
      ready();
      const page = render();
      expect(page).not.toContain('id="dp-optin"');
      expect(text(page)).not.toMatch(/opt-in/i);
      expect(text(page)).not.toMatch(/Turn on Opt In/);
    } finally {
      setDeployLayout('steps');
    }
  });
});

describe('three states on the Deploy page: Included, Not included, Not ready', () => {
  it('says one word beside each switch, keeps every ready worker in full colour, and quiets only the not-ready ones', () => {
    const src = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    expect(src).toContain("{included ? 'Included' : ready ? 'Not included' : 'Not ready'}");
    expect(src).toContain('muted: !ready,');
    expect(src).not.toContain('dim: ready && !on');
    expect(src).toContain('title="Finish setup to include it"');
    // No tags beside the names: the word on the right is the one signal.
    for (const gone of ["'Setup needed'", ">Ready<"]) expect(src, gone).not.toContain(gone);
  });
});

describe('the "finish one step" hint on Deploy', () => {
  it('uses Dew\'s Circle, Error icon at the small size, and Dew\'s secondary icon and text colours so the two match', () => {
    const src = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    const css = readFileSync(new URL('./deploy.css', import.meta.url), 'utf8');
    expect(src).toContain('<Icon name="CircleError" size="sm" />');
    expect(src).not.toContain('step-remains');
    expect(css).toMatch(/\.dp-crew \.ct-action-mark \{[^}]*color: var\(--color-icon-secondary\)/);
    expect(css).toMatch(/\.dp-crew \.ct-action-t \{[^}]*color: var\(--color-text-secondary\)/);
  });
});

describe('Live workers card: only who is on when closed, Save and Cancel only after a change', () => {
  it('shows only the workers switched on in the closed card, and before the first deploy step 1 ends with Continue', () => {
    const html = renderToStaticMarkup(<WorkersSummary included={['wc', 'tr', 'sh']} pending={[{ text: 'Software Handler goes live on update', tone: 'on' }]} />);
    const out = text(html);
    // Switched on, live or about to go live: shown. Switched off: neither shown nor counted.
    for (const phrase of ['Employee Concierge', 'Ticket Resolver', 'Software Handler', 'Software Handler goes live on update']) expect(out).toContain(phrase);
    for (const phrase of ['Hardware Handler', 'Not included', 'Not ready', 'not selected']) expect(out).not.toContain(phrase);
    const src = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    expect(src).toContain('onClick={() => finishStep(1)}>Continue</TextButton>');
    expect(src).not.toMatch(/>Done<\/TextButton>/);
    // Live: flips wait in a draft; only Save sends them to the store, and the update stays blocked until then.
    expect(src).toContain("for (const [id, on] of entries) dispatchStudio({ type: 'defer', worker: id, on: !on });");
    expect(src).toContain("'Save or cancel your worker changes first'");
  });
});

describe('Go to Deploy from a worker', () => {
  /** Concierge and Ticket Resolver are live; the other two are ready but switched off, as when you come back to add one. */
  const liveWithTwoOff = () => {
    ready();
    for (const id of ['sh', 'hh'] as const) dispatchStudio({ type: 'defer', worker: id, on: true });
    dispatchStudio({ type: 'deploySelection' });
  };

  it('opens the workers card and marks the worker you came from, for every worker alike', () => {
    liveWithTwoOff();
    // Nothing asked: the workers card stays a summary, with no crew list drawn.
    expect(render('/')).not.toContain('data-worker=');
    for (const from of ['sh', 'hh', 'tr', 'wc'] as const) {
      const slug = { sh: 'software', hh: 'hardware', tr: 'resolver', wc: 'concierge' }[from];
      const html = render(`/?from=${slug}`);
      expect(html, from).toContain(`data-worker="${from}"`);
      const picked = html.match(/class="ct-card[^"]*is-pick[^"]*"[^>]*data-worker="(\w+)"/g) ?? [];
      expect(picked, from).toHaveLength(1);
      expect(picked[0], from).toContain(`data-worker="${from}"`);
    }
  });

  it('marks the worker you came from before the first deploy too, in the same way, and ignores one that is not in the crew', () => {
    ready();
    for (const from of ['sh', 'hh', 'tr', 'wc'] as const) {
      const slug = { sh: 'software', hh: 'hardware', tr: 'resolver', wc: 'concierge' }[from];
      const html = render(`/?from=${slug}`);
      const picked = html.match(/class="ct-card[^"]*is-pick[^"]*"[^>]*data-worker="(\w+)"/g) ?? [];
      expect(picked, from).toHaveLength(1);
      expect(picked[0], from).toContain(`data-worker="${from}"`);
      expect(html, from).toContain('has-pick');
    }
    expect(render('/')).not.toContain('is-pick');
    expect(render('/?from=curator')).not.toContain('is-pick');
    expect(render('/?from=nobody')).not.toContain('is-pick');
    liveWithTwoOff();
    expect(render('/?from=curator')).not.toContain('is-pick');
    expect(render('/?from=nobody')).not.toContain('is-pick');
  });

  it('every worker Go to Deploy button carries its worker, and the old address keeps what it was given', () => {
    const overview = readFileSync(new URL('../WorkerSetupOverview.tsx', import.meta.url), 'utf8');
    expect(overview).toContain('deployPath(worker)');
    expect(overview).not.toContain("'/discover/deploy')}>");
    const app = readFileSync(new URL('../../../../App.tsx', import.meta.url), 'utf8');
    expect(app).toContain('<Route path="deploy" element={<DeployRedirect />} />');
    expect(app).toContain('`/discover/agents/concierge/channels${search}`');
  });
});

describe('A live worker with updates waiting says so in the open workers card too', () => {
  it('the row of the worker carries the line and a way to update it; the closed card keeps its own line', () => {
    const src = readFileSync(new URL('./DeployMaster.tsx', import.meta.url), 'utf8');
    expect(src).toContain('const waiting = pendingElsewhere(state).find((item) => item.worker === id);');
    expect(src).toContain('{waitingText(workerById(id).name, waiting.count)}');
    expect(src).toContain('<UpdateWorkerLink worker={id} name={workerById(id).name} />');
    const shared = readFileSync(new URL('./PendingElsewhere.tsx', import.meta.url), 'utf8');
    expect(shared).toContain('{waitingText(item.name, item.count)}');
    expect(shared).toContain('<UpdateWorkerLink worker={item.worker} name={item.name} />');
    expect(shared).not.toContain('its own page');
    expect(src).toContain('<PendingElsewhere />');
  });
});
