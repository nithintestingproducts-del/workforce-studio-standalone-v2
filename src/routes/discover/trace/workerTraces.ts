import type { TraceConversation, TraceStep } from './data';

const CONCIERGE = '/discover/agents/concierge/logs';
const CURATOR = '/discover/agents/curator/logs';

function trace(
  id: string,
  title: string,
  status: TraceConversation['status'],
  statusLabel: string,
  subtitle: string,
  duration: string,
  logsBackTo: string,
  steps: TraceStep[],
  summary: TraceConversation['summary'],
  root: TraceConversation['rootCause'],
  similar: TraceConversation['similar'],
  next: TraceConversation['next'],
): TraceConversation {
  return { id, title, status, statusLabel, subtitle, duration, logsBackTo, steps, summary, rootCause: root, similar, next };
}

const passwordReset: TraceConversation = trace(
  'conc-pw',
  'Conversation · Reset my password',
  'escalated',
  'Handed to a person',
  'Today · 2 hours ago · Slack · Mia T.',
  '6m 10s',
  CONCIERGE,
  [
    {
      id: '1',
      kind: 'received',
      title: 'Received by Employee Concierge',
      time: '8:40:02 AM',
      meta: 'Slack · Mia T.',
      badge: { label: 'Inbound', tone: 'inbound' },
      channel: 'Slack',
      bubble: 'Reset my password. I also need access to the finance group.',
    },
    {
      id: '2',
      kind: 'intent',
      title: 'Worker and job identified',
      time: '8:40:03 AM',
      badge: { label: '96% confidence', tone: 'confidence' },
      tools: [{ app: 'Freddy AI', action: 'Identify worker and job', endpoint: 'intent.classify' }],
      thought: ['Two asks in one message: a password reset and a group change.', 'Split them, since one is routine and the other changes a role.'],
      fields: [
        { label: 'Job', value: 'Password recovery' },
        { label: 'Also asked', value: 'Role change · finance group' },
      ],
      code: 'reason: Password reset is allowed after identity check. Role changes are always a person.',
    },
    {
      id: '3',
      kind: 'investigate',
      title: 'Checked who is asking',
      time: '8:40:04 AM',
      meta: 'Sign-in · Microsoft Entra ID',
      tools: [{ app: 'Microsoft Entra ID', action: 'Look up person', endpoint: 'users.get' }],
      thought: [
        'Confirmed Mia T.’s identity against Entra ID before preparing anything.',
        'Password reset is inside what the Concierge may do on its own.',
        'Adding her to the finance group changes group membership, which is always a person, regardless of confidence.',
      ],
      bullets: [
        'Matched Mia T. to her employee record',
        'Password reset is a routine action it may prepare',
        'Adding her to the finance group is a role change',
      ],
      resultBox: {
        tone: 'amber',
        lines: ['password_reset: allowed', 'role_change: outside what it may do', 'decision: hand the whole request to the service desk'],
      },
    },
    {
      id: '4',
      kind: 'handoff',
      title: 'Handed to the service desk',
      time: '8:40:12 AM',
      tools: [{ app: 'Freshservice', action: 'Route to worker', endpoint: 'tickets.route' }],
      resultBox: {
        tone: 'purple',
        lines: ['who: Mia T.', 'asked: password reset and finance group', 'why_stopped: role change is always a person', 'brief: identity already checked'],
      },
    },
    {
      id: '5',
      kind: 'confirm',
      title: 'Mia was told a person will finish it',
      time: '8:46:12 AM',
      meta: 'total 6m 10s',
      badge: { label: 'With a person', tone: 'warn' },
      channel: 'Slack',
      confirmLine: 'The Concierge did not change her role. The service desk has the password request and the group she asked for.',
    },
  ],
  [
    { label: 'Total duration', value: '6m 10s' },
    { label: 'Agents involved', value: '2 · Employee Concierge, Service desk' },
    { label: 'Match confidence', value: '96%' },
    { label: 'Resolution status', value: 'Stopped · role change' },
    { label: 'Channel', value: 'Slack', channelIcon: true },
    { label: 'User', value: 'Mia T.' },
  ],
  {
    title: 'Why it stopped',
    body: 'A password reset was allowed. The finance group is a role change, and role changes always go to a person.',
    fix: 'The service desk resets the password and decides the group. Nothing was changed on its own.',
    ctaLabel: 'Open Workflows',
    ctaTo: '/discover/agents/concierge/flow',
  },
  {
    countLabel: '4 this week',
    items: [
      { id: 'a', query: 'Reset my password and add me to payroll', when: 'Yesterday' },
      { id: 'b', query: 'I forgot my password', when: 'Apr 16' },
      { id: 'c', query: 'Unlock me and change my role', when: 'Apr 15' },
    ],
    conclusion: 'Password-only requests finish in chat. Any request that also changes a role still goes to a person.',
    viewAllTo: CONCIERGE,
  },
  {
    label: 'What happens next',
    steps: [
      { label: 'Service desk finishes the password', to: '/discover/agents/resolver/logs' },
      { label: 'A person decides the finance group', to: '/discover/agents/concierge/flow' },
    ],
  },
);

