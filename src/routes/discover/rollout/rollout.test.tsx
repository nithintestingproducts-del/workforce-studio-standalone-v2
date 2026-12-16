import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { canDeploy, dispatchStudio, getStudioState, needsToChoose, requiredWorkers, stepDone, workerById, type WorkerId } from '../../../lib/studio';
import { DeployPage } from './DeployPage';
import { FLOWS, myConciergeFlow } from '../../../components/flow-scene';
import { WorkerSetupOverview } from './WorkerSetupOverview';

const render = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const confirmAll = (worker: WorkerId) => {
  for (const step of workerById(worker).setupSteps) if (step !== 'tools') dispatchStudio({ type: 'step', worker, step, done: true });
};
const chooseTools = () => {
  dispatchStudio({ type: 'choose', need: 'dev', app: 'Intune' });
};

beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('Pre-configured Studio', () => {
  it('confirms every step but handover for the four workers, puts them in the portal, and leaves handover to the person', () => {
    dispatchStudio({ type: 'preconfigure' });
    const state = getStudioState();
    for (const id of requiredWorkers) {
      const steps = workerById(id).setupSteps;
      for (const step of steps) if (step !== 'handover') expect(stepDone(state, id, step), `${id} ${step}`).toBe(true);
      expect(steps.includes('handover')).toBe(true);
      expect(stepDone(state, id, 'handover')).toBe(false);
      expect(state.ready[id]).toBeUndefined();
    }
    // Concierge ships with its branding already set to the defaults.
    expect(stepDone(state, 'wc', 'branding')).toBe(true);
    expect(state.channels.portal).toBe(true);
    expect(state.channels.slack).toBe(false);
    // Only Freshservice is connected to start, so the third-party needs are still open. They are optional.
    expect(needsToChoose(state).length).toBeGreaterThan(0);
  });

  it('one handover group finishes every worker, and Deploy opens', () => {
    dispatchStudio({ type: 'preconfigure' });
    dispatchStudio({ type: 'handoverAll', group: 'Workplace IT' });
    const state = getStudioState();
    for (const id of requiredWorkers) expect(state.ready[id]).toBe(true);
    for (const id of ['wc', 'tr', 'sh', 'hh'] as const) expect((state.settings[id] as { handover: { group: string } }).handover.group).toBe('Workplace IT');
    expect(state.ready.kc).toBeUndefined();
    expect(canDeploy(state)).toBe(true);
  });

  it('without the pre-configuration, one handover group alone does not make workers ready', () => {
    dispatchStudio({ type: 'handoverAll', group: 'Workplace IT' });
    expect(getStudioState().ready.tr).toBeUndefined();
  });

  it('running it twice changes nothing more', () => {
    dispatchStudio({ type: 'preconfigure' });
    const once = getStudioState();
    dispatchStudio({ type: 'preconfigure' });
    expect(getStudioState().stepsDone).toEqual(once.stepsDone);
    expect(getStudioState().chosen).toEqual(once.chosen);
  });
});

