import { useCallback, useEffect, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { ControlBar } from './components/ControlBar';
import { Stage } from './components/Stage';
import { DUR, ReduceContext } from './motion';
import { sceneComponents } from './scenes';
import { fonts, palette, scenes } from './story.config';
import { toGlobalMs, useTimeline } from './timeline';
import './styles.css';

/** Config colours and fonts become CSS variables, so the stylesheet holds no content. */
const themeVars = {
  '--ink': palette.ink,
  '--ink-soft': palette.inkSoft,
  '--ink-muted': palette.inkMuted,
  '--card': palette.card,
  '--card-border': palette.cardBorder,
  '--shadow': palette.shadow,
  '--forward': palette.forward,
  '--forward-soft': palette.forwardSoft,
  '--return': palette.return,
  '--return-text': palette.returnText,
  '--success': palette.success,
  '--success-glow': palette.successGlow,
  '--blush': palette.blush,
  '--lilac': palette.lilac,
  '--sky': palette.sky,
  '--quiet': palette.quiet,
  '--sans': fonts.sans,
} as CSSProperties;

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

/**
 * The explainer, self-contained and scoped under `.xp`.
 *
 * standalone: fills the window, reads ?scene=&t= from the URL, and listens for
 *   Space and arrow keys anywhere on the page.
 * embedded (default): sizes itself to its container at the stage's aspect
 *   ratio, ignores the URL, and only handles keys while focus is inside it,
 *   so it never steals keys from the page around it.
 */
export default function Explainer({ standalone = false, label = 'How a request travels' }: { standalone?: boolean; label?: string }) {
  const { state, actions } = useTimeline({ fromUrl: standalone });
  const reduce = useReducedMotion() ?? false;
  const scene = scenes[state.scene];
  const SceneView = sceneComponents[scene.id];

  const handleKey = useCallback(
    (key: string, target: EventTarget | null, preventDefault: () => void) => {
      const el = target as HTMLElement | null;
      // Buttons and the scrubber handle their own keys.
      if (el && el.closest('button, [role="slider"]')) return;
      if (key === ' ') {
        preventDefault();
        actions.toggle();
      } else if (key === 'ArrowRight') {
        actions.next();
      } else if (key === 'ArrowLeft') {
        actions.prev();
      }
    },
    [actions],
  );

  useEffect(() => {
    if (!standalone) return undefined;
    const onKey = (event: KeyboardEvent) => handleKey(event.key, event.target, () => event.preventDefault());
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [standalone, handleKey]);

  const onLocalKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (standalone) return;
    handleKey(event.key, event.target, () => event.preventDefault());
  };

  const crossfade = (reduce ? DUR.reducedFade : DUR.crossfade) / 1000;

  return (
    <MotionConfig reducedMotion="user">
      <ReduceContext.Provider value={reduce}>
        <div
          className={`xp${standalone ? ' is-standalone' : ' is-embedded'}`}
          style={themeVars}
          role="region"
          aria-label={label}
          tabIndex={standalone ? undefined : 0}
          onKeyDown={onLocalKey}
        >
          <div className="xp-main">
            <Stage>
              {/* Scenes crossfade: the next eases in over the last, which eases out faster. */}
              <AnimatePresence initial={false}>
                <motion.div
                  key={scene.id}
                  className="scene-layer"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: crossfade, ease: EASE_OUT } }}
                  exit={{ opacity: 0, transition: { duration: (reduce ? DUR.reducedFade : DUR.exit) / 1000, ease: EASE_OUT } }}
                >
                  <SceneView scene={scene} progress={state.progress} />
                </motion.div>
              </AnimatePresence>
            </Stage>
          </div>
          <ControlBar state={state} actions={actions} globalMs={toGlobalMs(state)} />
        </div>
      </ReduceContext.Provider>
    </MotionConfig>
  );
}
