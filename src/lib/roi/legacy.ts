/** Adapters for screens that used to do their own "hours freed" maths. Every figure is the 30-day engine result. */
import type { Assumptions, WorkerId } from './config';
import { fte, money, num } from './format';
import { workerByRoute } from './mock';
import { crewValue, workerValue } from './value';

/** The two workers the legacy pages cover. */
export type LegacyId = Extract<WorkerId, 'tr' | 'conc'>;

export type LegacyMoney = { hourly: number; gross: number; net: number; runCost: number };

export type LegacyPerformance = {
  /** Whole hours. */
  heroHours: number;
  hoursLabel: string;
  /** "≈1.3 FTE" */
  fteLabel: string;
  money: LegacyMoney;
  grossLabel: string;
  /** "$7,584/mo" */
  netLabel: string;
};

/** Route id (concierge, resolver) to the legacy worker id. Null for any other worker. */
export function legacyIdFor(routeId: string): LegacyId | null {
  const id = workerByRoute(routeId)?.id;
  return id === 'tr' || id === 'conc' ? id : null;
}

export function performanceFor(a: Assumptions, id: LegacyId): LegacyPerformance {
  const w = workerValue(id, '30', a);
  const gross = Math.round(w.saved);
  const net = Math.round(w.net);
  return {
    heroHours: Math.round(w.hours),
    hoursLabel: `${num(w.hours)} hrs`,
    fteLabel: `≈${fte(w.fte)} FTE`,
    money: { hourly: a.rate, gross, net, runCost: Math.round(w.cost) },
    grossLabel: money(gross),
    netLabel: `${money(net)}/mo`,
  };
}

/** Net a month for any worker, in whole dollars. */
export function netFor(a: Assumptions, id: WorkerId): number {
  return Math.round(workerValue(id, '30', a).net);
}

/** Net a month for the whole crew, in whole dollars. */
export function fleetNet(a: Assumptions): number {
  return Math.round(crewValue('30', a).net);
}

/** "$7,584 a month, net" */
export function heroNetLabel(a: Assumptions, id: LegacyId): string {
  return `${money(netFor(a, id))} a month, net`;
}

/** The Roster line: the whole crew, 30 days. */
export function rosterFleetLine(a: Assumptions): string {
  const c = crewValue('30', a);
  return `Working fleet freed ${num(c.hours)} hrs this month, about ${money(c.net)}/mo net after run cost.`;
}
