import { Color, Vector3 } from 'three/webgpu';
import { frond, leader, lining, needle, type Ramp } from './frond';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { column, Mesher, tube } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface Form { seed: number; height: number; trunk: number; radius: number; bare: number; tiers: number; ribs: number }
const FORMS: Form[] = [
  { seed: 31, height: 46, trunk: 1.9, radius: 6.8, bare: 17, tiers: 15, ribs: 9 },
  { seed: 53, height: 39, trunk: 1.4, radius: 5.8, bare: 14.5, tiers: 14, ribs: 8 },
];

const RAMP: Ramp = { dark: new Color(0x0e2f24), mid: new Color(0x235e38), light: new Color(0x5d9440) };
const BARK = new Color(0x8a5238), GROOVE = new Color(0x3f2620);

function grow(f: Form, lod: number) {
  const rng = new Rng(f.seed), m = new Mesher();
  const axis = (y: number) => { const k = y / f.height; return new Vector3(Math.sin(k * 3) * 0.5, y, Math.sin(k * 2.2 + 1) * 0.4 - 0.34); };
  const width = (y: number) => f.trunk * (lerp(1, 0.09, Math.max(0, y / f.height) ** 1.15) + 0.85 * Math.max(0, 1 - Math.max(0, y) / (f.trunk * 2.6)) ** 2.4);
  // Deep upright furrows; at the foot the ribs between them spread into roots.
  const wave = Array.from({ length: f.ribs }, () => rng.range(0.6, 1.3));
  const rib = (a: number) => {
    if (lod === 2) return 0.5;
    const w = ((a / 6.2832) * f.ribs) % f.ribs, k = Math.round(w) % f.ribs; return (1 - Math.min(1, Math.abs(w - Math.round(w)) * 2)) ** 0.7 * wave[k]; };
  const heights = [[-1, 0, 0.6, 1.4, 2.6, 4.2, 7, 11, 16, 22, 29, 36], [-1, 0.4, 1.8, 4, 9, 18, 30], [-1, 1.4, 5, 28]][lod].filter((y) => y < f.height * 0.92);
  heights.push(f.height * 0.94);
  column(m, heights.map((y) => {
    const low = Math.max(0, 1 - Math.max(0, y) / 4.5), deep = lerp(0.12, 0.05, smooth(4, 20, y)) + 0.3 * low * low;
    return {
      p: axis(y), r: (a: number) => width(y) * (1 - deep * 0.55 + deep * rib(a)),
      c: (a: number) => GROOVE.clone().lerp(BARK, smooth(0.15, 0.75, rib(a)) * (lod === 2 ? 0.8 : 1)).multiplyScalar(lerp(0.8, 1.05, smooth(0, 5, y)) * lerp(1, 0.5, smooth(f.bare, f.bare + 6, y))),
    };
  }), f.ribs * [4, 2, 1][lod]);

  if (lod === 0) for (let i = 0; i < 7; i++) {
    // Broken stubs of branches lost long ago.
    const y = rng.range(6, f.bare), a = rng.next() * 6.28, d = new Vector3(Math.cos(a), 0.25, Math.sin(a)), p = axis(y).addScaledVector(d, width(y) * 0.8), len = rng.range(0.5, 1.4);
    tube(m, [{ p, r: 0.16, c: GROOVE }, { p: p.clone().addScaledVector(d, len), r: 0.05, c: BARK }], 5);
  }

  for (let i = 0; i < f.tiers; i++) {
    const t = i / (f.tiers - 1), r = new Rng(f.seed * 100 + i), y = lerp(f.bare + 1.8, f.height - 1.7, t ** 0.86);
    // An old tree: tiers of very different reach, with trunk showing between the lowest.
    const reach = lerp(1.7, f.radius, Math.sin(Math.PI * lerp(0.36, 1, t)) ** 0.85) * r.range(0.8, 1.16), turnT = r.next() * 6.28, droop = lerp(0.34, 0.95, t ** 1.4), slack = Math.min(1, reach / 2);
    if (lod === 2) { skirt(m, axis(y), reach, droop, t, turnT, r); continue; }
    lining(m, RAMP, axis(y + reach * 0.2), axis(y), reach * 0.46, reach * 0.46 * droop + 0.1, turnT, lod ? 6 : 10);
    const n = Math.max(5, Math.round((lod ? 5.4 : 10.5) * lerp(1, 0.62, t)));
    for (const row of [0, 1]) for (let k = 0; k < n; k++) {
      const len = reach * r.range(0.78, 1.12) * (row ? 0.72 : 1);
      frond(m, RAMP, {
        root: axis(y + (row * 0.35 + r.jitter(0.25)) * slack), angle: turnT + ((k + row * 0.5 + r.jitter(0.3)) / n) * 6.283, len, width: ((Math.PI * len) / n) * (lod ? 0.88 : 0.95),
        droop: droop * r.range(0.8, 1.2) * (row ? 1.25 : 1), teeth: lod ? 1 : 4, high: t * 0.8 + 0.1, shade: r.range(0.92, 1.08), phase: r.next(), roll: r.jitter(0.2),
      });
    }
  }
  leader(m, RAMP, axis(f.height - 1.3), axis(f.height), 0.32);
  return m;
}

/** Far lod: one star shaped cone per tier. */
function skirt(m: Mesher, at: Vector3, reach: number, droop: number, t: number, turn: number, rng: Rng) {
  const plant = { leaf: 1, sway: 0, flutter: 0, phase: 0 }, points = 6;
  const top = m.vertex(at.clone().add(new Vector3(0, reach * 0.3 + 0.6, 0)), new Vector3(0, 1, 0), needle(RAMP, 0.35, t, 1), plant);
  const rim = Array.from({ length: points * 2 }, (_, j) => {
    const tip = j % 2 === 0, a = turn + ((j + rng.jitter(0.25)) / (points * 2)) * 6.283, len = reach * (tip ? rng.range(0.92, 1.1) : 0.68), n = new Vector3(Math.cos(a), 0.42, Math.sin(a));
    return m.vertex(new Vector3(n.x * len, -len * droop * (tip ? 1 : 0.85), n.z * len).add(at), n, needle(RAMP, tip ? 0.86 : 0.58, t, 1), plant);
  });
  rim.forEach((v, j) => m.tri(top, rim[(j + 1) % rim.length], v));
}

/** Ancient conifers: a furrowed trunk wider than the truck, the first branches far overhead. */
export function createGiants(): Model[] {
  const material = foliageMaterial({ glow: 1.2, shadowLift: 2.2, underside: 0.7 });
  return FORMS.map((f) => ({
    lods: [0, 1, 2].map((l) => grow(f, l).build((y) => 0.008 * f.height * (y / f.height) ** 2.2)),
    material, height: f.height, radius: f.radius, trunkRadius: f.trunk * 1.15,
  }));
}
