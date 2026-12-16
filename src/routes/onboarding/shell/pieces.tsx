import { useId, type ReactNode, type Ref } from 'react';
import { Icon, TextButton, Tooltip, type IconName } from '@freshworks/dew-components';
import { AnimatePresence, motion } from 'motion/react';
import { move, stepVariants, useReducedMotion } from '../motion';
import './shell.css';

export function splitAccent(title: string) {
  const match = title.match(/^(.*\s)(\S+)$/);
  if (!match) return { lead: '', accent: title };
  return { lead: match[1], accent: match[2] };
}

function titleParts(title: string, accentWord?: string) {
  if (accentWord) {
    const at = title.indexOf(accentWord);
    if (at >= 0) {
      return {
        before: title.slice(0, at),
        accent: accentWord,
        after: title.slice(at + accentWord.length),
      };
    }
  }
  const { lead, accent } = splitAccent(title);
  return { before: lead, accent, after: '' };
}

export function OnboardingHeader({
  eyebrow,
  title,
  description,
  aside,
  accent,
  leadClassName,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  aside?: ReactNode;
  accent?: string;
  leadClassName?: string;
}) {
  const parts = titleParts(title, accent);
  return (
    <header className="onb-shell-head">
      <div>
        {eyebrow ? <p className="onb-shell-kicker">{eyebrow}</p> : null}
        <h1 className="onb-shell-title" tabIndex={-1}>
          {parts.before}
          <span className="onb-shell-accent">{parts.accent}</span>
          {parts.after}
        </h1>
        <p className={leadClassName ? `onb-shell-lead ${leadClassName}` : 'onb-shell-lead'}>{description}</p>
      </div>
      {aside}
    </header>
  );
}

export function SectionHeader({
  title,
  subtitle,
  connector = false,
  titleId,
  count,
  children,
}: {
  title: string;
  subtitle: string;
  connector?: boolean;
  titleId: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className={`onb-shell-section${connector ? ' has-connector' : ''}`} aria-labelledby={titleId}>
      <h2 id={titleId}>
        {title}
        {count != null ? <span className="onb-shell-count">{count === 1 ? '1 worker' : `${count} workers`}</span> : null}
      </h2>
      <p>{subtitle}</p>
      {children}
    </section>
  );
}

export function SegmentedControl({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly string[];
  value: number;
  onChange: (index: number) => void;
  label: string;
}) {
  const reduce = useReducedMotion();
  // One layoutId per control instance, so two controls on a page never share a pill.
  const pillId = useId();

  return (
    <div className="onb-shell-seg" role="group" aria-label={label}>
      {options.map((option, index) => (
        <button
          key={option}
          type="button"
          className={index === value ? 'is-on' : ''}
          aria-pressed={index === value}
          onClick={() => onChange(index)}
        >
          {index === value ? (
            <motion.span
              className="onb-shell-seg-pill"
              layoutId={reduce ? undefined : pillId}
              transition={move}
              aria-hidden="true"
            />
          ) : null}
          <span className="onb-shell-seg-label">{option}</span>
        </button>
      ))}
    </div>
  );
}

export function StatusPill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' }) {
  return <span className={`onb-shell-pill${tone === 'success' ? ' is-success' : ''}`}>{children}</span>;
}

export function HeroCard({
  icon,
  image,
  title,
  description,
  badge,
  meta,
  selected,
  disabled,
  loading,
  onSelect,
}: {
  icon?: IconName;
  image?: string;
  title: string;
  description: string;
  badge: string;
  meta: string;
  selected: boolean;
  disabled?: boolean;
  loading?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`onb-shell-card onb-shell-hero${selected ? ' is-on' : ''}${loading ? ' is-loading' : ''}`}
      aria-pressed={selected}
      aria-busy={loading || undefined}
      disabled={disabled}
      onClick={onSelect}
    >
      <span className="onb-shell-icon" aria-hidden="true">
        {image ? <img src={image} alt="" /> : icon ? <Icon name={icon} size="md" /> : null}
      </span>
      <span className="onb-shell-hero-copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </span>
      <span className="onb-shell-hero-side">
        <StatusPill tone="success">{badge}</StatusPill>
        <span className="onb-shell-meta">{meta}</span>
      </span>
    </button>
  );
}

export function ItemCard({
  icon,
  image,
  title,
  description,
  status,
  meta,
  selected,
  disabled,
  loading,
  onSelect,
}: {
  icon?: IconName;
  image?: string;
  title: string;
  description: string;
  status: string;
  meta: string;
  selected: boolean;
  disabled?: boolean;
  loading?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`onb-shell-card onb-shell-item${selected ? ' is-on' : ''}${loading ? ' is-loading' : ''}`}
      aria-pressed={selected}
      aria-busy={loading || undefined}
      disabled={disabled}
      onClick={onSelect}
    >
      <span className="onb-shell-icon" aria-hidden="true">
        {image ? <img src={image} alt="" /> : icon ? <Icon name={icon} size="sm" /> : null}
      </span>
      <span className="onb-shell-item-copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </span>
      <span className="onb-shell-item-foot">
        <StatusPill>{status}</StatusPill>
        <span className="onb-shell-meta">{meta}</span>
      </span>
    </button>
  );
}

