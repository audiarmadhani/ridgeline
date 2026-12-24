import { hex } from '../../look/palette';
import { onFront, poly, type P2, type Soup } from '../../truck/geo';
import { hull, slice } from '../defender/hull';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.27;
export const TRACK = 0.745;
export const HALF = 0.885;
export const SILL = 0.52;
export const BELT = 1.13;
export const EAVE = 1.68;
export const ROOF = 1.79;
export const NOSE = -1.95;
export const TAIL = 2.28;
const COWL = -0.7, RAKE = 0.54, LEAN = 0.18, HATCH = 0.3;

/** Flat sides with a crease along the middle, tucked in a little above and below it. */
export const lower = hull({
  half: HALF, front: NOSE, rear: TAIL, rf: 0.07, rr: 0.08, ys: [0.72, 0.945, 1.05],
  side: (y) => (y > 0.945 ? ((y - 0.945) / 0.185) ** 2 * 0.03 : y < 0.72 ? (0.72 - y) * 0.2 : (0.945 - y) * 0.03),
  nose: () => 0, tail: () => 0,
});
export const upper = hull({ half: 0.845, front: -2, rear: TAIL - 0.004, rf: 0.07, rr: 0.07, ys: [], side: () => 0, nose: () => 0, tail: () => 0 });

/** Leans the glasshouse in, and its back forward. */
export const shape = (s: Soup) => s.map((x, y, z) => {
  const h = y - BELT;
  return [x * (1 - LEAN * h), y, z - Math.max(0, h) * HATCH * Math.min(1, Math.max(0, (z - 1.4) / 0.8))];
});
export const cabinHalf = (y: number) => upper.half * (1 - LEAN * (y - BELT));
export const rearZ = (y: number) => TAIL - 0.004 - Math.max(0, y - BELT) * HATCH;
/** The screen curves back slightly towards the pillars. */
export const curve = (x: number) => 0.05 * (x / 0.85) ** 2;
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(slice(s, 0, [-0.55, 0, 0.55])).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) + curve(x) - d / l]; });
};
/** The bonnet falls very slightly towards the nose. */
export const hoodDrop = (z: number) => Math.min(0, (z + 0.7) * 0.016);

/** Wheel arch around z = c, round at the top corners and open at the bottom. `o` grows it outwards. */
export function arch(c: number, o = 0, bottom = 0.5): P2[] {
  const low = 0.505 + 1.03 * o - (bottom - 0.5) * 0.2, high = 0.41 + 0.8 * o, r = 0.21 + o * 0.8;
  return poly([[c - low, bottom], [c - high, 0.975 + o, r], [c + high, 0.975 + o, r], [c + low, bottom]], 6);
}

export const colors = {
  dark: 0x1d1b22, trim: 0x29272e, strip: 0x3d3a43, gloss: 0x1c1b22, steel: 0x55505c, silver: 0xb7b1b3, chrome: hex.chrome,
  amber: 0xf08a2c, red: 0xb8261f, lens: 0xf4efe2, cloth: 0xa88a62,
};
