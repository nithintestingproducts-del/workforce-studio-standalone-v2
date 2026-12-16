import { HorizontalTabs } from '@freshworks/dew-components';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export type TabItem = {
  id: string;
  label: ReactNode;
  /** Route to navigate to. Omit for a state tab driven by `value` and `onChange`. */
  to?: string;
  /** A small chip after the label, e.g. a count. Dew's tab badge. */
  badge?: { label: string; tone?: 'ok' | 'warn' } | null;
};

/**
 * The product's tab bar is Dew's HorizontalTabs. This only adapts how the pages hand it their tabs: a route tab goes to its address when
 * chosen, a state tab calls `onChange`. All the look and the keyboard behaviour are Dew's.
 */
export function Tabs({ items, value, onChange, label, className = '' }: { items: TabItem[]; value: string; onChange?: (id: string) => void; label: string; className?: string }) {
  const navigate = useNavigate();
  const choose = (id: string) => {
    const item = items.find((entry) => entry.id === id);
    if (item?.to) navigate(item.to);
    else onChange?.(id);
  };
  return (
    <HorizontalTabs className={className} value={value} onValueChange={choose}>
      <HorizontalTabs.List aria-label={label}>
        {items.map((item) => (
          <HorizontalTabs.Trigger key={item.id} value={item.id} badge={item.badge?.label}>{item.label}</HorizontalTabs.Trigger>
        ))}
      </HorizontalTabs.List>
    </HorizontalTabs>
  );
}
