import { workers } from '../../onboarding/data';

export type RosterCard = {
  id: string;
  name: string;
  description: string;
  art?: 'sprite' | 'locked';
  status: 'active' | 'how' | 'configure';
  to?: string;
};

function byId(id: string) {
  const w = workers.find((x) => x.id === id)!;
  return w;
}

export const rosterSubtitle =
  'Sixteen coworkers exist. Seven are on your plan, two working, five waiting. Starting one takes about four minutes.';

/** Hours-first fleet line for the whole crew, from the shared ROI dataset: `rosterFleetLine(useAssumptions())`. */
export { rosterFleetLine } from '../../../lib/roi/legacy';

export const workingWorkers: RosterCard[] = [
  {
    id: 'concierge',
    name: byId('concierge').name,
    description: byId('concierge').description,
    status: 'active',
    to: '/discover/agents/concierge/overview',
  },
  {
    id: 'resolver',
    name: byId('resolver').name,
    description: byId('resolver').description,
    status: 'active',
    to: '/discover/agents/resolver/overview',
  },
  {
    id: 'curator',
    name: byId('curator').name,
    description: byId('curator').description,
    status: 'active',
    to: '/discover/agents/curator/overview',
  },
];

export const notStartedWorkers: RosterCard[] = [
  {
    id: 'finder',
    name: byId('finder').name,
    description: byId('finder').description,
    status: 'configure',
  },
  {
    id: 'hardware',
    name: byId('hardware').name,
    description: byId('hardware').description,
    status: 'configure',
  },
  {
    id: 'cycler',
    name: byId('cycler').name,
    description: byId('cycler').description,
    status: 'configure',
  },
  {
    id: 'vendor',
    name: byId('vendor').name,
    description: byId('vendor').description,
    status: 'configure',
  },
];

export const enterpriseWorkers: RosterCard[] = [
  {
    id: 'change-planner',
    name: 'Change Planner',
    description: 'Plans complex changes with risk analysis and rollback paths.',
    art: 'locked',
    status: 'how',
  },
  {
    id: 'cmdb',
    name: 'CMDB Governor',
    description: 'Keeps your CMDB accurate, detects drift, flags stale relationships.',
    art: 'locked',
    status: 'how',
  },
  {
    id: 'portfolio',
    name: 'Portfolio Optimizer',
    description: 'Balances demand and capacity across the portfolio.',
    art: 'locked',
    status: 'how',
  },
  {
    id: 'compliance',
    name: 'Compliance Governor',
    description: 'Continuous audit evidence, drift detection, attestations.',
    art: 'locked',
    status: 'how',
  },
];
