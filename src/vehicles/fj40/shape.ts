import { grow, onFront, onRear, onSide, panel, poly, Soup, type P2, type P3 } from '../../truck/geo';
import spec from './spec';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = spec.axle;
export const HALF = 0.79; // body half width
export const WING = 0.838; // front wings and rear flares stand out to here
export const WING_TOP = 1.05;
export const SILL = 0.58;
export const BELT = 1.235;
export const EAVE = 1.815;
export const NOSE = -1.665;
export const TAIL = 1.88;
export const FOOT = -0.47; // foot of the windscreen
export const CORNER = 0.17; // rear corners of body and hardtop, seen from above
const RAKE = 0.2;
const TUMBLE = 0.075;

export const col = {
  white: 0xf1e8d6, dark: 0x1d1b22, trim: 0x35323c, steel: 0x5a5560, zinc: 0xb8b0a6, chrome: 0xd2ccd0,
  amber: 0xf08a2c, lamp: 0xb8261f, vinyl: 0x7d6f66, canvas: 0xc79a55, leather: 0x5e3c2c, wood: 0xc08a55, can: 0x4c7f86, rope: 0xdcc79a,
};

const over = (y: number) => Math.max(0, y - BELT) * TUMBLE;
/** Half width of the cabin at a height. */
export const cabin = (y: number) => HALF - 0.008 - over(y);
export const screenZ = (y: number) => FOOT + (y - BELT) * RAKE;

/** Cut a soup along planes of one axis, so that it can be bent there. */
export function slice(s: Soup, axis: 0 | 1 | 2, cuts: number[]): Soup {
  for (const c of cuts) {
    const out = new Soup(), p = s.p;
    for (let i = 0; i < p.length; i += 9) {
      const v = [0, 3, 6].map((k): P3 => [p[i + k], p[i + k + 1], p[i + k + 2]]);
      const d = v.map((q) => { const e = q[axis] - c; return Math.abs(e) < 1e-6 ? 0 : e; });
      if (Math.min(...d) >= 0 || Math.max(...d) <= 0) { out.tri(v[0], v[1], v[2]); continue; }
      for (const side of [1, -1]) {
        const keep: P3[] = [];
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3, a = d[k] * side, b = d[j] * side;
          if (a >= 0) keep.push(v[k]);
          if (a * b < 0) {
            const [m, n] = d[k] < d[j] ? [k, j] : [j, k], t = d[m] / (d[m] - d[n]); // same point whichever way the edge runs
            const q = v[m].map((x, h) => x + (v[n][h] - x) * t) as P3;
            q[axis] = c;
            keep.push(q);
          }
        }
        for (let k = 2; k < keep.length; k++) out.tri(keep[0], keep[k - 1], keep[k]);
      }
    }
    s = out;
  }
  return s;
}
export const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** Along the flank, round the rear corner and across the tail: u is z on the flank and keeps counting round the bend. */
const BEND = TAIL - CORNER, ROUND = (CORNER * Math.PI) / 2;
export const uAt = (x: number) => BEND + ROUND + (HALF - CORNER - x);
/** Wrap a flat (u, y) panel around the back of the body, its outer face `out` from the skin. */
export const around = (s: Soup, out = 0) => slice(s, 0, steps(BEND, BEND + ROUND, 6)).map((u, y, d) => {
  const e = d + out - over(y);
  if (u <= BEND) return [HALF + e, y, u];
  if (u >= BEND + ROUND) return [HALF - CORNER - (u - BEND - ROUND), y, TAIL + e];
  const a = (u - BEND) / CORNER;
  return [HALF - CORNER + (CORNER + e) * Math.cos(a), y, TAIL - CORNER + (CORNER + e) * Math.sin(a)];
}, true);

/** Flat (z, y) panel on the flank, leaning in above the belt. */
export const flank = (s: Soup, x: number) => slice(onSide(s, x), 1, [BELT]).map((a, y, z) => [a - over(y), y, z]);
/** Flat (x, y) panel on the tail, leaning in above the belt. */
export const tail = (s: Soup, z: number) => slice(onRear(s, z), 1, [BELT]).map((x, y, a) => [x, y, a - over(y)]);
/** Flat (x, y) panel on the windscreen plane; depth points out of the car. */
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; });
};

/** Round rear wheel opening, left to right over the top. */
export const rearArch = (o = 0, bottom = SILL): P2[] => {
  const r = 0.452 + o, cy = 0.565, a0 = Math.asin((bottom - cy) / r);
  return steps(Math.PI - a0, a0, 18).map((a) => [AXLE + r * Math.cos(a), cy + r * Math.sin(a)]);
};

/** The bonnet narrows and drops towards the nose. */
export const HOOD_BACK = -0.632;
export const hoodDrop = (z: number) => Math.min(0, z - HOOD_BACK) * 0.045;
export const hoodHalf = (z: number) => 0.6 + Math.min(0, z - HOOD_BACK) * 0.095;

/** Outline with rounded ends: half length, radius, centre height. */
export const pill = (l: number, r: number, y: number, n = 7): P2[] =>
  poly([[-l, y - r, r * 0.999], [l, y - r, r * 0.999], [l, y + r, r * 0.999], [-l, y + r, r * 0.999]], n);
export const pane = (w: P2[]) => panel(grow(w, -0.01), { depth: 0.001 });
