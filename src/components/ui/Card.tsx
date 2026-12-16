import { Card as DewCard } from '@freshworks/dew-components';
import type { ElementType, HTMLAttributes, ReactNode } from 'react';

/**
 * The product's card is Dew's Card. This only adapts the names the pages already use:
 *  raised  (default) -> Dew `elevated`      flat -> `flat`      outline -> `outlined`
 * Padding, surface, shadow and border are Dew's.
 */
export function Card({
  as: Tag = 'section',
  tone = 'raised',
  pad = 'md',
  interactive = false,
  className = '',
  children,
  ...rest
}: {
  as?: ElementType;
  tone?: 'raised' | 'flat' | 'outline';
  pad?: 'none' | 'sm' | 'md';
  interactive?: boolean;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  const variant = tone === 'raised' ? 'elevated' : tone === 'outline' ? 'outlined' : 'flat';
  return (
    <DewCard {...rest} as={Tag} variant={variant} padding={pad} interactive={interactive} className={className}>
      {children}
    </DewCard>
  );
}

/** A title, an optional line under it, and actions at the right. Dew has no card header, so this is the one gap here. */
export function CardHeader({ title, meta, actions }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ui-card-head">
      <div className="ui-card-head-copy">
        <h3 className="ui-card-title">{title}</h3>
        {meta ? <p className="ui-card-meta">{meta}</p> : null}
      </div>
      {actions ? <div className="ui-card-actions">{actions}</div> : null}
    </header>
  );
}
