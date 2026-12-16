import type { ReactNode } from 'react';
import { Tag } from '@freshworks/dew-components';
import { KNOWLEDGE_STATUS, type KnowledgeStatus } from '../../lib/studio';

/**
 * A status as Dew's Tag: one component, one set of colours, so the same word looks the same on every page.
 * `variant` is Dew's own (green is success, yellow is in progress, red needs attention, gray is neutral); `title` says what it means.
 */
export function StatusTag({ variant, title, children }: { variant: 'green' | 'yellow' | 'red' | 'blue' | 'gray'; title?: string; children: ReactNode }) {
  return <Tag variant={variant} title={title}>{children}</Tag>;
}

/** A knowledge item's status (Ready, Processing…, Couldn't read), defined once in `KNOWLEDGE_STATUS`. */
export function KnowledgeStatusTag({ status }: { status: KnowledgeStatus }) {
  const entry = KNOWLEDGE_STATUS[status];
  return <StatusTag variant={entry.variant} title={entry.means}>{entry.label}</StatusTag>;
}
