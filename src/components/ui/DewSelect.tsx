import { Select } from '@freshworks/dew-components';
import { useMemo } from 'react';

export type DewSelectOption = { value: string; label: string };

/**
 * A choice from a short list is Dew's Select. This adapts the plain shape most pages already have: the value as text, the options as
 * `{ value, label }` (or bare strings), and one change handler that gets the new text.
 */
export function DewSelect({ options, value, onChange, label, disabled, className, id }: {
  options: readonly (DewSelectOption | string)[];
  value: string;
  onChange: (value: string) => void;
  /** The accessible name when no visible label sits beside it. */
  label: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  const list = useMemo(() => options.map((o): DewSelectOption => (typeof o === 'string' ? { value: o, label: o } : o)), [options]);
  return (
    <Select
      id={id}
      className={className}
      aria-label={label}
      disabled={disabled}
      options={list}
      value={list.find((o) => o.value === value) ?? null}
      onValueChange={(next) => { if (next) onChange(next.value); }}
    />
  );
}
