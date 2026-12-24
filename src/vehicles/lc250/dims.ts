import { hex } from '../../look/palette';
import { offset, onFront, onRear, panel, poly, rect, Soup, type P2, type P3 } from '../../truck/geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.425;
export const TRACK = 0.835;

export const HALF = 0.925; // widest part of the doors
export const FLARE = 0.985;
export const SILL = 0.54;
export const CLAD = 0.69; // top of the black cladding, foot of the painted panels
export const BELT = 1.2;
export const KICK = 0.075; // the belt steps up this much behind the rear door's glass
export const EAVE = 1.8;
export const ROOF = 1.885;
export const NOSE = -2.2; // plane of the lamps and the grille
export const TAIL = 2.36;
const COWL = -0.82, RAKE = 0.5, REAR_LEAN = 0.17, TUMBLE = 0.16;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

/** Half width of the glasshouse at a height. */
export const cabinHalf = (y: number) => 0.868 - (y - BELT) * TUMBLE;
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const rearZ = (y: number) => TAIL + 0.012 - (y - BELT) * REAR_LEAN;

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

/** Bonnet and wing tops fall away towards the nose, and roll over just before it. */
export const hoodDrop = (z: number) => Math.min(0, (z + 0.86) * 0.034) - clamp((-2.02 - z) / 0.18) ** 2 * 0.012;
/** The step in the beltline. */
const kick = (z: number) => KICK * smooth((z - 0.72) / 0.15);
/** Height of the top edge of the painted sides. */
export const shoulder = (z: number) => BELT + kick(z) + hoodDrop(z);

/** Split triangles along planes, so a flat panel can be bent there. */
export function slice(s: Soup, axis: 0 | 1 | 2, at: number[]): Soup {
  let p = s.p;
  for (const v of at) {
    const out: number[] = [];
    for (let i = 0; i < p.length; i += 9) {
      const t: P3[] = [0, 3, 6].map((k) => [p[i + k], p[i + k + 1], p[i + k + 2]]);
      const d = t.map((q) => q[axis] - v);
      if (d.every((q) => q >= -1e-6) || d.every((q) => q <= 1e-6)) { for (let k = 0; k < 9; k++) out.push(p[i + k]); continue; }
      for (const side of [1, -1]) {
        const c: P3[] = [];
        for (let k = 0; k < 3; k++) {
          const a = t[k], b = t[(k + 1) % 3], da = d[k] * side, db = d[(k + 1) % 3] * side;
          if (da >= 0) c.push(a);
          if (da * db < 0) { const u = da / (da - db); c.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]); }
        }
        for (let k = 2; k < c.length; k++) out.push(...c[0], ...c[k - 1], ...c[k]);
      }
    }
    p = out;
  }
  s.p = p;
  return s;
}

/** How far the side sits inside HALF: it rolls in over the shoulder, tucks in at the sill and closes in towards nose and tail. */
export const tuck = (y: number, z: number) =>
  clamp((y - 1.05) / 0.15) ** 2 * 0.036 + clamp((0.8 - y) / 0.11) * 0.008 + clamp((-1.9 - z) / 0.25) ** 2 * 0.032 + clamp((z - 2.0) / 0.33) ** 2 * 0.035;
/** Bend a flat side panel (drawn with its top at BELT) into the shape of the body. */
export const shell = (s: Soup) => slice(slice(s, 1, [0.8, 1.06, 1.11, 1.155]), 2, [-2.05, -1.96, 0.72, 0.77, 0.82, 0.87, 2.1, 2.22])
  .map((x, y, z) => [x - tuck(y, z), y + (shoulder(z) - BELT) * clamp((y - 1.06) / 0.14), z]);

/** The face is bowed: its ends sweep back towards the wings. */
export const sweep = (x: number) => 0.3 * Math.max(0, Math.abs(x) - 0.46) ** 2;
export const bow = (s: Soup) => slice(s, 0, [-0.82, -0.7, -0.58, -0.46, 0.46, 0.58, 0.7, 0.82]).map((x, y, z) => [x, y, z + sweep(x)]);

/** Bend a flat top panel over the bonnet: it falls to the nose, and its front edge follows the bow of the face. */
export const bonnetShape = (s: Soup) => slice(slice(s, 0, [-0.7, -0.58, -0.46, 0.46, 0.58, 0.7]), 2, [-2.15, -2.09, -2.02, -1.8])
  .map((x, y, z) => { const v = z + sweep(x) * clamp((-1.8 - z) / 0.4); return [x, y + hoodDrop(v), v]; });

/** Squared wheel arch with cut shoulders around z = c, from front to back, open at the bottom. `o` grows it outwards. */
export function arch(c: number, o = 0, bottom = SILL): P2[] {
  const r = 0.05;
  const p = poly([[c - 0.545, bottom], [c - 0.525, 0.77, r * 2], [c - 0.32, 1.02, r * 1.6], [c + 0.32, 1.02, r * 1.6], [c + 0.525, 0.77, r * 2], [c + 0.545, bottom]], 4);
  return o ? offset(p, o).map(([z, y], i): P2 => [z, i === 0 || i === p.length - 1 ? bottom : y]) : p;
}
/** The soup without everything between two z planes. */
export function without(s: Soup, z0: number, z1: number): Soup {
  const p = slice(s, 2, [z0, z1]).p, out: number[] = [];
  for (let i = 0; i < p.length; i += 9) {
    const z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
    if (z < z0 || z > z1) for (let k = 0; k < 9; k++) out.push(p[i + k]);
  }
  return new Soup(out);
}

/** A plain block without a back, `d` deep from the plane z towards the front. For the many small bars nobody sees behind. */
export const tab = (w: number, h: number, d: number, bevel = 0) => onFront(panel(rect(-w / 2, -h / 2, w / 2, h / 2), { depth: d, bevel }));

export const colors = {
  dark: 0x1d1b22,
  trim: 0x2b2930,
  strip: 0x3a3740,
  steel: 0x55505c,
  silver: 0xb3aeb0,
  chrome: hex.chrome,
  amber: 0xf08a2c,
  red: 0xb8261f,
  lens: 0xf4efe2,
  cloth: 0x8d7a63,
};
