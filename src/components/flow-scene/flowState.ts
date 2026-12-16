import type { FlowConfig, FlowScene } from './flowTypes';

/** What is on screen at one moment of a flow. The picture is drawn from this and nothing else. */
export type DigitMode = 'sleep' | 'wake' | 'work' | 'idle';
export type TagMode = 'off' | 'run' | 'done' | 'settle' | 'skip';
/** `out`: the signal runs from the source towards the ending. `back`: it runs the other way, as a result returns to Concierge. */
export type CometRun = { line: 0 | 1 | 2; ms: number; ease: string; id: number; dir: 'out' | 'back' };

export type FlowState = {
  scene: string;
  /** The source is lit; `ping` counts up each time it should pulse. */
  sourceOn: boolean;
  ping: number;
  /** The three connectors (source to ticket, ticket to worker, worker to ending): drawn or not, and their end dots. */
  lines: [boolean, boolean, boolean];
  dots: [boolean, boolean, boolean, boolean, boolean, boolean];
  /** The ticket: the card, how many words are typed, the person under it. */
  card: boolean;
  words: number;
  person: boolean;
  digit: DigitMode;
  /** The worker's own white card. */
  cardLive: boolean;
  tags: TagMode[];
  /** The ending is lit; `revealed` shows the worker it was handed to; `pop` counts up each time its name should animate in. */
  endOn: boolean;
  revealed: boolean;
  pop: number;
  /** A glowing signal on one connector. `id` counts up so the same connector can run twice. */
  comet: CometRun | null;
  /** The background rings pulse. */
  ripple: { strength: number; id: number } | null;
  /** The line under the picture, in words. */
  caption: string;
};

export const sceneOf = (flow: FlowConfig, key: string): FlowScene => flow.scenes.find((scene) => scene.key === key) ?? flow.scenes[0]!;

/** The start of a scene: the worker asleep, nothing arrived. */
export const initialState = (flow: FlowConfig, key: string): FlowState => ({
  scene: key, sourceOn: false, ping: 0, lines: [false, false, false], dots: [false, false, false, false, false, false],
  card: false, words: 0, person: false, digit: 'sleep', cardLive: false, tags: flow.steps.map(() => 'off' as TagMode),
  endOn: false, revealed: false, pop: 0, comet: null, ripple: null, caption: flow.copy.idle,
});

/** The finished frame of a scene, with no movement: what reduced motion and a static preview show. */
export const finalState = (flow: FlowConfig, key: string): FlowState => {
  const scene = sceneOf(flow, key);
  const ending = flow.endings.find((item) => item.key === scene.ending);
  return {
    ...initialState(flow, key), sourceOn: true, lines: [true, true, true], dots: [true, true, true, true, true, true],
    card: true, words: Number.MAX_SAFE_INTEGER, person: true, digit: 'idle', cardLive: true,
    tags: flow.steps.map((_, i) => (scene.skip?.includes(i) ? 'skip' : 'done') as TagMode),
    endOn: true, revealed: Boolean(ending?.becomes), caption: scene.back ?? scene.end,
  };
};
