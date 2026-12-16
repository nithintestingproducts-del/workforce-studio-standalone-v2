import type { ReactNode } from 'react';
import WorkerAvatar, { type WorkerAvatarId, type WorkerAvatarSize } from './WorkerAvatar';

/** Names as the app prints them, including the short "Concierge" used in chains. */
const BY_NAME: Record<string, WorkerAvatarId> = {
  'Employee Concierge': 'conc',
  Concierge: 'conc',
  'Ticket Resolver': 'tr',
  'Knowledge Curator': 'kc',
  'Insights Finder': 'if',
};

/** The built worker a printed name refers to, or undefined for anyone else. */
export function workerIdByName(name: string): WorkerAvatarId | undefined {
  return BY_NAME[name.trim()];
}

/** A worker's printed name with its icon in front. The icon is decorative: the name is the label. */
export default function WorkerLabel({
  worker,
  size = 'xs',
  children,
}: {
  worker: WorkerAvatarId;
  size?: WorkerAvatarSize;
  children: ReactNode;
}) {
  return (
    <span className="wl">
      <WorkerAvatar worker={worker} size={size} />
      <span>{children}</span>
    </span>
  );
}
