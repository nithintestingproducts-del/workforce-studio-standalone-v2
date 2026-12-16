import type { ElementType, HTMLAttributes, ReactNode } from 'react';

/**
 * The one card.
 *  raised  (default) a quiet Dew shadow on the page surface
 *  flat    no shadow, a tinted surface; use it for content inside a card
 *  outline a hairline only, for dense lists and tables
 * A card nested inside a card flattens itself, so surfaces never box inside boxes.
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
  return (
    <Tag
      {...rest}
      className={`ui-card is-${tone} pad-${pad}${interactive ? ' is-interactive' : ''} ${className}`}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  meta,
  actions,
}: {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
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
