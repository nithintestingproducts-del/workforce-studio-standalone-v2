import type { PerspectiveCamera } from 'three';

/* Longest normalised edge is 1.95 world units, so 2.3 leaves ~15% gutter; the row's columns then span the full canvas width. */
export const GAP = 2.3;
/* The hero camera frames a square this many world units on a side: the character plus its bob and shadow. */
const HERO_VIEW = 2.5;
const HALF_FOV = (13 * Math.PI) / 180;

/**
 * Place the camera for a canvas of this aspect and return the world width it spans.
 * hero: frame a HERO_VIEW square. row: n equal columns fill the canvas width, so each character lines up with its tile.
 */
export function fitCamera(cam: PerspectiveCamera, aspect: number, solo: boolean, n: number): number {
  const tan = Math.tan(HALF_FOV);
  cam.aspect = aspect;
  cam.position.z = solo
    ? Math.max(HERO_VIEW / 2 / tan, HERO_VIEW / 2 / (tan * aspect))
    : (n * GAP) / 2 / (tan * aspect);
  cam.updateProjectionMatrix();
  return 2 * cam.position.z * tan * aspect;
}
