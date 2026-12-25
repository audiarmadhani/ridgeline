import { clamp01, fbm, lerp, noise, seeded, smooth } from '../../world/noise';

/**
 * The land of the rainforest, from south to north: a plateau with a gorge cut through it, the river, a flat with a swamp and a temple,
 * a cliff with the big waterfall in the west, and the round hill of the lookout behind it all. The way is drawn by hand, with heights.
 */

// ---- River -------------------------------------------------------------------------------------------------------
export const FORD = { x: -15, z: 48 };
export const riverZ = (x: number) => 44 + 12 * Math.sin(x / 140 + 0.6) + 8 * Math.sin(x / 61);
export const riverHalf = (x: number) => 20 + 5 * Math.sin(x / 74 + 2.4) - 6 * smooth(40, 12, Math.abs(x - FORD.x));
/** Metres from the water's edge: negative in the river, positive on land. `south` says which bank. */
export function river(x: number, z: number) {
  const s = z - riverZ(x);
  return { d: Math.abs(s) * 0.97 - riverHalf(x) + 2 * noise(x / 17, z / 17), south: s > 0 };
}

// ---- Lines through the land ----------------------------------------------------------------------------------------
/** x, z, height, and how many metres its banks take to reach the land beside it. */
export type Point = [x: number, z: number, y: number, bank: number];
const CELL = 32, REACH = 19, NONE = { d: 1e9, y: 0, bank: 0, along: -1 };

/** A smooth curve through the points that answers quickly how far away it is, how high it runs there and how far along that is, in points. */
function curve(points: Point[]) {
  const line: Point[] = [], buckets = new Map<number, number[]>(), key = (i: number, j: number) => i * 1000 + j;
  for (let i = 0; i < points.length - 1; i++) {
    const p = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let s = 0; s < 8; s++) {
      const t = s / 8, f = (k: 0 | 1 | 2 | 3) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3);
      line.push([f(0), f(1), f(2), f(3)]);
    }
  }
  line.push(points[points.length - 1]);
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    for (let u = Math.floor((Math.min(ax, bx) - REACH) / CELL); u <= Math.floor((Math.max(ax, bx) + REACH) / CELL); u++) for (let v = Math.floor((Math.min(az, bz) - REACH) / CELL); v <= Math.floor((Math.max(az, bz) + REACH) / CELL); v++) {
      const k = key(u, v), list = buckets.get(k); if (list) list.push(i); else buckets.set(k, [i]);
    }
  }
  // the same numbers laid out flat: the bake asks for the nearest stretch millions of times
  const n = line.length - 1, X = new Float64Array(n + 1), Z = new Float64Array(n + 1), DX = new Float64Array(n), DZ = new Float64Array(n), LEN = new Float64Array(n), MX = new Float64Array(n), MZ = new Float64Array(n), OUT = new Float64Array(n);
  line.forEach(([x, z], i) => { X[i] = x; Z[i] = z; });
  for (let i = 0; i < n; i++) { DX[i] = X[i + 1] - X[i]; DZ[i] = Z[i + 1] - Z[i]; LEN[i] = DX[i] * DX[i] + DZ[i] * DZ[i]; MX[i] = X[i] + DX[i] / 2; MZ[i] = Z[i] + DZ[i] / 2; OUT[i] = (Math.sqrt(LEN[i]) / 2 + 22.5) ** 2; }
  /** Where the curve is at `along`, with its direction. */
  const at = (along: number) => {
    const f = Math.min(line.length - 1.001, Math.max(0, along * 8)), i = Math.floor(f), t = f - i, a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), y: lerp(a[2], b[2], t), dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
  };
  const near = (x: number, z: number) => {
    const list = buckets.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return NONE;
    // The height is a mean of every stretch nearby that forgets the far ones quickly, so where two legs of a hairpin meet the land has no step.
    let best = 1e9, bank = 0, along = -1, sum = 0, ys = 0;
    for (let k = 0; k < list.length; k++) {
      const i = list[k], mx = x - MX[i], mz = z - MZ[i];
      if (mx * mx + mz * mz > OUT[i]) continue; // too far to count
      const dx = DX[i], dz = DZ[i]; let t = ((x - X[i]) * dx + (z - Z[i]) * dz) / LEN[i]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = X[i] + dx * t - x, ez = Z[i] + dz * t - z, d2 = ex * ex + ez * ez;
      if (d2 > 500) continue;
      const a = line[i], b = line[i + 1], v = (d2 + 0.6) * (d2 + 0.6), w = 1 / (v * v); sum += w; ys += w * lerp(a[2], b[2], t);
      if (d2 < best) { best = d2; bank = lerp(a[3], b[3], t); along = (i + t) / 8; }
    }
    return best > 499 ? NONE : { d: Math.sqrt(best), y: ys / sum, bank, along };
  };
  return { near, at };
}

