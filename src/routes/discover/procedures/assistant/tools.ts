import { SETTINGS_TAB_LABEL, SOURCE_CATALOG, dispatchStudio, hasPage, settingsTabs, workerPath, getStudioState, workerById, workerIdFromSlug, type StudioAction, type WorkerId } from '../../../../lib/studio';
import { logsFor } from '../../logs/conversations';
import { WORKFLOW_INSIGHTS, finderOf, hoursOf, isArticle, range, waitLabel, FINDER_NAME, type WorkflowInsight } from '../../../../prototype/routes/discover/improve/workflows/data';
import { dismiss, restore, stageOf, toggleStar, recordFor } from '../../../../prototype/routes/discover/improve/workflows/store';
import { recordChange, lastApplied, undoChange, changes, type Diff } from './changes';

/*
  What the assistant can do, as tools grouped by area: insights, knowledge, settings, logs and its own changes. Each tool says how risky it is:
  read (it only looks), draft (a change that is easy to put back, made at once) or shared (it changes something other people rely on, so it asks first).
  Nothing here publishes, deploys or deletes. Those stay with the person.
*/

export type Risk = 'read' | 'draft' | 'shared';
export type Followup = { label: string; action: string };
export type AskSpec = { question: string; options: { label: string; value: string }[]; reason: 'setting' | 'setting-worker' | 'open' | 'general' | 'setting-value' };
export type ToolResult = { chain: string[]; message: string; ask?: AskSpec; outline?: string[]; diff?: Diff[]; followUps?: Followup[]; changeId?: number };
export type ToolCtx = { worker: WorkerId; pathname: string; search: string; go?: (path: string) => void };
export type Tool = {
  id: string;
  area: 'insights' | 'knowledge' | 'settings' | 'logs' | 'changes' | 'guard';
  risk: Risk;
  /** Returns the arguments when the message is for this tool, or null. */
  match: (text: string, ctx: ToolCtx) => Record<string, unknown> | null;
  /** One line, for a plan and for the approval question. */
  summary: (args: Record<string, unknown>, ctx: ToolCtx) => string;
  run: (args: Record<string, unknown>, ctx: ToolCtx) => ToolResult;
};

const lower = (t: string) => t.toLowerCase();
const has = (t: string, re: RegExp) => re.test(t);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const STOP = new Set(['the', 'and', 'for', 'that', 'this', 'with', 'from', 'about', 'tell', 'what', 'why', 'how', 'insight', 'recommendation', 'request', 'requests', 'make', 'sure', 'please', 'show', 'give', 'learn', 'more', 'explain', 'does', 'have', 'into']);

/** Where the person is: the page, and the insight they have open, if any. */
export function pageOf(pathname: string, search: string): { area: string; label: string; worker: WorkerId | null; insightId: string | null } {
  const parts = pathname.split('/').filter(Boolean);
  const worker = parts[1] === 'agents' ? workerIdFromSlug(parts[2]) : null;
  const q = new URLSearchParams(search);
  if (parts[1] === 'improve') return parts[2] ? { area: 'insight', label: 'An insight', worker, insightId: parts[2]! } : { area: 'improve', label: 'Improve', worker, insightId: null };
  if (worker && parts[3] === 'improve') return q.get('insight') ? { area: 'insight', label: 'An insight', worker, insightId: q.get('insight') } : { area: 'improve', label: 'Recommendations', worker, insightId: null };
  if (worker) {
    const tab = parts[3] ?? 'overview';
    const label = tab === 'procedures' ? 'Skills' : tab === 'knowledge' ? 'Knowledge' : tab === 'settings' ? 'Settings' : tab === 'logs' ? 'Logs' : tab === 'jobs' ? 'Jobs' : 'Overview';
    return { area: tab, label, worker, insightId: null };
  }
  const first = parts[1] ?? 'overview';
  return { area: first, label: first === 'overview' ? 'Studio overview' : first[0]!.toUpperCase() + first.slice(1), worker: null, insightId: null };
}

