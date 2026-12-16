import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { staggerChild, staggerParent, useReducedMotion } from '../motion';

/** Wraps a group so its children enter one after another. */
export function Stagger({
  children,
  delay = 0.04,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div variants={staggerParent(reduce, delay)} initial="initial" animate="animate" className={className}>
      {children}
    </motion.div>
  );
}

/** One child of a Stagger. */
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div variants={staggerChild(reduce)} className={className}>
      {children}
    </motion.div>
  );
}