export const WAY: Point[] = [
  [-110, 560, 44, 12], [-75, 440, 40, 12], [-20, 330, 36, 12], [-58, 245, 30, 12],
  // 4: the clearing, the root stairs, the rope bridge over the gorge
  [-36, 178, 26.5, 13], [-9, 166, 25.3, 12], [7, 155, 21.3, 11], [25, 146.9, 20.6, 10], [38.8, 143.65, 20.4, 9], [61.2, 138.35, 20.2, 9], [74, 135.3, 19.7, 10],
  // 11: down and back under the fallen giant to the foot of the gorge
  [92, 126, 17.2, 11], [102, 111, 13.4, 11], [94, 97, 9.4, 10], [78, 93, 5.8, 10], [62, 98, 3.0, 10], [47, 104, 1.5, 10],
  // 17: along the river below a red bank, and through it
  [28, 100, 1.9, 11], [14, 95, 1.8, 12], [-2, 87, 1.6, 11], [-13, 74, 0.9, 10], [-15, 48, -0.42, 9], [-14, 24, 1.0, 11],
  // 23: the log road, an island, the frog pool
  [-9, 12.5, 0.8, 9], [-3, 8, 0.6, 8], [21, -10, 0.6, 8], [28, -15.3, 0.8, 8], [36, -28, 0.7, 10], [33, -42, 1.0, 10], [20, -52, 1.6, 11],
  // 30: the temple
  [2, -55, 2.0, 11], [-13, -57, 5.8, 11], [-32, -60, 6.2, 12], [-50, -56, 5.6, 12], [-66, -42, 3.6, 11],
  // 35: the stream, the red throat, and up onto the ledge behind the falls
  [-78, -24, 1.7, 10], [-88, -10, 0.9, 9], [-104, -1, 1.3, 11], [-120, -1, 1.5, 10], [-136, -10, 3.6, 9], [-135, -24, 6.6, 8], [-122, -37, 9.6, 8], [-111, -55, 12.2, 8], [-107, -78, 14.4, 8], [-107, -98, 16.4, 9],
  // 45: over the shoulder and the ravine
  [-98, -118, 18.6, 10], [-84, -135, 21.4, 10], [-72, -143.6, 23.2, 9], [-61.9, -145.5, 23.5, 9], [-46.1, -148.5, 23.5, 9], [-36, -150.4, 23.8, 10],
  // 51: one bend and one hairpin up the lookout's hill
  [-12, -149, 27.6, 11], [10, -152, 33, 11], [27, -160, 37.6, 11], [32, -172, 40.8, 11], [24, -182, 43.8, 11], [13, -192, 47.6, 11], [14, -205, 51.8, 11], [26, -213, 56.4, 12], [42, -212, 58.3, 14],
];
const way = curve(WAY);
export const onWay = way.near, wayAt = way.at;
/** The first point of the way that is driven. */
export const FIRST = 4;

/** Level little paths to the crates: up the bed of the gorge, over a bar in the swamp, and to the court behind the temple. */
export const DETOURS: Point[][] = [
  [[47, 104, 1.5, 6], [49, 121, 2.4, 6], [50, 141, 3.6, 5], [51.5, 160, 4.7, 5]],
  [[34, -20, 0.8, 8], [48, -25, -0.25, 8], [64, -22, 0.6, 9]],
  [[-32, -62, 6.2, 9], [-37, -75, 6.6, 9], [-34, -88, 7.0, 10]],
];
const detours = DETOURS.map(curve);
export const FINDS = DETOURS.map((d) => d[d.length - 1]).map(([x, z]) => ({ x, z }));
/** Metres to the nearest detour. */
export const onDetour = (x: number, z: number) => Math.min(...detours.map((d) => d.near(x, z).d));