/** The insight a message is about: its id, a word from its name, or the one on screen when the person says "this". */
function findInsight(text: string, ctx: ToolCtx): WorkflowInsight | null {
  const t = lower(text);
  const byId = WORKFLOW_INSIGHTS.find((i) => new RegExp(`\\b${i.id.toLowerCase()}\\b`).test(t));
  if (byId) return byId;
  const here = pageOf(ctx.pathname, ctx.search).insightId;
  if (here && /\b(this|it|that one|here)\b/.test(t)) return WORKFLOW_INSIGHTS.find((i) => i.id === here) ?? null;
  const words = t.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));
  let best: { insight: WorkflowInsight; score: number } | null = null;
  for (const insight of WORKFLOW_INSIGHTS) {
    const hay = lower(`${insight.title} ${insight.problem} ${insight.short}`);
    const score = words.filter((w) => hay.includes(w)).length;
    if (score > 0 && (!best || score > best.score)) best = { insight, score };
  }
  return best?.insight ?? (here ? WORKFLOW_INSIGHTS.find((i) => i.id === here) ?? null : null);
}

const insightPath = (id: string) => `/discover/improve/${id}`;
const hoursLine = (i: WorkflowInsight) => `${range(hoursOf(i))} h a month`;
const insightArg = (text: string, ctx: ToolCtx) => { const insight = findInsight(text, ctx); return insight ? { id: insight.id } : null; };
const named = (args: Record<string, unknown>) => WORKFLOW_INSIGHTS.find((i) => i.id === args.id)!;

/** The knowledge sources people ask for by name. */
const SOURCE_WORDS: [RegExp, string][] = [
  [/service catalog/, 'Freshservice Service Catalog'], [/confluence/, 'Confluence'], [/google drive|\bdrive\b/, 'Google Drive'], [/sharepoint/, 'SharePoint'],
  [/\bbox\b/, 'Box'], [/website|web site|public site|\burl\b/, 'Public website'], [/freshservice|knowledge base|\bkb\b/, 'Freshservice'],
];
const workerWords: [RegExp, WorkerId][] = [[/concierge|\bwc\b/, 'wc'], [/ticket resolver|resolver/, 'tr'], [/software handler|software/, 'sh'], [/hardware handler|hardware/, 'hh'], [/knowledge curator|curator/, 'kc'], [/copilot/, 'mc'], [/architect/, 'aa'], [/insights finder|finder/, 'if']];
const workerIn = (text: string, fallback: WorkerId): WorkerId => workerWords.find(([re]) => re.test(lower(text)))?.[1] ?? fallback;
const sourceIndex = (worker: WorkerId, app: string) => getStudioState().sources[worker].findIndex((s) => s.app === app);

const readsKnowledge = (worker: WorkerId) => hasPage(worker, true, 'knowledge') || hasPage(worker, false, 'knowledge');

/** "Add Confluence as a knowledge source": which source, and for which worker. */
function knowledgeAsk(text: string, ctx: ToolCtx): { app: string; worker: WorkerId } | null {
  const t = lower(text);
  if (!has(t, /\b(add|connect|include|use|bring in|attach)\b/) || !has(t, /\b(knowledge|source|confluence|drive|sharepoint|box|website|catalog|kb)\b/)) return null;
  const app = SOURCE_WORDS.find(([re]) => re.test(t))?.[1];
  if (!app || !SOURCE_CATALOG[app]) return null;
  return { app, worker: workerIn(text, pageOf(ctx.pathname, ctx.search).worker ?? ctx.worker) };
}

