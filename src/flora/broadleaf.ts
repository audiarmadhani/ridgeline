import { Color, Vector3, type BufferGeometry } from 'three/webgpu';
import { hex } from '../look/palette';
import { crown, type Clump, type Leaves, type Shade } from './crown';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { Mesher, tube, WOOD } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface Form {
  seed: number;
  height: number;
  /** Half width of the crown. */
  spread: number;
  /** Height where the crown starts. */
  bare: number;
  /** Trunks growing out of one foot. Every lod draws all of them. */
  stems: number;
  /** Height at which the trunks part. */
  fork: number;
  clumps: number;
  /** Radius of the foot. */
  trunk: number;
}

const FORMS: Form[] = [
  { seed: 5, height: 9.8, spread: 2.5, bare: 3.0, stems: 2, fork: 1.5, clumps: 9, trunk: 0.29 },
  { seed: 8, height: 9.0, spread: 2.75, bare: 2.6, stems: 3, fork: 0.35, clumps: 10, trunk: 0.31 },
  { seed: 13, height: 11.2, spread: 2.7, bare: 3.5, stems: 2, fork: 0.5, clumps: 10, trunk: 0.31 },
  { seed: 21, height: 7.4, spread: 2.1, bare: 2.2, stems: 1, fork: 0, clumps: 8, trunk: 0.21 },
];

// The shade side stays a little green against the light, so yellow trees fall to olive and orange ones to brown.
const SHADE: Shade = { lit: new Color(1.16, 1.12, 1), dim: new Color(0.27, 0.25, 0.3) };
const BIRCH = new Color(hex.birchBark), MARK = new Color(hex.bark).multiplyScalar(0.4);

function clumpsOf(f: Form) {
  const rng = new Rng(f.seed), clumps: Clump[] = [], tall = f.height - f.bare;
  let turn = rng.next() * 6.28;
  for (let i = 0; i < f.clumps; i++) {
    // Clumps climb in a loose spiral, so no two sit at the same height and the outline stays uneven.
    const t = i / (f.clumps - 1);
    turn += 2.4 + rng.jitter(0.4);
    const size = f.spread * lerp(0.56, 0.44, t) * rng.range(0.88, 1.14);
    // Egg shaped: widest a third of the way up, closed at the top.
    const wide = f.spread * lerp(0.56, 0.66, Math.sin(t * Math.PI)) * Math.sqrt(1 - t * t * 0.97) * rng.range(0.85, 1.12);
    const y = lerp(f.bare + size * 0.6, f.height - size * 0.9, Math.pow(t, 0.95)) + rng.jitter(tall * 0.035) * (i < f.clumps - 1 ? 1 : 0);
    clumps.push({ c: new Vector3(Math.cos(turn) * wide, y, Math.sin(turn) * wide), r: new Vector3(size, size * rng.range(0.82, 1), size) });
  }
  return clumps;
}

