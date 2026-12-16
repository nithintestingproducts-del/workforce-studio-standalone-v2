import { hoursOf, type WorkflowInsight } from '../../../prototype/routes/discover/improve/workflows/data';

/** A full-time person is about 160 agent hours a month. The workflow insights are sized in hours, so FTE is hours over this. */
export const HOURS_PER_FTE = 160;

/** The range of FTE an insight could free, from its hours a month. */
export const fteOf = (insight: WorkflowInsight): [number, number] => {
  const [low, high] = hoursOf(insight);
  return [low / HOURS_PER_FTE, high / HOURS_PER_FTE];
};
