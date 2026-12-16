import { SegmentedTabs } from '@freshworks/dew-components';
import type { ReactNode } from 'react';

export type SegmentOption = { id: string; label: ReactNode };

/** The product's segmented control is Dew's SegmentedTabs; this only adapts how the pages hand it their options. */
export function Segmented({ options, value, onChange, label, className = '', size = 'default' }: {
  options: SegmentOption[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  /** Kept for the pages that pass it; Dew sizes the control itself. */
  fill?: boolean;
  className?: string;
  /** Dew's two sizes: default (40px) or mini, for a toolbar row. */
  size?: 'default' | 'mini';
}) {
  return (
    <SegmentedTabs className={className} value={value} onValueChange={onChange} size={size}>
      <SegmentedTabs.List aria-label={label}>
        {options.map((option) => <SegmentedTabs.Trigger key={option.id} value={option.id}>{option.label}</SegmentedTabs.Trigger>)}
      </SegmentedTabs.List>
    </SegmentedTabs>
  );
}
