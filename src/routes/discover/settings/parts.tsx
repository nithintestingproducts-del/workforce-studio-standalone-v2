import { useEffect, useId, useState, type ReactNode } from 'react';
import { Chip, Icon, IconButton, InputField, RadioGroup, Select, TextAreaField as DewTextArea, Toggle } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui/Badge';
import { Tip } from '../../../components/ui/Tip';
import WorkerAvatar from '../../../components/WorkerAvatar';
import './settings.css';

/*
  The pieces every settings tab is built from. A Section puts its title and
  description in a left column and its controls on the right. Rows put a bold
  label and a muted description beside one control. Nothing here knows about a worker.
*/

export function Section({ title, description, aside, children }: { title: ReactNode; description?: ReactNode; /** Sits under the description, in the heading column. */ aside?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="st-sec" aria-labelledby={id}>
      <header className="st-sec-head">
        <h3 id={id}>{title}</h3>
        {description ? <p>{description}</p> : null}
        {aside}
      </header>
      <div className="st-body">{children}</div>
    </section>
  );
}

/** The label and its muted line, shared by every row. */
function RowText({ label, description, htmlFor }: { label: ReactNode; description?: ReactNode; htmlFor?: string }) {
  return (
    <div className="st-row-text">
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <b>{label}</b>}
      {description ? <span>{description}</span> : null}
    </div>
  );
}