// ---- Bridges: nothing is filled in under these -----------------------------------------------------------------------
/** Middle, unit direction of travel, length. */
export const BRIDGES = {
  gorge: { x: 50, z: 141, ux: 0.973, uz: -0.230, length: 23 },
  logs: { x: 9, z: -1, ux: 0.8, uz: -0.6, length: 30 },
  beams: { x: -54, z: -147, ux: 0.982, uz: -0.187, length: 14 },
};
const SPANS = Object.values(BRIDGES);
/** 0 under a bridge, 1 elsewhere. */
export function filled(x: number, z: number) {
  for (const b of SPANS) {
    const dx = x - b.x, dz = z - b.z, s = Math.abs(dx * b.ux + dz * b.uz);
    if (s < b.length / 2 && Math.abs(dx * b.uz - dz * b.ux) < 20) return smooth(b.length / 2 - 1.8, b.length / 2 - 0.3, s);
  }
  return 1;
}

// ---- Gorge and ravine --------------------------------------------------------------------------------------------------
/** A cut through the land: points with the height of its floor. */
type Cut = [x: number, z: number, y: number][];
/** From under the fall out to the river. */
export const GORGE: Cut = [[50, 167, 4.8], [50, 141, 3.6], [49, 118, 2.2], [47, 102, 1.15], [44, 82, -0.7]];
/** The stream that ends in the gorge, on top of the plateau. */
export const HEADWATER: [number, number][] = [[86, 262], [70, 228], [56, 200], [50, 178]];
/** The stream that falls down the lookout's hill, runs under the beams and past the temple to the river. */
export const RAVINE: Cut = [[-20, -180, 36], [-50, -166, 15], [-57, -130, 9.5], [-66, -96, 5], [-72, -62, 2.2], [-84, -34, 0.8], [-88, -10, 0.35], [-90, 14, -0.7]];
function along(cut: Cut | [number, number][], x: number, z: number) {
  let best = 1e9, t0 = 0;
  for (let i = 0; i < cut.length - 1; i++) {
    const [ax, az] = cut[i], [bx, bz] = cut[i + 1], dx = bx - ax, dz = bz - az, t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
    if (d < best) { best = d; t0 = i + t; }
  }
  return { d: Math.sqrt(best), along: t0 };
}
const FAR = { d: 1e9, along: 0 };
const floor = (cut: Cut, t: number) => { const i = Math.min(cut.length - 2, Math.floor(t)); return lerp(cut[i][2], cut[i + 1][2], t - i); };
export const gorge = (x: number, z: number) => (x > 5 && x < 95 && z > 70 && z < 195 ? along(GORGE, x, z) : FAR);
export const ravine = (x: number, z: number) => (x > -125 && x < 15 && z > -215 && z < 45 ? along(RAVINE, x, z) : FAR);
const headwater = (x: number, z: number) => (x > 35 && x < 100 && z > 170 && z < 275 ? along(HEADWATER, x, z).d : 1e9);

// ---- Places ----------------------------------------------------------------------------------------------------------------
export const TEMPLE = { x: -32, z: -62, y: 6.2, r: 18 };
export const LOAF = { x: 50, z: -215, base: 126, top: 19, summit: 58.3 };
/** The pool of the big fall, below the ledge. */
export const PLUNGE = { x: -106, z: -28, r: 9 };
const SWAMP = { x: 22, z: -13, rx: 47, rz: 27 };
/** 0 in the middle of the swamp, 1 at its rim. */
export const swamp = (x: number, z: number) => Math.hypot((x - SWAMP.x) / SWAMP.rx, (z - SWAMP.z) / SWAMP.rz) + 0.12 * noise(x / 13, z / 13);

