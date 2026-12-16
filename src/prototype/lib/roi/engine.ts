/** The one ROI engine. Every screen that shows hours, dollars, FTE or ROI goes through `roi()`. Nothing is rounded here. */

export type RoiInput = {
  /** Measured or summed hours, OR */
  hours?: number;
  /** handled x minutes / 60 */
  handled?: number;
  /** Average minutes per handled request. */
  minutes?: number;
  /** Dollars per hour, fully loaded. */
  rate: number;
  /** Crew cost for the period. */
  cost: number;
  hoursPerMonth: number;
  /** Length of the period in days. */
  days: number;
  /** Minutes a person spends on an average request (for cost per request). */
  humanMin: number;
};

export type RoiResult = {
  hours: number;
  fte: number;
  saved: number;
  cost: number;
  net: number;
  /** Percent, not a fraction: 339 means 339%. */
  roiPct: number;
  /** Unrounded. Show with `paybackLabel` (ceil, minimum 1). */
  paybackDays: number;
  humanCostPerRequest: number;
};

export function roi(input: RoiInput): RoiResult {
  const hours = input.hours ?? ((input.handled ?? 0) * (input.minutes ?? 0)) / 60;
  const saved = hours * input.rate;
  const net = saved - input.cost;
  const fteHours = (input.hoursPerMonth * input.days) / 30;
  return {
    hours,
    fte: fteHours > 0 ? hours / fteHours : 0,
    saved,
    cost: input.cost,
    net,
    roiPct: input.cost ? (net / input.cost) * 100 : 0,
    paybackDays: saved ? input.cost / (saved / input.days) : 0,
    humanCostPerRequest: (input.humanMin * input.rate) / 60,
  };
}
