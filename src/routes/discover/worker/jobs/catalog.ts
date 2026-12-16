/** Example data. Workers → jobs → skills, and the tools a skill may use. Tools are connected once for the whole company. */

export type ToolId = 'fs' | 'fshr' | 'snow' | 'kb' | 'sp' | 'conf' | 'entra' | 'okta' | 'workday' | 'intune' | 'jamf' | 'teams' | 'slack';
export type CapId = 'tix' | 'kn' | 'id' | 'ppl' | 'dev' | 'chat';
export type Kind = 'read' | 'decide' | 'act';
export type WorkerKey = 'tr' | 'cc';

export const TOOLS: Record<ToolId, { name: string; letter: string; bg: string; fg: string }> = {
  fs: { name: 'Freshservice IT', letter: 'F', bg: '#e8f6ee', fg: '#15803d' },
  fshr: { name: 'Freshservice HR', letter: 'F', bg: '#f1ebfe', fg: '#7c3aed' },
  snow: { name: 'ServiceNow', letter: 'S', bg: '#dff3e6', fg: '#137333' },
  kb: { name: 'IT knowledge base', letter: 'K', bg: '#eef0ff', fg: '#4b53bc' },
  sp: { name: 'SharePoint', letter: 'S', bg: '#e6f4f1', fg: '#0f766e' },
  conf: { name: 'Confluence', letter: 'C', bg: '#e9f2ff', fg: '#0c66e4' },
  entra: { name: 'Microsoft Entra ID', letter: 'E', bg: '#e8f0fe', fg: '#0b62d6' },
  okta: { name: 'Okta', letter: 'O', bg: '#e6f0ff', fg: '#1d4ed8' },
  workday: { name: 'Workday', letter: 'W', bg: '#fff1e6', fg: '#c2410c' },
  intune: { name: 'Intune', letter: 'I', bg: '#e6f4ff', fg: '#006cbe' },
  jamf: { name: 'Jamf', letter: 'J', bg: '#fde8ee', fg: '#b4234f' },
  teams: { name: 'Microsoft Teams', letter: 'T', bg: '#eceafb', fg: '#4b3fbf' },
  slack: { name: 'Slack', letter: 'S', bg: '#fdeaf3', fg: '#a3135f' },
};

export const CAPS: Record<CapId, { name: string; noun: string; tools: ToolId[]; multi?: boolean }> = {
  tix: { name: 'Tickets', noun: 'tickets', tools: ['fs', 'fshr', 'snow'] },
  kn: { name: 'Knowledge', noun: 'articles', tools: ['kb', 'sp', 'conf'], multi: true },
  id: { name: 'Identity', noun: 'user accounts', tools: ['entra', 'okta'] },
  ppl: { name: 'People', noun: 'people records', tools: ['workday', 'entra'] },
  dev: { name: 'Devices', noun: 'devices', tools: ['intune', 'jamf'] },
  chat: { name: 'Chat', noun: 'conversations', tools: ['teams', 'slack'] },
};

export const KIND_TEXT: Record<Kind, [string, string]> = {
  read: ['Reads', 'Looks things up. Changes nothing.'],
  decide: ['Decides', 'Makes a judgement from what it knows.'],
  act: ['Acts', 'Changes something in a tool.'],
};

export type Skill = {
  name: string;
  short: string;
  /** The kind of tool it needs. No cap means it is built in and has nothing to set up. */
  cap?: CapId;
  tool?: ToolId;
  /** Changes something. These ask first unless you change them. */
  acts?: boolean;
  example?: string;
  /** In Freshworks's catalogue but not on this plan. */
  locked?: boolean;
};
export type Job = { name: string; lead: string; skills: Skill[]; planNote?: string };
export type Worker = { key: WorkerKey; name: string; lead: string; jobs: Job[] };

const B = (name: string, short: string): Skill => ({ name, short });
const T = (name: string, short: string, cap: CapId, tool: ToolId, example: string, acts = false): Skill => ({ name, short, cap, tool, example, acts });