const vpn: TraceConversation = trace(
  'conc-vpn',
  'Conversation · How do I connect to the VPN?',
  'closed',
  'Solved in chat',
  'Today · 4 min ago · Slack · Priya S.',
  '38s',
  CONCIERGE,
  [
    { id: '1', kind: 'received', title: 'Received by Employee Concierge', time: '10:22:01 AM', meta: 'Slack · Priya S.', badge: { label: 'Inbound', tone: 'inbound' }, channel: 'Slack', bubble: 'How do I connect to the VPN?' },
    { id: '2', kind: 'intent', title: 'Worker and job identified', time: '10:22:01 AM', badge: { label: '98% confidence', tone: 'confidence' }, tools: [{ app: 'Freddy AI', action: 'Identify worker and job', endpoint: 'intent.classify' }], fields: [{ label: 'Job', value: 'VPN setup' }, { label: 'Source', value: 'Network and VPN' }] },
    { id: '3', kind: 'investigate', title: 'Answered from its knowledge', time: '10:22:02 AM', tools: [{ app: 'Freshservice Knowledge', action: 'Search articles', endpoint: 'kb.search' }], thought: ['Found a direct match above the citation bar, so this can be answered in chat.'], bullets: ['Opened “Connect to the VPN”', 'Steps matched GlobalProtect and Acme-EU'], resultBox: { tone: 'green', lines: ['article: Connect to the VPN', 'result: answered in the thread'] } },
    { id: '4', kind: 'confirm', title: 'Priya stayed in the chat', time: '10:22:39 AM', meta: 'total 38s', badge: { label: 'Solved', tone: 'success' }, channel: 'Slack', confirmLine: 'Open GlobalProtect, choose Acme-EU, and sign in. No ticket was opened.' },
  ],
  [
    { label: 'Total duration', value: '38s' },
    { label: 'Agents involved', value: '1 · Employee Concierge' },
    { label: 'Resolution status', value: 'Solved in chat' },
    { label: 'Channel', value: 'Slack', channelIcon: true },
    { label: 'User', value: 'Priya S.' },
  ],
  { title: 'What answered it', body: 'Network and VPN is switched on, and the article covers this question.', fix: 'Nothing to change. The same article will answer the next one.', ctaLabel: 'Open Knowledge', ctaTo: '/discover/agents/concierge/know' },
  { countLabel: '12 today', items: [{ id: 'a', query: 'VPN drops after sleep', when: '10:05' }, { id: 'b', query: 'Which VPN client do we use?', when: '9:40' }], conclusion: 'Most VPN questions are answered from the same article.', viewAllTo: CONCIERGE },
  { label: 'What happens next', steps: [{ label: 'No ticket', to: CONCIERGE }, { label: 'Article stays the source', to: '/discover/agents/concierge/know' }] },
);

