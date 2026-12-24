import { grow, onFront, onRear, onSide, panel, poly, Soup, type P2, type P3 } from '../../truck/geo';
import spec from './spec';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = spec.axle;
export const HALF = 0.785; // tub half width
export const FLARE = 0.945; // black fenders stand out to here
export const ARCH = 1.045; // underside of the fenders
export const LIP = 0.055; // thickness of the fenders
export const FLARE_TOP = ARCH + LIP;
export const SILL = 0.63;
export const BELT = 1.25;
export const EAVE = 1.785;
export const NOSE = -1.775;
export const TAIL = 1.84;
export const FOOT = -0.63; // foot of the windscreen
export const CORNER = 0.075; // rear corners of the tub, seen from above
const RAKE = 0.4;
const TUMBLE = 0.12;

export const col = {
  dark: 0x1d1b22, trim: 0x302e36, plastic: 0x3a3842, steel: 0x5a5560, zinc: 0xb8b0a6, chrome: 0xd2ccd0, amber: 0xf08a2c, lamp: 0xb8261f, lens: 0xf4efe2,
  seat: 0x4a4550, hook: 0xc63a2b, strap: 0x5e3c2c, orange: 0xe07a2d, foam: 0xf0e6d0, rope: 0xdcc79a, sand: 0xc2a26d, teal: 0x4d8584,
};

/** How far the skin sits inside HALF at a height: leaning in above the belt, tucked under towards the sill. */
export const over = (y: number) => (y > BELT ? (y - BELT) * TUMBLE : y < 1 ? 0.035 * ((1 - y) / 0.37) ** 2 : 0);
const LEVELS = [0.8, 1, BELT];
/** Half width of the cabin at a height. */
export const cabin = (y: number) => HALF - 0.008 - over(Math.max(BELT, y));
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
export const around = (s: Soup, out = 0) => slice(slice(s, 0, steps(BEND, BEND + ROUND, 4)), 1, LEVELS).map((u, y, d) => {
  const e = d + out - over(y);
  if (u <= BEND) return [HALF + e, y, u];
  if (u >= BEND + ROUND) return [HALF - CORNER - (u - BEND - ROUND), y, TAIL + e];
  const a = (u - BEND) / CORNER;
  return [HALF - CORNER + (CORNER + e) * Math.cos(a), y, TAIL - CORNER + (CORNER + e) * Math.sin(a)];
}, true);

/** Flat (z, y) panel on the flank, leaning in above the belt. */
export const flank = (s: Soup, x: number) => slice(onSide(s, x), 1, LEVELS).map((a, y, z) => [a - over(y), y, z]);
/** Flat (x, y) panel on the tail, leaning in above the belt. */
export const tail = (s: Soup, z: number) => slice(onRear(s, z), 1, LEVELS).map((x, y, a) => [x, y, a - over(y)]);
/** Flat (x, y) panel on the windscreen plane; depth points out of the car. */
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; });
};

/** Squared fender opening round z = c, open at the bottom, front to back. `o` grows it outwards. */
export function arch(c: number, o = 0, front = SILL, back = front): P2[] {
  const leg = (y: number) => 0.405 + 0.34 * (ARCH - y) + 1.05 * o, top = ARCH + o;
  return poly([[c - leg(front), front], [c - leg(top), top, 0.1 + o * 0.7], [c + leg(top), top, 0.1 + o * 0.7], [c + leg(back), back]], 4);
}

/** The bonnet narrows and drops towards the nose. */
export const HOOD_BACK = -0.745;
export const hoodDrop = (z: number) => -0.075 * Math.min(1.1, Math.max(0, HOOD_BACK - z)) ** 1.35;
export const hoodHalf = (z: number) => 0.705 + Math.min(0, z - HOOD_BACK) * 0.095;
/** Height of the bonnet's skin before crown and drop. */
export const HOOD = 1.255;
/** Gives flat work on the bonnet its crown and fall. Everything below HOOD - 0.055 stays put. */
export const sculpt = (s: Soup) => slice(slice(s, 0, steps(-0.42, 0.42, 4)), 2, steps(-1.62, -0.92, 4)).map((x, y, z) => {
  const k = Math.min(1, Math.max(0, (y - HOOD + 0.055) / 0.02));
  return [x, y + hoodDrop(z) + k * 0.022 * (1 - (x / 0.62) ** 2), z];
});
export const pane = (w: P2[]) => panel(grow(w, -0.01), { depth: 0.001 });
