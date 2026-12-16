import { useEffect, useState } from 'react';
import type { CrewSummaryMetric } from './panels/CrewAgentCard';

export const SCAN_SUMMARY_DELAY_MS = 2000;

export const SYS_ADMIN_SCAN_SUMMARY: {
  completedLabel: string;
  metrics: CrewSummaryMetric[];
} = {
  completedLabel: 'Completed in 1m 50s',
  metrics: [
    { value: '150.6k', label: 'Tickets' },
    { value: '5k', label: 'Changes' },
    { value: '5k', label: 'Changes' },
    { value: 'EN, ES', label: 'languages' },
  ],
};

export const KNOWLEDGE_SCAN_SUMMARY: {
  completedLabel: string;
  metrics: CrewSummaryMetric[];
} = {
  completedLabel: 'Completed in 50s',
  metrics: [
    { value: '50', label: 'Zendesk Articles' },
    { value: '50', label: 'Confluence Spaces' },
    { value: '150', label: 'Notion Sites' },
  ],
};

export function useScanSummaryReveal(scansComplete: boolean): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!scansComplete) {
      setVisible(false);
      return;
    }
    const id = window.setTimeout(() => setVisible(true), SCAN_SUMMARY_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [scansComplete]);

  return visible;
}
