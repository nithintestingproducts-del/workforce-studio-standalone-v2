/** Mocked API. Swap the bodies for real calls; the signatures are what the screens depend on. */
import { buildFinanceCsv, type FinanceCsvInput } from '../../../lib/roi/exportCsv';
import type { Assumptions } from '../../../lib/roi/config';
import type { PeriodKey } from '../../../lib/roi/periods';
import { crewValue, type CrewValue } from '../../../lib/roi/value';

export const EXPORT_TOAST = 'Exports a CSV and PDF for finance (demo)';
export const ASSUMPTIONS_SAVED_TOAST = 'Updated. Every figure, including past months, now uses your numbers.';

/** GET value by period. The mock computes it from the one dataset. */
export function fetchValue(period: PeriodKey, assumptions: Assumptions): Promise<CrewValue> {
  return Promise.resolve(crewValue(period, assumptions));
}

/** Downloads the CSV as a file. The PDF is mocked. Returns the toast to show. */
export function exportForFinance(input: FinanceCsvInput): string {
  const csv = buildFinanceCsv(input);
  if (typeof URL.createObjectURL === 'function') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `value-report-${input.period}-days.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }
  return EXPORT_TOAST;
}