const figma: TraceConversation = trace(
  'conc-figma',
  'Conversation · Can I get Figma?',
  'escalated',
  'Passed to Ticket Resolver',
  'Today · 12 min ago · Teams · Tom R.',
  '1m 05s',
  CONCIERGE,
  [
    { id: '1', kind: 'received', title: 'Received by Employee Concierge', time: '10:14:10 AM', meta: 'Teams · Tom R.', badge: { label: 'Inbound', tone: 'inbound' }, channel: 'Teams', bubble: 'Can I get Figma?' },
    { id: '2', kind: 'intent', title: 'Worker and job identified', time: '10:14:11 AM', badge: { label: '93% confidence', tone: 'confidence' }, tools: [{ app: 'Freddy AI', action: 'Identify worker and job', endpoint: 'intent.classify' }], fields: [{ label: 'Job', value: 'Software licence' }, { label: 'Digital worker', value: 'Ticket Resolver' }] },
    { id: '3', kind: 'handoff', title: 'Passed to Ticket Resolver', time: '10:14:12 AM', tools: [{ app: 'Freshservice', action: 'Route to worker', endpoint: 'tickets.route' }], resultBox: { tone: 'purple', lines: ['who: Tom R.', 'need: Figma licence', 'brief: asked in Teams, no seat confirmed'] } },
    { id: '4', kind: 'confirm', title: 'Tom was told who has it', time: '10:15:15 AM', badge: { label: 'Passed on', tone: 'warn' }, channel: 'Teams', confirmLine: 'The Concierge did not assign a licence. Ticket Resolver has the request and the brief.' },
  ],
  [
    { label: 'Total duration', value: '1m 05s' },
    { label: 'Agents involved', value: '2 · Employee Concierge, Ticket Resolver' },
    { label: 'Resolution status', value: 'Passed to a worker' },
    { label: 'Channel', value: 'Teams' },
    { label: 'User', value: 'Tom R.' },
  ],
  { title: 'Why it passed the work on', body: 'A new licence is a workflow Ticket Resolver runs. The Concierge only gathers the request.', fix: 'Ticket Resolver checks for a spare seat and assigns Figma if one is free.', ctaLabel: 'Open Ticket Resolver', ctaTo: '/discover/agents/resolver/overview' },
  { countLabel: '6 this week', items: [{ id: 'a', query: 'Need a Figma seat', when: 'Apr 16' }, { id: 'b', query: 'Can design get Adobe?', when: 'Apr 14' }], conclusion: 'Software asks follow the same handoff: Concierge collects, Ticket Resolver acts.', viewAllTo: CONCIERGE },
  { label: 'What happens next', steps: [{ label: 'Ticket Resolver checks seats', to: '/discover/agents/resolver/logs' }, { label: 'Tom hears back in Teams', to: CONCIERGE }] },
);

