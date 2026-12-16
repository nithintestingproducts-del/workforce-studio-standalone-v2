import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { DigitSlug } from '../../../components/digits/digitSvg';
import { disposeChar, makeChar } from './chars';
import { GAP, fitCamera } from './camera';
import { HERO, ROW, poseChar } from './pose';
import type { Frame, Live } from './pose';

export type { LineupChar } from './chars';
/** `hero`: one large character at a time, swapped on select. `row`: every character side by side. */
export type LineupLayout = 'hero' | 'row';
export type LineupScene = {
  hot(slug: DigitSlug | null): void;
  select(slug: DigitSlug | null): void;
  resize(): void;
  dispose(): void;
};

// Eager glob is safe here: this module is only ever loaded in the lazy 3D chunk, so the SVG text ships with it.
const RAW = import.meta.glob('../../../assets/digits/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export function createLineupScene(
  canvas: HTMLCanvasElement,
  opts: { reduce: boolean; slugs: DigitSlug[]; layout: LineupLayout },
): LineupScene | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const { reduce } = opts;
  const solo = opts.layout === 'hero';
  const tune = solo ? HERO : ROW;
  const lowEnd = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: !lowEnd, alpha: true });
  } catch {
    return null; // no WebGL context: the caller shows the flat fallback
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.5 : 2));
  const scene = new Scene();
  const cam = new PerspectiveCamera(26, 1, 0.1, 100);
  cam.position.set(0, 0, 19);
  cam.lookAt(0, 0, 0);

  const live: Live[] = opts.slugs.flatMap((slug) => {
    const raw = RAW[`../../../assets/digits/${slug}.svg`];
    if (!raw) return [];
    const c = makeChar(slug, raw);
    scene.add(c.g);
    return [{ c, lift: 0, size: 1, vis: solo ? 0 : 1 }];
  });
  const n = Math.max(live.length, 1);
  live.forEach(({ c }, i) => {
    c.g.position.x = solo ? 0 : (i - (n - 1) / 2) * GAP;
  });

  let hotSlug: DigitSlug | null = null;
  let selSlug: DigitSlug | null = null;
  let selIndex = -1;
  let dir: 1 | -1 = 1;
  let span = n * GAP;
  const mouse: { x: number | null; y: number | null } = { x: null, y: null };
  let inView = true;
  let disposed = false;
  let raf = 0;
  let sizeRaf = 0;
  let last = 0;
  let t = 0;
  let frames = 0;
  let snapTimer: ReturnType<typeof setTimeout> | undefined;
  let snap = false;

  const update = (dt: number) => {
    const frame: Frame = {
      dt,
      t,
      reduce,
      animating: raf !== 0 && !snap,
      rect: canvas.getBoundingClientRect(),
      span,
      mouse,
      hot: hotSlug,
      sel: selSlug,
      dir,
    };
    for (const l of live) poseChar(l, frame, tune, solo);
  };
  const draw = () => renderer.render(scene, cam);
  /* Every state change renders exactly once, motion or not. setSize clears the drawing buffer, and the
     rAF loop does not tick while the tab or pane is hidden, throttled or off-screen, so without this
     synchronous draw the canvas stays blank until (and unless) a frame is delivered. */
  const redraw = () => {
    if (disposed) return;
    update(0);
    draw();
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    frames += 1;
    t += dt;
    update(dt);
    draw();
  };
  const sync = () => {
    const go = !disposed && !reduce && inView && document.visibilityState !== 'hidden';
    if (go && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!go && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const applySize = () => {
    sizeRaf = 0;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || disposed) return;
    renderer.setSize(w, h, false);
    span = fitCamera(cam, w / h, solo, n);
    redraw();
  };
  const resize = () => {
    if (!sizeRaf && !disposed) sizeRaf = requestAnimationFrame(applySize);
  };

  const onMove = (e: PointerEvent) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  };
  const onVisibility = () => {
    sync();
    if (document.visibilityState !== 'hidden') redraw();
  };
  if (!reduce) window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
  ro?.observe(canvas);
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((es) => {
          inView = es[es.length - 1]?.isIntersecting ?? true;
          sync();
          if (inView) redraw();
        });
  io?.observe(canvas);

  applySize();
  redraw();
  sync();

  return {
    hot(slug) {
      hotSlug = slug;
      redraw();
    },
    select(slug) {
      const next = live.findIndex(({ c }) => c.slug === slug);
      if (selIndex >= 0 && next >= 0) dir = next >= selIndex ? 1 : -1;
      selIndex = next;
      selSlug = slug;
      redraw();
      /* A pane can be visible yet starved of frames (throttled iframe): finish the swap in place rather than leave the hero blank. */
      const seen = frames;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        if (frames !== seen || disposed) return;
        snap = true;
        redraw();
        snap = false;
      }, 400);
    },
    resize,
    dispose() {
      if (disposed) return;
      disposed = true;
      clearTimeout(snapTimer);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(sizeRaf);
      raf = 0;
      sizeRaf = 0;
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      ro?.disconnect();
      io?.disconnect();
      live.forEach(({ c }) => disposeChar(c));
      scene.clear();
      renderer.dispose(); // no forceContextLoss: a StrictMode remount reuses this canvas and needs its context
    },
  };
}