describe('Worker Overview before first deploy', () => {
  it('Concierge: a short card about it, its steps as cards, How it works, and Help and resources', () => {
    const out = text(render(<WorkerSetupOverview worker="wc" />));
    for (const phrase of ['What is Employee Concierge?', 'The front door for IT help.', 'Explore', 'Get Employee Concierge ready: three steps to go', '0 / 3 completed', 'Review jobs', 'Branding', 'Set handover', 'How it works', 'Help and resources', 'Learn more about Employee Concierge', 'Need more help?', 'Talk to us']) expect(out).toContain(phrase);
    // The four action cards are hidden: Help and resources is two cards, and only Talk to us is a control.
    for (const gone of ['Use recommended settings', 'How Concierge works', 'Invite a teammate']) expect(out).not.toContain(gone);
    // The assistant is hidden for now, so its tip is not offered.
    expect(out).not.toContain('Ask AI to set it up');
    expect(out).toContain('What are jobs?');
    expect(out).toContain('Make it yours.');
    // No numbers on the card for now, and nothing about knowledge, tools or approvals: it has none of them.
    for (const gone of ['62%', 'Example numbers', 'What it could take off your plate', 'Start where employees already ask.', 'Choose its knowledge', 'Connectors · all included', 'Set approvals', 'Not needed']) expect(out).not.toContain(gone);
  });

  it('every worker’s Help and resources is two cards, the first only to read', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc', 'mc'] as const) {
      const html = render(<WorkerSetupOverview worker={id} />);
      const help = html.slice(html.indexOf('class="wo-help'), html.indexOf('</section>', html.indexOf('class="wo-help')));
      expect(help.match(/class="wo-help-card"/g)).toHaveLength(2);
      expect(text(help)).toContain(`Learn more about ${workerById(id).name}`);
      expect(text(help)).toContain('Need more help?');
      // Only the second card has a control, and it is the one button.
      expect(help.match(/<button/g)).toHaveLength(1);
    }
  });

  it('every worker’s card is short and white: a question with the name, a bio that answers it, one Explore button, and no stat beside it', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const html = render(<WorkerSetupOverview worker={id} />);
      const hero = html.slice(html.indexOf('class="wo-hero'), html.indexOf('class="wo-progress'));
      expect(text(hero)).toContain(`What is ${workerById(id).name}?`);
      expect(text(hero)).toContain('Explore');
      expect(hero).toContain(`aria-label="Explore ${workerById(id).name}"`);
      expect(hero.match(/<button/g)).toHaveLength(1);
      expect(hero).not.toContain('wo-hero-stat');
      expect(text(hero)).not.toMatch(/\d+%|Example numbers/);
      expect(text(hero).length).toBeLessThan(330);
    }
  });

  it('every worker’s How it works is its own flow: its heading, its example requests, and a picture hidden from assistive tech', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc', 'mc'] as const) {
      const flow = FLOWS[id];
      const html = render(<WorkerSetupOverview worker={id} />);
      const how = html.slice(html.indexOf('class="wo-how'), html.indexOf('class="wo-help'));
      const out = text(how);
      expect(out).toContain(flow.copy.heading);
      for (const scene of flow.scenes) expect(out).toContain(scene.tab);
      expect(how).toContain('aria-hidden="true"');
      expect(how).not.toContain('NaN');
    }
  });

  it('Freshworker’s flow is the agent’s ticket and a pop-up that asks first', () => {
    const flow = myConciergeFlow;
    expect(flow.scenes[0]!.tab).toMatch(/\?$|\w/);
    expect(JSON.stringify(flow)).not.toContain('—');
    expect(JSON.stringify(flow)).toContain('Freshworker');
  });

  it('Freshworker’s steps are Jobs and Knowledge, and its Knowledge says how many articles', () => {
    const out = text(render(<WorkerSetupOverview worker="mc" />));
    for (const phrase of ['Review jobs', 'Choose its knowledge', '719 articles', 'Go to Knowledge', 'Replies come from your knowledge base.']) expect(out).toContain(phrase);
    for (const gone of ['Set approvals', 'Set handover', 'Branding', 'Tools', 'Go to Settings']) expect(out).not.toContain(gone);
  });

  it('no worker has an approvals step on its Overview', () => {
    for (const id of ['tr', 'hh', 'sh', 'kc'] as const) {
      const out = text(render(<WorkerSetupOverview worker={id} />));
      expect(out).not.toContain('Set approvals');
      expect(out).not.toContain('Go to Approvals');
    }
  });

  it('How it works is its own section: example requests to play, and nothing under them', () => {
    const html = render(<WorkerSetupOverview worker="tr" />);
    const how = html.slice(html.indexOf('class="wo-how'), html.indexOf('class="wo-help'));
    const out = text(how);
    for (const phrase of ['How it works', 'Try a request', 'My VPN keeps dropping', 'Email isn’t working', 'Locked out after a new phone']) expect(out).toContain(phrase);
    for (const gone of ['See every job and skill', 'Replay', 'wo-flow']) expect(how).not.toContain(gone);
    expect(html.slice(html.indexOf('class="wo-acc'), html.indexOf('class="wo-how'))).not.toContain('How it works');
  });

  it('Software Handler needs only Freshservice: once its steps are confirmed it is ready to deploy, with no done step', () => {
    const out = render(<WorkerSetupOverview worker="sh" />);
    expect(text(out)).not.toContain('Connectors · all');
    expect(text(out)).not.toContain('Mark ready');
    expect(getStudioState().ready.sh).toBeUndefined();
    confirmAll('sh');
    // Finishing the steps is enough.
    expect(getStudioState().ready.sh).toBe(true);
    const ready = text(render(<WorkerSetupOverview worker="sh" />));
    expect(ready).toContain('Ready to deploy');
    for (const gone of ['Done configuring', 'Mark as done']) expect(ready).not.toContain(gone);
  });

  it('Knowledge Curator has no Tools or Handover to set', () => {
    const out = text(render(<WorkerSetupOverview worker="kc" />));
    expect(out).toContain('Keeps your knowledge base accurate.');
    expect(out).not.toContain('Set approvals');
    expect(out).not.toMatch(/approv/i);
    // Neither applies to it, so there is no card for them.
    expect(out).not.toContain('Set handover');
    expect(out).not.toContain('Connectors · all included');
  });

  it('once its steps are done it is ready, says so, and points to Deploy; no "Done configuring" question for any of the four', () => {
    confirmAll('wc');
    const out = text(render(<WorkerSetupOverview worker="wc" />));
    expect(out).toContain('3 / 3 completed');
    expect(out).toContain('Concierge is ready. Deploy to go live.');
    expect(out).toContain('Ready to deploy');
    expect(out).toContain('Nothing changes for employees until you deploy.');
    expect(out).toContain('Go to Deploy');
    // One action: Test lives in the page header, so the card does not repeat it.
    expect(out).not.toContain('Test it');
    for (const worker of ['wc', 'tr', 'sh', 'hh'] as const) {
      confirmAll(worker);
      const page = text(render(<WorkerSetupOverview worker={worker} />));
      expect(page, worker).not.toContain('Done configuring');
      expect(page, worker).not.toContain('Mark as done');
    }
  });

  it('follows every change while switched off; once switched on it is kept, and later edits wait to be pushed', () => {
    confirmAll('sh');
    const off = getStudioState().markedDone?.sh?.config;
    dispatchStudio({ type: 'srcAdd', worker: 'sh', app: 'Confluence' });
    // Off on Deploy: nothing to push, what goes live follows the change.
    expect(getStudioState().markedDone?.sh?.config).not.toEqual(off);
    confirmAll('wc');
    dispatchStudio({ type: 'defer', worker: 'sh', on: false });
    const on = getStudioState().markedDone?.sh?.config;
    dispatchStudio({ type: 'srcAdd', worker: 'sh', app: 'Google Drive' });
    // On: kept as it was when switched on; the edit waits.
    expect(getStudioState().markedDone?.sh?.config).toEqual(on);
    // Pushing takes it in.
    dispatchStudio({ type: 'markDone', worker: 'sh' });
    expect(getStudioState().markedDone?.sh?.config).not.toEqual(on);
  });

  it('a worker that becomes ready starts switched off on Deploy, until the person switches it on', () => {
    confirmAll('wc');
    confirmAll('tr');
    expect(getStudioState().ready.tr).toBe(true);
    expect(getStudioState().deferred.tr).toBe(true);
    dispatchStudio({ type: 'defer', worker: 'tr', on: false });
    expect(getStudioState().deferred.tr).toBeFalsy();
  });

  it('is one accordion with one card open: the next step to do, and the rest closed and out of reach', () => {
    const html = render(<WorkerSetupOverview worker="tr" />);
    const open = html.match(/class="[^"]*wo-item[^"]*is-open/g) ?? [];
    expect(open).toHaveLength(1);
    expect(html).toMatch(/wo-item is-open[^>]*>[\s\S]*?Review jobs/);
    // Closed cards keep their content for the animation, but inert, so the keyboard skips it.
    expect((html.match(/data-state="closed"[^>]*inert=""|inert=""[^>]*data-state="closed"/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('the jobs card explains jobs in a line, with one button, and no numbers or counts', () => {
    // Knowledge and Tools come first now, so the Jobs card is the open one once those are done.
    dispatchStudio({ type: 'step', worker: 'sh', step: 'knowledge', done: true });
    dispatchStudio({ type: 'step', worker: 'sh', step: 'tools', done: true });
    const html = render(<WorkerSetupOverview worker="sh" />);
    const out = text(html);
    expect(out).toContain('What are jobs?');
    expect(out).toContain('Go to Jobs');
    for (const gone of ['1.1', '1.2', 'Confirm jobs', '25 skills', '4 jobs and']) expect(out).not.toContain(gone);
    expect(html).not.toContain('wo-subs');
    // The picture names each job, and is only a picture: no links, nothing that reacts to the pointer.
    const wsa = html.indexOf('class="wsa"', html.indexOf('What are jobs?'));
    const art = html.slice(wsa, html.indexOf('</ul>', wsa));
    for (const job of ['Request Validation', 'Fulfillment Planning', 'Fulfillment Execution', 'Fulfillment Verification']) expect(art).toContain(`<b>${job}</b>`);
    expect(art).not.toMatch(/<a |href=|<button|is-link/);
    expect(art).toContain('aria-hidden="true"');
    // Human assist is an add-on, not one of its jobs, so it is not drawn.
    expect(art.match(/<b>/g)).toHaveLength(4);
  });

  it('no step picture is a link or a button', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const html = render(<WorkerSetupOverview worker={id} />);
      for (const art of html.match(/<div class="wsa"[\s\S]*?<\/ul><\/div>/g) ?? []) expect(art, id).not.toMatch(/<a |href=|<button|is-link|role="group"/);
    }
  });

  it('draws each step from the worker’s own setup', () => {
    dispatchStudio({ type: 'preconfigure' });
    // Its handover comes from its group.
    expect(text(render(<WorkerSetupOverview worker="tr" />))).toContain('L1 Service Desk takes over');
    const wc = text(render(<WorkerSetupOverview worker="wc" />));
    for (const pillar of ['Portal', 'Slack', 'Teams']) expect(wc).toContain(pillar);
    // Concierge's branding step shows its name and colour.
    for (const pillar of ['Employee Concierge', '#2C5CC5']) expect(wc).toContain(pillar);
    const kc = text(render(<WorkerSetupOverview worker="kc" />));
    expect(kc).toContain('Choose its knowledge');
  });

  it('suggests only the knowledge sources the worker does not read yet', () => {
    // Ticket Resolver reads neither. Concierge reads no library of its own, so it has no knowledge step.
    expect(text(render(<WorkerSetupOverview worker="tr" />))).toContain('Add SharePoint or Confluence if your answers live there too.');
    expect(text(render(<WorkerSetupOverview worker="wc" />))).not.toContain('Add Confluence');
  });

  it('every step has one button, and it only says where to go', () => {
    const tr = render(<WorkerSetupOverview worker="tr" />);
    for (const label of ['Go to Jobs', 'Go to Knowledge', 'Go to Connectors', 'Go to Handover']) expect(text(tr)).toContain(label);
    // The extra buttons are gone.
    for (const gone of ['Use these sources', 'Keep these', 'Choose another group', 'Change handover', 'Open Jobs', 'Choose knowledge', 'See its tools', 'Choose connectors']) expect(text(tr)).not.toContain(gone);
    const wc = text(render(<WorkerSetupOverview worker="wc" />));
    for (const label of ['Go to Jobs', 'Go to Branding', 'Go to Handover']) expect(wc).toContain(label);
    expect(wc).not.toContain('Mark ready');
    // One button per card: a card's actions hold exactly one control.
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const html = render(<WorkerSetupOverview worker={id} />);
      const rows = html.match(/<div class="wo-acts">[\s\S]*?<\/div>/g) ?? [];
      expect(rows.length).toBeGreaterThanOrEqual(2);
      for (const row of rows) expect((row.match(/<button|<a /g) ?? []).length, `${id}: ${row.slice(0, 120)}`).toBe(1);
    }
  });

  it('Use recommended settings confirms every step except tools', () => {
    dispatchStudio({ type: 'autofill', worker: 'tr' });
    expect(Object.keys(getStudioState().stepsDone.tr!).sort()).toEqual(['handover', 'jobs', 'knowledge']);
    dispatchStudio({ type: 'autofill', worker: 'wc' });
    expect(Object.keys(getStudioState().stepsDone.wc!).sort()).toEqual(['branding', 'handover', 'jobs']);
  });
});

describe('Deploy', () => {
  it('is not ready at the start, and ready after the whole path', () => {
    expect(text(render(<DeployPage onDeployed={() => undefined} />))).toContain('Not ready yet');
    chooseTools();
    for (const id of requiredWorkers) { confirmAll(id); dispatchStudio({ type: 'markReady', worker: id }); }
    const out = text(render(<DeployPage onDeployed={() => undefined} />));
    expect(out).toContain('Ready to deploy');
    expect(out).toContain('Starts with the IT pilot group (42 people).');
    expect(out).toContain('Front door · Employee Concierge answers here');
  });

  it('needs at least one channel on', () => {
    chooseTools();
    for (const id of requiredWorkers) { confirmAll(id); dispatchStudio({ type: 'markReady', worker: id }); }
    dispatchStudio({ type: 'channel', channel: 'portal', on: false });
    expect(text(render(<DeployPage onDeployed={() => undefined} />))).toContain('Not ready yet');
    dispatchStudio({ type: 'deploy' });
    expect(getStudioState().deployed).toBe(false);
  });
});

describe('Identity on a worker Overview', () => {
  it('is not a step any more: no worker shows an Identity step, and nothing is left to press after the last real step', () => {
    for (const id of ['wc', 'tr', 'sh', 'hh', 'kc', 'mc'] as const) {
      const html = render(<WorkerSetupOverview worker={id} />);
      const out = text(html);
      expect(out, id).not.toContain('Review these places.');
      expect(out, id).not.toContain('I’ve reviewed and understand');
      expect(out, id).not.toContain('non-human identity');
      expect(html, id).not.toContain('>Identity<');
      expect(out, id).not.toContain('Go live when you’re ready');
    }
  });
});

describe('Freshworker: nothing to deploy', () => {
  it('ends its setup with its last step: no Ready to deploy card, no Go to Deploy, no talk of deploying', () => {
    confirmAll('mc');
    const out = text(render(<WorkerSetupOverview worker="mc" />));
    expect(out).toContain('completed');
    expect(out).toContain('All set. Freshworker is ready.');
    for (const gone of ['Ready to deploy', 'Go to Deploy', 'Deploy to go live', 'go live', 'Nothing changes for employees until you deploy']) expect(out).not.toContain(gone);
  });
  it('the other workers still end on the Ready to deploy card', () => {
    confirmAll('tr');
    expect(text(render(<WorkerSetupOverview worker="tr" />))).toContain('Go to Deploy');
  });
});

describe('Ticket Resolver: no done step; once every step is done it is ready to deploy', () => {
  it('ends the Overview with the Ready to deploy card, no done question and no save step; Deploy makes v1', () => {
    confirmAll('tr');
    const out = text(render(<WorkerSetupOverview worker="tr" />));
    for (const phrase of ['Ready to deploy', 'Go to Deploy']) expect(out).toContain(phrase);
    for (const gone of ['Mark as done', 'Done configuring', 'You’re editing a draft', 'Before Ticket Resolver goes live', 'Save v1', 'Save it as a version', 'Know the way back']) expect(out).not.toContain(gone);
    // What the shell does once the steps are done, then a first deploy: v1.
    dispatchStudio({ type: 'markDone', worker: 'tr' });
    expect(getStudioState().ready.tr).toBe(true);
    confirmAll('wc');
    dispatchStudio({ type: 'markDone', worker: 'wc' });
    // It starts switched off on Deploy: switch it on, then deploy.
    expect(getStudioState().deferred.tr).toBe(true);
    dispatchStudio({ type: 'defer', worker: 'tr', on: false });
    dispatchStudio({ type: 'deploySelection' });
    const state = getStudioState();
    expect(state.liveWorkers).toContain('tr');
    expect(state.versions.tr?.[0]).toMatchObject({ n: 1 });
    // The other workers have no done question either.
    confirmAll('sh');
    expect(text(render(<WorkerSetupOverview worker="sh" />))).not.toContain('Done configuring');
  });

  it('has no Mark as done choice left on the demo card', async () => {
    const { readFileSync, existsSync } = await import('node:fs');
    const card = readFileSync(new URL('../nav/StateCard.tsx', import.meta.url), 'utf8');
    expect(card).not.toContain('Mark as done');
    expect(card).not.toContain('useDoneCardStyle');
    expect(existsSync(new URL('./doneCardStyle.ts', import.meta.url))).toBe(false);
  });
});

describe('pushing changes after a worker is switched on', () => {
  it('goes live with what was switched on; an edit after that waits, and Deploy and the worker both say so without blocking', async () => {
    const { readFileSync } = await import('node:fs');
    confirmAll('wc');
    confirmAll('tr');
    dispatchStudio({ type: 'defer', worker: 'tr', on: false });
    const pushed = getStudioState().markedDone?.tr?.config;
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    dispatchStudio({ type: 'deploySelection' });
    // v1 is what was switched on, not the edit made after it.
    expect(getStudioState().versions.tr?.[0]?.config).toEqual(pushed);
    const versions = readFileSync(new URL('../../../components/versions/WorkerVersions.tsx', import.meta.url), 'utf8');
    for (const copy of ['title="Changes not pushed"', 'action="Push changes"']) expect(versions).toContain(copy);
    const deploy = readFileSync(new URL('./deploy/DeployMaster.tsx', import.meta.url), 'utf8');
    expect(deploy).toContain('pushed. Deploy uses what you pushed.');
    expect(deploy).not.toContain('Mark it as done');
  });

  it('the first Ready to deploy plays in one take: the ticks land with no card, then the card opens its room, checks, bursts, rests', async () => {
    const { readFileSync } = await import('node:fs');
    const page = readFileSync(new URL('./WorkerSetupOverview.tsx', import.meta.url), 'utf8');
    expect(page).toContain("{!noDeploy && isReady && allDone && phase !== 'ticks' ? (");
    expect(page).toContain("setPhase('ticks');");
    expect(page).toContain('className="wo-success"');
    const css = readFileSync(new URL('./worker-overview.css', import.meta.url), 'utf8');
    for (const step of ['.wo-acc.is-ticking .wo-n.is-done {', '.wo-ready-slot.is-enter {', '.wo-success circle {', '.wo-ready.is-enter .wo-ready-glyph {']) expect(css, step).toContain(step);
    for (const gone of ['is-talk', 'is-hold', 'is-launch']) expect(page + css, gone).not.toContain(gone);
  });
});

describe('Deploy has no version label or note', () => {
  it('shows no "goes live as v1" and no note field next to the Deploy button', async () => {
    const { readFileSync } = await import('node:fs');
    const deploy = readFileSync(new URL('./deploy/DeployMaster.tsx', import.meta.url), 'utf8');
    const css = readFileSync(new URL('./deploy/deploy.css', import.meta.url), 'utf8');
    for (const gone of ['goes live as', 'Add a note', 'versionNote', 'dp-ver']) expect(deploy + css, gone).not.toContain(gone);
  });
});

