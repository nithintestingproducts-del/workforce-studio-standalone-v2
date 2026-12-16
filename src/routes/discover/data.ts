import studioMark from '../../assets/discover/studio-mark.svg';
import workerResolver from '../../assets/discover/worker-resolver.png';
import logoSlack from '../../assets/discover/logo-slack.png';
import logoTeams from '../../assets/discover/logo-teams.png';
import freddyAi from '../../assets/discover/freddy-ai.svg';
import askAi from '../../assets/discover/ask-ai.svg';
import spark1 from '../../assets/discover/spark-1.svg';
import spark2 from '../../assets/discover/spark-2.svg';
import spark3 from '../../assets/discover/spark-3.svg';
import spark4 from '../../assets/discover/spark-4.svg';
import trendUp from '../../assets/discover/trend-up.svg';
import pieLayer from '../../assets/discover/pie-layer.svg';
import helpMedia from '../../assets/discover/help-media.png';
import helpBadge from '../../assets/discover/help-badge.svg';
import freddyNew from '../../assets/discover/freddy-new.svg';
import fixEditIcon from '../../assets/discover/fix-edit.png';
import { workers } from '../onboarding/data';

export {
  studioMark,
  workerResolver,
  logoSlack,
  logoTeams,
  freddyAi,
  askAi,
  pieLayer,
  helpMedia,
  helpBadge,
  freddyNew,
  fixEditIcon,
};

export type NavItem = {
  id: string;
  label: string;
  to: string;
  icon: string;
};

export const primaryNav: NavItem[] = [
  { id: 'overview', label: 'Overview', to: '/discover/overview', icon: 'Home' },
  { id: 'monitor', label: 'Monitor', to: '/discover/monitor', icon: 'Status' },
  { id: 'improve', label: 'Improve', to: '/discover/improve', icon: 'AiResponse' },
  { id: 'value', label: 'Value', to: '/discover/value', icon: 'Time' },
];

export const libraryNav: NavItem[] = [
  { id: 'knowledge', label: 'Knowledge', to: '/discover/knowledge', icon: 'Solution' },
  { id: 'sops', label: 'SOPs', to: '/discover/sops', icon: 'SimilarArticle' },
  { id: 'apps', label: 'Apps', to: '/discover/apps', icon: 'Apps' },
];

export const setupNav: NavItem[] = [
  { id: 'escalation', label: 'Handoff', to: '/discover/escalation', icon: 'Excalation' },
];

export type RosterAgent = {
  id: string;
  name: string;
  live: boolean;
  subtitle: string;
};

const rosterIds = ['concierge', 'resolver', 'curator'] as const;

export const rosterAgents: RosterAgent[] = rosterIds.map((id) => {
  const w = workers.find((x) => x.id === id)!;
  return {
    id: w.id,
    name: w.name,
    live: true,
    subtitle:
      id === 'resolver'
        ? 'Works your ticket queue · Level 1'
        : id === 'concierge'
          ? 'Answers employees in chat · Level 1'
          : 'Writes what’s missing · Level 1',
  };
});

export const moreNotStarted = 4;

export const agentTabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'authority', label: 'Authority' },
  { id: 'scope', label: 'Scope' },
  { id: 'logs', label: 'Logs' },
] as const;

export type AgentTab = (typeof agentTabs)[number]['id'];

export const metrics = [
  {
    id: 'conversations',
    label: 'Total Conversations',
    value: '18,000',
    delta: '7%',
    spark: spark1,
  },
  {
    id: 'deflection',
    label: 'Deflection rate',
    value: '81%',
    delta: '3%',
    spark: spark2,
  },
  {
    id: 'resolution',
    label: 'Avg. resolution time',
    value: '1m 42s',
    delta: null,
    spark: spark3,
  },
  {
    id: 'freed',
    label: 'Human time freed',
    value: '204 hrs',
    delta: '18%',
    spark: spark4,
  },
] as const;

export { trendUp };

/** Colors match Figma pie-layer.svg paths pie0–pie4 */
export const trafficSplit = {
  center: '1,748',
  items: [
    { label: 'Password & access', count: '3,869', color: '#4387F5' },
    { label: 'Software & licences', count: '3,370', color: '#6FD195' },
    { label: 'Policy questions', count: '2,371', color: '#FFAE4C' },
    { label: 'Facilities agent', count: '1,747', color: '#90C6FE' },
    { label: 'Legal & compliance', count: '1,123', color: '#CFD7DF' },
  ],
};

