import { Color, Vector3, type BufferGeometry } from 'three/webgpu';
import { hex } from '../look/palette';
import { frond, leader, lining, needle, type Ramp } from './frond';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { Mesher, tube } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface PineShape {
  seed: number;
  height: number;
  /** Radius of the lowest tier. */
  radius: number;
  tiers: number;
  /** Bare trunk below the lowest tier. */
  skirt: number;
  /** Above 1 keeps the tree slim for longer, below 1 makes it bulge. */
  taper: number;
  /** How steeply the lowest branches hang: 0 level, 1 at 45 degrees. */
  droop: number;
  /** Sideways offset of the tip in metres. */
  lean: number;
}

const SHAPES: PineShape[] = [
  { seed: 11, height: 13.5, radius: 3.25, tiers: 15, skirt: 0.95, taper: 0.8, droop: 0.42, lean: 0.25 },
  { seed: 23, height: 16, radius: 3.7, tiers: 16, skirt: 1.15, taper: 0.75, droop: 0.5, lean: -0.3 },
  { seed: 37, height: 10.5, radius: 2.7, tiers: 13, skirt: 0.75, taper: 0.82, droop: 0.4, lean: 0.12 },
  { seed: 41, height: 8.2, radius: 2.0, tiers: 11, skirt: 0.6, taper: 0.78, droop: 0.46, lean: -0.1 },
];

const PINE: Ramp = { dark: new Color(0x0d2f22), mid: new Color(0x226a36), light: new Color(0x77ad44) };
const LARCH: Ramp = { dark: new Color(0xa05e14), mid: new Color(0xf2a81e).multiplyScalar(1.15), light: new Color(0xffd23c).multiplyScalar(1.35) };
const BARK = new Color(hex.bark).multiplyScalar(0.8);

/** How much of each tree a lod may spend. */
interface Detail { fronds: number; teeth: number; trunkSides: number; lining: number }
const DETAIL: Detail[] = [
  { fronds: 8.6, teeth: 3, trunkSides: 8, lining: 10 },
  { fronds: 6, teeth: 1, trunkSides: 5, lining: 6 },
];

interface Tier { y: number; r: number; droop: number; t: number; turn: number }

function layout(s: PineShape, rng: Rng) {
  const tiers: Tier[] = [];
  for (let i = 0; i < s.tiers; i++) {
    const t = i / (s.tiers - 1);
    // Tiers close up toward the top.
    const y = lerp(s.skirt + s.radius * s.droop * 0.95, s.height - 0.5, Math.pow(t, 0.89));
    const r = lerp(0.6, s.radius, Math.pow(1 - t, s.taper)) * (1 + rng.jitter(0.05));
    tiers.push({ y, r, t, droop: lerp(s.droop, 1.15, Math.pow(t, 1.5)), turn: rng.next() * Math.PI * 2 });
  }
  const axis = (y: number) => {
    const k = y / s.height;
    return new Vector3(s.lean * k * k, y, s.lean * 0.4 * Math.sin(k * 3));
  };
  return { tiers, axis };
}

function trunk(m: Mesher, s: PineShape, axis: (y: number) => Vector3, sides: number, rings: number) {
  const r = trunkRadius(s);
  tube(m, Array.from({ length: rings }, (_, i) => {
    const k = i / (rings - 1), y = lerp(-0.6, s.height * 0.92, k * k * 0.4 + k * 0.6);
    const flare = 1 + 0.4 * Math.max(0, 1 - y / 0.8) ** 2;
    return { p: axis(y), r: Math.max(0.03, r * (1 - 0.95 * k) * flare), c: BARK.clone().multiplyScalar(lerp(0.9, 0.4, smooth(0, s.skirt + 0.8, y))) };
  }), sides);
}

