import { Segmented } from '../../../../components/ui';
import type { Period } from './types';
import './after.css';

const OPTIONS = [
  { id: '7', label: '7 days' },
  { id: '30', label: '30 days' },
  { id: '90', label: '90 days' },
];

/** 7, 30 or 90 days. Changes every figure on Home. */
export function PeriodToggle({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  return (
    <Segmented
      className="ovw-period"
      label="Period"
      options={OPTIONS}
      value={value}
      onChange={(id) => onChange(id as Period)}
    />
  );
}
