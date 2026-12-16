import type { ReplayStep } from './types';

/** Gap between one step appearing and the next. */
export const STEP_GAP_MS = 350;

/** When step `index` starts to appear, counted from the moment the ticket is picked. */
export const stepDelayMs = (index: number): number => index * STEP_GAP_MS;

export interface ReplayTimelineProps {
  steps: ReplayStep[];
  /** Fade the steps in one after another. Off for the first view, for the team side and for ghosts. */
  animate?: boolean;
  /** How the last step ends. Only the worker side has one. Omit for no coloured end node. */
  ending?: 'resolved' | 'handover';
}

/**
 * A vertical timeline. Steps are always in the layout (opacity 0 until their
 * turn), so nothing moves when they appear. The parent keys this on replayKey
 * so the sequence restarts when the ticket changes. Reduced motion is handled
 * in setup-replay.css: all steps show at once.
 */
export function ReplayTimeline({ steps, animate = false, ending }: ReplayTimelineProps) {
  const last = steps.length - 1;
  return (
    <ol className={animate ? 'ps-rp__tl is-anim' : 'ps-rp__tl'}>
      {steps.map((step, index) => {
        const end = ending && index === last ? (ending === 'handover' ? 'is-hand' : 'is-end') : undefined;
        return (
          <li key={`${index}-${step.label}`} className={end} style={animate ? { animationDelay: `${stepDelayMs(index)}ms` } : undefined}>
            {step.label}
            <small className="ps-num">{step.at}</small>
          </li>
        );
      })}
    </ol>
  );
}
