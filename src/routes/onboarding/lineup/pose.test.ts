import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import concierge from '../../../assets/digits/concierge.svg?raw';
import caseResolver from '../../../assets/digits/case-resolver.svg?raw';
import { fitScale, makeChar, MAX_EDGE, SIDE } from './chars';
import { HERO, ROW, poseChar } from './pose';
import type { Frame, Live } from './pose';
import { stubDomParser } from './testXml';

beforeAll(stubDomParser);
afterAll(() => vi.unstubAllGlobals());

const frame = (over: Partial<Frame>): Frame => ({
  dt: 0.016,
  t: 1,
  reduce: false,
  animating: true,
  rect: { left: 0, top: 0, width: 400, height: 400 },
  span: 2.7,
  mouse: { x: null, y: null },
  hot: null,
  sel: null,
  dir: 1,
  ...over,
});
const live = (raw: string, slug: 'concierge' | 'case-resolver', vis: number): Live => ({
  c: makeChar(slug, raw),
  lift: 0,
  size: 1,
  vis,
});

describe('optical normalisation', () => {
  it('shrinks a large silhouette and grows a small one to the same area side, capped by the longest edge', () => {
    expect(fitScale(2, 2) * 2).toBeCloseTo(SIDE, 5);
    expect(fitScale(1, 1)).toBeCloseTo(SIDE, 5);
    expect(fitScale(4, 1) * 4).toBeLessThanOrEqual(MAX_EDGE + 1e-9);
  });

  it('gives different characters the same visible size', () => {
    const a = makeChar('concierge', concierge);
    const b = makeChar('case-resolver', caseResolver);
    const side = (c: { w: number; h: number }) => Math.sqrt(c.w * c.h);
    expect(Math.abs(side(a) - side(b)) / SIDE).toBeLessThan(0.1);
    for (const c of [a, b]) expect(Math.max(c.w, c.h)).toBeLessThanOrEqual(MAX_EDGE + 1e-9);
  });
});

describe('hero swap', () => {
  it('shows only the selected character, snapping when the loop is not running', () => {
    const a = live(concierge, 'concierge', 1);
    const b = live(caseResolver, 'case-resolver', 0);
    const f = frame({ sel: 'case-resolver', animating: false, dt: 0 });
    poseChar(a, f, HERO, true);
    poseChar(b, f, HERO, true);
    expect(a.c.g.visible).toBe(false);
    expect(b.c.g.visible).toBe(true);
    expect(b.vis).toBe(1);
  });

  it('animates over several frames when the loop runs, in under 300ms', () => {
    const b = live(caseResolver, 'case-resolver', 0);
    let ms = 0;
    poseChar(b, frame({ sel: 'case-resolver' }), HERO, true);
    expect(b.vis).toBeGreaterThan(0);
    expect(b.vis).toBeLessThan(1);
    while (b.vis < 0.98 && ms < 1000) {
      poseChar(b, frame({ sel: 'case-resolver' }), HERO, true);
      ms += 16;
    }
    expect(ms).toBeLessThan(300);
  });

  it('reduced motion: no bob, no sway, swap snaps', () => {
    const b = live(caseResolver, 'case-resolver', 0);
    poseChar(b, frame({ sel: 'case-resolver', reduce: true }), HERO, true);
    expect(b.vis).toBe(1);
    expect(b.c.inner.position.y).toBe(0);
    expect(b.c.inner.rotation.y).toBe(0);
    expect(b.c.fit.position.x).toBe(0);
  });
});

describe('row', () => {
  it('shows every character and lifts only the selected one', () => {
    const a = live(concierge, 'concierge', 1);
    const b = live(caseResolver, 'case-resolver', 1);
    const f = frame({ sel: 'concierge', reduce: true });
    poseChar(a, f, ROW, false);
    poseChar(b, f, ROW, false);
    expect(a.c.g.visible && b.c.g.visible).toBe(true);
    expect(a.c.inner.position.y).toBeCloseTo(ROW.lift);
    expect(b.c.inner.position.y).toBe(0);
  });
});
