import type { ReactNode } from 'react';
import { Tag } from '@freshworks/dew-components';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'highlight' | 'dark';

/** Our tones, in Dew's Tag colours. Dew has no purple or dark tag, so those two take the nearest: blue and grey. */
const VARIANT = { neutral: 'gray', success: 'green', warning: 'yellow', danger: 'red', info: 'blue', highlight: 'blue', dark: 'gray' } as const;

/**
 * The one status chip, and it is Dew's Tag: the same component, colours and sizes as everywhere else Dew shows a tag.
 * Tone picks the colour; `dot` adds a leading status dot; `variant="outline"` (or dashed) is Dew's neutral outlined tag.
 */
export function Badge({
  tone = 'neutral',
  dot = false,
  variant = 'soft',
  children,
  className = '',
  title,
}: {
  tone?: Tone;
  dot?: boolean;
  variant?: 'soft' | 'outline' | 'dashed';
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <Tag variant={variant === 'soft' ? VARIANT[tone] : 'normal'} className={className || undefined} title={title}>
      {dot ? <i className="ui-tag-dot" aria-hidden="true" /> : null}
      {children}
    </Tag>
  );
}
