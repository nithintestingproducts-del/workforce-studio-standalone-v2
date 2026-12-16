import type { ComponentType } from 'react';
import type { SceneId } from '../story.config';
import { Arrival } from './Arrival';
import { Cold } from './Cold';
import { Handback } from './Handback';
import { Intent } from './Intent';
import { Resolved, Return, Traversal } from './RouteScenes';
import { Saved } from './Saved';
import type { SceneProps } from './types';

/** Scene ids in the config map to the component that draws them. */
export const sceneComponents: Record<SceneId, ComponentType<SceneProps>> = {
  cold: Cold,
  arrival: Arrival,
  intent: Intent,
  traversal: Traversal,
  saved: Saved,
  resolved: Resolved,
  return: Return,
  handback: Handback,
};