export function ToggleRow({ label, description, checked, onChange, disabled }: { label: string; description?: ReactNode; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  return (
    <div className="st-row">
      <RowText label={label} description={description} />
      <Toggle aria-label={label} checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

/** The Dew select: a listbox with keyboard and screen reader support built in. */
export function SelectRow<T extends string>({ label, description, value, options, onChange }: { label: string; description?: ReactNode; value: T; options: readonly { value: T; label: string }[]; onChange: (next: T) => void }) {
  const id = useId();
  return (
    <div className="st-row">
      <RowText label={label} description={description} htmlFor={id} />
      <span className="st-select">
        <Select
          id={id}
          options={[...options]}
          value={options.find((option) => option.value === value) ?? null}
          onValueChange={(next) => next && onChange(next.value)}
        />
      </span>
    </div>
  );
}

/**
 * A number with its unit after it. The text is held locally so a person can clear the field and retype;
 * only a number inside the range reaches the draft, and the field settles on blur.
 */
export function NumberRow({ label, description, value, onChange, min = 0, max, unit, prefix }: { label: string; description?: ReactNode; value: number; onChange: (next: number) => void; min?: number; max?: number; unit?: string; prefix?: string }) {
  const id = useId();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const inRange = (n: number) => Number.isFinite(n) && n >= min && (max === undefined || n <= max);
  const type = (raw: string) => {
    setText(raw);
    const n = Number(raw);
    if (raw.trim() !== '' && inRange(n)) onChange(Math.round(n));
  };
  const settle = () => {
    const n = Number(text);
    const next = text.trim() === '' || !Number.isFinite(n) ? value : Math.min(max ?? n, Math.max(min, Math.round(n)));
    setText(String(next));
    if (next !== value) onChange(next);
  };
  return (
    <div className="st-row">
      <RowText label={label} description={description} htmlFor={id} />
      <span className="st-num">
        <InputField id={id}>
          <InputField.Field>
            {prefix ? <InputField.Prefix>{prefix}</InputField.Prefix> : null}
            <InputField.Input type="number" inputMode="numeric" min={min} max={max} value={text} onChange={(next) => type(String(next ?? ''))} onBlur={settle} />
            {unit ? <InputField.Suffix>{unit}</InputField.Suffix> : null}
          </InputField.Field>
        </InputField>
      </span>
    </div>
  );
}

/**
 * A whole number you can step with − and +, or type. The unit sits beside it, and a line underneath says what the number does,
 * so nobody has to guess what 5 means.
 */
export function StepperRow({ label, description, value, onChange, min = 0, max, unit, hint }: {
  label: string; description?: ReactNode; value: number; onChange: (next: number) => void; min?: number; max?: number; unit: string; hint?: (value: number) => string;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const clamp = (n: number) => Math.min(max ?? n, Math.max(min, Math.round(n)));
  const set = (n: number) => { const next = clamp(n); setText(String(next)); if (next !== value) onChange(next); };
  const settle = () => { const n = Number(text); set(text.trim() === '' || !Number.isFinite(n) ? value : n); };
  return (
    <div className="st-row">
      <RowText label={label} description={description} htmlFor={id} />
      <div className="st-stepper-wrap">
        <span className="st-stepper">
          <IconButton size="default" withBackground={false} iconName="Minus" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => set(value - 1)} />
          <input
            id={id}
            className="st-stepper-in"
            type="text"
            inputMode="numeric"
            value={text}
            aria-label={label}
            onChange={(event) => { const raw = event.target.value.replace(/[^\d]/g, ''); setText(raw); const n = Number(raw); if (raw !== '' && n >= min && (max === undefined || n <= max)) onChange(n); }}
            onBlur={settle}
            onKeyDown={(event) => { if (event.key === 'ArrowUp') { event.preventDefault(); set(value + 1); } if (event.key === 'ArrowDown') { event.preventDefault(); set(value - 1); } }}
          />
          <IconButton size="default" withBackground={false} iconName="Plus" aria-label={`Increase ${label}`} disabled={max !== undefined && value >= max} onClick={() => set(value + 1)} />
        </span>
        <span className="st-stepper-unit">{unit}</span>
        {hint ? <small className="st-stepper-hint" aria-live="polite">{hint(value)}</small> : null}
      </div>
    </div>
  );
}

/** A range with its value spelled out beside it, so nobody has to read a thumb position. */
export function SliderRow({ label, description, value, onChange, min, max, format }: { label: string; description?: ReactNode; value: number; onChange: (next: number) => void; min: number; max: number; format: (value: number) => string }) {
  const id = useId();
  return (
    <div className="st-slider">
      <div className="st-slider-head">
        <RowText label={label} description={description} htmlFor={id} />
        <output htmlFor={id} className="st-value">{format(value)}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={1} value={value} onChange={(event) => onChange(Number(event.target.value))} aria-valuetext={format(value)} />
      <span className="st-slider-ends" aria-hidden="true"><span>{format(min)}</span><span>{format(max)}</span></span>
    </div>
  );
}

export function TextField({ label, description, value, onChange, placeholder }: { label: string; description?: ReactNode; value: string; onChange: (next: string) => void; placeholder?: string }) {
  const id = useId();
  return (
    <div className="st-field">
      <RowText label={label} description={description} htmlFor={id} />
      <InputField id={id}>
        <InputField.Field>
          <InputField.Input type="text" value={value} placeholder={placeholder} onChange={(next) => onChange(String(next ?? ''))} />
        </InputField.Field>
      </InputField>
    </div>
  );
}

export function TextAreaField({ label, description, value, onChange, rows = 4, placeholder }: { label: string; description?: ReactNode; value: string; onChange: (next: string) => void; rows?: number; placeholder?: string }) {
  const id = useId();
  return (
    <div className="st-field">
      <RowText label={label} description={description} htmlFor={id} />
      <div className="st-ta-box">
        <DewTextArea id={id}>
          <DewTextArea.TextArea noBorder rows={rows} value={value} placeholder={placeholder} onChange={(next) => onChange(next)} />
        </DewTextArea>
      </div>
    </div>
  );
}

export type CardOption<T extends string | number> = { value: T; label: string; description?: string; disabled?: boolean; badge?: string; /** Why it is disabled. Shown as a Dew tooltip anywhere over the card. */ disabledTip?: string };

/** One choice out of a few. The Dew radio group, so arrow keys and screen readers work. */
export function RadioCards<T extends string | number>({ legend, name, value, options, onChange }: { legend: string; name: string; value: T; options: readonly CardOption<T>[]; onChange: (next: T) => void }) {
  return (
    <RadioGroup
      name={name}
      label={<span className="st-sr">{legend}</span>}
      value={String(value)}
      onChange={(_event, next) => onChange(options.find((option) => String(option.value) === next)?.value ?? (next as T))}
      className="st-cards"
      radioGroupOptionsWrapperClassName="st-cards-list"
      optionWrapperClass="st-card"
      options={options.map((option) => ({
        value: String(option.value),
        id: `${name}-${option.value}`,
        label: (() => {
          const text = option.badge ? <span className="st-card-label">{option.label}<Badge tone="neutral">{option.badge}</Badge></span> : option.label;
          // The invisible cover lets the tooltip answer to the whole card, not just the words.
          return option.disabled && option.disabledTip ? <Tip label={option.disabledTip}><span className="st-card-tipwrap">{text}</span></Tip> : text;
        })(),
        helpText: option.description,
        disabled: option.disabled,
      }))}
    />
  );
}

/** Choices shown as small toggle chips. Selected ones carry a check, so colour is not the only signal. */
export function ChipToggles({ legend, options, selected, onChange }: { legend: string; options: readonly string[]; selected: readonly string[]; onChange: (next: string[]) => void }) {
  const toggle = (option: string) => {
    const on = selected.includes(option);
    // At least one stays on: a worker with no language has nothing to say.
    if (on && selected.length === 1) return;
    onChange(on ? selected.filter((item) => item !== option) : options.filter((item) => item === option || selected.includes(item)));
  };
  return (
    <div className="st-chips" role="group" aria-label={legend}>
      {options.map((option) => {
        const on = selected.includes(option);
        return (
          <Chip
            key={option}
            type="capsule"
            selected={on}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            onClick={() => toggle(option)}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle(option); } }}
          >
            {option}
          </Chip>
        );
      })}
    </div>
  );
}

