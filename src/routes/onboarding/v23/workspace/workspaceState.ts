export const WORKSPACE_PHASES = [
  'crewAtWork',
  'crewDetailPreviewWidget',
  'crewDetailSla',
  'crewDetailZendeskScan',
  'crewDetailHelpCenter',
] as const;

export type WorkspacePhase = (typeof WORKSPACE_PHASES)[number];

export type CrewDetailPhase = Exclude<WorkspacePhase, 'crewAtWork'>;

export const WORKSPACE_FIGMA_NODES: Record<WorkspacePhase, string> = {
  crewAtWork: '379:51693',
  crewDetailPreviewWidget: '384:16324',
  crewDetailSla: '379:52571',
  crewDetailZendeskScan: '379:52226',
  crewDetailHelpCenter: '379:52390',
};

const LEGACY_PHASE_ALIASES: Record<string, WorkspacePhase> = {
  introLoading: 'crewAtWork',
  popoutPeek: 'crewAtWork',
  popoutExpanded: 'crewAtWork',
  curatorHelp: 'crewAtWork',
  insightsIntro: 'crewAtWork',
  insightsReady: 'crewAtWork',
  insightDetail: 'crewAtWork',
  insightsHub: 'crewAtWork',
  setupGuide: 'crewAtWork',
};

export function parseWorkspacePhase(value: string | null): WorkspacePhase | null {
  if (!value) return null;
  if (WORKSPACE_PHASES.includes(value as WorkspacePhase)) {
    return value as WorkspacePhase;
  }
  return LEGACY_PHASE_ALIASES[value] ?? null;
}

export function normalizeWorkspacePhase(phase: string): WorkspacePhase {
  return parseWorkspacePhase(phase) ?? 'crewAtWork';
}

export { CREW_WAIT_SECTION_DELAY_MS, KM_PARALLEL_START_DELAY_MS } from './crewPageTiming';
