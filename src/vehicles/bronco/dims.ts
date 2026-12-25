import { onFront, onRear, poly, Soup, type P2, type P3 } from '../../truck/geo';
import spec from './spec';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = spec.axle;
export const TRACK = spec.track;

export const HALF = 0.868; // doors
export const WING = 0.92; // painted blisters over the wheels
export const FLARE = 0.99; // black flares
export const SILL = 0.6;
export const BELT = 1.265;
export const SHOULDER = 1.2; // top of the rear blister
export const EAVE = 1.79;
export const ROOF = 1.865;
export const NOSE = -1.985;
export const TAIL = 1.96;
export const A = -0.61, B = 0.5; // front and rear edge of the door
const COWL = -0.72, RAKE = 0.42, REAR_LEAN = 0.09, TUMBLE = 0.11;

export const cabinHalf = (y: number) => 0.822 - (y - BELT) * TUMBLE;
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const rearZ = (y: number) => TAIL - 0.02 - (y - BELT) * REAR_LEAN;

/** Flat (x, y) panel laid onto the windscreen plane; depth points out of the car. */
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; });
};
export const onGate = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, REAR_LEAN);
  return onRear(s).map((x, y, z) => { const d = z + d0; return [x, y + (d * REAR_LEAN) / l, rearZ(y) + d / l]; });
};
/** Lean a side panel of the glasshouse inwards. */
export const lean = (s: Soup) => s.map((x, y, z) => [x - (y - BELT) * TUMBLE, y, z]);
/** Bonnet and wing tops fall away very slightly towards the nose. */
export const hoodDrop = (z: number) => Math.min(0, (z + 0.75) * 0.03);
export const HOOD = 1.25; // bonnet and wing tops at the cowl

/** Squared wheel arch around z = c, open at the bottom. `o` grows it outwards. */
export function arch(c: number, o = 0, bottom = 0.54, top = 1.07): P2[] {
  const lower = 0.56 + 1.03 * o - (bottom - 0.54) * 0.25, upper = 0.43 + 0.8 * o, r = 0.13 + o * 0.6;
  return poly([[c - lower, bottom], [c - upper, top + o, r], [c + upper, top + o, r], [c + lower, bottom]], 5);
}
/** z of an arch leg at height y. */
export const legZ = (a: P2[], y: number, front: boolean) => {
  const [p, q] = front ? [a[0], a[1]] : [a[a.length - 1], a[a.length - 2]];
  return p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]);
};

export const SPARE: P3 = [0.17, 1.15, TAIL + 0.215];
/** Lower middle of the free patch on the gate. */
export const PATCH: P3 = [-0.49, 0.795, TAIL + 0.002];

export const col = {
  dark: 0x1d1b22, trim: 0x2b2930, strip: 0x3b3842, steel: 0x55505c, chrome: 0xc9c4cc, silver: 0xaeb0b6,
  amber: 0xf08a2c, red: 0xb8261f, lens: 0xf4efe2, seat: 0x4a4550, seatIn: 0x8c6a4c, hook: 0xd2452e,
};
export const bright = (c: number) => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255) > 400;