export const WORKERS: Record<WorkerKey, Worker> = {
  tr: {
    key: 'tr', name: 'Ticket Resolver', lead: 'What it does with every ticket, in order. Each job is a set of skills.',
    jobs: [
      { name: 'Incident deflection', lead: 'Answers from known fixes before a ticket is needed.', skills: [
        T('Find similar tickets', 'Finds resolved tickets with the same symptoms.', 'tix', 'fs', 'My VPN won’t connect → 12 similar, fixed 9 times'),
        T('Search knowledge', 'Looks for a fix in the articles you’ve connected.', 'kn', 'kb', 'My VPN won’t connect → “Fix VPN drops” (KB-118)'),
        B('Offer the fix', 'Shows the best answer and asks if it worked.'),
      ] },
      { name: 'Context enrichment', lead: 'Adds what your team would otherwise look up.', skills: [
        T('Suggest ticket fields', 'Fills urgency, impact, group and category.', 'tix', 'fs', 'VPN down for 3 people → Urgency high · Group Network', true),
        T('Summarise the ticket', 'Writes a short summary of the conversation.', 'tix', 'fs', '12-message chat → 3-line summary'),
        B('Detect sentiment', 'Spots a frustrated requester early.'),
        T('Look up team and manager', 'Finds the manager for approvals.', 'ppl', 'workday', 'Sam Lee → Manager: Priya S.'),
        B('Flag SLA risk', 'Warns when time is short.'),
      ] },
      { name: 'Incident diagnosis', lead: 'Finds out what is wrong.', skills: [
        T('Check who is asking', 'Confirms identity before touching anything.', 'id', 'entra', 'Sam Lee → Verified, MFA enrolled'),
        B('Find the likely cause', 'Compares with past incidents and known errors.'),
        T('Check the device', 'Reads the device state.', 'dev', 'intune', 'Sam’s MacBook → VPN client v5.2, out of date'),
        B('Choose the fix', 'Picks the best-matching known fix.'),
      ] },
      { name: 'Incident resolution', lead: 'Fixes it, confirms and closes.', skills: [
        T('Run the known fix', 'Follows the matching fix and checks it worked.', 'kn', 'kb', 'KB-118 on Sam’s MacBook → client updated, test passed', true),
        T('Reset a password', 'Resets after checking identity, sends a secure link.', 'id', 'entra', 'I forgot my password → reset, link sent', true),
        T('Close with a summary', 'Closes the ticket with what was done.', 'tix', 'fs', 'INC-48213 → closed with summary', true),
      ] },
      { name: 'Human assistance', lead: 'Passes it to your team when it can’t finish.', skills: [
        B('Decide it needs a person', 'Stops when it is unsure or out of its limits.'),
        T('Hand over with a summary', 'Assigns the ticket with symptoms and steps tried.', 'tix', 'fs', 'INC-48390 → assigned to Network with notes', true),
        B('Tell the requester', 'Says who has it and when to expect news.'),
      ] },
    ],
  },
  cc: {
    key: 'cc', name: 'Employee Concierge', lead: 'What it does with every request that reaches it, in order. Each job is a set of skills.',
    jobs: [
      { name: 'Understand what people need', lead: 'Works out the need from plain words, and asks for anything missing.', skills: [
        B('Work out the need', 'Reads the message and says what the person wants, in one line.'),
        B('Ask for what is missing', 'Asks one short question at a time.'),
        B('Say how sure it is', 'Hands over instead of guessing when it is unsure.'),
      ] },
      { name: 'Solve simple requests in chat', lead: 'Answers from its knowledge, or runs a safe, approved fix.', skills: [
        T('Search knowledge', 'Finds the article that answers the question.', 'kn', 'kb', 'How do I connect to the VPN? → “Fix VPN drops” (KB-118)'),
        T('Answer in chat', 'Replies in the channel where the person asked.', 'chat', 'teams', 'Reply sent in Microsoft Teams with the article', true),
        T('Reset a password', 'Resets after checking identity, sends a secure link.', 'id', 'entra', 'I forgot my password → reset, link sent', true),
        B('Check it worked', 'Asks if that solved it, and reopens if not.'),
      ] },
      { name: 'Keep people updated', lead: 'When it can’t solve it, opens the right ticket and shares status.', skills: [
        T('Open a ticket', 'Opens a ticket with everything it learned.', 'tix', 'fs', 'Laptop won’t turn on → INC-48390 opened', true),
        B('Write the summary', 'Puts the problem and steps tried in a few lines.'),
        T('Share status', 'Tells the person what is happening, in their channel.', 'chat', 'teams', 'INC-48390 → “Network has it, expect news by 3pm”', true),
      ] },
      { name: 'Know who is asking', lead: 'Knows role, team, devices and apps, so answers fit.', skills: [
        T('Look up the person', 'Finds role, team and manager.', 'ppl', 'workday', 'Sam Lee → Design, manager Priya S.'),
        T('Find their devices', 'Reads which devices the person uses.', 'dev', 'intune', 'Sam Lee → MacBook Pro, iPhone'),
        B('Fit the answer', 'Picks the answer that matches their role and device.'),
      ] },
      { name: 'Assign work and hand off', lead: 'Picks the right worker or team, and passes a brief.', skills: [
        B('Pick the right worker or team', 'Chooses who should take it, and why.'),
        T('Hand over with a brief', 'Passes the ticket with who, what, tried and suggested.', 'tix', 'fs', 'INC-48411 → assigned to Ticket Resolver with a brief', true),
        B('Tell the person who has it', 'Says who has it and when to expect news.'),
      ] },
      { name: 'Guide people before things break', lead: 'Spots things a person should do, and walks them through it.', planNote: 'Enterprise plan', skills: [
        { name: 'Spot what is coming', short: 'Notices a certificate or password about to expire.', locked: true },
        { name: 'Walk them through it', short: 'Sends a nudge with the steps.', locked: true },
      ] },
    ],
  },
};

export const skillId = (worker: WorkerKey, job: number, skill: number) => `${worker}:${job}:${skill}`;
export const parseId = (id: string): { worker: WorkerKey; job: number; skill: number } => {
  const [worker, job, skill] = id.split(':');
  return { worker: worker as WorkerKey, job: Number(job), skill: Number(skill) };
};
export const skillOf = (id: string): Skill => { const p = parseId(id); return WORKERS[p.worker].jobs[p.job]!.skills[p.skill]!; };
export const jobOf = (id: string): Job => { const p = parseId(id); return WORKERS[p.worker].jobs[p.job]!; };
export const kindOf = (skill: Skill): Kind => (skill.acts ? 'act' : skill.cap ? 'read' : 'decide');
export const allIds = (worker: WorkerKey): string[] =>
  WORKERS[worker].jobs.flatMap((job, ji) => job.skills.map((_, si) => skillId(worker, ji, si)));
