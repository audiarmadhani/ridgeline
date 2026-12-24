import { hex } from '../../look/palette';
import { onFront, onRear, poly, Soup, type P2 } from '../../truck/geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.445;
export const TRACK = 0.835;
export const RADIUS = 0.46;
export const WIDTH = 0.3;

export const HALF = 0.86; // flat sides, without flares
export const FLARE = 1.012;
export const SILL = 0.7;
export const BELT = 1.4;
export const EAVE = 2.0;
export const ROOF = 2.09; // top of the roof skin
export const NOSE = -2.17;
export const TAIL = 2.2;
const COWL = -0.74, RAKE = 0.27, REAR_LEAN = 0.025, TUMBLE = 0.075;

/** Half width of the glasshouse at a height. */
export const cabinHalf = (y: number) => 0.828 - (y - BELT) * TUMBLE;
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

const FOOT = 0.66, CROWN = 1.13;
/** Wheel arch around z = c, open at the bottom. `o` grows it outwards. Always the same number of points. */
export function arch(c: number, o = 0, bottom = FOOT): P2[] {
  const lower = 0.56 + 1.05 * o - (bottom - FOOT) * 0.298, upper = 0.42 + 0.75 * o, r = 0.16 + o * 0.6;
  return poly([[c - lower, bottom], [c - upper, CROWN + o, r], [c + upper, CROWN + o, r], [c + lower, bottom]], 5);
}

export const colors = {
  dark: 0x1a181f,
  trim: 0x28262e,
  strip: 0x39363f,
  steel: 0x55505c,
  silver: 0xbfc1c8,
  chrome: hex.chrome,
  amber: 0xf08a2c,
  red: 0xb8261f,
  lens: 0xf4efe2,
  led: 0xffffff,
  hide: 0x6b4a38,
};
/** Glossy black: flares, mirrors, lamp housings. */
export const black = { color: 0x232129, gloss: 0.5 };
