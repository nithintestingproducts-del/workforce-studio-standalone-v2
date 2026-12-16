import type { IconName } from '@freshworks/dew-components';
import type { DigitSlug } from '../../components/digits/digitSvg';

/**
 * The only worker id -> Digit art table. Several id spellings are in use:
 * crew graph / home / watch (`conc`, `tr`), routes and onboarding art (`concierge`, `resolver`),
 * the explainer (`software`) and the roster (`change-planner`, `portfolio`).
 */
const DIGIT_BY_ID: Record<string, DigitSlug> = {
  // Crew graph (flow.ts), also the home, watch and ROI short ids.
  conc: 'concierge',
  tr: 'ticket-resolver',
  sh: 'software-handler',
  hh: 'hardware-handler',
  ir: 'incident-resolver',
  io: 'incident-orchestrator',
  so: 'signal-orchestrator',
  ia: 'infrastructure-advisor',
  sm: 'service-mapper',
  kc: 'knowledge-curator',
  // Freshworker: Human assist as a worker. It wears the Agent Enabler Digit until it has icon art of its own.
  mc: 'agent-enabler',
  'my-concierge': 'agent-enabler',
  cc: 'catalog-curator',
  ae: 'agent-enabler',
  pf: 'problem-finder',
  cp: 'change-planner',
  al: 'asset-lifecycle-orchestrator',
  ro: 'release-orchestrator',
  po: 'portfolio-optimizer',
  // Onboarding route ids and the explainer.
  concierge: 'concierge',
  resolver: 'ticket-resolver',
  curator: 'knowledge-curator',
  hardware: 'hardware-handler',
  finder: 'problem-finder',
  cycler: 'asset-lifecycle-orchestrator',
  software: 'software-handler',
  vendor: 'vendor-coordinator',
  // Roster (enterprise).
  'change-planner': 'change-planner',
  portfolio: 'portfolio-optimizer',
};

/**
 * Ids that are known to have no Digit on purpose: they keep initials or the Dew icon.
 * Anything in an id set must either resolve through `digitSlug` or be listed here.
 */
export const NO_DIGIT: readonly string[] = [
  'asset', // watch actor: Asset Desk (your people)
  'ben', // watch actor: employee
  'cmdb', // roster: CMDB Governor, no art yet
  'compliance', // roster: Compliance Governor, no art yet
  'customer', // explainer: the employee
  'idt', // watch actor: Identity Team (your people)
  'lena', // watch actor: employee
  'lib', // watch actor: the Library
  'many', // watch actor: a group of employees
  'sam', // watch actor: employee
];

/** The Digit slug for a worker id, or `undefined` when the id has no art. */
export function digitSlug(id: string): DigitSlug | undefined {
  return Object.prototype.hasOwnProperty.call(DIGIT_BY_ID, id) ? DIGIT_BY_ID[id] : undefined;
}

/** Dew icons shown when a worker has no Digit (and by the crew map's own non-sprite tiles). */
export const WORKER_ICONS: Record<string, IconName> = {
  conc: 'Portal',
  tr: 'Analyze',
  ir: 'Notification',
  hh: 'LeftNavBar/Inventory',
  sh: 'Marketplace',
  io: 'Help',
  so: 'Email',
  ia: 'CircleCheck',
  sm: 'CollapseSidebar',
  kc: 'AiResponse',
  cc: 'CirclePlay',
  ae: 'Plus',
  pf: 'Bots',
  cp: 'MoreHorizontal',
  al: 'ArrowUp',
  ro: 'ArrowRight',
  po: 'Upvote',
};

/** Fallback icon when an id has neither a Digit nor an entry in `WORKER_ICONS`. */
export const FALLBACK_ICON: IconName = 'Portal';
