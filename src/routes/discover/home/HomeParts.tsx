import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

/*
  The one piece of Home that other pages still share: a value that crossfades
  when it changes. The Home page itself is composed from home/overview/.
*/

const EASE = [0.23, 1, 0.32, 1] as const;

/** A value that crossfades, with a small rise, when it changes. Used for numbers and status text. */
export function Swap({ value, className = '' }: { value: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={`dsc-hm-swap ${className}`}>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -6 }}
          transition={{ duration: reduce ? 0.12 : 0.22, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
