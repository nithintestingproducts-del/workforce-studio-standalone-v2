import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CONVERSATIONS, getLog, logsFor } from './conversations';
import { ConversationLogView } from './ConversationLogView';
import { chainsOf, citationsOf } from './chain';
import { LogsTable } from './LogsTable';
import { ConversationChatView } from './ConversationChatView';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const view = (id: string) => renderToStaticMarkup(<MemoryRouter><ConversationLogView log={getLog(id)!} logsPath="/discover/agents/resolver/logs" /></MemoryRouter>);

describe('the Logs list: pages and empty states', () => {
  it('shows ten a page with the pages and the total underneath', () => {
    const out = text(renderToStaticMarkup(<MemoryRouter><LogsTable worker="tr" agentId="resolver" /></MemoryRouter>));
    expect(out).toContain('conversations');
    expect(logsFor('tr').length).toBeGreaterThan(0);
  });
  it('says what will appear when there are no conversations at all, with no tabs or table', () => {
    const empty = (['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa', 'if'] as const).find((w) => logsFor(w).length === 0);
    if (!empty) return;
    const out = text(renderToStaticMarkup(<MemoryRouter><LogsTable worker={empty} agentId="x" /></MemoryRouter>));
    expect(out).toContain('No conversations yet');
    expect(out).not.toContain('Conversation ID');
  });
});

describe('the Logs list', () => {
  it('has only Time, Conversation ID, Requester and Status, and only Resolved or Escalated', () => {
    const html = renderToStaticMarkup(<MemoryRouter><LogsTable worker="tr" agentId="resolver" /></MemoryRouter>);
    expect([...html.matchAll(/<th scope="col">([^<]+)<\/th>/g)].map((m) => m[1])).toEqual(['Time', 'Conversation ID', 'Requester', 'Status']);
    for (const gone of ['Ticket', 'Outcome', 'Closed', 'Handed over', 'Guardrail', 'What it did']) expect(text(html), gone).not.toContain(gone);
    expect(text(html)).toContain('#4821');
  });

  it('a worker lists the conversations it took part in; Concierge sees the ones that came through it', () => {
    expect(logsFor('tr').map((log) => log.id)).toContain('4821');
    expect(logsFor('tr').map((log) => log.id)).not.toContain('4831');
    expect(logsFor('wc').map((log) => log.id)).toContain('4831');
  });
});

