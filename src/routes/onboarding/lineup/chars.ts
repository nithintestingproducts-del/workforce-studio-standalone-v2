import {
  Box2,
  Box3,
  CircleGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { Shape } from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import type { DigitSlug } from '../../../components/digits/digitSvg';

export const DEPTH = 0.38;
/** Optical size: every character's visible silhouette is scaled to the same area-equivalent side, with a cap on its longest edge. */
export const SIDE = 1.85;
export const MAX_EDGE = 1.95;
// Raw hex is unavoidable inside the GL scene: it is the art's own eye colour, matched to classify paths.
const EYE_FILL = '#12344D';
const NAVY = 0x12344d;

export type LineupChar = {
  slug: DigitSlug;
  /** Root: the layout places this (x) and the shadow lies under it. */
  g: Group;
  /** Optical-normalisation scale, plus the swap slide and spin in the hero. */
  fit: Group;
  /** Idle motion: bob, look-at, hover scale. Pivots on the silhouette centre. */
  inner: Group;
  /** Normalised silhouette size in world units. */
  w: number;
  h: number;
  /** Scale that makes this silhouette match the others. */
  norm: number;
  eyes: Mesh[];
  sh: Mesh;
  ph: number;
  blink: number;
};

export type DigitBody = { fill: string; shapes: Shape[] };
export type DigitParts = { eyes: Vector2[]; bodies: DigitBody[] };

const loader = new SVGLoader();

/**
 * Split one Digit SVG by fill. Paths filled with the navy eye colour become eye centres (svg units);
 * every other filled path is a body shape that keeps its own fill. Bodies stay in document order.
 */
export function splitDigitSvg(raw: string): DigitParts {
  const eyes: Vector2[] = [];
  const bodies: DigitBody[] = [];
  for (const p of loader.parse(raw).paths) {
    const fill = String(p.userData?.style?.fill ?? 'none');
    if (fill.toLowerCase() === 'none') continue;
    if (fill.toUpperCase() === EYE_FILL) {
      const box = new Box2().setFromPoints(p.subPaths.flatMap((s) => s.getPoints()));
      eyes.push(box.getCenter(new Vector2()));
    } else {
      bodies.push({ fill, shapes: SVGLoader.createShapes(p) });
    }
  }
  return { eyes, bodies };
}

/** The scale that gives a w-by-h silhouette the shared optical size. */
export function fitScale(w: number, h: number): number {
  return Math.min(SIDE / Math.sqrt(w * h), MAX_EDGE / Math.max(w, h));
}

/** Flat-coloured 3D character: extruded body shapes (face colour + darker sides), navy eyes, soft shadow. */
export function makeChar(slug: DigitSlug, raw: string): LineupChar {
  const { eyes: eyeCentres, bodies } = splitDigitSvg(raw);
  const g = new Group();
  const fit = new Group();
  const inner = new Group();
  const body = new Group();
  g.add(fit);
  fit.add(inner);
  inner.add(body);
  bodies.forEach(({ fill, shapes }, i) => {
    const geo = new ExtrudeGeometry(shapes, { depth: DEPTH * 10, bevelEnabled: false, curveSegments: 48 });
    geo.translate(-12, -12, -DEPTH * 5);
    geo.scale(0.1, -0.1, 0.1);
    geo.computeVertexNormals();
    const face = new Color(fill);
    // Coplanar front faces z-fight (banded speckle); each later path gets a larger depth offset toward the camera.
    const layer = { polygonOffset: true, polygonOffsetFactor: -i, polygonOffsetUnits: -i };
    const mesh = new Mesh(geo, [
      new MeshBasicMaterial({ color: face, side: DoubleSide, ...layer }),
      new MeshBasicMaterial({ color: face.clone().multiplyScalar(0.8), side: DoubleSide, ...layer }),
    ]);
    mesh.renderOrder = i; // coplanar faces: later paths in the document draw on top
    body.add(mesh);
  });
  // Centre the silhouette on the pivot and normalise its size, so every worker reads at the same scale.
  const box = new Box3().setFromObject(body);
  const centre = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const norm = fitScale(size.x, size.y);
  body.position.set(-centre.x, -centre.y, -centre.z);
  fit.scale.setScalar(norm);
  const navy = new MeshBasicMaterial({ color: NAVY });
  const eyes = eyeCentres.map(({ x, y }) => {
    const e = new Mesh(new CircleGeometry(0.135, 24), navy);
    e.scale.y = 1.4;
    e.position.set((x - 12) / 10, -(y - 12) / 10, DEPTH / 2 + 0.03);
    e.renderOrder = bodies.length + 1;
    e.userData.x0 = e.position.x;
    e.userData.y0 = e.position.y;
    body.add(e);
    return e;
  });
  const sh = new Mesh(
    new CircleGeometry(Math.max(size.x, size.y) * norm * 0.45, 32),
    new MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.09 }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = -(size.y * norm) / 2 - 0.12;
  g.add(sh);
  return { slug, g, fit, inner, w: size.x * norm, h: size.y * norm, norm, eyes, sh, ph: Math.random() * 6, blink: 1 + Math.random() * 4 };
}

export function disposeChar(c: LineupChar): void {
  c.g.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
  });
}
