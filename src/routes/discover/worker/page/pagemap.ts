import type { WorkerPageId } from '../../../../lib/studio';
import type { TabId } from './types';

/**
 * The worker pages (SPEC §2) and the older tab each one shows today. Pages with no older tab are not built yet.
 * Settings is its own page now, so it has no older tab.
 */
export function tabForPage(page: WorkerPageId): TabId | null {
  switch (page) {
    case 'overview': return 'overview';
    case 'jobs': return 'jobs';
    case 'knowledge': return 'know';
    case 'logs': return 'logs';
    default: return null;
  }
}

/** Where an older tab lives now. Deployment moved to the Studio. */
export function pageForTab(tab: TabId): WorkerPageId | 'deploy' {
  switch (tab) {
    case 'know': return 'knowledge';
    case 'flow': return 'settings';
    case 'sim': return 'settings';
    case 'deploy': return 'deploy';
    default: return tab;
  }
}