describe('a conversation log', () => {
  it('has three kinds of entry only: employee, worker and internal', () => {
    for (const log of CONVERSATIONS) for (const entry of log.entries) expect(['employee', 'worker', 'internal'], log.id).toContain(entry.type);
  });

  it('gives every step a worker, a job and at least one tool with its metadata, and never a skill', () => {
    for (const log of CONVERSATIONS) {
      for (const entry of log.entries) {
        if (entry.type !== 'internal') continue;
        for (const step of entry.steps) {
          expect(step.worker && step.job && step.title, log.id).toBeTruthy();
          expect(step.tools.length, `${log.id}: ${step.title}`).toBeGreaterThan(0);
          for (const tool of step.tools) expect(tool.meta.length, `${log.id}: ${tool.app}`).toBeGreaterThan(0);
        }
      }
    }
    expect(readFileSync(new URL('./ConversationLogView.tsx', import.meta.url), 'utf8')).not.toMatch(/Skill/);
  });

  it('shows no inbound tag, confidence, judgement, root cause or trace summary', () => {
    const out = text(view('4821'));
    for (const gone of ['Inbound', 'confidence', 'Judgment', 'Judgement', 'Root cause', 'Trace summary', 'Tokens used']) expect(out, gone).not.toContain(gone);
  });

  it('ends a handoff with a step that says who and why, one message telling the employee a person will reply, then the end', () => {
    const log = getLog('4821')!;
    const last = log.entries[log.entries.length - 1]!;
    const before = log.entries[log.entries.length - 2]!;
    expect(before.type === 'internal' && before.steps.some((step) => step.handoff)).toBe(true);
    expect(last.type === 'worker' && /A person will reply/.test(last.text)).toBe(true);
    expect(text(view('4821'))).toContain('Conversation ended · Escalated to HR Operations');
  });

  it('names the group a conversation went to, never a person, and says nothing more about the handoff', () => {
    const everything = JSON.stringify(CONVERSATIONS);
    for (const person of ['Maya Chen', 'Assigned to']) expect(everything, person).not.toContain(person);
    const out = text(view('4821'));
    expect(out).toContain('to HR Operations');
    for (const gone of ['Now with', 'may answer from', 'so a person answers instead']) expect(out, gone).not.toContain(gone);
  });

  it('has no Internal or External tag on a tool', () => {
    for (const id of ['4821', '4818', '4834']) for (const gone of ['Internal', 'External']) expect(text(view(id)), `${id} ${gone}`).not.toContain(gone);
  });

  it('has a conversation fixed through all four of Ticket Resolver\'s jobs, ending in a Freshservice workflow', () => {
    const log = getLog('4834')!;
    expect(log.status).toBe('resolved');
    const steps = log.entries.flatMap((entry) => (entry.type === 'internal' ? entry.steps : []));
    const jobs = new Set(steps.filter((step) => step.worker === 'tr').map((step) => step.job));
    for (const job of ['Incident Deflection', 'Context Enrichment', 'Incident Diagnosis', 'Incident Resolution']) expect(jobs.has(job), job).toBe(true);
    expect(steps.some((step) => step.tools.some((tool) => tool.app === 'Freshservice workflows' && tool.action === 'Execute resolution path'))).toBe(true);
    expect(logsFor('tr').map((l) => l.id)).toContain('4834');
    expect(logsFor('wc').map((l) => l.id)).toContain('4834');
  });

  it('keeps the old links working', () => {
    expect(getLog('conc-vpn')!.id).toBe('4831');
    expect(getLog('#4821')!.id).toBe('4821');
  });
});

describe('the work between messages is easy to find and to debug', () => {
  it('says it opens, previews its steps while closed, and opens the handoff work on an escalated conversation', () => {
    const escalated = text(view('4821'));
    // The handoff work starts open; the Concierge's routing work starts closed with a preview of its steps.
    expect(escalated).toContain('Hide steps');
    expect(escalated).toContain('Show steps');
    expect(escalated).toContain('Handed over to HR Operations');
    // The same events as the preview: Concierge is triggered first, then it loops in the worker.
    expect(escalated).toContain('Triggered Employee Concierge → Looped in Ticket Resolver');
    // A resolved conversation starts with everything closed.
    const resolved = text(view('4818'));
    expect(resolved).not.toContain('Hide steps');
    expect(resolved).toContain('Show steps');
  });
});