/** A fixed list that a person reads and does not edit. */
export function CheckList({ items, label }: { items: readonly string[]; label: string }) {
  return (
    <ul className="st-checks" aria-label={label}>
      {items.map((item) => (
        <li key={item}>
          <Icon name="Check" size="sm" color="var(--color-text-semantic-success)" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function LockedList({ items, label }: { items: readonly string[]; label: string }) {
  return (
    <ul className="st-locked" aria-label={label}>
      {items.map((item) => (
        <li key={item}>
          <Icon name="Lock" size="sm" color="var(--color-icon-secondary)" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function LockedChip({ children }: { children: ReactNode }) {
  return (
    <span className="st-locked-chip">
      <Icon name="Lock" size="sm" color="var(--color-icon-secondary)" />
      {children}
    </span>
  );
}

/**
 * What the employee sees, beside the setting that decides it. Same bubbles as the Try pane:
 * the employee on the right, the worker's reply as a card on the left, an empty input at the bottom.
 */
export function Preview({ slug, who, user, reply }: { slug: string; who: string; user?: string; reply: string }) {
  return (
    <aside className="st-preview" aria-label="Preview">
      <small>Preview</small>
      <div className="st-pv-log">
        {user ? <div className="st-pv-user"><span>{user}</span></div> : null}
        <div className="st-pv-bot">
          <span className="st-pv-who"><WorkerAvatar worker={slug} size="sm" />{who}</span>
          <div className="st-pv-card"><p>{reply || 'Nothing here yet.'}</p></div>
        </div>
      </div>
      <div className="st-pv-input" aria-hidden="true">Write a message</div>
    </aside>
  );
}

/** A field and its preview, side by side when there is room and stacked when there is not. */
export function WithPreview({ children, preview }: { children: ReactNode; preview: ReactNode }) {
  return <div className="st-with-preview"><div className="st-stack">{children}</div>{preview}</div>;
}

export const Stack = ({ children }: { children: ReactNode }) => <div className="st-stack">{children}</div>;