function grow(s: PineShape, d: Detail, ramp: Ramp) {
  const { tiers, axis } = layout(s, new Rng(s.seed));
  const m = new Mesher();
  trunk(m, s, axis, d.trunkSides, d.teeth > 1 ? 6 : 3);
  for (const tier of tiers) {
    lining(m, ramp, axis(tier.y + tier.r * 0.25), axis(tier.y), tier.r * 0.52, tier.r * 0.52 * tier.droop + 0.05, tier.turn, d.lining);
    // Two rows per tier: long fronds, and shorter steeper ones filling the gaps above them.
    const r = new Rng(s.seed * 100 + Math.round(tier.y * 1000));
    const n = Math.max(4, Math.round(lerp(d.fronds, d.fronds * 0.52, Math.pow(tier.t, 0.9))));
    for (const row of [0, 1]) for (let i = 0; i < n; i++) {
      const len = tier.r * r.range(0.9, 1.1) * (row ? 0.74 : 1);
      frond(m, ramp, {
        root: axis(tier.y + (row * 0.2 + r.jitter(0.06)) * Math.min(1, tier.r)),
        angle: tier.turn + ((i + row * 0.5 + r.jitter(0.22)) / n) * Math.PI * 2,
        len, width: ((Math.PI * 2 * len * 0.5) / n) * (d.teeth > 1 ? 0.98 : 0.86),
        droop: tier.droop * r.range(0.9, 1.12) * (row ? 1.3 : 1),
        teeth: d.teeth, high: tier.t, shade: r.range(0.93, 1.07), phase: r.next(), roll: r.jitter(0.16),
      });
    }
  }
  leader(m, ramp, axis(s.height - 0.5), axis(s.height), 0.15);
  return m;
}

/** Far away the tree is a stack of star shaped skirts. */
function far(s: PineShape, ramp: Ramp) {
  const { tiers, axis } = layout(s, new Rng(s.seed));
  const m = new Mesher();
  trunk(m, s, axis, 3, 2);
  const skirts = 10, points = 7;
  for (let i = 0; i < skirts; i++) {
    const f = (i / (skirts - 1)) * (tiers.length - 1), a = tiers[Math.floor(f)], b = tiers[Math.ceil(f)], k = f % 1;
    const t = lerp(a.t, b.t, k), y = lerp(a.y, b.y, k), r = lerp(a.r, b.r, k), droop = lerp(a.droop, b.droop, k);
    const rng = new Rng(s.seed * 7 + i);
    const apex = axis(i === skirts - 1 ? s.height : y + r * 0.3 + s.height * 0.07);
    const plant = { leaf: 1, sway: 0, flutter: 0, phase: 0 };
    const top = m.vertex(apex, new Vector3(0, 1, 0), needle(ramp, 0.3, t, 1), plant);
    const turn = rng.next() * 6.28;
    const rim = Array.from({ length: points * 2 }, (_, j) => {
      const tip = j % 2 === 0, an = turn + ((j + rng.jitter(0.25)) / (points * 2)) * Math.PI * 2;
      const len = r * (tip ? rng.range(0.94, 1.08) : 0.66), n = new Vector3(Math.cos(an), 0.42, Math.sin(an));
      const p = axis(y).add(new Vector3(n.x * len, -len * droop * (tip ? 1 : 0.85), n.z * len));
      return m.vertex(p, n, needle(ramp, tip ? 0.86 : 0.58, t, 1), plant);
    });
    rim.forEach((v, j) => m.tri(top, rim[(j + 1) % rim.length], v));
  }
  return m;
}

const trunkRadius = (s: PineShape) => 0.1 + s.height * 0.0125;

function forest(ramp: Ramp, glow: number): Model[] {
  const material = foliageMaterial({ glow, shadowLift: 1.2, underside: 0.7 });
  return SHAPES.map((s) => {
    const sway = (y: number) => 0.016 * s.height * Math.pow(y / s.height, 1.8);
    const lods: BufferGeometry[] = [...DETAIL.map((d) => grow(s, d, ramp)), far(s, ramp)].map((m) => m.build(sway));
    return { lods, material, height: s.height, radius: s.radius, trunkRadius: trunkRadius(s) };
  });
}

export const createPines = () => forest(PINE, 1.4);
/** The same trees in their autumn yellow. The instance colour only needs to nudge them. */
export const createLarches = () => forest(LARCH, 0.7);