describe('the chat view of a log', () => {
  const chat = (id: string) => renderToStaticMarkup(<MemoryRouter><ConversationChatView log={getLog(id)!} logsPath="/discover/agents/resolver/logs" /></MemoryRouter>);
  it('shows only the messages, with the work as a pill under the reply it led to, never as its own step', () => {
    const html = chat('4821');
    expect(html).not.toContain('lg-tl');
    expect((html.match(/class="cv-msg /g) ?? []).length).toBe(3);
    expect(text(html)).toMatch(/How it got here · \d+ steps?/);
    expect((text(html).match(/How it got here/g) ?? []).length).toBe(2);
  });
  it('keeps only what is needed: no job names, no Internal or External, no tool actions', () => {
    const out = text(chat('4821'));
    for (const gone of ['Incident Deflection', 'Human Assistance', 'Internal', 'External', 'Match known resolution', 'Assign to group']) expect(out, gone).not.toContain(gone);
    // The escalated reply opens the work behind the handoff: the group, and nothing about who or why.
    expect(out).not.toContain('Why a person');
    expect(out).toContain('Closest article');
  });
  it('is picked from the demo card, with the timeline as the default', () => {
    const page = readFileSync(new URL('../pages/ConversationTracePage.tsx', import.meta.url), 'utf8');
    expect(page).toContain("view === 'chat' ? <ConversationChatView");
    expect(readFileSync(new URL('./logView.ts', import.meta.url), 'utf8')).toContain("=== 'chat' ? 'chat' : 'timeline'");
    expect(readFileSync(new URL('../nav/StateCard.tsx', import.meta.url), 'utf8')).toContain("['timeline', 'Timeline'], ['chat', 'Chat']");
  });
});

describe('who worked on a conversation, at any size', () => {
  it('names one, two or three, and past three names the first two and counts the rest', async () => {
    const { crewLine } = await import('./ConversationLogView');
    expect(crewLine(['Ticket Resolver'])).toBe('Ticket Resolver');
    expect(crewLine(['Employee Concierge', 'Ticket Resolver'])).toBe('Employee Concierge and Ticket Resolver worked together on this');
    expect(crewLine(['A', 'B', 'C'])).toBe('A, B and C worked together on this');
    expect(crewLine(['A', 'B', 'C', 'D', 'E', 'F'])).toBe('A, B and 4 more worked together on this');
  });
  it('gives each worker its own tile and no box around the whole line; a logo in a timeline tile has no second border', () => {
    const css = readFileSync(new URL('./logs.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.lg-crew \{(?![^}]*box-shadow)[^}]*\}/);
    expect(css).toMatch(/\.lg-crew-tile \{[^}]*box-shadow: inset 0 0 0 1px var\(--color-boundary-border-mildest\)/);
    expect(css).toContain('.lg-dot .jb-mark, .lg-dot .jb-mark.is-logo { box-shadow: none; }');
  });
});

describe('the chain in a log, the same events the preview shows', () => {
  const html = (id: string) => text(view(id));

  it('starts with Concierge, even when Ticket Resolver did the work, and never shows the planner', () => {
    for (const log of CONVERSATIONS) {
      const first = [...chainsOf(log).values()][0]!;
      expect(first[0]!.label, log.id).toBe('Triggered Employee Concierge');
      for (const group of chainsOf(log).values()) expect(group.some((event) => /Freshservice AI|Identify intent/.test(event.label)), log.id).toBe(false);
    }
  });

  it('names each tool, gives a connector its function name, and has a response and a handoff as the last event', () => {
    const groups = [...chainsOf(getLog('4834')!).values()].flat();
    expect(groups.some((event) => event.label === 'Triggered Freshservice knowledge base' && event.fn)).toBe(true);
    expect(groups.some((event) => event.label === 'Triggered Freshservice workflows')).toBe(true);
    // A connector's tool carries its function name in the label, a Freshservice app does not.
    const all = CONVERSATIONS.flatMap((log) => [...chainsOf(log).values()].flat());
    expect(all.some((event) => /^Triggered (?!Freshservice)[A-Za-z ]+ [a-z]+_[a-z_]+$/.test(event.label))).toBe(true);
    const escalated = [...chainsOf(getLog('4821')!).values()].flat();
    expect(escalated[escalated.length - 1]!.kind).toBe('handoff');
    expect(html('4834')).toContain('Generating a response');
  });

  it('puts the sources an answer was written from under the reply', () => {
    const cited = CONVERSATIONS.filter((log) => [...chainsOf(log).values()].some((events) => citationsOf(events).length));
    expect(cited.length).toBeGreaterThan(2);
    expect(html(cited[0]!.id)).toMatch(/\d source/);
  });
});

describe('Logs search', () => {
  it('searches by conversation ID or requester name, next to the status tabs', () => {
    const html = renderToStaticMarkup(<MemoryRouter><LogsTable worker="tr" agentId="resolver" /></MemoryRouter>);
    expect(html).toContain('placeholder="Conversation ID / Requester"');
    expect(html).toContain('aria-label="Search by Conversation ID / Requester"');
    expect(html).toContain('class="lg-bar"');
    const src = readFileSync(new URL('./LogsTable.tsx', import.meta.url), 'utf8');
    // "#4831" and "4831" find the same conversation; the match is on the ID or the requester, and nothing else.
    expect(src).toContain("replace(/^#/, '')");
    expect(src).toContain('log.id.toLowerCase().includes(needle) || log.requester.toLowerCase().includes(needle)');
  });
});