const locked: TraceConversation = trace(
  'conc-lock',
  'Conversation · I’m locked out, new phone',
  'escalated',
  'Identity Team took over',
  'Today · 1 hr ago · Slack · Ben K.',
  '4m 20s',
  CONCIERGE,
  [
    { id: '1', kind: 'received', title: 'Received by Employee Concierge', time: '9:26:00 AM', meta: 'Slack · Ben K.', badge: { label: 'Inbound', tone: 'inbound' }, channel: 'Slack', bubble: 'I’m locked out. New phone, MFA won’t accept the code.' },
    { id: '2', kind: 'intent', title: 'Worker and job identified', time: '9:26:01 AM', badge: { label: '97% confidence', tone: 'confidence' }, tools: [{ app: 'Freddy AI', action: 'Identify worker and job', endpoint: 'intent.classify' }], fields: [{ label: 'Job', value: 'MFA device change' }, { label: 'Rule', value: 'Always a person' }] },
    { id: '3', kind: 'investigate', title: 'Stopped before changing MFA', time: '9:26:02 AM', tools: [{ app: 'Microsoft Entra ID', action: 'Look up person', endpoint: 'users.get' }], thought: ['Identity confirmed, but an MFA device reset can lock the wrong person out.', 'This action is never taken alone, no matter how confident the match is.'], bullets: ['Confirmed Ben K. is the person asking', 'MFA resets and role changes are never done alone'], resultBox: { tone: 'amber', lines: ['action: reset MFA', 'rule: always a person', 'next: Identity Team'] } },
    { id: '4', kind: 'maya-handoff', title: 'Identity Team took over', time: '9:26:40 AM', handoffCard: { summary: 'Ben is locked out on a new phone. The Concierge checked who he is and stopped.', suggestedFix: 'Reset MFA after a person confirms the new device.', similar: 'MFA resets this week followed the same rule.', confidence: 'Identity was checked before the handoff.', ctaLabel: 'Open Workflows', ctaTo: '/discover/agents/concierge/flow' } },
    { id: '5', kind: 'confirm', title: 'Ben was told a person has it', time: '9:30:20 AM', badge: { label: 'With a person', tone: 'warn' }, channel: 'Slack', confirmLine: 'Nothing on the account was changed in chat. Identity Team has the brief.' },
  ],
  [
    { label: 'Total duration', value: '4m 20s' },
    { label: 'Agents involved', value: '2 · Employee Concierge, Identity Team' },
    { label: 'Resolution status', value: 'Always a person' },
    { label: 'Channel', value: 'Slack', channelIcon: true },
    { label: 'User', value: 'Ben K.' },
  ],
  { title: 'Why a person took it', body: 'Resetting MFA can lock the wrong person out, so that action is never done alone.', fix: 'Identity Team confirms the new phone, then resets MFA.', ctaLabel: 'Open Workflows', ctaTo: '/discover/agents/concierge/flow' },
  { countLabel: '3 this week', items: [{ id: 'a', query: 'New phone, can’t sign in', when: 'Apr 16' }, { id: 'b', query: 'Lost my authenticator', when: 'Apr 15' }], conclusion: 'Every MFA reset this week stopped at the same rule.', viewAllTo: CONCIERGE },
  { label: 'What happens next', steps: [{ label: 'Identity Team confirms the device', to: '/discover/agents/concierge/flow' }, { label: 'Ben can sign in again', to: CONCIERGE }] },
);

const calendar: TraceConversation = trace(
  'conc-cal',
  'Conversation · How do I share my calendar?',
  'closed',
  'Solved in chat',
  'Today · 1 hr ago · Portal · Lena W.',
  '44s',
  CONCIERGE,
  [
    { id: '1', kind: 'received', title: 'Received by Employee Concierge', time: '9:18:02 AM', meta: 'Portal · Lena W.', badge: { label: 'Inbound', tone: 'inbound' }, channel: 'Portal', bubble: 'How do I share my calendar?' },
    { id: '2', kind: 'intent', title: 'Worker and job identified', time: '9:18:02 AM', badge: { label: '95% confidence', tone: 'confidence' }, tools: [{ app: 'Freddy AI', action: 'Identify worker and job', endpoint: 'intent.classify' }], fields: [{ label: 'Job', value: 'Calendar sharing' }, { label: 'Source', value: 'Email and calendar' }] },
    { id: '3', kind: 'investigate', title: 'Answered from its knowledge', time: '9:18:03 AM', tools: [{ app: 'Freshservice Knowledge', action: 'Search articles', endpoint: 'kb.search' }], resultBox: { tone: 'green', lines: ['article: Calendar sharing', 'result: steps sent in the portal chat'] } },
    { id: '4', kind: 'confirm', title: 'Lena got the steps', time: '9:18:46 AM', badge: { label: 'Solved', tone: 'success' }, channel: 'Portal', confirmLine: 'She stayed in the portal chat. No ticket was opened.' },
  ],
  [
    { label: 'Total duration', value: '44s' },
    { label: 'Agents involved', value: '1 · Employee Concierge' },
    { label: 'Resolution status', value: 'Solved in chat' },
    { label: 'Channel', value: 'Portal' },
    { label: 'User', value: 'Lena W.' },
  ],
  { title: 'What answered it', body: 'The calendar article is in a collection that is switched on.', fix: 'No change. The same steps will be used next time.', ctaLabel: 'Open Knowledge', ctaTo: '/discover/agents/concierge/know' },
  { countLabel: '5 today', items: [{ id: 'a', query: 'Share my calendar with my manager', when: '9:02' }, { id: 'b', query: 'Calendar permissions', when: '8:41' }], conclusion: 'Calendar questions are answered from one article.', viewAllTo: CONCIERGE },
  { label: 'What happens next', steps: [{ label: 'No ticket', to: CONCIERGE }] },
);

