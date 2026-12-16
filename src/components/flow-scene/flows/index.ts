import type { WorkerId } from '../../../lib/studio';
import type { FlowConfig } from '../flowTypes';
import { conciergeFlow } from './concierge';
import { hardwareHandlerFlow } from './hardwareHandler';
import { knowledgeCuratorFlow } from './knowledgeCurator';
import { myConciergeFlow } from './myConcierge';
import { automationArchitectFlow } from './automationArchitect';
import { insightsFinderFlow } from './insightsFinder';
import { softwareHandlerFlow } from './softwareHandler';
import { ticketResolverFlow } from './ticketResolver';

/** Every worker's flow. To add a worker: write its config in this folder and list it here. Nothing else changes. */
export const FLOWS: Record<WorkerId, FlowConfig> = {
  wc: conciergeFlow,
  tr: ticketResolverFlow,
  sh: softwareHandlerFlow,
  hh: hardwareHandlerFlow,
  kc: knowledgeCuratorFlow,
  mc: myConciergeFlow,
  aa: automationArchitectFlow,
  if: insightsFinderFlow,
};

export { automationArchitectFlow, insightsFinderFlow, conciergeFlow, hardwareHandlerFlow, knowledgeCuratorFlow, myConciergeFlow, softwareHandlerFlow, ticketResolverFlow };
