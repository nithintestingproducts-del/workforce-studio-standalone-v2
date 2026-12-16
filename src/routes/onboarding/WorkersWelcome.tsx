import { lazy, Suspense } from 'react';
import type { Ref } from 'react';
import { motion } from 'motion/react';
import { staggerChild, staggerParent, useReducedMotion } from './motion';
import { workers } from './data';
import LineupFlat from './lineup/LineupFlat';

const Lineup3D = lazy(() => import('./lineup/Lineup3D'));

export default function WorkersWelcome({
  headingRef,
  leaving,
  selectedId,
  onSelect,
  onConfirm,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  leaving?: boolean;
  selectedId: string;
  onSelect: (id: string) => void;
  onConfirm: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const parent = staggerParent(reduce, 0.055);
  const child = staggerChild(reduce);
  const lineup = { workers, selectedId, onSelect, onConfirm };

  return (
    <div className="onb-hero-main">
      <div className={`onb-hero${leaving ? ' is-leaving' : ''}`}>
        <div className="onb-hero-copy">
          <div className="onb-hero-text">
            <p className="onb-kicker">Welcome to Freshworks Studio</p>
            <h1 ref={headingRef} className="onb-title" tabIndex={-1}>
              Here are your <span className="onb-title-accent">digital workers</span>.
            </h1>
            <p className="onb-lede">
              Each one already knows its job. Pick which one to bring online first. You can add the rest later.
            </p>
          </div>
        </div>
        <div className="onb-hero-stage">
          <motion.div className="onb-hero-lineup" variants={parent} initial="initial" animate="animate">
            <motion.div variants={child}>
              <Suspense fallback={<LineupFlat {...lineup} />}>
                <Lineup3D {...lineup} />
              </Suspense>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
