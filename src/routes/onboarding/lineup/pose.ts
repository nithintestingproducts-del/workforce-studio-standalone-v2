import type { DigitSlug } from '../../../components/digits/digitSvg';
import type { LineupChar } from './chars';

/** Per-layout motion. The hero gets the richest motion; the picker row stays calm. */
export type Tune = {
  bob: number; // breathing amplitude, world units
  sway: number; // idle yaw amplitude, radians (0 = none)
  lookY: number; // yaw at full cursor offset
  lookX: number; // pitch at full cursor offset
  reach: number; // cursor distance (px) for full look-at
  lift: number; // raise when hot or selected
  size: number; // scale when hot or selected
  fit: number; // overall scale on top of optical normalisation (the row sits smaller than the hero)
};
export const HERO: Tune = { bob: 0.1, sway: 0.1, lookY: 0.42, lookX: 0.2, reach: 520, lift: 0, size: 1, fit: 1 };
export const ROW: Tune = { bob: 0.06, sway: 0, lookY: 0.28, lookX: 0.14, reach: 600, lift: 0.22, size: 1.06, fit: 0.8 };

export type Live = { c: LineupChar; lift: number; size: number; vis: number };

export type Frame = {
  dt: number;
  t: number;
  reduce: boolean;
  /** The rAF loop is running. When it is not, every ease snaps to its target so a drawn frame is never stale. */
  animating: boolean;
  rect: { left: number; top: number; width: number; height: number };
  /** World width the canvas spans, to map a character to its screen x. */
  span: number;
  mouse: { x: number | null; y: number | null };
  hot: DigitSlug | null;
  sel: DigitSlug | null;
  /** +1 when the selection moved forward: the hero's incoming character enters from the right. */
  dir: 1 | -1;
};

const ease = (from: number, to: number, k: number) => from + (to - from) * k;
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * Pose one character for this frame. Calm motion: breathing bob, eased hover lift, look-at-cursor, blink.
 * `solo` is the hero: only the selected character shows, and a change swaps them with a short
 * scale, slide and turn (under 250ms). Reduced motion: no bob, sway, look-at or blink; lift, scale and
 * the swap snap straight to their target.
 */
export function poseChar(l: Live, f: Frame, tune: Tune, solo: boolean): void {
  const { c } = l;
  const k = (rate: number) => (f.reduce || !f.animating ? 1 : Math.min(1, f.dt * rate));
  const want = !solo || c.slug === f.sel ? 1 : 0;
  l.vis = ease(l.vis, want, k(want ? 13 : 22));
  c.g.visible = l.vis > 0.004;
  if (!c.g.visible) return;

  const raised = c.slug === f.hot || c.slug === f.sel;
  l.lift = ease(l.lift, raised ? tune.lift : 0, k(8));
  l.size = ease(l.size, raised ? tune.size : 1, k(8));
  const bob = f.reduce ? 0 : Math.sin(f.t * 1.6 + c.ph) * tune.bob;
  c.inner.position.y = bob + l.lift;
  c.inner.scale.setScalar(l.size);

  const away = solo ? (1 - l.vis) * (c.slug === f.sel ? f.dir : -f.dir) : 0;
  c.fit.position.x = away * 1.1;
  c.fit.rotation.y = away * 0.9;
  c.fit.scale.setScalar(c.norm * tune.fit * (solo ? 0.7 + 0.3 * l.vis : 1));

  const sx = f.rect.left + f.rect.width * (0.5 + c.g.position.x / f.span);
  const sy = f.rect.top + f.rect.height * 0.5;
  const follow = !f.reduce && f.mouse.x !== null && f.mouse.y !== null;
  const dx = follow ? clamp1(((f.mouse.x ?? 0) - sx) / tune.reach) : 0;
  const dy = follow ? clamp1(((f.mouse.y ?? 0) - sy) / tune.reach) : 0;
  const sway = f.reduce ? 0 : Math.sin(f.t * 0.7 + c.ph) * tune.sway;
  c.inner.rotation.y = ease(c.inner.rotation.y, dx * tune.lookY + sway, k(4));
  c.inner.rotation.x = ease(c.inner.rotation.x, dy * tune.lookX, k(4));
  c.inner.rotation.z = sway * 0.25;

  let closed = false;
  if (!f.reduce) {
    c.blink -= f.dt;
    closed = c.blink < 0.12 && c.blink > 0;
    if (c.blink <= 0) c.blink = 3 + Math.random() * 4;
  }
  for (const ey of c.eyes) {
    if (!f.reduce) ey.scale.y = ease(ey.scale.y, closed ? 0.15 : 1.4, k(30));
    ey.position.x = (ey.userData.x0 as number) + dx * 0.03;
    ey.position.y = (ey.userData.y0 as number) - dy * 0.02;
  }
  /* Shadow lies flat: local y maps to world depth, which perspective magnifies, so squash it to stay inside its column. */
  const shk = (1 - (bob + l.lift) * 0.4) * l.vis;
  c.sh.scale.set(shk, shk * 0.6, 1);
  c.sh.position.x = c.fit.position.x;
}
