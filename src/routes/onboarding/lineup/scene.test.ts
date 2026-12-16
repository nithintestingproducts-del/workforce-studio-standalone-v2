import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import agentEnabler from '../../../assets/digits/agent-enabler.svg?raw';
import caseResolver from '../../../assets/digits/case-resolver.svg?raw';
import concierge from '../../../assets/digits/concierge.svg?raw';
import { splitDigitSvg } from './chars';
import { createLineupScene } from './scene';
import { stubDomParser } from './testXml';
import type { DigitSlug } from '../../../components/digits/digitSvg';

/* Counts draw calls without a GPU. scene.ts must paint through this renderer even when no animation frame ever runs. */
const gl = vi.hoisted(() => ({
  renders: 0,
  sizes: [] as Array<[number, number]>,
}));
vi.mock('three', async (orig) => ({
  ...(await orig<typeof import('three')>()),
  WebGLRenderer: class {
    setPixelRatio() {}
    setSize(w: number, h: number) {
      gl.sizes.push([w, h]);
    }
    render() {
      gl.renders += 1;
    }
    dispose() {}
  },
}));

beforeAll(stubDomParser);
afterAll(() => vi.unstubAllGlobals());

describe('splitDigitSvg', () => {
  it('concierge: two eyes, a #FFC83D halo drawn before the #FF6B57 body', () => {
    const { eyes, bodies } = splitDigitSvg(concierge);
    expect(eyes).toHaveLength(2);
    expect(eyes[0].x).toBeCloseTo(9.1, 1);
    expect(eyes[0].y).toBeCloseTo(11.2, 1);
    expect(eyes[1].x).toBeCloseTo(14.9, 1);
    expect(bodies.map((b) => b.fill)).toEqual(['#FFC83D', '#FF6B57']);
    for (const b of bodies) expect(b.shapes.length).toBeGreaterThan(0);
  });

  it('case-resolver: two eyes, a #A96176 ticket tab behind the #F28BA8 body', () => {
    const { eyes, bodies } = splitDigitSvg(caseResolver);
    expect(eyes).toHaveLength(2);
    expect(eyes[0].x).toBeCloseTo(8.6, 1);
    expect(eyes[1].y).toBeCloseTo(12.8, 1);
    expect(bodies.map((b) => b.fill)).toEqual(['#A96176', '#F28BA8']);
    for (const b of bodies) expect(b.shapes.length).toBeGreaterThan(0);
  });

  it('agent-enabler: two eyes and a single #3DDC97 hexagon body', () => {
    const { eyes, bodies } = splitDigitSvg(agentEnabler);
    expect(eyes).toHaveLength(2);
    expect(eyes[0].x).toBeCloseTo(9, 1);
    expect(eyes[1].y).toBeCloseTo(11.6, 1);
    expect(bodies.map((b) => b.fill)).toEqual(['#3DDC97']);
    expect(bodies[0].shapes).toHaveLength(1);
  });
});

/* Every shipped Digit must classify into drawable parts, or its character silently renders as nothing. */
describe('every Digit svg', () => {
  const all = import.meta.glob('../../../assets/digits/*.svg', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>;
  it.each(Object.entries(all))('%s has a body and two eyes', (_path, raw) => {
    const { eyes, bodies } = splitDigitSvg(raw);
    expect(eyes).toHaveLength(2);
    expect(bodies.length).toBeGreaterThan(0);
    for (const b of bodies) expect(b.shapes.length).toBeGreaterThan(0);
  });
});

/* Regression: the canvas stayed blank whenever requestAnimationFrame never ticked (hidden or throttled
   pane, off-screen canvas) because the only draw lived in the rAF loop and setSize clears the buffer. */
describe('createLineupScene paints without an animation frame', () => {
  const slugs = ['concierge', 'case-resolver', 'agent-enabler'] as DigitSlug[];
  const stubDom = (visibility: string) => {
    vi.stubGlobal('window', {
      devicePixelRatio: 2,
      addEventListener() {},
      removeEventListener() {},
    });
    vi.stubGlobal('document', {
      visibilityState: visibility,
      addEventListener() {},
      removeEventListener() {},
    });
    vi.stubGlobal('requestAnimationFrame', () => 1); // never invokes the callback
    vi.stubGlobal('cancelAnimationFrame', () => {});
  };
  const canvas = {
    clientWidth: 898,
    clientHeight: 190,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 898, height: 190 }),
  } as unknown as HTMLCanvasElement;

  for (const layout of ['hero', 'row'] as const) {
    for (const reduce of [false, true]) {
      for (const visibility of ['visible', 'hidden']) {
        it(`${layout}, reduce=${reduce}, document ${visibility}: renders at creation and on select/hot`, () => {
          stubDom(visibility);
          gl.renders = 0;
          gl.sizes = [];
          const scene = createLineupScene(canvas, { reduce, slugs, layout });
          expect(scene).not.toBeNull();
          expect(gl.sizes).toEqual([[898, 190]]);
          expect(gl.renders).toBeGreaterThanOrEqual(1);
          const after = gl.renders;
          scene?.select('case-resolver');
          scene?.hot('concierge');
          expect(gl.renders).toBe(after + 2);
          scene?.dispose();
        });
      }
    }
  }
});

describe('createLineupScene when frames never arrive', () => {
  it('settles a hero swap in place after 400ms instead of staying blank', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { devicePixelRatio: 1, addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const canvas = {
      clientWidth: 400,
      clientHeight: 300,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
    } as unknown as HTMLCanvasElement;
    const scene = createLineupScene(canvas, { reduce: false, slugs: ['concierge'], layout: 'hero' });
    gl.renders = 0;
    scene?.select('concierge');
    expect(gl.renders).toBe(1);
    vi.advanceTimersByTime(450);
    expect(gl.renders).toBe(2);
    scene?.dispose();
    vi.useRealTimers();
  });
});
