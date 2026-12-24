import { grow, onFront, onRear, panel, poly, Soup, type P2, type P3 } from '../../truck/geo';
import spec from './spec';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = spec.axle;
export const HALF = 0.88; // flat of the doors
export const FLARE = 0.957;
export const SILL = 0.655; // paint starts here, black plastic below
export const BELT = 1.235;
export const EAVE = 1.7; // top of the painted body; the roof floats above it
export const NOSE = -2.0;
export const TAIL = 2.0;
export const CORNER = 0.24; // all four corners, seen from above
export const FOOT = -0.6; // windscreen at y = 1.2
export const RAKE = 0.4;

export const col = {
  dark: 0x1d1b22, trim: 0x2d2b33, grain: 0x3d3a44, steel: 0x55505c, silver: 0xbdb9ba, chrome: 0xcfcacf, black: 0x131117,
  amber: 0xf08a2c, lamp: 0xb8261f, lens: 0xf7f3ea, cloth: 0x4a4750, insert: 0x8f8b90,
};

/** Barrel section: straight doors that tuck in at the sill and lean in above the belt. */
const SECTION: P2[] = [[0.5, 0.028], [0.72, 0], [1.08, 0], [BELT, 0.02], [EAVE, 0.112]];
export function inset(y: number) {
  for (let i = 1; i < SECTION.length; i++) if (y <= SECTION[i][0] || i === SECTION.length - 1) {
    const [a, p] = SECTION[i - 1], [b, q] = SECTION[i];
    return p + ((q - p) * (y - a)) / (b - a);
  }
  return 0;
}
/** Half width of the body at a height. */
export const cabin = (y: number) => HALF - inset(y);
export const screenZ = (y: number) => FOOT + (y - 1.2) * RAKE;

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
            const [m, n] = d[k] < d[j] ? [k, j] : [j, k], t = d[m] / (d[m] - d[n]);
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

const BEND = TAIL - CORNER, ROUND = (CORNER * Math.PI) / 2, BENDS = SECTION.slice(1, -1).map(([y]) => y);
/** Distance along the skin: |z| on the flank, then round the corner, then across the end. This gives it for a place on the end. */
export const uAt = (x: number) => BEND + ROUND + (HALF - CORNER - x);
/** Lay a flat (u, y) panel on the right flank and round a corner. `end` 1 goes to the tail, -1 to the nose (then u = -z). */
export const skin = (s: Soup, out = 0, end: 1 | -1 = 1) => slice(slice(s, 0, steps(BEND, BEND + ROUND, 6)), 1, BENDS).map((u, y, d) => {
  const e = d + out - inset(y);
  if (u <= BEND) return [HALF + e, y, end * u];
  if (u >= BEND + ROUND) return [HALF - CORNER - (u - BEND - ROUND), y, end * (TAIL + e)];
  const a = (u - BEND) / CORNER;
  return [HALF - CORNER + (CORNER + e) * Math.cos(a), y, end * (BEND + (CORNER + e) * Math.sin(a))];
}, end > 0);
/** Flat (x, y) panel on the tail. */
export const tail = (s: Soup, out = 0) => slice(onRear(s), 1, BENDS).map((x, y, d) => [x, y, TAIL + d + out - inset(y)]);
/** Flat (x, y) panel on the windscreen; depth points out of the car. */
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; });
};

/** Wheel arch around c, open at the bottom. `o` grows it outwards. */
export const legAt = (y: number, o = 0) => 0.53 + 1.06 * o - (y - 0.54) * 0.348;
export function arch(c: number, o = 0, bottom = 0.54): P2[] {
  const top = 1.0 + o, r = 0.13 + o * 0.6;
  return poly([[c - legAt(bottom, o), bottom], [c - legAt(top, 0) - 0.71 * o, top, r], [c + legAt(top, 0) + 0.71 * o, top, r], [c + legAt(bottom, o), bottom]], 4);
}
/** Follow the rounded corners of the body with something drawn flat on the side. */
export const follow = (s: Soup, from = 0.5) => slice(slice(s, 2, steps(BEND, BEND + 0.2, 3)), 2, steps(-BEND - 0.2, -BEND, 3)).map((x, y, z) => {
  const t = Math.min(0.95, Math.max(0, (Math.abs(z) - BEND) / CORNER));
  return [x - CORNER * (1 - Math.sqrt(1 - t * t)) * Math.max(0, (x - from) / (FLARE - from)), y, z];
});

/** The nose falls away, and the bonnet is crowned across. */
export const fall = (z: number) => Math.min(0, (z + 0.7) * 0.064);
export const hood = (s: Soup) => slice(s, 0, steps(-0.6, 0.6, 4)).map((x, y, z) => [x, y + fall(z) + 0.024 * Math.min(1, Math.max(0, (y - 1.15) / 0.05)) * (1 - (x / 0.87) ** 2), z]);
/** A flat outline without thickness, for things only ever seen from one side. */
export const sheet = (outline: P2[], holes: P2[][] = []) => panel(outline, { holes, depth: 0 });
/** Small box without bevels, for grain and treads. */
export function bar(w: number, h: number, d: number): Soup {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  return panel([[-x, -y], [x, -y], [x, y], [-x, y]], { depth: d }).move(0, 0, -z).add(new Soup().quad([-x, -y, -z], [-x, y, -z], [x, y, -z], [x, -y, -z]));
}
export const pane = (w: P2[]) => panel(grow(w, -0.01), { depth: 0.001 });
