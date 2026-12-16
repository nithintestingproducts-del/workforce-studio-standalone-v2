import type { ReactElement } from 'react';
import './icons.css';

/* One icon set for the Setup Overview: 16px, stroke 2, round caps, currentColor. Paths with a name in the reference keep its geometry. */

export type IconName = 'swap' | 'shield' | 'user' | 'play' | 'check' | 'loop';

const PATHS: Record<IconName, ReactElement> = {
  swap: <path d="M4 8h13l-3-3M20 16H7l3 3" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0116 0" />
    </>
  ),
  play: <path d="M7 5l12 7-12 7z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  loop: (
    <>
      <path d="M4 12a8 8 0 0113.7-5.7L20 8.5" />
      <path d="M20 4v4.5h-4.5" />
      <path d="M20 12a8 8 0 01-13.7 5.7L4 15.5" />
      <path d="M4 20v-4.5h4.5" />
    </>
  ),
};

/** Decorative by default (aria-hidden). The 16px box sits on the text baseline. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className ? `ps-icon ${className}` : 'ps-icon'}
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
