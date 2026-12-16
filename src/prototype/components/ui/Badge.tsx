import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'highlight' | 'dark';

/**
 * The one status chip. Tone maps to Dew semantic tokens, never a raw colour.
 * `dot` adds a leading status dot; `variant="outline"` drops the fill.
 */
export function Badge({
  tone = 'neutral',
  dot = false,
  variant = 'soft',
  children,
  className = '',
}: {
  tone?: Tone;
  dot?: boolean;
  variant?: 'soft' | 'outline' | 'dashed';
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`ui-badge is-${tone} is-${variant} ${className}`}>
      {dot ? <i className="ui-badge-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
