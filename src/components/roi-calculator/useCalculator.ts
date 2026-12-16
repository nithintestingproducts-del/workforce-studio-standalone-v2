import { useMemo } from 'react';
import { useAssumptions } from '../../lib/roi/store';
import { expectedRun, type CalcMode, type CalcRow } from './calc';

/**
 * The expected run for a mode. Nothing is editable here: rate and hours in a month come from `seed`,
 * else the saved assumptions, and the calculator never writes the store.
 */
export function useCalculator(mode: CalcMode, rows: CalcRow[], seed?: { rate: number; hoursPerMonth: number }) {
  const saved = useAssumptions();
  const rate = seed?.rate ?? saved.rate;
  const hoursPerMonth = seed?.hoursPerMonth ?? saved.hoursPerMonth;
  return useMemo(() => expectedRun({ mode, rows, rate, hoursPerMonth }), [mode, rows, rate, hoursPerMonth]);
}