function wood(m: Mesher, f: Form, clumps: Clump[], lod: number) {
  const rng = new Rng(f.seed + 1000), first = rng.next() * 6.28;
  const sides = [8, 5, 3][lod], steps = [8, 4, 2][lod];
  const shade = (y: number) => BIRCH.clone().multiplyScalar(lerp(1, 0.42, smooth(f.bare * 0.95, f.bare * 1.7, y)) * lerp(0.72, 1, smooth(-0.1, 0.7, y)));
  for (let s = 0; s < f.stems; s++) {
    const a = first + (s / f.stems) * Math.PI * 2 + rng.jitter(0.3), dir = new Vector3(Math.cos(a), 0, Math.sin(a));
    // Every trunk climbs into a clump of its own in the upper half of the crown.
    const lone = f.stems === 1, foot = lone ? 0 : f.trunk * 0.42, bend = new Vector3(rng.jitter(0.16), 0, rng.jitter(0.16));
    const goal = lone ? clumps[f.clumps - 2] : clumps.slice(3, -1).reduce((best, k) => (k.c.x * dir.x + k.c.z * dir.z > best.c.x * dir.x + best.c.z * dir.z ? k : best));
    const head = goal.c.y;
    const at = (t: number) => {
      const y = lerp(-0.5, head, t), k = Math.max(0, (y - f.fork) / (head - f.fork)), w = 1 - (1 - k) ** 1.35;
      const p = new Vector3(lerp(dir.x * foot, goal.c.x, w), y, lerp(dir.z * foot, goal.c.z, w));
      return p.addScaledVector(bend, Math.sin(k * Math.PI));
    };
    const thick = lone ? f.trunk : f.trunk * (0.74 - s * 0.05);
    const radius = (t: number) => { const y = lerp(-0.5, head, t); return thick * lerp(1, 0.3, t) * (1 + 0.45 * Math.max(0, 1 - Math.max(0, y) / 0.7) ** 2) * (lod === 2 ? 1.12 : 1); };
    const pts = Array.from({ length: steps + 1 }, (_, i) => { const t = lod === 2 ? [0, 0.42, 1][i] : (i / steps) ** 0.9, p = at(t); return { p, r: radius(t), c: shade(p.y) }; });
    tube(m, pts, sides);
    if (lod === 2) continue;

    // Limbs reach from the trunk into the lower clumps.
    clumps.slice(0, 6).filter((_, i) => i % f.stems === s).slice(0, lod ? 2 : 4).forEach((k) => {
      const t0 = Math.min(0.75, (f.bare * rng.range(0.72, 1) + 0.5) / (head + 0.5)), from = at(t0), to = k.c.clone();
      const elbow = from.clone().lerp(to, 0.5), r = radius(t0) * 0.55;
      elbow.y -= from.distanceTo(to) * 0.1;
      const joint = (p: Vector3, w: number) => ({ p, r: r * w, c: shade(p.y) });
      tube(m, lod ? [joint(from, 1), joint(to, 0.35)] : [joint(from, 1), joint(elbow, 0.75), joint(to, 0.3)], lod ? 3 : 5);
    });
    if (lod === 0) marks(m, at, radius, (f.bare * 1.05 + 0.5) / (head + 0.5), rng, Math.round(20 / f.stems) + 3);
  }
}

/** The dark lens shaped marks of birch bark, laid just above the surface. */
function marks(m: Mesher, at: (t: number) => Vector3, radius: (t: number) => number, top: number, rng: Rng, n: number) {
  for (let i = 0; i < n; i++) {
    const t = lerp(0.12, top, (i + rng.next()) / n), c = at(t), r = radius(t) * 1.03 + 0.004, a = rng.next() * 6.28;
    // Mostly thin lines, now and then the eye left by a lost branch.
    const eye = rng.next() < 0.22, half = eye ? rng.range(0.4, 0.55) : rng.range(0.4, 0.85), tall = eye ? rng.range(0.05, 0.08) : rng.range(0.012, 0.03);
    const put = (da: number, dy: number, out = 0) => {
      const d = new Vector3(Math.cos(a + da), 0, Math.sin(a + da));
      return m.vertex(c.clone().addScaledVector(d, r + out).add(new Vector3(0, dy, 0)), d, MARK, WOOD);
    };
    const l = put(-half, 0, 0.004), u = put(0, tall, 0.012), d = put(0, -tall, 0.012), q = put(half, 0, 0.004);
    m.tri(l, u, d);
    m.tri(u, q, d);
  }
}

const LEAVES: Leaves[] = [
  { count: 1450, size: 0.18, sides: [5, 7], contrast: 0.09, loose: 0.22, body: { rings: 2, sides: 7, size: 0.7, tone: 0.62 } },
  { count: 410, size: 0.29, sides: [4, 4], contrast: 0.08, loose: 0.19, body: { rings: 2, sides: 4, size: 0.8, tone: 0.72 } },
  { count: 44, size: 0.52, sides: [4, 4], contrast: 0.06, loose: 0.14, body: { rings: 2, sides: 3, size: 0.92, tone: 0.9 } },
];

export function createBroadleaf(): Model[] {
  const material = foliageMaterial({ glow: 0.9, shadowLift: 2.5, underside: 0.9 });
  return FORMS.map((f) => {
    const clumps = clumpsOf(f), sway = (y: number) => 0.02 * f.height * Math.pow(y / f.height, 1.7);
    const lods: BufferGeometry[] = LEAVES.map((l, i) => {
      const m = new Mesher();
      wood(m, f, clumps, i);
      crown(m, clumps, l, SHADE, f.seed);
      return m.build(sway);
    });
    return { lods, material, height: f.height, radius: f.spread, trunkRadius: f.stems > 1 ? f.trunk * 1.15 : f.trunk };
  });
}