export const capabilities = [
  { title: 'Sort and prioritise', detail: 'Category, priority and group on arrival' },
  { title: 'Summarise the thread', detail: 'The internal summary a person reads first' },
  { title: 'Write the reply', detail: 'The message that reaches the requester' },
  { title: 'Propose a fix', detail: 'The technical remedy for someone to run' },
  { title: 'Grant access', detail: 'Resets, unlocks, group membership' },
  { title: 'Hand over to a person', detail: 'Writes the brief and routes it' },
];

export const helpResources = [
  {
    id: 'does',
    title: 'What Ticket Resolver actually does',
    body: 'The job in plain language, queue in, SOP applied, answer or handover out.',
    kind: 'photo' as const,
  },
  {
    id: 'sops',
    title: 'How its SOPs decide its answers',
    body: 'Why the same question gets the same answer every time, and what happens when no SOP matches.',
    kind: 'sop' as const,
  },
];

export const assistantPrompts = [
  { id: '1', label: 'Learn more. Find related information' },
  { id: '2', label: 'What can I do here. Suggest useful action on this' },
  { id: '3', label: 'Summarize. Give me the highlights from this view' },
];

export const studioHomeStats = [
  { id: 'workers', value: '7', label: 'Digital workers' },
  { id: 'workspaces', value: '6', label: 'Workspaces connected' },
  { id: 'knowledge', value: '12', label: 'Knowledge & SOPs' },
  { id: 'readiness', value: '16%', label: 'Readiness score', tone: 'success' as const },
];

export const studioSetupSteps = [
  {
    id: 'activate',
    number: 1,
    title: 'Activate digital workers',
    tip: 'Each one already knows its job, you’re choosing who joins next, not building one from scratch.',
    body: 'Choose the specialized agents this orchestrator will manage. Each agent you add brings its own expertise. HR, IT, Finance, all accessible from one unified entry point for employees.',
  },
  {
    id: 'knowledge',
    number: 2,
    title: 'Setup your knowledge and SOPs',
    tip: '',
    body: '',
  },
  {
    id: 'apps',
    number: 3,
    title: 'Connect your apps',
    tip: '',
    body: '',
  },
  {
    id: 'escalations',
    number: 4,
    title: 'Configure escalations',
    tip: '',
    body: '',
  },
] as const;

export const studioHomeHelp = [
  {
    id: 'does',
    title: 'What Ticket Resolver actually does',
    body: 'The job in plain language, queue in, SOP applied, answer or handover out.',
    kind: 'photo' as const,
  },
  {
    id: 'sops',
    title: 'How its SOPs decide its answers',
    body: 'Why the same question gets the same answer every time, and what happens when no SOP matches.',
    kind: 'sop' as const,
  },
  {
    id: 'video',
    title: 'Watch a worker go live, start to finish',
    body: '2 min · the exact four steps above, on Ticket Resolver',
    kind: 'video' as const,
  },
];

export const setupAssistantSuggestions = [
  {
    id: 'next',
    title: 'Which one should I add next?',
    subtitle: 'Based on your current ticket volume',
    icon: 'MagicWand' as const,
    action: 'navigate' as const,
    to: '/discover/agents/resolver/overview',
    reply:
      'Based on your ticket volume, Ticket Resolver is the strongest next add, it clears Level-1 queue work first. Opening its overview now.',
  },
  {
    id: 'explain',
    title: 'What does a digital worker do?',
    subtitle: 'A 2-minute explainer',
    icon: 'Plus' as const,
    action: 'explain' as const,
    reply:
      'A digital worker is a specialized agent with a clear job, for example Ticket Resolver sorts, summarizes, and replies on Level-1 tickets using your SOPs. You pick who joins; you don’t build from scratch.',
  },
  {
    id: 'video',
    title: 'Show me a video walkthrough',
    subtitle: 'See a worker go live, start to finish',
    icon: 'CirclePlay' as const,
    action: 'video' as const,
    reply:
      'Here’s the walkthrough outline: activate a worker from your crew, connect knowledge & SOPs, wire apps, then set escalations. Ticket Resolver is the example end-to-end path, open Explore your crew when you’re ready.',
  },
];

export const studioUser = {
  name: 'Nithin',
  initials: 'AT',
  org: 'Acme Corp · Pro',
};
