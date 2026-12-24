import { grow, onFront, onRear, onSide, panel, poly, Soup, type P2, type P3 } from '../../truck/geo';
import spec from './spec';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = spec.axle;
export const HALF = 0.855; // slab sides below the crease
export const SILL = 0.56;
export const CREASE = 1.035; // the line that runs from the lamps to the tail
export const BELT = 1.2;
export const HOOD = 1.172; // bonnet and wing tops at the cowl
export const EAVE = 1.775;
export const ROOF = 1.85;
export const NOSE = -1.79;
export const TAIL = 1.85;
export const A = -0.585, B = 0.41; // front and rear edge of the door
const FOOT = -0.68, RAKE = 0.37, LEAN = 0.11, REAR = 0.05;

export const col = {
  dark: 0x1d1b22, trim: 0x35323c, steel: 0x5a5560, silver: 0xbdb8bb, chrome: 0xd6d0d4, amber: 0xf08a2c, lamp: 0xb8261f, vinyl: 0x5d4334, vinylLight: 0xd8c7a4,
  wood: 0xb67c46, cream: 0xf1e8d6, leather: 0x5e3c2c, hook: 0xc94a35,
};

const over = (y: number) => Math.max(0, y - CREASE) * LEAN;
/** Half width of body and cabin at a height: upright below the crease, leaning in above it. */
export const wide = (y: number) => HALF - over(y);
export const screenZ = (y: number) => FOOT + (y - BELT) * RAKE;
export const rearZ = (y: number) => TAIL - 0.008 - (y - BELT) * REAR;
export const hoodDrop = (z: number) => Math.min(0, z + 0.7) * 0.036;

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


/** Flat (z, y) panel on the flank, following the crease. */
export const flank = (s: Soup, out = 0) => slice(onSide(s, HALF + out), 1, [CREASE]).map((x, y, z) => [x - over(y), y, z]);
/** Flat (x, y) panel on the windscreen plane; depth points out of the car. */
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; });
};
export const onGate = (s: Soup, d0 = 0) => onRear(s).map((x, y, z) => [x, y, rearZ(y) + z + d0]);

/** Wheel opening around z = c with generous corners, open at the bottom. `o` grows it. */
export function arch(c: number, o = 0, bottom = 0.52): P2[] {
  const lower = 0.5 + 1.04 * o - (bottom - 0.52) * 0.3, upper = 0.37 + 0.77 * o, r = 0.19 + o * 0.7;
  return poly([[c - lower, bottom], [c - upper, 0.955 + o, r], [c + upper, 0.955 + o, r], [c + lower, bottom]], 6);
}
/** z of an arch leg at height y. */
export const legZ = (a: P2[], y: number, front: boolean) => {
  const [p, q] = front ? [a[0], a[1]] : [a[a.length - 1], a[a.length - 2]];
  return p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]);
};
/** Outline across the car between two heights, `o` in from its sides. */
export const across = (y0: number, y1: number, o = 0, r = 0): P2[] => {
  const mid = y0 < CREASE && y1 > CREASE;
  return poly([[-wide(y0) + o, y0, r], [wide(y0) - o, y0, r], ...(mid ? [[HALF - o, CREASE] as P2] : []), [wide(y1) - o, y1, r], [-wide(y1) + o, y1, r], ...(mid ? [[-HALF + o, CREASE] as P2] : [])]);
};
export const pane = (w: P2[]) => panel(grow(w, -0.008), { depth: 0.001 });

export const SPARE: P3 = [0.23, 1.11, TAIL + 0.205];
/** Lower middle of the free patch on the tailgate. */
export const PATCH: P3 = [-0.42, 0.8, TAIL + 0.002];