/** x, z, radius, height. The first one carries the big waterfall. */
export const FALL_HILL: [number, number, number, number] = [-170, -78, 76, 106];
/** Where the big fall comes down: the direction out of the middle of its hill. */
export const FALL_OUT = [Math.cos((38 * Math.PI) / 180), Math.sin((38 * Math.PI) / 180)] as const;
const HILLS: [number, number, number, number][] = [
  FALL_HILL, [-300, -190, 108, 168], [-140, -350, 98, 150], [-5, -500, 120, 178], [222, -350, 104, 172], [226, -96, 74, 92], [390, -210, 120, 160],
  [330, 190, 110, 122], [-250, 190, 92, 96], [-420, 60, 100, 140], [180, 330, 100, 92], [-200, 400, 120, 110],
];
const STEP = 340, SIDE = 27; // hills beyond the map: one per cell, jittered, out to about 4.5 km
const far = new Float32Array(SIDE * SIDE * 4);
{
  const rnd = seeded(77);
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const x = (i - SIDE / 2 + 0.2 + rnd() * 0.6) * STEP, z = (j - SIDE / 2 + 0.2 + rnd() * 0.6) * STEP, r = Math.hypot(x, z), big = rnd();
    const open = r < 640 || (Math.abs(z - riverZ(x)) < 170 && Math.abs(x) < 1500);
    far.set([x, z, lerp(105, 185, big), open ? 0 : lerp(110, 250, big * 0.6 + rnd() * 0.4) * lerp(1, 1.25, smooth(700, 2200, r))], (j * SIDE + i) * 4);
  }
}
/** A round top, a wall of about 65 degrees and a foot that runs out softly. */
const dome = (u: number) => (1 / (1 + Math.pow(u / 0.66, 5.2))) * smooth(1.7, 1.2, u);
/** The same with a nearly upright wall and hardly any foot, for the hill with the waterfall. */
const cliff = (u: number) => 1 / (1 + Math.pow(u / 0.78, 20));
function hills(x: number, z: number) {
  let h = 0;
  const add = (hx: number, hz: number, R: number, H: number, shape = dome) => {
    const dx = x - hx, dz = z - hz, d2 = dx * dx + dz * dz;
    if (!H || d2 > R * R * 2.9) return;
    const u = Math.sqrt(d2) / R;
    h += H * shape(u * (1 + (shape === dome ? 0.16 : 0.03) * noise(x / 75 + hx, z / 75)));
  };
  if (Math.abs(x) < 640 && Math.abs(z) < 640) for (const k of HILLS) add(k[0], k[1], k[2], k[3], k === FALL_HILL ? cliff : dome);
  if (Math.abs(x) > 380 || Math.abs(z) > 380) {
    const ci = Math.floor(x / STEP + SIDE / 2), cj = Math.floor(z / STEP + SIDE / 2);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) if (i >= 0 && j >= 0 && i < SIDE && j < SIDE) { const k = (j * SIDE + i) * 4; add(far[k], far[k + 1], far[k + 2], far[k + 3]); }
  }
  return h;
}

/** Digs and fills toward a line at height y. Level for 6 m, then out into the land; a deep cut gets wider banks, unless `tight`. */
const settle = (h: number, y: number, d: number, bank: number, tight = false) => lerp(h, y, smooth(tight ? bank : Math.max(bank, Math.min(18.5, 8 + 2.2 * (h - y))), 3, d));

