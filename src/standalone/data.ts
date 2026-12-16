import logoFreshservice from '../assets/discover/logo-freshservice.svg';
import logoJira from '../assets/discover/logo-jira.svg';

/** The person and account on screen. Example data: it is labelled as such in Settings. */
export const user = { name: 'Nithin', org: 'Acme Corp' };

export type HelpdeskId = 'freshservice' | 'zendesk' | 'freshdesk' | 'jsm' | 'servicenow';

export interface Helpdesk {
  id: HelpdeskId;
  name: string;
  /** Logo where the product has one; the rest show their first letter. */
  logo?: string;
}

/** Tickets stay in the customer's helpdesk, so Studio treats every helpdesk the same. */
/** The helpdesks Studio connects today, as the Integrations page lists them. ServiceNow is on request there. */
export const helpdesks: Helpdesk[] = [
  { id: 'freshservice', name: 'Freshservice', logo: logoFreshservice },
  { id: 'zendesk', name: 'Zendesk' },
];
/** Spellings older saved states may still hold. */
const LEGACY: Helpdesk[] = [
  { id: 'freshdesk', name: 'Freshdesk' },
  { id: 'jsm', name: 'JSM', logo: logoJira },
  { id: 'servicenow', name: 'ServiceNow' },
];

export const helpdeskById = (id: HelpdeskId) => [...helpdesks, ...LEGACY].find((h) => h.id === id)!;

/** How many of the latest articles Studio offers to read after the helpdesk is connected, and tests on. */
export const ARTICLE_COUNT = 100;

/** A few of the 100, so the permission card shows what it is asking about. Example data. */
export const sampleArticles = [
  'Reset your password',
  'Connect to the office VPN',
  'Request a new laptop',
  'Set up email on your phone',
  'Book a meeting room',
  'Report a lost or stolen device',
  'Get access to a shared drive',
  'Install approved software',
];

export type DigitId = 'concierge' | 'resolver' | 'curator';

export interface Digit {
  id: DigitId;
  name: string;
  description: string;
}

/** The three Digits with a built page today. */
export const digits: Digit[] = [
  { id: 'concierge', name: 'Employee Concierge', description: 'Answers employees in chat before a ticket is raised.' },
  { id: 'resolver', name: 'Ticket Resolver', description: 'Works your queue end to end, following your SOPs.' },
  { id: 'curator', name: 'Knowledge Curator', description: 'Writes what is missing and retires what is stale.' },
];

/** What the example test run reports. Example results, shown with their basis. */
export const testResult = { answerable: 86, needsUpdate: 9, overlap: 5 };

export const navItems = [
  { id: 'chat', label: 'Chat', icon: 'ChatFAQ' },
  { id: 'home', label: 'Home', icon: 'Home' },
  { id: 'monitor', label: 'Monitor', icon: 'Status' },
  { id: 'approvals', label: 'Approvals', icon: 'Checkbox' },
  { id: 'integrations', label: 'Integrations', icon: 'Apps' },
  { id: 'digits', label: 'Digits', icon: 'Agent' },
  { id: 'automations', label: 'Automations', icon: 'Sync' },
  { id: 'admin', label: 'Admin', icon: 'SettingWrench' },
  { id: 'settings', label: 'Settings', icon: 'SettingsGear' },
] as const;

export type NavId = (typeof navItems)[number]['id'];
