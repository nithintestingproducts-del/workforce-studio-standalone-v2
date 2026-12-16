import { Icon, Tag, type IconName } from '@freshworks/dew-components';

/*
  The one pill. A white chip with a thin border and a small tinted tile in front: the tile says what kind of thing it is, the name says which.
  The tags inside a procedure's text use the same chip (editor.css, .pr-tok), so a tag looks the same wherever it appears.
*/
export type PillKind = 'default' | 'custom' | 'draft' | 'active';

const META: Record<PillKind, { label: string; icon: IconName }> = {
  default: { label: 'Default', icon: 'Lock' },
  custom: { label: 'Custom', icon: 'Edit' },
  draft: { label: 'Draft', icon: 'Note' },
  active: { label: 'Live', icon: 'CircleCheck' },
};

/** Dew's Tag in a tone for each state: Default is neutral, Custom is blue, Draft is yellow, Active is green. */
const TONE: Record<PillKind, 'gray' | 'blue' | 'yellow' | 'green'> = { default: 'gray', custom: 'blue', draft: 'yellow', active: 'green' };

export function Pill({ kind }: { kind: PillKind }) {
  const meta = META[kind];
  return <Tag variant={TONE[kind]} iconName={meta.icon}>{meta.label}</Tag>;
}

/** The tags on top of the page: the same pills, each one a filter, with how many it holds. */
export function PillFilter<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; label: string; count: number; kind?: PillKind }[]; value: T; onChange: (next: T) => void }) {
  return (
    <div className="pr-tagfilter" role="group" aria-label={label}>
      {items.map((item) => (
        <button key={item.id} type="button" className={`pr-tag is-filter${item.kind ? ` is-${item.kind}` : ''}`} aria-pressed={value === item.id} onClick={() => onChange(item.id)}>
          {item.kind ? <i className="pr-tag-ic" aria-hidden="true"><Icon name={META[item.kind].icon} size="sm" color="currentColor" /></i> : null}
          <b>{item.label}</b>
          <span className="num">{item.count}</span>
        </button>
      ))}
    </div>
  );
}
