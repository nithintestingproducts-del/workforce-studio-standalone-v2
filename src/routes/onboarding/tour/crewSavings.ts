import { DEFAULT_ASSUMPTIONS, HUMAN_MIN } from '../../../lib/roi/config';
import { roi } from '../../../lib/roi/engine';
import { REQUEST_TYPES, TOTAL_REQUESTS, type CrewState, type RequestType, type SavingsOwner } from '../../../lib/roi/mock';
import { PERIODS, type PeriodKey, type PeriodMeta } from '../../../lib/roi/periods';

export type { CrewState, RequestType, SavingsOwner };

/** The shared formatters, under the names onboarding and Home already use. */
export { fte as formatFte, hrs as formatHours, money as formatMoney, num as formatCount } from '../../../lib/roi/format';
export { PERIODS, type PeriodMeta };

export const CREW_REQUESTS = TOTAL_REQUESTS;

/** Last month's request kinds. The dataset lives in lib/roi/mock. */
export const SAVINGS_TYPES: RequestType[] = REQUEST_TYPES;

export type SavingsRow = RequestType & { h: number; hrs: number };

export function crewOf(crew: Partial<CrewState>): CrewState {
  return {
    conc: Boolean(crew.conc),
    tr: Boolean(crew.tr),
    sh: Boolean(crew.sh),
    ir: Boolean(crew.ir),
    kc: Boolean(crew.kc),
  };
}

export function crewSavings(
  crew: Partial<CrewState>,
  rate: number = DEFAULT_ASSUMPTIONS.rate,
  minutes: Record<string, number> = {},
  hoursPerMonth: number = DEFAULT_ASSUMPTIONS.hoursPerMonth,
) {
  const state = crewOf(crew);
  const rows: SavingsRow[] = SAVINGS_TYPES.map((type) => {
    const h = type.handled(state);
    const m = minutes[type.id] ?? type.minutes;
    return { ...type, h, hrs: (h * m) / 60 };
  });
  const hours = rows.reduce((sum, row) => sum + row.hrs, 0);
  const conc = rows.filter((row) => row.owner === 'conc').reduce((sum, row) => sum + row.h, 0);
  const resolver = rows.filter((row) => row.owner === 'tr' || row.owner === 'ir').reduce((sum, row) => sum + row.h, 0);
  const handled = conc + resolver;
  // Hours to people and dollars go through the one engine. No crew cost before launch.
  const result = roi({ hours, rate, cost: 0, hoursPerMonth, days: 30, humanMin: HUMAN_MIN });
  return {
    rows,
    hours: result.hours,
    fte: result.fte,
    monthly: result.saved,
    yearly: result.saved * 12,
    handled,
    team: CREW_REQUESTS - handled,
    buckets: { conc, tr: resolver },
  };
}

export function minuteLabel(name: string) {
  const words = name.toLowerCase().split(' ');
  const last = words[words.length - 1] ?? '';
  if (last !== 'access' && last.endsWith('s')) words[words.length - 1] = last.slice(0, -1);
  return `Minutes your team spends on one ${words.join(' ')}`;
}

export function periodMeta(period: PeriodKey): PeriodMeta {
  return PERIODS[period];
}

export const DEFAULT_CREW: Partial<CrewState> = { conc: true, tr: true, sh: true };

export type CrewEstimate = {
  hours: number;
  fte: number;
  monthly: number;
  yearly: number;
  requests: number;
};

/** Before launch: the unrounded estimate that onboarding and Home both show. Pass the saved assumptions' rate and hours in a working month. */
export function crewEstimate(
  crew: Partial<CrewState> = DEFAULT_CREW,
  rate: number = DEFAULT_ASSUMPTIONS.rate,
  hoursPerMonth: number = DEFAULT_ASSUMPTIONS.hoursPerMonth,
): CrewEstimate {
  const { hours, fte, monthly, yearly, handled } = crewSavings(crew, rate, {}, hoursPerMonth);
  return { hours, fte, monthly, yearly, requests: handled };
}
