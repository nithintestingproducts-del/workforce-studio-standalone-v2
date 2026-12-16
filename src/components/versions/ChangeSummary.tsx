import { useState } from 'react';
import { Icon, IconButton, TextButton } from '@freshworks/dew-components';
import { appLogo } from '../../routes/discover/jobs/AppMark';
import type { ChangeField, DeployChange } from '../../lib/studio';
import { Tip } from '../ui/Tip';

/*
  What goes live with an update, grouped by where it was changed: Knowledge, Jobs, Skills, Settings, Connectors (and, for Concierge,
  the workers it hands to and its channels). Each change says how it moved with one mark (added, removed, edited), and an edited one
  opens to show exactly which fields changed, before and after. Every change can be undone on its own from here.
*/

type Area = DeployChange['area'];
type IconName = 'Bots' | 'ConnectChannels' | 'BookGuide' | 'Tasks' | 'MagicWand' | 'SettingsGear' | 'Apps' | 'Plus' | 'Minus' | 'Edit';

const AREAS: { area: Area; icon: IconName }[] = [
  { area: 'Workers', icon: 'Bots' },
  { area: 'Channels', icon: 'ConnectChannels' },
  { area: 'Knowledge', icon: 'BookGuide' },
  { area: 'Jobs', icon: 'Tasks' },
  { area: 'Skills', icon: 'MagicWand' },
  { area: 'Settings', icon: 'SettingsGear' },
  { area: 'Connectors', icon: 'Apps' },
];

const EFFECT: Record<DeployChange['effect'], { icon: IconName; label: string }> = {
  added: { icon: 'Plus', label: 'Added' },
  removed: { icon: 'Minus', label: 'Removed' },
  changed: { icon: 'Edit', label: 'Edited' },
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function ChangeSummary({ changes, onUndo, count = true }: { changes: DeployChange[]; onUndo?: (change: DeployChange) => void; /** Off where the surrounding heading already gives the count. */ count?: boolean }) {
  // Open what has detail when there is little to read; past that, start closed so the list stays a list.
  const detailed = changes.filter((change) => change.fields?.length).map((change) => change.id);
  const [open, setOpen] = useState<Set<string>>(() => new Set(detailed.length <= 3 ? detailed : []));
  const allOpen = detailed.length > 0 && detailed.every((id) => open.has(id));
  const toggle = (id: string) => setOpen((now) => { const next = new Set(now); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const groups = AREAS.map((entry) => ({ ...entry, items: changes.filter((change) => change.area === entry.area) })).filter((group) => group.items.length);

  return (
    <section className="cs" aria-label={`${plural(changes.length, 'change')} not live yet`}>
      {count || detailed.length ? <header className="chs-head">
        {count ? <small>{plural(changes.length, 'change')} not live yet</small> : <span />}
        {detailed.length ? (
          <TextButton
            className="chs-all"
            variant="secondary"
            size="mini"
            type="button"
            aria-pressed={allOpen}
            prefixIcon={allOpen ? 'DoubleChevronUp' : 'DoubleChevronDown'}
            onClick={() => setOpen(new Set(allOpen ? [] : detailed))}
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </TextButton>
        ) : null}
      </header> : null}
      {groups.map((group) => (
        <div className="chs-group" key={group.area} role="group" aria-label={`${group.area}, ${plural(group.items.length, 'change')}`}>
          <div className="chs-group-head">
            <span className="chs-group-mark" aria-hidden="true"><Icon name={group.icon} size="sm" /></span>
            <b>{group.area}</b>
            <span className="chs-count">{group.items.length}</span>
          </div>
          <ul className="chs-list">
            {group.items.map((change) => {
              const has = Boolean(change.fields?.length);
              const isOpen = has && open.has(change.id);
              const panel = `chs-panel-${change.id.replace(/[^a-z0-9]/gi, '-')}`;
              return (
                <li key={change.id} className={`chs-item is-${change.effect}${isOpen ? ' is-open' : ''}`}>
                  <div className="chs-row">
                    <Mark change={change} />
                    {has ? (
                      <button type="button" className="chs-title is-button" aria-expanded={isOpen} aria-controls={panel} onClick={() => toggle(change.id)}>
                        {change.title}
                      </button>
                    ) : <span className="chs-title">{change.title}</span>}
                    <span className="chs-tools">
                      {onUndo ? (
                        <Tip label="Undo this change">
                          <span className="chs-tool chs-undo">
                            <IconButton size="mini" iconName="Reset" aria-label={`Undo: ${change.title}`} onClick={() => onUndo(change)} />
                          </span>
                        </Tip>
                      ) : null}
                      {has ? (
                        <Tip label={isOpen ? 'Hide details' : 'Show details'}>
                          <span className="chs-tool">
                            <IconButton size="mini" iconName={isOpen ? 'ChevronUp' : 'ChevronDown'} aria-label={`${isOpen ? 'Hide' : 'Show'} details: ${change.title}`} aria-expanded={isOpen} aria-controls={panel} onClick={() => toggle(change.id)} />
                          </span>
                        </Tip>
                      ) : null}
                    </span>
                  </div>
                  {isOpen ? (
                    <dl className="chs-fields" id={panel}>
                      {change.fields!.map((field) => <Field key={field.label} field={field} />)}
                    </dl>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

/**
 * How a change moved. An app that came in or went out shows its own logo instead of a plus or minus: the logo says what it is,
 * the title says what happened. A removed app keeps a small minus on its logo, so it never reads as added.
 */
function Mark({ change }: { change: DeployChange }) {
  const effect = EFFECT[change.effect];
  const logo = change.effect !== 'changed' && change.app ? appLogo(change.app) : undefined;
  if (logo) {
    return (
      <span className="chs-effect is-logo" role="img" aria-label={`${effect.label}, ${change.app}`}>
        <img src={logo} alt="" width={20} height={20} />
        {change.effect === 'removed' ? <i className="chs-effect-badge" aria-hidden="true"><Icon name="Minus" size="2xs" /></i> : null}
      </span>
    );
  }
  return <span className="chs-effect" role="img" aria-label={effect.label}><Icon name={effect.icon} size="sm" /></span>;
}

/** One field: entries that came and went, or the value before and after. */
function Field({ field }: { field: ChangeField }) {
  const added = field.added ?? [];
  const removed = field.removed ?? [];
  return (
    <div className="chs-field">
      <dt>{field.label}</dt>
      <dd>
        {added.length || removed.length ? (
          <span className="chs-chips">
            {added.map((item) => <span key={`+${item}`} className="chs-chip is-added"><Icon name="Plus" size="xs" />{item}</span>)}
            {removed.map((item) => <span key={`-${item}`} className="chs-chip is-removed"><Icon name="Minus" size="xs" /><s>{item}</s></span>)}
          </span>
        ) : field.from !== undefined ? (
          <span className="chs-diff">
            <span className="chs-was">{field.from}</span>
            <span className="chs-arrow" role="img" aria-label="to"><Icon name="ArrowRight" size="xs" /></span>
            <span className="chs-now">{field.to}</span>
          </span>
        ) : <span className="chs-now">{field.to}</span>}
      </dd>
    </div>
  );
}
