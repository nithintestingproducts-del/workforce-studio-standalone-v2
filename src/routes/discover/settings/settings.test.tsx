import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  dispatchStudio, getStudioState, settingsDirty, settingsTabs, workerById, workers, type SettingsTab, type WorkerId,
} from '../../../lib/studio';
import { SettingsPage } from './SettingsPage';

const render = (worker: WorkerId, tab?: SettingsTab) => renderToStaticMarkup(
  <MemoryRouter initialEntries={[`/discover/agents/x/settings${tab ? `?tab=${tab}` : ''}`]}><SettingsPage worker={worker} /></MemoryRouter>,
);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '’').replace(/\s+/g, ' ');
const count = (html: string, pattern: RegExp) => (html.match(pattern) ?? []).length;
const headings = (html: string) => [...html.matchAll(/<h3 [^>]*>([^<]*)<\/h3>/g)].map((match) => match[1]);
const ids = workers.map((worker) => worker.id);

const TR_REQUESTS = 'Which requests it handles';
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('Settings tabs', () => {
  it('every worker shows exactly the tabs that apply to it, in order', () => {
    const expected: Record<WorkerId, string[]> = {
      wc: ['Branding', 'Conversations', 'Handover'],
      // The three working workers show one page and no tabs at all.
      tr: [], sh: [], hh: [],
      // Knowledge Curator shows one page and no tabs too.
      kc: [],
      mc: ['About'],
      // Automation Architect has one switch and no tabs.
      aa: [],
      // Insights Finder has no Settings at all.
      if: [],
    };
    for (const id of ids) {
      const html = render(id);
      const labels = [...html.matchAll(/<button[^>]*role="tab"[^>]*><span[^>]*><span[^>]*>([^<]*)</g)].map((match) => match[1]);
      expect(labels).toEqual(expected[id]);
    }
  });

  it('opens on the first tab, or on the one named in ?tab=, and ignores a tab the worker does not have', () => {
    // Knowledge Curator has no tab bar either, whatever ?tab= asks for.
    for (const tab of [undefined, 'approvals' as const, 'about' as const]) expect(render('kc', tab)).not.toContain('role="tab"');
    // A working worker has no tab bar, whatever ?tab= asks for.
    for (const id of ['tr', 'sh', 'hh'] as const) for (const tab of [undefined, 'behaviour' as const]) expect(render(id, tab)).not.toContain('role="tab"');
    // Concierge has no Approvals tab, so it falls back to its first.
    expect(render('wc', 'approvals')).toMatch(/aria-selected="true"[^>]*>.*?>Branding</);
  });

  it('the working workers render their one page with no tab panel around it', () => {
    for (const id of ['tr', 'sh', 'hh'] as const) {
      const html = render(id);
      expect(headings(html).length, `${id} has sections`).toBeGreaterThan(0);
      expect(html).not.toContain('role="tabpanel"');
      expect(text(html)).not.toMatch(/—/);
      expect(html).not.toContain('undefined');
      expect(html).not.toContain('NaN');
    }
  });

  it('every tab of every worker renders sections with real content and no em-dash', () => {
    for (const id of ids) {
      for (const tab of settingsTabs(id)) {
        const html = render(id, tab);
        expect(headings(html).length, `${id} ${tab} has sections`).toBeGreaterThan(0);
        expect(html, `${id} ${tab} tabpanel`).toMatch(new RegExp(`role="tabpanel"[^>]*aria-labelledby=":[^"]*-tab-${tab}"`));
        expect(text(html)).not.toMatch(/—/);
        expect(html).not.toContain('undefined');
        expect(html).not.toContain('NaN');
      }
    }
  });
});