const curatorVpn: TraceConversation = trace(
  'cur-vpn',
  'Draft · Connect to the new VPN client',
  'escalated',
  'Waiting for you',
  'Today · Knowledge Curator',
  'Waiting',
  CURATOR,
  [
    { id: '1', kind: 'received', title: 'A solved ticket had no matching article', time: '9:12 AM', badge: { label: 'Source ticket', tone: 'inbound' }, bubble: 'Priya’s VPN ticket was solved with steps that are not in “Connect to the VPN”.' },
    { id: '2', kind: 'investigate', title: 'Draft written from the fix', time: '9:14 AM', tools: [{ app: 'Freshservice', action: 'Read resolved ticket', endpoint: 'tickets.get' }, { app: 'Freshservice Knowledge', action: 'Draft article', endpoint: 'kb.articles.draft' }], thought: ['The fix that solved the ticket is not in any article the Concierge can cite.', 'Wrote a draft from that fix rather than editing the live article directly.'], bullets: ['Read the resolution on the ticket', 'Drafted steps for the new GlobalProtect client', 'Left the current article untouched'] },
    { id: '3', kind: 'maya-review', title: 'Waiting for your approval', time: '9:14 AM', reviewLine: 'Nothing is published until you approve this draft.', reviewLink: { label: 'Open Workflows', to: '/discover/agents/curator/flow' } },
  ],
  [
    { label: 'Status', value: 'Draft · not published' },
    { label: 'Source', value: 'Solved VPN ticket' },
    { label: 'Collection', value: 'Network and VPN' },
    { label: 'Worker', value: 'Knowledge Curator' },
  ],
  { title: 'Why it is waiting', body: 'The Curator only drafts. You approve each article before it goes live.', fix: 'Read the draft, then approve it or send it back.', ctaLabel: 'Open Workflows', ctaTo: '/discover/agents/curator/flow' },
  { countLabel: '2 waiting', items: [{ id: 'a', query: 'New VPN client steps', when: 'Today' }, { id: 'b', query: 'Guest Wi-Fi code', when: 'Yesterday' }], conclusion: 'Drafts stay private until you approve them.', viewAllTo: CURATOR },
  { label: 'What happens next', steps: [{ label: 'You approve the draft', to: '/discover/agents/curator/flow' }, { label: 'It publishes to Network and VPN', to: '/discover/agents/curator/know' }] },
);

