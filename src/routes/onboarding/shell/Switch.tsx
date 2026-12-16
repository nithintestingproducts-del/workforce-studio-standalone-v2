import { motion } from 'motion/react';
import { alive, useReducedMotion } from '../motion';

/*
  The onboarding switch. Dew has a Toggle, but this one was chosen on purpose:
  the thumb moves on a spring, so a flip reads as a physical action.

  The visible track is 44 x 24. The button is padded out to a 44px-tall hit
  area, because the old 25px one was hard to hit on touch.
*/
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Accessible name. The visible title sits beside the switch, not inside it. */
  label: string;
  disabled?: boolean;
}) {
  const reduce = useReducedMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`onb-switch${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="onb-switch-track" aria-hidden="true">
        <motion.span
          className="onb-switch-thumb"
          initial={false}
          animate={{ transform: `translateX(${checked ? 20 : 0}px)` }}
          transition={reduce ? { duration: 0 } : alive}
        />
      </span>
    </button>
  );
}