describe('The working workers: one page, two sections', () => {
  const TWO = ['If it can’t answer', 'If the requester doesn’t reply'];


  it('shows the same two sections, in the same order, for all three, with no hours and nothing about outside hours', () => {
    for (const id of ['tr', 'sh', 'hh'] as const) {
      const html = render(id);
      // Ticket Resolver alone also says which requests it handles, first; the other two have theirs set in the backend.
      expect(headings(html), id).toEqual(id === 'tr' ? [TR_REQUESTS, ...TWO] : TWO);
      for (const gone of ['When it works', 'Outside those hours', 'Only during business hours', 'Around the clock', 'Timezone']) expect(text(html), `${id}: ${gone}`).not.toContain(gone);
      for (const gone of ['name="st-when"', 'name="st-after"']) expect(html, id).not.toContain(gone);
    }
  });

  it('keeps the hours in the draft, hidden, so they can come back', () => {
    dispatchStudio({ type: 'settingsDraft', worker: 'tr', patch: { core: { hours: { always: true, days: ['Mon'], start: '08:00', end: '17:00', timezone: 'CET' } } } });
    const html = render('tr');
    expect(settingsDirty(getStudioState(), 'tr')).toBe(true);
    expect(headings(html)).toEqual([TR_REQUESTS, ...TWO]);
    expect(html).not.toContain('value="08:00"');
  });

  it('inactivity waits a set time, then resolves or hands over to the human handover group, the same way on all four workers', () => {
    // Ticket Resolver, Software Handler and Hardware Handler: one wait, two outcomes.
    for (const id of ['tr', 'sh', 'hh'] as const) {
      const html = render(id);
      expect(html, id).toContain('aria-hidden="true" value="24"');
      expect(count(html, /name="st-idle"/g), id).toBe(2);
      expect(text(html), id).toContain('Close the conversation');
      expect(text(html), id).toContain(`Hand it to ${workerById(id).handover!.team}`);
      expect(html, id).toMatch(/name="st-idle"[^>]*checked=""[^>]*value="resolve"|value="resolve"[^>]*checked=""/);
    }
    dispatchStudio({ type: 'settingsDraft', worker: 'sh', patch: { core: { inactivity: { hours: 36, then: 'handover' } } } });
    const sh = render('sh');
    expect(sh).toContain('aria-hidden="true" value="36"');
    expect(sh).toMatch(/name="st-idle"[^>]*checked=""[^>]*value="handover"|value="handover"[^>]*checked=""/);
    // Concierge reads the same: the same two outcomes, and the same list of waits.
    const wc = render('wc', 'handover');
    expect(count(wc, /name="st-idle"/g)).toBe(2);
    expect(text(wc)).toContain('Close the conversation');
    expect(text(wc)).toContain('Hand it to Service Desk');
  });

  it('when it can’t finish it hands to a person, and names the group that picks it up', () => {
    const html = render('hh');
    // No "How it hands over" row on any of the three: they all hand to a person, as Ticket Resolver does.
    expect(text(html)).not.toContain('How it hands over');
    // The workspace is set for you, so it is a line of text, not a row to choose.
    expect(text(html)).toContain('Every handover is tagged to your IT workspace.');
    expect(html).not.toContain('st-locked-chip');
    expect(html).toMatch(/aria-hidden="true" value="Desktop Support"/);
  });

  it('carries none of the settings it replaced: no approvals, no behaviour, no about', () => {
    for (const id of ['tr', 'sh', 'hh'] as const) {
      const out = text(render(id));
      for (const gone of ['What needs a person', 'Cost approval', 'Match when the score is at least', 'Requests per employee', 'What it handles', 'What the agent gets']) {
        expect(out, `${id} still shows ${gone}`).not.toContain(gone);
      }
    }
  });
});

describe('Handover tab', () => {
  // "When it hands over", "Questions before handing over" and "Message to the employee" are
  // hidden for launch (the settings and their patch handlers are still live underneath; see
  // HandoverTab.tsx). These tests cover what the tab actually shows now.
  it('Concierge reads like the other workers: if it can’t answer, then if no one replies, with nothing about outside business hours', () => {
    const html = render('wc', 'handover');
    expect(headings(html)).toEqual(['If it can’t answer', 'If the requester doesn’t reply']);
    expect(headings(html)).toEqual(headings(render('tr')).filter((heading) => heading !== TR_REQUESTS));
    expect(count(html, /name="st-via"/g)).toBe(0);
    expect(text(html)).not.toContain('What the agent gets');
    for (const gone of ['Outside business hours', 'Your team is available', 'Offline message', 'team is offline']) expect(text(html)).not.toContain(gone);
    expect(html).not.toContain('name="st-offline"');
    expect(count(html, /aria-label="Preview"/g)).toBe(0);
  });

  it('the inactivity and handover blocks are the same component on every worker, so they cannot drift apart', () => {
    const wc = render('wc', 'handover');
    for (const id of ['tr', 'sh', 'hh'] as const) {
      const other = render(id);
      // Same wording for the wait and the two outcomes, and the same agent group row.
      for (const phrase of ['Wait for a reply for', 'Close the conversation', 'Sends a short note, then marks it resolved.', 'Hand over to', 'tagged to your IT workspace']) {
        expect(text(wc), `wc ${phrase}`).toContain(phrase);
        expect(text(other), `${id} ${phrase}`).toContain(phrase);
      }
    }
  });

  it('the offline settings stay in the draft, hidden, so they can come back', () => {
    dispatchStudio({ type: 'settingsDraft', worker: 'wc', patch: { handover: { offlineMessage: 'Someone from Service Desk is on it.' } } });
    expect(render('wc', 'handover')).not.toContain('Someone from Service Desk is on it.');
    expect(settingsDirty(getStudioState(), 'wc')).toBe(true);
  });
});

