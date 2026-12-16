import { HorizontalTabs } from '@freshworks/dew-components';
import type { KcFilterOption, KcJobId, KcStatus } from '../kcTypes';
import './kc-ops.css';

/** Zero-count options are noise: drop them, but never 'All' and never the one already chosen. */
export function visibleOptions<T extends string>(options: KcFilterOption<T>[], selected: string): KcFilterOption<T>[] {
  return options.filter((o) => o.id === 'all' || o.count > 0 || o.id === selected);
}

/** The status filter as Dew tabs: one tab per status, with its count as the tab's badge. */
function Group<T extends string>({ label, options, value, onChange }: {
  label: string; options: KcFilterOption<T>[]; value: T | 'all'; onChange: (id: T | 'all') => void;
}) {
  return (
    <HorizontalTabs className="kco-tabs" value={value} onValueChange={(next) => onChange(next as T | 'all')}>
      <HorizontalTabs.List aria-label={label}>
        {visibleOptions(options, value).map((o) => <HorizontalTabs.Trigger key={o.id} value={o.id} badge={o.count}>{o.label}</HorizontalTabs.Trigger>)}
      </HorizontalTabs.List>
    </HorizontalTabs>
  );
}

export type KcLogFilterState = { job: KcJobId | 'all'; status: KcStatus | 'all' };

/** One row of Dew tabs: status. The job is in each row, so it is not a second filter. */
export function KcLogFilters({ statuses, value, onChange }: {
  statuses: KcFilterOption<KcStatus>[];
  value: KcLogFilterState;
  onChange: (next: KcLogFilterState) => void;
}) {
  return (
    <div className="kco-filters">
      <Group label="Filter by status" options={statuses} value={value.status} onChange={(status) => onChange({ ...value, status })} />
    </div>
  );
}