export type DetailRow = {
  id: string;
  label: string;
  status: string;
  included: boolean;
};

export function DetailPanel({
  eyebrow,
  title,
  description,
  summary,
  summaryTone = 'success',
  rows,
  footnote,
}: {
  eyebrow: string;
  title: string;
  description: string;
  summary: string;
  summaryTone?: 'neutral' | 'success';
  rows: DetailRow[];
  footnote: string;
}) {
  return (
    <aside className="onb-shell-panel" aria-label={title}>
      <div className="onb-shell-panel-body" key={title}>
        <p className="onb-shell-panel-kicker">{eyebrow}</p>
        <h3>{title}</h3>
        <p className="onb-shell-panel-lead">{description}</p>
        <StatusPill tone={summaryTone}>{summary}</StatusPill>
        <ul className="onb-shell-rows">
          {rows.map((row) => (
            <li key={row.id} className={row.included ? undefined : 'is-locked'}>
              <span>{row.label}</span>
              <StatusPill tone={row.included ? 'success' : 'neutral'}>{row.status}</StatusPill>
            </li>
          ))}
        </ul>
        <p className="onb-shell-footnote">{footnote}</p>
      </div>
    </aside>
  );
}

export function ProgressDots({
  steps,
  current,
  reached,
  onSelect,
}: {
  steps: { id: string; label: string }[];
  current: number;
  reached: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="onb-shell-dots" role="group" aria-label="Onboarding steps">
      {steps.map((step, index) => {
        const state = index === current ? 'is-on' : index <= reached ? 'is-done' : '';
        return (
          <Tooltip key={step.id} content={step.label} placement="top" className="onb-shell-dot-tip">
            <button
              type="button"
              className={state}
              aria-current={index === current ? 'step' : undefined}
              aria-label={`Step ${index + 1} of ${steps.length}: ${step.label}`}
              disabled={index > reached}
              onClick={() => onSelect(index)}
            />
          </Tooltip>
        );
      })}
    </div>
  );
}

export function BottomBar({
  showBack,
  onBack,
  steps,
  current,
  reached,
  onSelect,
  continueLabel,
  onContinue,
  extra,
}: {
  showBack: boolean;
  onBack: () => void;
  steps: { id: string; label: string }[];
  current: number;
  reached: number;
  onSelect: (index: number) => void;
  continueLabel: string;
  onContinue: () => void;
  /** Optional per-step content, shown to the left of the primary button. */
  extra?: ReactNode;
}) {
  return (
    <footer className="onb-shell-bar">
      <div className="onb-shell-bar-inner">
        {showBack ? (
          <button type="button" className="onb-shell-back" onClick={onBack}>
            Back
          </button>
        ) : (
          <span />
        )}
        <div className="onb-shell-progress">
          <ProgressDots steps={steps} current={current} reached={reached} onSelect={onSelect} />
          <span className="onb-shell-stepname">{steps[current]?.label}</span>
        </div>
        <div className="onb-shell-end">
          {extra ? (
            <span className="onb-shell-extra" aria-live="polite">
              {extra}
            </span>
          ) : null}
          <TextButton variant="primary" type="button" onClick={onContinue}>
            {continueLabel}
          </TextButton>
        </div>
      </div>
    </footer>
  );
}

export function OnboardingShell({
  stepKey,
  children,
  bar,
  columnRef,
  direction = 1,
  onStepEnter,
}: {
  stepKey: string;
  children: ReactNode;
  bar: ReactNode;
  columnRef?: Ref<HTMLDivElement>;
  /** 1 when moving forward, -1 when moving back. Sets which way the step slides. */
  direction?: number;
  /** Called when a new step starts entering (not on first mount). */
  onStepEnter?: () => void;
}) {
  const reduce = useReducedMotion();

  return (
    <div className="onb-shell">
      <div className="onb-shell-scroll">
        {/* mode="wait" keeps one step on screen at a time so they never overlap. */}
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            className="onb-shell-column"
            key={stepKey}
            ref={columnRef}
            custom={direction}
            variants={stepVariants(reduce)}
            initial="initial"
            animate="animate"
            exit="exit"
            onAnimationStart={(definition) => {
              if (definition === 'animate') onStepEnter?.();
            }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
      {bar}
    </div>
  );
}
