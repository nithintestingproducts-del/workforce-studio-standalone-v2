import type { ReactNode } from 'react';
import { PageHeader, Segmented } from '../../../components/ui';
import { PERIOD_KEYS, PERIODS, type PeriodKey } from '../../../lib/roi/periods';

const OPTIONS = PERIOD_KEYS.map((key) => ({ id: key, label: PERIODS[key].short }));

/** Title, one line of context, and the actions on the right. */
export function ValueHeader({ title, lede, actions, mark }: { title: string; lede: ReactNode; actions?: ReactNode; mark?: ReactNode }) {
  return <PageHeader title={title} lede={lede} actions={actions} mark={mark} />;
}

/** 7, 30 or 90 days. Changes every figure on the page. */
export function PeriodControl({ value, onChange }: { value: PeriodKey; onChange: (period: PeriodKey) => void }) {
  return <Segmented label="Period" options={OPTIONS} value={value} onChange={(id) => onChange(id as PeriodKey)} />;
}