describe('Knowledge Curator settings', () => {
  it('is one page of settings: language first, then bootstrapping, batch run, evidence, who is notified and where', () => {
    const html = render('kc');
    expect(headings(html)).toEqual(['Primary language', 'Knowledge bootstrapping', 'Batch run', 'Evidence', 'Who should be notified?', 'Should I notify you on Slack or Teams?']);
    const out = text(html);
    expect(out).toContain('Last 90 days');
    expect(out).toContain('Suggests only');
    // No Run now button in settings.
    expect(out).not.toContain('Run now');
    // Weekly or monthly, and the fewest supporting tickets an insight needs. There is no expiry on unreviewed insights, so no TTL field.
    expect(out).toContain('Run every');
    expect(out).toContain('Citation threshold');
    expect(out).toContain('The fewest supporting tickets an insight needs before you see it.');
    expect(out).not.toContain('Keep proposals for');
    expect(out).not.toMatch(/days to review|expire/i);
    expect(html).toContain('value="5"');
    expect(html).toContain('aria-hidden="true" value="English"');
    expect(out).toContain('Nobody yet');
    expect(out).toContain('Choose people');
  });

  it('carries none of the old approval and review settings', () => {
    const out = text(render('kc'));
    for (const gone of ['How far it goes alone', 'Never allowed', 'Level 0', 'Coming soon', 'Bulk publish', 'Approval workflow', 'Open proposals per owner', 'Who reviews', 'Microsoft Teams', 'Run the review on', 'Unreviewed insights', 'What it takes care of']) expect(out).not.toContain(gone);
    expect(count(render('kc'), /type="radio"/g)).toBe(0);
  });

  it('shows who is notified by name and email once people are chosen', () => {
    dispatchStudio({ type: 'settingsDraft', worker: 'kc', patch: { notify: { people: ['priya-raman', 'daniel-okafor'] } } });
    const out = text(render('kc'));
    expect(out).toContain('2 people');
    expect(out).toContain('priya.raman@acme.com');
    expect(out).toContain('Change people');
  });
});