/** The pages of the product people ask to be taken to. */
const PAGE_WORDS: [RegExp, { page?: Parameters<typeof workerPath>[1]; path?: string; label: string }][] = [
  [/\bknowledge\b/, { page: 'knowledge', label: 'Knowledge' }], [/\bprocedures?\b|\bsops?\b/, { page: 'procedures', label: 'Skills' }], [/\bjobs?\b|\bskills?\b/, { page: 'jobs', label: 'Jobs' }],
  [/\bconnectors?\b|\btools\b/, { page: 'tools', label: 'Connectors' }], [/\bsettings?\b/, { page: 'settings', label: 'Settings' }], [/\bdeploy\b|\bgo live\b/, { page: 'channels', label: 'Deploy' }],
  [/\bperformance\b/, { page: 'performance', label: 'Performance' }], [/\blogs?\b|\bconversations?\b/, { page: 'logs', label: 'Logs' }], [/\boverview\b|\bhome\b/, { page: 'overview', label: 'Overview' }],
  [/\brecommendations?\b/, { page: 'improve', label: 'Recommendations' }],
  [/\bimprove\b|\binsights?\b/, { path: '/discover/improve', label: 'Improve' }], [/\bvalue\b/, { path: '/discover/value', label: 'Value' }], [/\bmonitor\b/, { path: '/discover/monitor', label: 'Monitor' }],
  [/\bservice quality\b/, { path: '/discover/monitor/performance', label: 'Service Quality' }], [/\bsetup\b/, { path: '/discover/overview', label: 'Setup' }],
];
const settingsWorkers = (): WorkerId[] => (['tr', 'sh', 'hh', 'wc', 'kc', 'aa', 'mc', 'if'] as WorkerId[]).filter((w) => settingsTabs(w).length > 0);
const workerSlugPath = (w: WorkerId, page: Parameters<typeof workerPath>[1]) => workerPath(w, page);
const mentionedWorker = (text: string): WorkerId | null => workerWords.find(([re]) => re.test(lower(text)))?.[1] ?? null;

