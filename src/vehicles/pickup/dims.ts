import { hex } from '../../look/palette';
import { onFront, onRear, poly, Soup, type P2, type P3 } from '../../truck/geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const F = -1.61, R = 1.61; // axles
export const TRACK = 0.79, RADIUS = 0.43, WIDTH = 0.27;
export const HALF = 0.94;
export const SILL = 0.72;
/** The channel pressed into the flank from headlight to tail lamp, and the lower edge of the cream band under it. */
export const CH0 = 1.205, CH1 = 1.27, BAND = 0.925;
export const BELT = 1.385, EAVE = 1.905;
export const NOSE = -2.42, TAIL = 2.72;
export const DOOR0 = -0.9, DOOR1 = 0.105, CAB = 0.35, BED = 0.4; // shut lines, back of the cab, front of the bed
export const FLOOR = 0.915; // top of the load bed

const COWL = -0.86, RAKE = 0.68, BACK_LEAN = 0.13, TUMBLE = 0.17;
const BOW = 0.075, BACK_BOW = 0.06, WIDE = 0.86;

export const c = {
  dark: 0x1d1b22, trim: hex.trim, steel: 0x55505c, chrome: 0xdcd6dd, amber: 0xf08a2c, lens: 0xf4efe2, red: 0xb8261f, tan: 0xa8764e,
};

/** Cut every triangle at the given positions along an axis, so a flat panel can be curved afterwards. */
export function split(s: Soup, axis: 0 | 1 | 2, cuts: number[]): Soup {
  let tris = s.p;
  for (const at of cuts) {
    const out: number[] = [];
    for (let i = 0; i < tris.length; i += 9) {
      const v = [0, 3, 6].map((k) => tris.slice(i + k, i + k + 3) as P3), d = v.map((q) => q[axis] - at);
      if (Math.min(...d) > -1e-5 || Math.max(...d) < 1e-5) { for (const q of v) out.push(...q); continue; }
      for (const sign of [1, -1]) {
        const ring: P3[] = [];
        for (let k = 0; k < 3; k++) {
          const a = v[k], b = v[(k + 1) % 3], da = d[k] * sign, db = d[(k + 1) % 3] * sign;
          if (da >= 0) ring.push(a);
          if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
            const t = da / (da - db), q = a.map((n, j) => n + (b[j] - n) * t) as P3;
            q[axis] = at; ring.push(q);
          }
        }
        for (let k = 2; k < ring.length; k++) out.push(...ring[0], ...ring[k - 1], ...ring[k]);
      }
    }
    tris = out;
  }
  s.p = tris;
  return s;
}

/** The triangles above and below a height. */
export function parted(s: Soup, y: number): { above: Soup; below: Soup } {
  const { p } = split(s, 1, [y]), above = new Soup(), below = new Soup();
  for (let i = 0; i < p.length; i += 9) (p[i + 1] + p[i + 4] + p[i + 7] > 3 * y ? above : below).p.push(...p.slice(i, i + 9));
  return { above, below };
}

/** The part of a polygon between two heights. */
export function between(p: P2[], y0: number, y1: number): P2[] {
  const half = (q: P2[], at: number, sign: number) => q.flatMap((a, i): P2[] => {
    const b = q[(i + 1) % q.length], da = (a[1] - at) * sign, db = (b[1] - at) * sign, out: P2[] = da >= 0 ? [a] : [];
    if (da * db < 0) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), at]);
    return out;
  });
  return half(half(p, y0, 1), y1, -1);
}

/** How far the flank sits inside HALF at a height: tucked under towards the sill, leaning in above the channel. */
export const tuck = (y: number) => (y < 1.1 ? 0.05 * ((1.1 - y) / 0.38) ** 2 : y > CH1 ? (y - CH1) * 0.17 : 0);
/** The front wings draw in a little towards the nose. */
export const pinch = (z: number) => 0.028 * Math.min(1, Math.max(0, (DOOR0 - z) / 1.5)) ** 2;
export const flank = (s: Soup) => split(split(s, 1, [0.83, BAND, 1.02]), 2, [-2.05, -1.55])
  .map((x, y, z) => [x - tuck(y) - pinch(z), y, z]);

/** Bonnet and wing tops fall away towards the nose. */
export const hoodDrop = (z: number) => Math.min(0, (z - DOOR0) * 0.028);

/** Half width of the glasshouse; it leans in towards the roof. */
export const cabHalf = (y: number) => HALF - 0.02 - (y - BELT) * TUMBLE;
export const lean = (s: Soup) => s.map((x, y, z) => [x - 0.02 - (y - BELT) * TUMBLE, y, z]);
/** The glass at its outer edge; the middle bows forward (or, at the back, rearward). */
export const screenZ = (y: number) => COWL + (y - BELT) * RAKE;
export const rearZ = (y: number) => CAB - (y - BELT) * BACK_LEAN;
const round = (x: number) => 1 - Math.min(1, (x / WIDE) ** 2);
const facets = [-0.66, -0.4, -0.14, 0.14, 0.4, 0.66];
export const bowed = (s: Soup) => split(s, 0, facets).map((x, y, z) => [x, y, z - BOW * round(x)]);
const across = (s: Soup) => split(s, 0, facets).map((x, y, z) => [x, y, z - BACK_BOW * (1 - round(x))]);
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return bowed(onFront(s).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l]; }));
};
export const onBack = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, BACK_LEAN);
  return across(onRear(s).map((x, y, z) => { const d = z + d0; return [x, y + (d * BACK_LEAN) / l, rearZ(y) + d / l]; }));
};
/** Corner of the cab: where the flank ends and the bowed back begins. */
export const cornerZ = (y: number) => rearZ(y) - BACK_BOW - 0.045;
/** Roof parts follow the bow of both windows. The crown grows with height, so the foot of the roof stays on the drip rail. */
export const crowned = (s: Soup, z0: number, z1: number, crown = 0.028) => split(s, 0, facets).map((x, y, z) => {
  const t = Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
  return [x, y + crown * round(x) * Math.min(1, Math.max(0, (y - EAVE - 0.008) / 0.09)), z - BOW * round(x) * (1 - t) - BACK_BOW * (1 - round(x)) * t];
});

/** Half length of a wheel opening at a height. `o` grows it outwards. */
const legs = (y: number, o: number) => 0.425 + 1.037 * o + 0.275 * (1.125 - y);
/** Rounded wheel arch around z = at, open at the bottom; its front and back legs may end at different heights. */
export function arch(at: number, o = 0, front = SILL, back = front): P2[] {
  const top = 1.125 + o, h = legs(top, o), r = 0.19 + o;
  return poly([[at - legs(front, o), front], [at - h, top, r], [at + h, top, r], [at + legs(back, o), back]], 5);
}
export const legAt = legs;
