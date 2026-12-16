import type { Actor, Scene } from '../story.config';

export type SceneProps = {
  scene: Scene;
  /** 0 to 1 through this scene. Scenes must render as a pure function of it. */
  progress: number;
  onOpenActor?: (actor: Actor) => void;
};
