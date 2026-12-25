import { hex } from '../look/palette';
import { onFront, onRear, poly, Soup, type P2 } from './geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.375;
export const TRACK = 0.765;
export const WHEEL_R = 0.4;
export const WHEEL_W = 0.27;

export const HALF = 0.86; // lower body half width
export const SILL = 0.56;
export const BELT = 1.24;
export const EAVE = 1.89;
export const NOSE = -2.0;
export const TAIL = 2.26;
export const COWL = -0.86; // foot of the windscreen
const RAKE = 0.36;
const REAR_LEAN = 0.1;
const TUMBLE = 0.135;

/** Half width of the glasshouse at a height; it leans in towards the roof. */
export const cabinHalf = (y: number) => HALF - 0.014 - (y - BELT) * TUMBLE;
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const rearZ = (y: number) => TAIL - (y - BELT) * REAR_LEAN;

/** Flat (x, y) panel laid onto the raked windscreen plane; depth points out of the car. */
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; });
};
export const onTailgate = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, REAR_LEAN);
  return onRear(s).map((x, y, z) => { const d = z + d0; return [x, y + (d * REAR_LEAN) / l, rearZ(y) + d / l]; });
};
/** Lean a side panel of the glasshouse inwards. */
export const lean = (s: Soup) => s.map((x, y, z) => [x - (y - BELT) * TUMBLE, y, z]);

/** The body narrows a little towards the nose. */
export const taper = (s: Soup) => s.map((x, y, z) => [x * (1 - 0.045 * Math.min(1, Math.max(0, (-0.8 - z) / 1.2))), y, z]);

/** Bonnet and wing tops fall away towards the nose. */
export const hoodDrop = (z: number) => Math.min(0, (z + 0.8) * 0.052);

/** Squared wheel arch around z = c, open at the bottom. `o` grows it outwards. The tyre comes up to 1.01 on its bump stop, so the opening is higher than the flare looks. */
export function arch(c: number, o = 0, bottom = 0.54, radius = 0.09, top = 1.024): P2[] {
  const lower = 0.54 + 1.074 * o - (bottom - 0.54) * 0.391, upper = 0.36 + 0.683 * o - (top - 1) * 0.391;
  return poly([[c - lower, bottom], [c - upper, top + o, radius + o * 0.6], [c + upper, top + o, radius + o * 0.6], [c + lower, bottom]]);
}

export const colors = {
  dark: 0x1d1b22,
  trim: hex.trim,
  rubber: hex.rubber,
  steel: 0x55505c,
  chrome: hex.chrome,
  amber: 0xf08a2c,
  lens: 0xf4efe2,
  red: 0xb8261f,
  tan: 0xa8764e,
  cream: hex.paintCream,
};
