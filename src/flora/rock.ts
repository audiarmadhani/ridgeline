import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry, MeshLambertNodeMaterial, Vector3 } from 'three/webgpu';
import { decimate, type Surface } from './decimate';
import type { Model } from './index';
import { lerp, Rng, smooth } from './rng';
import { RockShape, stone, type StoneSpec } from './rockshape';

export type RockModel = Model & {
  /** Distance from the local origin to the surface along a direction, at scale 1. */
  radiusAt(dir: Vector3): number;
};

export interface RockForm {
  seed: number;
  stones: StoneSpec[];
  /** Edge rounding and crease softness, in 1 / metres. */
  bevel?: number;
}

const FORMS: RockForm[] = [
  // Single boulder with big facets.
  { seed: 73, bevel: 0.16, stones: [{ size: [1.05, 0.95, 0.9], at: [0, 0.2, 0], cut: 'boulder', cuts: 9 }] },
  // Two stones grown together.
  {
    seed: 9, bevel: 0.17, stones: [
      { size: [0.95, 0.75, 0.8], at: [-0.2, 0.12, 0.05], cut: 'boulder', cuts: 10 },
      { size: [0.75, 0.5, 0.8], at: [0.4, 0, -0.15], cut: 'boulder', cuts: 9 },
    ],
  },
  // Slab: wide and low, flat enough to drive on.
  { seed: 14, bevel: 0.2, stones: [{ size: [1.25, 0.42, 0.95], at: [0, 0.05, 0], cut: 'block', cuts: 6, skew: 8, turn: 10 }] },
  // Soft edged block.
  { seed: 27, bevel: 0.17, stones: [{ size: [0.85, 0.75, 0.7], at: [0, 0.2, 0], cut: 'block', cuts: 8, skew: 11, turn: 30 }] },
  // Two blocks leaning together.
  {
    seed: 33, bevel: 0.16, stones: [
      { size: [0.95, 0.55, 0.75], at: [0.1, 0.05, 0], cut: 'block', cuts: 6, skew: 9, turn: -15 },
      { size: [0.55, 1.05, 0.55], at: [-0.25, 0.1, -0.1], cut: 'block', cuts: 6, skew: 12, turn: 12 },
    ],
  },
  // Spire.
  {
    seed: 46, bevel: 0.09, stones: [
      { size: [0.55, 2.1, 0.5], at: [-0.05, 0, 0], cut: 'boulder', cuts: 10 },
      { size: [0.75, 1.0, 0.6], at: [0.22, 0, 0.1], cut: 'boulder', cuts: 9 },
    ],
  },
];

const GREY = new Color(0x9a95a0);

/** Directions and triangles of a dense sphere, welded. Shared by all rocks. */
function sphere(detail: number) {
  const pos = new IcosahedronGeometry(1, detail).getAttribute('position');
  const map = new Map<string, number>(), dirs: Vector3[] = [], tris: number[] = [], ring: number[][] = [];
  for (let i = 0; i < pos.count; i++) {
    const d = new Vector3().fromBufferAttribute(pos, i).normalize();
    const key = `${Math.round(d.x * 1e4)},${Math.round(d.y * 1e4)},${Math.round(d.z * 1e4)}`;
    let k = map.get(key);
    if (k === undefined) { k = dirs.push(d) - 1; map.set(key, k); ring.push([]); }
    tris.push(k);
  }
  // Every edge is walked once in each direction, so this lists each neighbour once.
  for (let i = 0; i < tris.length; i += 3) for (let e = 0; e < 3; e++) ring[tris[i + e]].push(tris[i + ((e + 1) % 3)]);
  return { dirs, tris, ring };
}

function sample(shape: RockShape, ball: ReturnType<typeof sphere>, passes: number): Surface {
  const dirs = ball.dirs.map((d) => d.clone()), n = dirs.map((d) => shape.normalAt(d, new Vector3()));
  // Let the points slide toward bends in the surface, so edges and creases are followed, not cut across.
  const bend = new Float64Array(dirs.length), sum = new Vector3();
  for (let pass = 0; pass < passes; pass++) {
    ball.ring.forEach((r, i) => { let k = 0; for (const j of r) k += 1 - n[i].dot(n[j]); bend[i] = 0.12 + Math.min(1, (k / r.length) * 5); });
    const next = ball.ring.map((r, i) => {
      sum.copy(dirs[i]).multiplyScalar(bend[i] * r.length * 0.5);
      for (const j of r) sum.addScaledVector(dirs[j], bend[j]);
      return sum.clone().normalize();
    });
    next.forEach((d, i) => { dirs[i].copy(d); shape.normalAt(d, n[i]); });
  }
  return { p: dirs.map((d) => d.multiplyScalar(shape.radiusAt(d))), n, tris: ball.tris };
}

function toGeometry(s: Surface, top: number) {
  const g = new BufferGeometry(), c = new Color(), pos: number[] = [], nor: number[] = [], col: number[] = [];
  s.p.forEach((p, i) => {
    // One quiet grey: a little lighter on top, darker where it meets the ground. Light and planes do the rest.
    const n = s.n[i], tone = lerp(0.7, 1, smooth(-0.12, 0.42 * Math.min(1.2, top), p.y)) + n.y * 0.06;
    c.copy(GREY).multiplyScalar(tone);
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b);
  });
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(s.tris);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** Turns forms into models. `budget` is the triangle count of each lod. */
export function carve(forms: RockForm[], detail: number, budget: number[]): RockModel[] {
  const material = new MeshLambertNodeMaterial({ vertexColors: true }), ball = sphere(detail);
  return forms.map((f) => {
    const rng = new Rng(f.seed), shape = new RockShape(f.stones.map((s) => stone(s, rng)), f.bevel ?? 0.06, (f.bevel ?? 0.06) * 0.7);
    const full = sample(shape, ball, 7);
    const top = Math.max(...full.p.map((p) => p.y)), radius = Math.max(...full.p.map((p) => (p.y > 0 ? Math.hypot(p.x, p.z) : 0)));
    const lods = decimate(full, budget, -0.2).map((s) => toGeometry(s, top));
    return { lods, material, height: top, radius, radiusAt: (dir) => shape.radiusAt(dir) };
  });
}

export const createRocks = () => carve(FORMS, 12, [1450, 390, 76]);