export function land(x: number, z: number) {
  const { d, south } = river(x, z), r = Math.hypot(x, z);
  // a plateau south of the river, a flat north of it
  let h = south ? 1.4 + 24 * smooth(6, 45, d) + 12 * smooth(110, 330, d) : 1.4 + 0.9 * smooth(10, 70, d) + 12 * smooth(120, 330, d);
  h += (3.6 * fbm(x / 70 + 3, z / 70, 3) + 0.8 * fbm(x / 17, z / 17, 2)) * smooth(6, 60, d) * (south ? 1 : smooth(60, 190, d) * 0.9 + 0.1);
  h += 34 * smooth(270, 520, Math.abs(x)) * smooth(25, 130, d) + 30 * smooth(480, 1400, r) * smooth(60, 260, d);
  const inner = r < 330;
  if (inner && south) h += 7 * smooth(36, 5, Math.hypot(x - 100, z - 104)); // a spur for the way to swing around
  h += hills(x, z) * smooth(-4, 15, d);
  if (inner) {
    // the shoulder between the cliff and the lookout's hill
    const sx = (x + 66) / 56, sz = (z + 132) / 50, sh = sx * sx + sz * sz;
    if (sh < 1.6) h += 20 * smooth(1.3, 0.15, sh);
    const lr = Math.hypot(x - LOAF.x, z - LOAF.z);
    if (lr < 134) {
      const k = clamp01((LOAF.base + 6 * noise(x / 40, z / 40) - lr) / (LOAF.base - LOAF.top)), round = 1 - Math.pow(1 - k, 1.28);
      h = lerp(h, LOAF.summit, round) + 2.6 * Math.sin(Math.PI * k) * fbm(x / 26 + 5, z / 26, 2);
    }
    const s = swamp(x, z);
    if (s < 1.05) h = lerp(h, -0.72 + 0.35 * noise(x / 6, z / 6) + 1.5 * Math.max(0, noise(x / 10 + 7, z / 10) - 0.1), smooth(1.05, 0.78, s));
    const t = Math.hypot(x - TEMPLE.x, z - TEMPLE.z);
    if (t < TEMPLE.r + 14) h = lerp(h, TEMPLE.y, smooth(TEMPLE.r + 14, TEMPLE.r, t));
  }

  // water: deep pools, and one broad bar of gravel to cross on. Far away the valley floor simply closes.
  if (d < 14) {
    const bar = smooth(30, 9, Math.abs(x - FORD.x - 0.12 * (z - FORD.z))), wet = smooth(1300, 900, Math.abs(x));
    const bed = lerp(-3.4 * smooth(0, -17, d), -0.42 * smooth(1, -4, d), bar) - 0.12 * noise(x / 5, z / 5);
    h = lerp(h, lerp(bed, 1.2 * smooth(0, 14, d), smooth(-0.5, 0.5, d)), smooth(14, 4, d) * wet);
  }
  if (!inner) return onWayFar(h, x, z);

  const g = gorge(x, z);
  if (g.d < 32) {
    const wide = 4.6 + 2.4 * smooth(0.9, 0.1, g.along) + 0.5 * noise(x / 7, z / 7) + 2 * smooth(1.8, 3, g.along);
    h = Math.min(h, lerp(floor(GORGE, g.along), h, smooth(wide, wide + lerp(6.4, 20, smooth(1.7, 3, g.along)), g.d)));
  }
  const hw = headwater(x, z);
  if (hw < 5) h -= 0.9 * smooth(4.5, 1.5, hw) * smooth(5, 9, g.d);
  const v = ravine(x, z);
  if (v.d < 24) {
    const wide = 1.9 + 0.6 * noise(x / 9, z / 9) + smooth(3, 5, v.along);
    h = Math.min(h, lerp(floor(RAVINE, v.along), h, smooth(wide, wide + lerp(4.4, 14, smooth(2, 3.4, v.along)), v.d)));
  }
  const p = Math.hypot(x - PLUNGE.x, z - PLUNGE.z);
  if (p < 17) h = Math.min(h, lerp(-1.2, Math.max(h, 0.4), smooth(PLUNGE.r - 2, PLUNGE.r + 6, p + 1.5 * noise(x / 6, z / 6))));

  for (const path of detours) { const q = path.near(x, z); if (q.d < 14) h = settle(h, q.y + 0.05 * noise(x / 3, z / 3), q.d, q.bank, true); }
  const w = onWay(x, z);
  if (w.d < 18.5) { // cut into the land and raised above it
    const y = w.y + 0.07 * noise(x / 3.1, z / 3.1), to = settle(h, y, w.d, w.bank);
    h = h > y ? to : lerp(h, to, filled(x, z));
  }
  return h;
}
/** The road that led here, behind the start. */
function onWayFar(h: number, x: number, z: number) {
  const w = onWay(x, z);
  return w.d < 18.5 ? settle(h, w.y, w.d, w.bank) : h;
}