const curatorKb: TraceConversation = trace(
  'cur-kb',
  'Review · KB-204 SSO sign-in',
  'escalated',
  'Refresh suggested',
  'Yesterday · Knowledge Curator',
  'Review',
  CURATOR,
  [
    { id: '1', kind: 'received', title: 'Answers no longer match the article', time: 'Yesterday', badge: { label: 'Out of date', tone: 'warn' }, fields: [{ label: 'Article', value: 'KB-204 SSO sign-in' }, { label: 'Signal', value: '61 of 79 reopened requests came back to this article' }] },
    { id: '2', kind: 'investigate', title: 'Compared the article with recent fixes', time: 'Yesterday', tools: [{ app: 'Freshservice', action: 'Read reopened tickets', endpoint: 'tickets.list' }, { app: 'Freshservice Knowledge', action: 'Read article', endpoint: 'kb.articles.get' }], thought: ['61 of 79 reopens on this article point to the same gap: the sign-in page changed.', 'Suggesting a refresh, not publishing it, since this needs a human sign-off.'], bullets: ['Recent tickets use the new SSO client', 'KB-204 still describes the old sign-in page'], resultBox: { tone: 'amber', lines: ['article: KB-204', 'gap: old sign-in steps', 'suggestion: refresh, do not publish yet'] } },
    { id: '3', kind: 'maya-review', title: 'Refresh is ready for you', time: 'Yesterday', reviewLine: 'The Curator marked what changed. The live article is unchanged until you approve the refresh.', reviewLink: { label: 'Open Knowledge', to: '/discover/agents/curator/know' } },
  ],
  [
    { label: 'Status', value: 'Refresh suggested' },
    { label: 'Article', value: 'KB-204' },
    { label: 'Reopens', value: '61 of 79' },
    { label: 'Worker', value: 'Knowledge Curator' },
  ],
  { title: 'Why a refresh was suggested', body: 'People who followed KB-204 came back, because the sign-in steps changed.', fix: 'Approve the refresh so the article matches how people sign in now.', ctaLabel: 'Open Knowledge', ctaTo: '/discover/agents/curator/know' },
  { countLabel: '1 article', items: [{ id: 'a', query: 'SSO sign-in page moved', when: 'Yesterday' }], conclusion: 'This is the article behind most reopened VPN and sign-in requests.', viewAllTo: CURATOR },
  { label: 'What happens next', steps: [{ label: 'You approve the refresh', to: '/discover/agents/curator/flow' }, { label: 'KB-204 updates in the knowledge base', to: '/discover/agents/curator/know' }] },
);

const curatorPublished: TraceConversation = trace(
  'cur-pw',
  'Published · Reset a password',
  'closed',
  'Published',
  '2 days ago · Knowledge Curator',
  'Published',
  CURATOR,
  [
    { id: '1', kind: 'received', title: 'Drafted from solved password tickets', time: '2 days ago', badge: { label: 'Draft', tone: 'inbound' }, bubble: 'People kept asking how a password reset works after identity is checked.' },
    { id: '2', kind: 'maya-review', title: 'You approved the article', time: '2 days ago', reviewLine: 'You approved “Reset a password” before it was published. Nothing went live on its own.' },
    { id: '3', kind: 'maya-update', title: 'Published to Accounts and passwords', time: '2 days ago', tools: [{ app: 'Freshservice Knowledge', action: 'Publish article', endpoint: 'kb.articles.publish' }], sorLine: 'The article is now in the collection the Concierge can cite.', sorLink: { label: 'Open Knowledge', to: '/discover/agents/curator/know' } },
    { id: '4', kind: 'confirm', title: 'The Concierge can use it', time: '2 days ago', badge: { label: 'Published', tone: 'success' }, confirmLine: 'Later password questions can be answered from this article, except role changes, which still go to a person.' },
  ],
  [
    { label: 'Status', value: 'Published' },
    { label: 'Article', value: 'Reset a password' },
    { label: 'Collection', value: 'Accounts and passwords' },
    { label: 'Worker', value: 'Knowledge Curator' },
  ],
  { title: 'What was published', body: 'The article explains a password reset after the Concierge checks who is asking.', fix: 'Role changes stay with a person. The article does not tell the Concierge to change groups.', ctaLabel: 'Open Concierge knowledge', ctaTo: '/discover/agents/concierge/know' },
  { countLabel: '1 published', items: [{ id: 'a', query: 'Reset a password', when: '2 days ago' }], conclusion: 'Approved articles are the only ones the Concierge will cite.', viewAllTo: CURATOR },
  { label: 'What happens next', steps: [{ label: 'Concierge cites the article', to: '/discover/agents/concierge/logs' }, { label: 'You still approve the next draft', to: '/discover/agents/curator/flow' }] },
);

export const workerTraces: Record<string, TraceConversation> = {
  'conc-pw': passwordReset,
  'conc-vpn': vpn,
  'conc-figma': figma,
  'conc-lock': locked,
  'conc-cal': calendar,
  'cur-vpn': curatorVpn,
  'cur-kb': curatorKb,
  'cur-pw': curatorPublished,
};
