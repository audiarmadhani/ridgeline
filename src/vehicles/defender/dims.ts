import { hex } from '../../look/palette';
import { onFront, poly, type Soup, type P2 } from '../../truck/geo';
import { hull, slice } from './hull';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.51;
export const TRACK = 0.835;
export const HALF = 0.965;
export const FLARE = 1.003;
export const SILL = 0.6;
export const BELT = 1.225;
export const EAVE = 1.775;
export const ROOF = 1.955;
export const NOSE = -2.23;
export const TAIL = 2.33;
const COWL = -0.93, RAKE = 0.55;

const shoulder = (y: number) => { const q = Math.min(1, Math.max(0, (y - 1.1) / 0.135)); return 0.06 * (1 - Math.sqrt(1 - q * q)); };
const lean = (y: number) => Math.max(0, y - BELT) * 0.035;
/** Everything below the windows. */
export const lower = hull({
  half: HALF, front: NOSE, rear: TAIL, rf: 0.25, rr: 0.15, bow: 0.035, ys: [0.72, 1.1, 1.165, 1.205],
  side: (y) => shoulder(y) + (y < 0.72 ? ((0.72 - y) / 0.28) ** 2 * 0.045 : 0),
  nose: (y) => (y > 0.76 ? (y - 0.76) * 0.06 : (0.76 - y) * 0.2),
  tail: lean,
});
/** The glasshouse. */
export const upper = hull({ half: 0.911, front: -2, rear: TAIL, rf: 0.2, rr: 0.15, ys: [], side: (y) => (y - BELT) * 0.12, nose: () => 0, tail: lean });

export const cabinHalf = (y: number) => upper.half - upper.side(y);
/** The screen curves back towards the pillars. */
export const curve = (x: number) => 0.08 * (x / 0.9) ** 2;
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(slice(s, 0, [-0.7, -0.5, -0.25, 0, 0.25, 0.5, 0.7])).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) + curve(x) - d / l]; });
};
/** The bonnet falls towards the nose, and its middle is raised. */
export const hoodDrop = (z: number) => Math.min(0, (z + 0.95) * 0.04);
const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const hoodRise = (x: number, z: number) => hoodDrop(z) + 0.026 * smooth(0.42, 0.355, Math.abs(x)) * smooth(-2.24, -2.1, z);

/** Wheel arch around z = c with soft upper corners, open at the bottom. `o` grows it outwards. */
export function arch(c: number, o = 0, bottom = 0.56): P2[] {
  const lower = 0.545 + 1.03 * o - (bottom - 0.56) * 0.22, upper = 0.442 + 0.8 * o, r = 0.17 + o * 0.8;
  return poly([[c - lower, bottom], [c - upper, 1.035 + o, r], [c + upper, 1.035 + o, r], [c + lower, bottom]], 6);
}

export const colors = {
  dark: 0x1d1b22, trim: 0x2b2930, strip: 0x3d3a43, gloss: 0x1b1a21, steel: 0x55505c, silver: 0xb0abae, chrome: hex.chrome,
  amber: 0xf08a2c, red: 0xb8261f, lens: 0xf4efe2, cloth: 0x8d7c66,
};
