import type { ReactElement } from 'react';

export type CrewWorkerRole = 'sys-admin' | 'knowledge-manager' | 'insights-tracker';

type CrewWorkerAvatarProps = {
  role: CrewWorkerRole;
  loading?: boolean;
  className?: string;
  width?: number;
  height?: number;
};

const VIEWBOX: Record<CrewWorkerRole, string> = {
  'sys-admin': '0 0 18 18.0424',
  'knowledge-manager': '0 0 18 19',
  'insights-tracker': '0 0 20 20.0471',
};

function SysAdminBody() {
  return (
    <path d="M0 4.6826L0 13.3598C0 15.9459 2.09155 18.0424 4.6716 18.0424H13.3284C15.9085 18.0424 18 15.9459 18 13.3598V4.6826C18 2.09647 15.9085 0 13.3284 0H4.6716C2.09155 0 0 2.09647 0 4.6826Z" fill="#344054" />
  );
}

function KnowledgeManagerBody() {
  return (
    <path d="M18 9.02118C18 4.03892 13.9706 0 9 0C4.02944 0 0 4.03892 0 9.02118C0 14.0034 4.02944 18.0424 9 18.0424C13.9706 18.0424 18 14.0034 18 9.02118Z" fill="#429CB7" />
  );
}

function InsightsTrackerBody() {
  return (
    <path d="M17.4044 7.42178L12.5956 2.60176C11.1621 1.16484 8.83789 1.16485 7.40435 2.60176L2.59565 7.42178C1.16211 8.85869 1.16211 11.1884 2.59565 12.6253L7.40435 17.4453C8.83789 18.8822 11.1621 18.8822 12.5956 17.4453L17.4043 12.6253C18.8379 11.1884 18.8379 8.85869 17.4044 7.42178Z" fill="#E79531" />
  );
}

const BODY: Record<CrewWorkerRole, () => ReactElement> = {
  'sys-admin': SysAdminBody,
  'knowledge-manager': KnowledgeManagerBody,
  'insights-tracker': InsightsTrackerBody,
};

const EYES: Record<
  CrewWorkerRole,
  { left: string; right: string }
> = {
  'sys-admin': {
    left: 'M6.4796 7.28574H5.63185C5.06888 7.28574 4.6125 7.74319 4.6125 8.30749V9.73486C4.6125 10.2992 5.06888 10.7566 5.63185 10.7566H6.4796C7.04258 10.7566 7.49895 10.2992 7.49895 9.73486V8.30749C7.49895 7.74319 7.04258 7.28574 6.4796 7.28574Z',
    right: 'M12.3683 7.28574H11.5205C10.9576 7.28574 10.5012 7.74319 10.5012 8.30749V9.73486C10.5012 10.2992 10.9576 10.7566 11.5205 10.7566H12.3683C12.9312 10.7566 13.3876 10.2992 13.3876 9.73486V8.30749C13.3876 7.74319 12.9312 7.28574 12.3683 7.28574Z',
  },
  'knowledge-manager': {
    left: 'M6.48233 7.28575H5.63458C5.07161 7.28575 4.61523 7.7432 4.61523 8.3075V9.73487C4.61523 10.2992 5.07161 10.7566 5.63458 10.7566H6.48233C7.0453 10.7566 7.50168 10.2992 7.50168 9.73487V8.3075C7.50168 7.7432 7.0453 7.28575 6.48233 7.28575Z',
    right: 'M12.371 7.28575H11.5233C10.9603 7.28575 10.5039 7.7432 10.5039 8.3075V9.73487C10.5039 10.2992 10.9603 10.7566 11.5233 10.7566H12.371C12.934 10.7566 13.3904 10.2992 13.3904 9.73487V8.3075C13.3904 7.7432 12.934 7.28575 12.371 7.28575Z',
  },
  'insights-tracker': {
    left: 'M7.65564 8.40718H6.86666C6.34271 8.40718 5.91797 8.83293 5.91797 9.35811V10.6865C5.91797 11.2117 6.34271 11.6375 6.86666 11.6375H7.65564C8.17959 11.6375 8.60434 11.2117 8.60434 10.6865V9.35811C8.60434 8.83293 8.17959 8.40718 7.65564 8.40718Z',
    right: 'M13.1363 8.40718H12.3473C11.8234 8.40718 11.3987 8.83293 11.3987 9.35811V10.6865C11.3987 11.2117 11.8234 11.6375 12.3473 11.6375H13.1363C13.6603 11.6375 14.085 11.2117 14.085 10.6865V9.35811C14.085 8.83293 13.6603 8.40718 13.1363 8.40718Z',
  },
};

const DEFAULT_SIZE: Record<CrewWorkerRole, { width: number; height: number }> = {
  'sys-admin': { width: 20, height: 20 },
  'knowledge-manager': { width: 20, height: 20 },
  'insights-tracker': { width: 20, height: 20 },
};

export function CrewWorkerAvatar({
  role,
  loading = false,
  className,
  width,
  height,
}: CrewWorkerAvatarProps) {
  const Body = BODY[role];
  const eyes = EYES[role];
  const fallback = DEFAULT_SIZE[role];
  const w = width ?? fallback.width;
  const h = height ?? fallback.height;

  const avatarClassName = [
    'ws-crew-avatar',
    role === 'sys-admin' ? 'ws-crew-avatar--sys-admin-square' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      className={avatarClassName}
      data-figma-node={role === 'sys-admin' ? '304:18448' : undefined}
      width={w}
      height={h}
      viewBox={VIEWBOX[role]}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <Body />
      <g className={loading ? 'ws-crew-avatar__eyes ws-crew-avatar__eyes--loading' : 'ws-crew-avatar__eyes'}>
        <path className="ws-crew-avatar__eye ws-crew-avatar__eye--left" d={eyes.left} fill="white" />
        <path className="ws-crew-avatar__eye ws-crew-avatar__eye--right" d={eyes.right} fill="white" />
      </g>
    </svg>
  );
}
