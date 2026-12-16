import type { ReactNode } from 'react';
import { DewSelect } from '../../../../components/ui/DewSelect'
import { TextButton } from '@freshworks/dew-components';
import type { PeriodKey } from '../../../lib/roi/periods';
import { PeriodPicker } from './PeriodPicker';
import { CHANNELS, setFilters, useFilters } from './filters';

type Props = {
  title: ReactNode;
  sub?: ReactNode;
  /** Above the title, e.g. a breadcrumb back to the crew page. */
  crumb?: ReactNode;
  period: PeriodKey;
  onPeriod: (p: PeriodKey) => void;
  onExport?: () => void;
  /** Channel applies to the crew page; worker sheets filter by date only. */
  showChannel?: boolean;
  /** Date filter only: no title row, no workspace chip, no Export. Used on each worker's own Overview. */
  bare?: boolean;
  /** More filters after Channel, for a page with its own (Agent Concierge: agent group and agent). */
  extra?: ReactNode;
};

/** Title row, then one bar: filters on the left (period, workspace, channel), Export on the right. No tabs. */
export function EconomicsHeader({ title, sub, crumb, period, onPeriod, onExport, showChannel = true, bare = false, extra }: Props) {
  const { channel } = useFilters();
  return (
    <header className={`eco-head${bare ? ' is-bare' : ''}`}>
      {crumb}
      {bare ? null : (
        <div className="eco-bar">
          <div className="eco-bar-copy">
            <h1>{title}</h1>
            {sub ? <p className="eco-bar-sub">{sub}</p> : null}
          </div>
        </div>
      )}

      <div className="eco-toolbar" role="group" aria-label="Filters">
        <PeriodPicker value={period} onChange={onPeriod} />
        {showChannel ? (
          <div className="eco-select">
            <span>Channel</span>
            <DewSelect label="Channel" value={channel} onChange={(c) => setFilters({ channel: c })} options={CHANNELS} />
          </div>
        ) : null}
        {extra}
        <div className="eco-toolbar-actions">
          {onExport && !bare ? (
            <TextButton variant="primary" type="button" onClick={onExport} prefixIcon="Export">
              Export
            </TextButton>
          ) : null}
        </div>
      </div>
    </header>
  );
}
