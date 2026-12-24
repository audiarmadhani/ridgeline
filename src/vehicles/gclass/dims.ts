import { hex } from '../../look/palette';
import { onFront, onRear, poly, Soup, type P2 } from '../../truck/geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.425;
export const TRACK = 0.73;

export const HALF = 0.8; // flat sides, without flares
export const FLARE = 0.87;
export const SILL = 0.56;
export const BELT = 1.2;
export const EAVE = 1.85;
export const ROOF = 1.945; // top of the roof skin
export const NOSE = -2.06;
export const TAIL = 2.08;
const COWL = -0.74, RAKE = 0.25, REAR_LEAN = 0.025, TUMBLE = 0.07;

/** Half width of the glasshouse at a height. */
export const cabinHalf = (y: number) => 0.775 - (y - BELT) * TUMBLE;
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const rearZ = (y: number) => TAIL - (y - BELT) * REAR_LEAN;

/** Flat (x, y) panel laid onto the windscreen plane; depth points out of the car. */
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
/** Bonnet and wing tops fall away very slightly towards the nose. */
export const hoodDrop = (z: number) => Math.min(0, (z + 0.8) * 0.022);

/** Squared wheel arch around z = c, open at the bottom. `o` grows it outwards. */
export function arch(c: number, o = 0, bottom = 0.54): P2[] {
  const lower = 0.52 + 1.046 * o - (bottom - 0.54) * 0.3077, upper = 0.38 + 0.738 * o, r = 0.1 + o * 0.6;
  return poly([[c - lower, bottom], [c - upper, 0.995 + o, r], [c + upper, 0.995 + o, r], [c + lower, bottom]]);
}

export const colors = {
  dark: 0x1d1b22,
  trim: 0x2b2930,
  strip: 0x3a3740,
  steel: 0x55505c,
  chrome: hex.chrome,
  amber: 0xf08a2c,
  red: 0xb8261f,
  lens: 0xf4efe2,
  cloth: 0x9a8468,
};