export const TOOLS: Tool[] = [
  // ---- Guard: what it never does ----
  {
    id: 'guard.refuse', area: 'guard', risk: 'read',
    match: (text) => (has(lower(text), /\b(publish|deploy|go live|make (it )?live|delete|remove permanently|wipe)\b/) && !has(lower(text), /\b(undo|revert)\b/) ? {} : null),
    summary: () => 'Explain what stays with you',
    run: (_a, ctx) => ({
      chain: ['Checking what I am allowed to do', 'Generating a response'],
      message: 'I do not publish, deploy or delete for you. Those stay with you, so nothing goes live or disappears without you pressing the button. I can get a change ready and tell you exactly what it will do.',
      followUps: [{ label: 'Open the Deploy page', action: `go:/discover/agents/${workerById(ctx.worker).id}/deploy` }],
    }),
  },

  // ---- Around the product: where things are, and how to change them ----
  {
    id: 'help.capabilities', area: 'guard', risk: 'read',
    match: (text) => (has(lower(text), /\b(what can you do|what do you do|help me|how can you help|what can i ask|capabilit)\b/) ? {} : null),
    summary: () => 'Say what I can do',
    run: () => ({
      chain: ['Checking what I can do', 'Generating a response'],
      message: 'I can help across the whole product, not only skills. Here is what I do today.',
      outline: ['Answer questions about an insight, and say what to fix first', 'Open any page: a worker’s Knowledge, Settings, Logs, Deploy and more', 'Change a setting, or take you to the right Settings tab', 'Add a knowledge source for a worker that reads knowledge', 'Summarize a worker’s conversations and what went to a person', 'Build or edit a skill', 'Show what I changed, and put it back'],
      followUps: [{ label: 'What should I fix first?', action: 'text:What should I fix first?' }, { label: 'Open a page', action: 'text:open a page' }],
    }),
  },
  {
    id: 'navigate.open', area: 'guard', risk: 'read',
    match: (text, ctx) => {
      const t = lower(text);
      if (!has(t, /\b(open|go to|take me to|show me|bring me to|where is|find|navigate)\b/)) return null;
      const hit = PAGE_WORDS.find(([re]) => re.test(t));
      if (!hit) return null;
      // "Open the Figma insight" means that insight's page, not the Improve list.
      const one = has(t, /\b(insight|fix)\b/) ? findInsight(text, ctx) : null;
      if (one && hit[1].label === 'Improve') return { path: insightPath(one.id), label: `“${one.problem}”` };
      const worker = mentionedWorker(text) ?? pageOf(ctx.pathname, ctx.search).worker;
      const dest = hit[1];
      if (dest.path) return { path: dest.path, label: dest.label };
      if (!worker) return { ask: dest.label, page: dest.page };
      return { path: workerSlugPath(worker, dest.page), label: `${workerById(worker).name} · ${dest.label}` };
    },
    summary: (a) => `Open ${(a.label as string) ?? (a.ask as string)}`,
    run: (a, ctx) => {
      if (a.ask) {
        return { chain: ['Working out where you mean', 'Generating a response'], message: `Which digit's ${a.ask as string} do you want?`, ask: { question: `Which digit's ${a.ask as string} do you want?`, reason: 'open', options: settingsWorkers().map((w) => ({ label: workerById(w).name, value: workerSlugPath(w, a.page as Parameters<typeof workerPath>[1]) })) } };
      }
      ctx.go?.(a.path as string);
      return { chain: ['Finding the page', 'Opening it', 'Generating a response'], message: `Opened ${a.label as string}.` };
    },
  },
  {
    id: 'settings.open', area: 'settings', risk: 'read',
    match: (text, ctx) => {
      const t = lower(text);
      if (!has(t, /\b(settings?|configure|configuration|preferences?)\b/) && !(has(t, /\b(change|edit|update|adjust|switch|turn (on|off)|set)\b/) && mentionedWorker(text))) return null;
      if (has(t, /\bhandover\b|\bhand over\b/)) return null;
      const worker = mentionedWorker(text) ?? pageOf(ctx.pathname, ctx.search).worker;
      return { worker };
    },
    summary: (a) => `Find the right setting${a.worker ? ` for ${workerById(a.worker as WorkerId).name}` : ''}`,
    run: (a, ctx) => {
      if (!a.worker) return { chain: ['Working out which digit', 'Generating a response'], message: 'Which digit’s settings do you want to change?', ask: { question: 'Which digit’s settings do you want to change?', reason: 'setting-worker', options: settingsWorkers().map((w) => ({ label: workerById(w).name, value: w })) } };
      const w = a.worker as WorkerId;
      const tabs = settingsTabs(w);
      const who = workerById(w).name;
      if (tabs.length) return { chain: [`Reading ${who}'s settings`, 'Generating a response'], message: `Which setting of ${who} do you want to change?`, ask: { question: `Which setting of ${who} do you want to change?`, reason: 'setting', options: tabs.map((tab) => ({ label: SETTINGS_TAB_LABEL[tab], value: `${w}:${tab}` })) } };
      // Ticket Resolver, Software Handler and Hardware Handler have one page of four settings. The assistant can change them itself.
      if (w === 'tr' || w === 'sh' || w === 'hh') {
        return { chain: [`Reading ${who}'s settings`, 'Generating a response'], message: `Which setting of ${who} do you want to change?`, ask: { question: `Which setting of ${who} do you want to change?`, reason: 'setting', options: [
          { label: 'When it works', value: `${w}:hours` }, { label: 'How long it waits for a reply', value: `${w}:inactivity` }, { label: 'What it does when it cannot finish', value: `${w}:fallback` }, { label: 'The team it hands over to', value: `${w}:handover` }, { label: 'Open the Settings page', value: `${w}:page` },
        ] } };
      }
      ctx.go?.(workerPath(w, 'settings'));
      return { chain: ['Opening the settings', 'Generating a response'], message: `Opened ${who}'s settings. They are all on one page, with nothing hidden in tabs.` };
    },
  },

  // ---- Changes: look back and put things back ----
  {
    id: 'changes.undo', area: 'changes', risk: 'draft',
    match: (text) => {
      const t = lower(text);
      if (!has(t, /\b(undo|revert|roll ?back|put (it )?back|take that back|change it back)\b/)) return null;
      const area = has(t, /handover|setting/) ? 'settings' : has(t, /knowledge|source/) ? 'knowledge' : has(t, /insight|dismiss|saved?|star/) ? 'insights' : undefined;
      return { area };
    },
    summary: (a) => `Put back the last ${(a.area as string) ?? ''} change`.replace('  ', ' '),
    run: (a) => {
      const target = lastApplied(a.area as string | undefined);
      if (!target) return { chain: ['Checking what I have changed', 'Generating a response'], message: a.area ? `I have not changed any ${a.area as string} that I can put back.` : 'I have not made any change that I can put back yet.' };
      undoChange(target.id);
      return { chain: ['Finding the change', 'Putting it back', 'Generating a response'], message: `Put back: ${target.summary}.`, diff: target.diff.map((d) => ({ label: d.label, before: d.after, after: d.before })) };
    },
  },
  {
    id: 'changes.list', area: 'changes', risk: 'read',
    match: (text) => (has(lower(text), /\b(what did you (change|do)|what have you changed|my changes|change log|history of changes|what changed)\b/) ? {} : null),
    summary: () => 'List what I changed',
    run: () => {
      const all = changes();
      return {
        chain: ['Reading what I have changed', 'Generating a response'],
        message: all.length ? `I have made ${plural(all.length, 'change')} in this session.` : 'I have not changed anything yet.',
        outline: all.slice(0, 6).map((c) => `${c.summary}${c.status === 'undone' ? ' (put back)' : ''}`),
        followUps: all.some((c) => c.status === 'applied') ? [{ label: 'Undo the last one', action: 'text:undo the last change' }] : [],
      };
    },
  },

  // ---- Insights ----
  {
    id: 'insights.top', area: 'insights', risk: 'read',
    match: (text) => (has(lower(text), /\b(fix first|first|biggest|top|best|most time|priorit|where (do|should) i start|what should i)\b/) && has(lower(text), /\b(insight|recommend|fix|improve|save|time)\b/) ? {} : null),
    summary: () => 'List the insights worth acting on first',
    run: () => {
      const open = WORKFLOW_INSIGHTS.filter((i) => stageOf(recordFor(i.id)) === 'open').sort((a, b) => hoursOf(b)[1] - hoursOf(a)[1]).slice(0, 3);
      return {
        chain: ['Reading the open insights', 'Ranking them by time saved', 'Generating a response'],
        message: open.length ? 'These three save the most time. Each one is open and ready to review.' : 'Nothing is open right now. Everything has been actioned or dismissed.',
        outline: open.map((i) => `${i.problem}: ${hoursLine(i)}`),
        followUps: open.slice(0, 1).map((i) => ({ label: `Tell me about the top one`, action: `text:tell me about ${i.id}` })),
      };
    },
  },
  {
    id: 'insights.explain', area: 'insights', risk: 'read',
    match: (text, ctx) => (has(lower(text), /\b(tell me|explain|why|what is|what's|learn|more about|details|about|how (much|many|long))\b/) ? insightArg(text, ctx) : null),
    summary: (a) => `Explain “${named(a).problem}”`,
    run: (a) => {
      const i = named(a);
      const rec = recordFor(i.id);
      const finder = FINDER_NAME[finderOf(i)];
      return {
        chain: ['Opening the insight', 'Reading the tickets behind it', 'Generating a response'],
        message: `${i.problem}. ${i.insight} ${plural(Math.round(i.perMonth), 'ticket')} a month follow this pattern, with a median wait of ${waitLabel(i.waitHours)}. ${finder} suggests ${isArticle(i) ? 'an article' : 'a workflow'} for ${i.worker} that would save about ${hoursLine(i)}.`,
        outline: [`What ${i.worker} would do: ${i.sop.slice(0, 4).join(', then ')}`, `Seen in ${i.tickets.slice(0, 3).join(', ')}`, `Status: ${stageOf(rec) === 'open' ? 'open' : stageOf(rec)}${rec.star ? ', saved for later' : ''}`],
        followUps: [{ label: 'Open the fix', action: `go:${insightPath(i.id)}` }, rec.star ? { label: 'Unsave it', action: `text:save ${i.id} for later` } : { label: 'Save it for later', action: `text:save ${i.id} for later` }],
      };
    },
  },
  {
    id: 'insights.save', area: 'insights', risk: 'draft',
    match: (text, ctx) => (has(lower(text), /\b(save|star|bookmark|pin)\b/) ? insightArg(text, ctx) : null),
    summary: (a) => `Save “${named(a).problem}” for later`,
    run: (a) => {
      const i = named(a);
      const was = Boolean(recordFor(i.id).star);
      toggleStar(i.id);
      const now = Boolean(recordFor(i.id).star);
      const change = recordChange({ tool: 'insights.save', area: 'insights', summary: `${now ? 'Saved' : 'Unsaved'} “${i.problem}”`, diff: [{ label: 'Saved for later', before: was ? 'Yes' : 'No', after: now ? 'Yes' : 'No' }], undo: () => toggleStar(i.id) });
      return { chain: ['Finding the insight', now ? 'Saving it for later' : 'Taking it off the list', 'Generating a response'], message: now ? `Saved “${i.problem}” for later.` : `Took “${i.problem}” off your saved list.`, diff: change.diff, changeId: change.id, followUps: [{ label: 'Undo', action: `undo:${change.id}` }] };
    },
  },
  {
    id: 'insights.dismiss', area: 'insights', risk: 'shared',
    match: (text, ctx) => (has(lower(text), /\b(dismiss|not relevant|ignore|hide)\b/) ? insightArg(text, ctx) : null),
    summary: (a) => `Dismiss “${named(a).problem}”. It stops counting as time you could save, and you can restore it`,
    run: (a) => {
      const i = named(a);
      const before = stageOf(recordFor(i.id));
      if (before === 'dismissed') return { chain: ['Finding the insight', 'Generating a response'], message: `“${i.problem}” is already dismissed.` };
      dismiss(i.id, 'Not relevant right now');
      const change = recordChange({ tool: 'insights.dismiss', area: 'insights', summary: `Dismissed “${i.problem}”`, diff: [{ label: 'Status', before: 'Open', after: 'Dismissed' }], undo: () => restore(i.id) });
      return { chain: ['Finding the insight', 'Dismissing it', 'Generating a response'], message: `Dismissed “${i.problem}”. It no longer counts as time you could save.`, diff: change.diff, changeId: change.id, followUps: [{ label: 'Undo', action: `undo:${change.id}` }] };
    },
  },

  // ---- Knowledge ----
  {
    // A worker with no Knowledge page reads no knowledge sources: say so, instead of offering to add one.
    id: 'knowledge.unsupported', area: 'knowledge', risk: 'read',
    match: (text, ctx) => { const a = knowledgeAsk(text, ctx); return a && !readsKnowledge(a.worker as WorkerId) ? a : null; },
    summary: (a) => `Explain that ${workerById(a.worker as WorkerId).name} reads no knowledge`,
    run: (a) => ({ chain: ['Checking what ' + workerById(a.worker as WorkerId).name + ' reads', 'Generating a response'], message: `${workerById(a.worker as WorkerId).name} does not read knowledge sources, so there is nothing to add to. Ticket Resolver, Software Handler, Hardware Handler and Knowledge Curator do. Tell me which one you mean.` }),
  },
  {
    id: 'knowledge.add', area: 'knowledge', risk: 'shared',
    match: (text, ctx) => { const a = knowledgeAsk(text, ctx); return a && readsKnowledge(a.worker as WorkerId) ? a : null; },
    summary: (a) => `Add ${SOURCE_CATALOG[a.app as string]!.name} to ${workerById(a.worker as WorkerId).name}'s knowledge, with nothing chosen yet`,
    run: (a) => {
      const app = a.app as string; const worker = a.worker as WorkerId;
      const name = SOURCE_CATALOG[app]!.name; const who = workerById(worker).name;
      // Only a worker with a Knowledge page reads knowledge sources. Anything else is told so, and nothing is added.
      if (!hasPage(worker, true, 'knowledge') && !hasPage(worker, false, 'knowledge')) return { chain: ['Checking what ' + who + ' reads', 'Generating a response'], message: `${who} does not read knowledge sources, so there is nothing to add to. Ticket Resolver, Software Handler, Hardware Handler and Knowledge Curator do.` };
      if (sourceIndex(worker, app) >= 0) return { chain: ['Reading the knowledge sources', 'Generating a response'], message: `${name} is already one of ${who}'s knowledge sources.` };
      dispatchStudio({ type: 'srcAdd', worker, app } as StudioAction);
      const change = recordChange({
        tool: 'knowledge.add', area: 'knowledge', summary: `Added ${name} to ${who}'s knowledge`,
        diff: [{ label: `${who}'s knowledge sources`, before: `${getStudioState().sources[worker].length - 1} sources`, after: `${getStudioState().sources[worker].length} sources` }],
        undo: () => { const at = sourceIndex(worker, app); if (at >= 0) dispatchStudio({ type: 'srcRemove', worker, index: at } as StudioAction); },
      });
      return {
        chain: ['Checking the knowledge sources', `Adding ${name}`, 'Generating a response'],
        message: `Added ${name} to ${who}'s knowledge. Nothing in it is chosen yet, so ${who} reads none of it until you pick the folders.`,
        diff: change.diff, changeId: change.id,
        followUps: [{ label: 'Choose what it reads', action: `go:/discover/agents/${worker === 'wc' ? 'concierge' : worker === 'tr' ? 'resolver' : worker === 'sh' ? 'software' : worker === 'hh' ? 'hardware' : worker === 'kc' ? 'curator' : 'concierge'}/knowledge` }, { label: 'Undo', action: `undo:${change.id}` }],
      };
    },
  },

  // ---- Logs ----
  {
    id: 'logs.summary', area: 'logs', risk: 'read',
    match: (text) => (has(lower(text), /\b(conversation|logs?|escalat|how (is|are).*(doing|going)|handed over|resolved)\b/) && !has(lower(text), /\b(insight|knowledge)\b/) ? {} : null),
    summary: (_a, ctx) => `Summarize ${workerById(ctx.worker).name}'s conversations`,
    run: (_a, ctx) => {
      const worker = pageOf(ctx.pathname, ctx.search).worker ?? ctx.worker;
      const logs = logsFor(worker);
      const who = workerById(worker).name;
      if (!logs.length) return { chain: ['Reading the conversations', 'Generating a response'], message: `${who} has no conversations yet.` };
      const esc = logs.filter((l) => l.status === 'escalated');
      const share = Math.round(((logs.length - esc.length) / logs.length) * 100);
      return {
        chain: ['Reading the conversations', 'Grouping what went to people', 'Generating a response'],
        message: `${who} took part in ${plural(logs.length, 'conversation')}: ${logs.length - esc.length} resolved on its own (${share}%) and ${esc.length} handed to a person.`,
        outline: esc.slice(0, 4).map((l) => `#${l.id} ${l.title}: ${l.ended}`),
        followUps: [{ label: 'Open the logs', action: `go:/discover/agents/${worker === 'wc' ? 'concierge' : worker === 'tr' ? 'resolver' : worker === 'sh' ? 'software' : worker === 'hh' ? 'hardware' : 'concierge'}/logs` }],
      };
    },
  },
];

/** Which tool a message is for, in order, or null. Guard comes first so a request to publish is never half-handled. */
export function matchTool(text: string, ctx: ToolCtx): { tool: Tool; args: Record<string, unknown> } | null {
  for (const tool of TOOLS) {
    const args = tool.match(text, ctx);
    if (args) return { tool, args };
  }
  return null;
}

