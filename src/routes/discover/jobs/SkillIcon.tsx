import type { ReactNode } from 'react';
import { Icon, type IconName } from '@freshworks/dew-components';
import type { SkillType } from '../../../lib/studio';

/**
 * One icon for every skill, whatever it does: the design's own (node 415:11264), Dew's "Multiple" glyph on a soft grey
 * frame with a 12px corner. Skills no longer announce their kind ("Decides", "Talks to a person"), so a job reads the same
 * everywhere. The two ends of a worker's line keep their own marks, further down.
 */
type Tone = 'general' | 'start' | 'person';

export const skillKindLabel = (_type: SkillType) => '';

/** The glyph is drawn at 24px, the size in the design, and scaled to whatever tile it sits in. */
const GLYPH = 24;
const FILL = 0.55;

function Tile({ tone, icon, glyph, size, label }: { tone: Tone; icon?: IconName | null; glyph?: ReactNode; size: number; label?: string }) {
  const scale = (size * FILL) / GLYPH;
  const named = label ? { role: 'img', 'aria-label': label, title: label } : { 'aria-hidden': true };
  return (
    <span className={`jb-sicon is-${tone}`} style={{ width: size, height: size }} {...named}>
      <span className="jb-sicon-glyph" style={{ ['--s' as string]: scale }} aria-hidden="true">
        {glyph ?? (icon ? <Icon name={icon} size="lg" color="currentColor" /> : null)}
      </span>
    </span>
  );
}

export function SkillIcon({ size = 40 }: { type?: SkillType; size?: number }) {
  return <Tile tone="general" icon="Multiple" size={size} />;
}

/**
 * The two ends of the line. The words beside them say what they mean, so these are decoration only.
 * Green bolt: the work is set off. Rose headset: the service desk takes it over (rose, like "Brings in a person").
 * Knowledge Curator's drafts wait for approval instead of handing over.
 */
const BOLT = (
  <svg width="17.5" height="21" viewBox="0 0 17.5 21" fill="currentColor" aria-hidden="true">
    <path d="M3.83693 21C3.73357 21 3.63113 20.9705 3.54069 20.9105C3.3312 20.7711 3.24813 20.5026 3.34227 20.2691L6.18563 13.162L0.533884 13.1611C0.348384 13.1611 0.175812 13.0642 0.0788998 12.9064C-0.0180129 12.7486 -0.0263078 12.5511 0.0576736 12.3859L6.20674 0.291636C6.2981 0.112598 6.48176 0 6.68294 0H12.7316C12.9134 0 13.0841 0.0932106 13.1819 0.246416C13.2798 0.399615 13.2918 0.593431 13.2152 0.758622L10.2518 7.11347H16.975C17.1918 7.11347 17.3875 7.24451 17.4687 7.44663C17.5508 7.64782 17.5028 7.87762 17.3469 8.02896L4.21051 20.8478C4.10807 20.9484 3.97333 20.9992 3.83859 20.9992L3.83693 21ZM1.40419 12.0933H6.97277C7.14997 12.0933 7.31516 12.181 7.41483 12.3278C7.51358 12.4745 7.53389 12.6609 7.46836 12.8243L5.26914 18.3227L15.6635 8.18017H9.4138C9.23199 8.18017 9.06125 8.08696 8.96344 7.93375C8.86562 7.78055 8.85362 7.58674 8.93022 7.42155L11.8936 1.0667H7.01063L1.40419 12.0933Z" />
  </svg>
);

const ENDS: Record<'start' | 'end' | 'review', { tone: Tone; icon?: IconName; glyph?: ReactNode }> = {
  start: { tone: 'start', glyph: BOLT },
  end: { tone: 'person', icon: 'Agent' },
  review: { tone: 'person', icon: 'CircleCheck' },
};

export function EndIcon({ end, size = 40 }: { end: keyof typeof ENDS; size?: number }) {
  return <Tile tone={ENDS[end].tone} icon={ENDS[end].icon} glyph={ENDS[end].glyph} size={size} />;
}
