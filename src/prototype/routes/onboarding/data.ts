import workersImg from '../../assets/onboarding/workers.png';
import conciergeArt from '../../assets/onboarding/workers/concierge.png';
import resolverArt from '../../assets/onboarding/workers/resolver.png';
import curatorArt from '../../assets/onboarding/workers/curator.png';
import hardwareArt from '../../assets/onboarding/workers/hardware.png';
import finderArt from '../../assets/onboarding/workers/finder.png';
import cyclerArt from '../../assets/onboarding/workers/cycler.png';
import vendorArt from '../../assets/onboarding/workers/vendor.png';
import insightsArt from '../../assets/onboarding/workers/insights.png';
import mark from '../../assets/onboarding/mark.svg';
import readyMark from '../../assets/onboarding/ready-mark.svg';
import sourceFreshservice from '../../assets/onboarding/source-freshservice.png';
import sourceConfluence from '../../assets/onboarding/source-confluence.png';
import sourceNotion from '../../assets/onboarding/source-notion.png';
import sourceSlack from '../../assets/onboarding/source-slack.png';
import sourceDrive from '../../assets/onboarding/source-drive.png';

export const studioMark = mark;
export const readyMarkSrc = readyMark;

export type SpriteCrop = {
  w: number;
  left: string;
  top: string;
  imgW: string;
  imgH: string;
};

export type Worker = {
  id: string;
  name: string;
  description: string;
  crop: SpriteCrop;
};

const sprite = { src: workersImg, imgH: '446.72%' };

export const workers: Worker[] = [
  {
    id: 'concierge',
    name: 'Employee Concierge',
    description: 'Answers employees in chat before a ticket is raised.',
    crop: { ...sprite, w: 104, left: '-121.92%', top: '-68.82%', imgW: '766.92%' },
  },
  {
    id: 'resolver',
    name: 'Ticket Resolver',
    description: 'Works your queue end to end, following your SOPs.',
    crop: { ...sprite, w: 113, left: '-10%', top: '-68.82%', imgW: '705.84%' },
  },
  {
    id: 'curator',
    name: 'Knowledge Curator',
    description: 'Writes what’s missing, retires what’s stale.',
    crop: { ...sprite, w: 105, left: '-224.76%', top: '-68.82%', imgW: '759.62%' },
  },
  {
    id: 'insights',
    name: 'Insights Finder',
    description: 'Finds what’s changing in your tickets, and tells the right person.',
    crop: { ...sprite, w: 104, left: '-229.62%', top: '-187.59%', imgW: '766.92%' },
  },
  {
    id: 'hardware',
    name: 'Hardware Handler',
    description: 'Laptop replacements, warranty claims, peripheral orders.',
    crop: { ...sprite, w: 104, left: '-331.44%', top: '-68.82%', imgW: '766.92%' },
  },
  {
    id: 'finder',
    name: 'Problem Finder',
    description: 'Spots recurring incidents before they’re reported again and again.',
    crop: { ...sprite, w: 101, left: '-453.76%', top: '-68.66%', imgW: '789.7%' },
  },
  {
    id: 'cycler',
    name: 'Asset Cycler',
    description: 'Refreshes, retires and reallocates hardware. Reduces asset spend.',
    crop: { ...sprite, w: 102, left: '-555.2%', top: '-68.66%', imgW: '781.96%' },
  },
  {
    id: 'vendor',
    name: 'Vendor Coordinator',
    description: 'Chases vendor tickets, tracks SLAs, escalates when they slip.',
    crop: { ...sprite, w: 107, left: '-631.12%', top: '-68.74%', imgW: '745.42%' },
  },
];

export const workersSprite = workersImg;

/** Crops of workers.png, one illustration per worker, for the corridor hero. */
export const workerCorridorImages = [
  { src: conciergeArt, alt: 'Employee Concierge' },
  { src: resolverArt, alt: 'Ticket Resolver' },
  { src: curatorArt, alt: 'Knowledge Curator' },
  { src: insightsArt, alt: 'Insights Finder' },
  { src: hardwareArt, alt: 'Hardware Handler' },
  { src: finderArt, alt: 'Problem Finder' },
  { src: cyclerArt, alt: 'Asset Cycler' },
  { src: vendorArt, alt: 'Vendor Coordinator' },
];

export type Workspace = {
  id: string;
  name: string;
  detail: string;
  tickets: number;
};

export const workspaces: Workspace[] = [
  { id: 'eu', name: 'Support — EU', detail: '+340 tickets/day toward your total', tickets: 340 },
  { id: 'us', name: 'Support — US', detail: '+410 tickets/day toward your total', tickets: 410 },
  { id: 'billing', name: 'Billing', detail: '+96 tickets/day if you turn this on', tickets: 96 },
  { id: 'feedback', name: 'Product Feedback', detail: '+28 tickets/day if you turn this on', tickets: 28 },
  { id: 'billing-2', name: 'Billing', detail: '+96 tickets/day if you turn this on', tickets: 96 },
];

const FULL_TICKETS = 579;
const RAW_TOTAL = workspaces.reduce((sum, workspace) => sum + workspace.tickets, 0);

export function workspaceSummary(selectedIds: string[]) {
  const selected = new Set(selectedIds);
  const raw = workspaces.reduce((sum, workspace) => (selected.has(workspace.id) ? sum + workspace.tickets : sum), 0);
  const tickets = RAW_TOTAL === 0 ? 0 : Math.round((raw / RAW_TOTAL) * FULL_TICKETS);
  const percent = Math.round((tickets / FULL_TICKETS) * 57);
  const hours = (tickets / FULL_TICKETS) * 38.6;
  const remaining = workspaces.length - selectedIds.length;
  return { tickets, percent, hours, remaining };
}

export type Source = {
  id: string;
  name: string;
  detail: string;
  icon: string;
};

export const sources: Source[] = [
  {
    id: 'freshservice',
    name: 'Freshservice Solutions',
    detail: 'Your existing help center articles — +45% readiness',
    icon: sourceFreshservice,
  },
  {
    id: 'confluence',
    name: 'Confluence',
    detail: 'Sync between Google Calendar and ClickUp.',
    icon: sourceConfluence,
  },
  {
    id: 'notion',
    name: 'Notion',
    detail: 'Preview, create, and search Jira issues all within ClickUp.',
    icon: sourceNotion,
  },
  {
    id: 'slack',
    name: 'Slack',
    detail: 'Bring ClickUp inside Slack with commands and notifications.',
    icon: sourceSlack,
  },
  {
    id: 'drive',
    name: 'Google Drive',
    detail: 'Bring ClickUp inside Slack with commands and notifications.',
    icon: sourceDrive,
  },
];

export function sourceReadiness(selectedIds: string[]) {
  const extras = selectedIds.filter((id) => id !== 'freshservice').length;
  const hasFreshservice = selectedIds.includes('freshservice');
  const score = Math.min(90, (hasFreshservice ? 60 : 24) + extras * 7.5);
  const confident = Math.round((29 * score) / 60);
  return { score, confident };
}
