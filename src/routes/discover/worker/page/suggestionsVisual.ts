import type { IconName } from '@freshworks/dew-components';
import spark1 from '../../../../assets/discover/spark-1.svg';
import spark2 from '../../../../assets/discover/spark-2.svg';
import spark3 from '../../../../assets/discover/spark-3.svg';
import spark4 from '../../../../assets/discover/spark-4.svg';

export const RANK_SPARK = [spark1, spark2, spark3, spark4] as const;

const AREA_ICONS: Record<string, IconName> = {
  Workflows: 'Bots',
  Knowledge: 'Help',
};

export function suggestionAreaIcon(area: string): IconName {
  return AREA_ICONS[area] ?? 'Help';
}

export function suggestionLead(count: number, totalHours: number) {
  if (count <= 1) return 'Ranked by hours.';
  return `Ranked by hours. Do all ${count} and get about ${totalHours} more hours a month.`;
}