describe('Concierge, Curator and About tabs', () => {
  it('Concierge Conversations: the quick feedback, and a survey from the Survey module on top of it', () => {
    const conversations = render('wc', 'conversations');
    // Inactivity moved to the Handover tab, next to the human handover.
    expect(headings(conversations)).toEqual(['Feedback', 'Survey']);
    expect(count(conversations, /name="st-idle"/g)).toBe(0);
    // One switch for the quick feedback, one for the survey (off until chosen).
    expect(count(conversations, /role="switch"/g)).toBe(2);
    expect(conversations).not.toContain('type="number"');
    const out = text(conversations);
    expect(out).toContain('A thumbs up or down when a conversation ends');
    expect(out).toContain('Send a survey when a conversation ends');
    expect(out).not.toContain('Create a survey');
    expect(conversations).toContain('value="Did this solve your problem?"');
    dispatchStudio({ type: 'settingsDraft', worker: 'wc', patch: { conversations: { survey: true } } });
    const on = text(render('wc', 'conversations'));
    for (const phrase of ['When should I trigger it?', 'Create a survey', 'Satisfaction (CSAT)', 'When it resolves the request']) expect(on).toContain(phrase);
    dispatchStudio({ type: 'settingsDraft', worker: 'wc', patch: { conversations: { survey: false } } });
    // One preview, with no channel to switch between.
    expect(count(conversations, /aria-label="Preview"/g)).toBe(1);
    expect(conversations).not.toContain('aria-label="Preview channel"');
    expect(text(conversations)).toContain('Glad that’s sorted. Did this solve your problem?');
    dispatchStudio({ type: 'settingsDraft', worker: 'wc', patch: { conversations: { feedback: false } } });
    const off = render('wc', 'conversations');
    expect(off).not.toContain('aria-label="Preview"');
    expect(off).not.toContain('value="Did this solve your problem?"');
  });

  it('Concierge Branding: identity and tone, each with one preview and no channel to pick (the greeting is out of scope: Concierge only replies)', () => {
    const branding = render('wc', 'branding');
    expect(headings(branding)).toEqual(['Identity', 'Tone', 'Languages', 'Business context']);
    expect(text(branding)).not.toContain('Slack app');
    expect(branding).toContain('value="Employee Concierge"');
    expect(branding).toContain('value="Your IT help, wherever you work."');
    // The brand colour is not offered: no field, no swatches, no hex value to type.
    expect(branding).not.toContain('value="#2C5CC5"');
    expect(text(branding)).not.toContain('Brand colour');
    expect(branding).not.toContain('st-swatch');
    expect(branding).toContain('accept="image/png,image/jpeg,image/gif"');
    expect(text(branding)).toContain('Upload');
    expect(text(branding)).not.toContain('Remove');
    // The greeting is hidden: Concierge replies, it does not open conversations.
    expect(text(branding)).not.toContain('Hi! I’m here to help with IT. What do you need?');
    expect(branding).toContain('class="st-logo-tile"');
    // One language (English) starts pressed, and there are no colours to press.
    expect(count(branding, /aria-pressed="true"/g)).toBe(1);
    // Four languages are listed at first; the rest wait behind a button at the end.
    expect(text(branding)).toContain('Deutsch');
    expect(text(branding)).not.toContain('Italiano');
    expect(text(branding)).toContain('Add more languages');
    expect(text(branding)).toContain('1 of 10 supported languages on');
    expect(text(branding)).toContain('Friendly');
    expect(count(branding, /aria-label="Preview"/g)).toBe(2);
    // Slack is the one preview. There is no Teams or Portal view, and no switcher to reach one.
    expect(branding).not.toContain('aria-label="Preview channel"');
    // The note about Slack and Teams may name them; what must not exist is a Teams or Portal preview to pick.
    expect(text(branding)).toContain('This identity applies to the portal only.');
    expect(branding).toContain('aria-label="Open Teams settings"');
    expect(branding).not.toContain('aria-label="Preview channel"');
    expect(branding).toContain('class="st-sk-card"');
    dispatchStudio({ type: 'settingsDraft', worker: 'wc', patch: { profile: { logo: 'data:image/png;base64,AAAA' } } });
    const withLogo = render('wc', 'branding');
    expect(withLogo).toContain('src="data:image/png;base64,AAAA"');
    expect(text(withLogo)).toContain('Remove');
  });

  it('About lists what each worker handles and does not do', () => {
    // Freshworker still carries an About tab. Knowledge Curator no longer has one on its page.
    const html = render('mc', 'about');
    expect(headings(html)).toEqual(['What it handles', 'What it doesn’t do']);
    expect(count(html, /class="st-chip"/g)).toBeGreaterThanOrEqual(3);
    expect(text(render('kc'))).not.toContain('What it takes care of');
    // Knowledge Curator does not list what it won't do.
    expect(text(render('kc'))).not.toContain('What it doesn’t do');
  });
});

describe('Save bar', () => {
  it('is not there until something changes', () => {
    for (const id of ids) expect(render(id)).not.toContain('Unsaved changes');
  });

  it('appears with Discard and Save as soon as the draft differs, on every worker and tab', () => {
    // Freshworker has nothing to edit in Settings: its help is switched on on its Jobs page.
    const edits: Record<Exclude<WorkerId, 'mc' | 'if'>, Parameters<typeof dispatchStudio>[0]> = {
      wc: { type: 'settingsDraft', worker: 'wc', patch: { profile: { name: 'Ada' } } },
      tr: { type: 'settingsDraft', worker: 'tr', patch: { core: { fallback: 'ticket' } } },
      sh: { type: 'settingsDraft', worker: 'sh', patch: { core: { afterHours: 'tell' } } },
      hh: { type: 'settingsDraft', worker: 'hh', patch: { handover: { group: 'Workplace IT' } } },
      kc: { type: 'settingsDraft', worker: 'kc', patch: { insights: { citationThreshold: 9 } } },
      aa: { type: 'settingsDraft', worker: 'aa', patch: { notify: { channel: 'slack' } } },
    };
    for (const id of ids.filter((worker): worker is Exclude<WorkerId, 'mc' | 'if'> => worker !== 'mc' && worker !== 'if')) {
      dispatchStudio(edits[id]);
      expect(settingsDirty(getStudioState(), id)).toBe(true);
      // A draft is kept when you leave a tab: the bar shows on every tab, not only the one that was edited.
      // A worker with no tabs is checked on its one page.
      const views: (SettingsTab | undefined)[] = settingsTabs(id).length ? settingsTabs(id) : [undefined];
      for (const tab of views) {
        const html = render(id, tab);
        expect(text(html)).toContain('Unsaved changes');
        expect(text(html)).toContain('Discard');
        expect(text(html)).toContain('Save');
        expect(html).toContain('role="status"');
      }
    }
  });

  it('is per worker: editing one worker does not mark another', () => {
    dispatchStudio({ type: 'settingsDraft', worker: 'tr', patch: { core: { fallback: 'ticket' } } });
    expect(render('tr')).toContain('Unsaved changes');
    expect(render('sh')).not.toContain('Unsaved changes');
  });

  it('goes away on Save and on Discard, and Save keeps the change while Discard drops it', () => {
    dispatchStudio({ type: 'settingsDraft', worker: 'sh', patch: { handover: { group: 'Workplace IT' } } });
    dispatchStudio({ type: 'settingsDiscard', worker: 'sh' });
    expect(render('sh')).not.toContain('Unsaved changes');
    expect(render('sh')).toContain('aria-hidden="true" value="App Support"');

    dispatchStudio({ type: 'settingsDraft', worker: 'sh', patch: { handover: { group: 'Workplace IT' } } });
    dispatchStudio({ type: 'settingsSave', worker: 'sh' });
    const saved = render('sh');
    expect(saved).not.toContain('Unsaved changes');
    expect(saved).toContain('aria-hidden="true" value="Workplace IT"');
  });
});

describe('Ticket Resolver: which requests it handles', () => {
  it('shows a summary with the workspace and type fixed, adds custom conditions to it, and appears only for Ticket Resolver', () => {
    const empty = render('tr');
    expect(text(empty)).toContain('Only tickets matching these rules are picked up by Ticket Resolver. Everything else goes to your agents.');
    expect(text(empty)).toContain('Locked to IT');
    expect(text(empty)).toContain('No conditions yet');
    expect(text(empty)).toContain('Add condition');
    dispatchStudio({ type: 'settingsDraft', worker: 'tr', patch: { requests: { rules: [
      { id: 'r1', match: 'all', join: 'and', conditions: [{ id: 'a', field: 'category', op: 'is', value: 'Hardware', matchCase: false }, { id: 'b', field: 'priority', op: 'isNot', value: 'Low', matchCase: false }] },
      { id: 'r2', match: 'any', join: 'or', conditions: [{ id: 'c', field: 'subject', op: 'contains', value: 'VPN', matchCase: true }, { id: 'd', field: 'email', op: 'endsWith', value: '@acme.com', matchCase: false }] },
    ] } } });
    const html = render('tr');
    // Each rule is a sentence, like the channel rules on Deploy (the conditions are in their own tags, so tidy the spaces around the full stop).
    const say = text(html).replace(/ \./g, '.');
    expect(say).toContain('Tickets whose category is Hardware and priority is not Low.');
    // A second rule joins the first with Or, its conditions with "or" because it matches any, and a case-sensitive text condition says so.
    expect(say).toContain('Or tickets whose subject contains VPN (match case) or requester email ends with @acme.com.');
    expect(say).toContain('2 rules, plus type is Incident in the IT workspace. Everything else goes to If it can’t answer.');
    expect(text(html)).toContain('Edit conditions');
    expect(settingsDirty(getStudioState(), 'tr')).toBe(true);
    for (const id of ['sh', 'hh'] as const) expect(text(render(id))).not.toContain('Which requests it handles');
  });
});
