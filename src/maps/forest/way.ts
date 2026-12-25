import { clamp01, lerp } from '../../world/noise';

/**
 * The whole way from the start to the lookout, as points in space, and how each stretch sits in the land:
 *   land  lies on the ground as it is (the engine's trail runs here),
 *   bench is levelled into the slope at these heights, dug in or heaped up,
 *   cut   is the floor of a ravine with steep walls,
 *   span  hangs in the air: a bridge.
 * Everything else (obstacles, route, trees, boulders) is placed by metres walked along it.
 */
export type How = 'land' | 'bench' | 'cut' | 'span';
export const KNOLL = { x: 40, z: -195, top: 64, flat: 20 };

/** x, height, z, half width of the floor. The kind holds from this point to the next. */
type Stop = [number, number, number, How?, number?];
const STOPS: Stop[] = [
  [0, 17, 170, 'land'], [3, 13, 134], [-3, 9.5, 104],
  [-7.5, 9.9, 93, 'bench'], [-10.5, 9.5, 89.5], [-16.5, 8.7, 82.5], [-19.5, 8.2, 79], [-32, 4.3, 69.5], [-39.9, 1.1, 60.6],
  [-42, 1.0, 55, 'span'], [-50, 1.0, 33, 'bench'],                                        // the beaver pond
  [-55, 1.7, 23], [-62, 4.6, 6], [-62, 5.0, -10], [-54, 5.0, -26], [-41, 5.4, -36],       // the logging camp
  [-28, 5.0, -41, 'cut', 3.7], [-15, 1.6, -43, 'cut', 4.0], [-3, 0.6, -47, 'cut', 4.4], [4, 0.6, -56, 'cut', 4.2], [3, -0.12, -68, 'cut', 3.9], [7, -0.22, -82, 'cut', 4.2], [7, 0.35, -94, 'cut', 4.2],
  [10.5, 1.5, -103, 'cut', 4.0], [17, 3.9, -110, 'cut', 3.9], [26.5, 8.0, -116.5, 'bench'], [37, 10.6, -114.5],                // out by the stairs
  [45, 11.6, -100], [43, 11.6, -85], [32, 11.0, -73], [20, 11.0, -68.5], [14.5, 11.0, -67.2], // back along the rim
  [12.5, 11.0, -66.8, 'span'], [-7.5, 11.0, -63, 'bench'],
  [-12, 11.0, -62.2], [-24, 11.2, -62], [-38, 10.4, -68], [-52, 9.4, -76],                // the marbles
  [-64, 7.0, -86], [-77, 5.6, -98], [-92, 6.4, -110],                                      // down into the hollow
  [-106, 10.8, -124], [-111, 14.4, -140], [-103, 17.0, -154], [-87, 17.7, -159], [-70, 16.5, -154], // the hairpin above it
  [-52, 17.6, -152], [-36, 22.4, -160], [-26.9, 25.6, -170], [-26, 26.0, -174.1], [-24, 26.2, -183.9], [-23.2, 26.7, -188], [-20, 31.6, -200, undefined, 4.8], [-12, 33.2, -216, undefined, 5.2],
  [4, 37.4, -229, undefined, 4.4], [24, 42.8, -237], [42, 46.0, -236], [56, 53.0, -227], [65, 59.0, -214], [63, 62.8, -202], [52, 64, -194], [KNOLL.x, 64, KNOLL.z + 8],
];
/** The creek leaves the ravine southward and runs into the stream. Not part of the way, but a truck can follow it to the gravel. */
const CREEK: Stop[] = [
  [-3, 0.6, -47, 'cut', 3.6], [-1, -0.1, -38, 'cut', 3.6], [5, -0.35, -26, 'cut', 4.2], [10, -0.38, -12, 'cut', 7.0], [4, -0.42, 4, 'cut', 4.4], [2, -0.46, 18, 'cut', 6.0], [6, -0.5, 32, 'cut', 7.0],
];
/** The old logging road behind the start, for looks. */
const BEHIND: [number, number][] = [[36, 470], [-14, 372], [22, 282], [6, 216]];

export interface Bit { ax: number; ay: number; az: number; dx: number; dy: number; dz: number; len2: number; s: number; l: number; how: How; wa: number; wb: number }

/** A smooth line through the points, about 2.5 m a step. Tangents are scaled to each stretch, so uneven spacing does not make loops. */
function bits(p: Stop[]) {
  const out: Bit[] = []; let s = 0, how: How = 'land';
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    how = b[3] ?? how;
    const reach = (u: Stop, v: Stop) => Math.hypot(u[0] - v[0], u[2] - v[2]) || 1, l = reach(b, c), n = Math.max(2, Math.round(l / 2.5));
    const f = (k: 0 | 1 | 2, t: number) => {
      // bridges are straight
      if (how === 'span') return lerp(b[k], c[k], t);
      const m1 = ((c[k] - a[k]) / reach(a, c)) * l, m2 = ((d[k] - b[k]) / reach(b, d)) * l, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m2;
    };
    for (let q = 0; q < n; q++) {
      const t = q / n, u = (q + 1) / n, ax = f(0, t), ay = f(1, t), az = f(2, t), dx = f(0, u) - ax, dy = f(1, u) - ay, dz = f(2, u) - az, l = Math.hypot(dx, dz);
      out.push({ ax, ay, az, dx, dy, dz, len2: l * l, s, l, how, wa: lerp(b[4] ?? 3.9, c[4] ?? 3.9, t), wb: lerp(b[4] ?? 3.9, c[4] ?? 3.9, u) });
      s += l;
    }
  }
  return out;
}
const way = bits(STOPS), creek = bits(CREEK);
export const LENGTH = way[way.length - 1].s + way[way.length - 1].l;

/** Metres along the way of a control point near (x, z). */
export function stationOf(x: number, z: number) {
  let best = 1e9, s = 0;
  for (const b of way) { const t = clamp01(((x - b.ax) * b.dx + (z - b.az) * b.dz) / b.len2), d = (b.ax + b.dx * t - x) ** 2 + (b.az + b.dz * t - z) ** 2; if (d < best) { best = d; s = b.s + b.l * t; } }
  return s;
}

/** The point `s` metres along the way, `side` metres to the right of it, the direction of travel, and that as a heading. */
export function wayPoint(s: number, side = 0) {
  let i = 0; while (i < way.length - 1 && way[i + 1].s <= s) i++;
  const b = way[i], t = clamp01((s - b.s) / b.l), dx = b.dx / b.l, dz = b.dz / b.l;
  return { x: b.ax + b.dx * t - dz * side, y: b.ay + b.dy * t, z: b.az + b.dz * t + dx * side, dx, dz, turn: Math.atan2(-dx, -dz), how: b.how };
}

/** The engine's trail: from behind the start down to the pond. */
export const TRACK: [number, number][] = [...BEHIND, ...STOPS.slice(0, 8).map(([x, , z]): [number, number] => [x, z])];

// Only the bits near a point are looked at: they are filed by 16 m square.
const CELL = 16;
function file(list: Bit[], reach: number) {
  const grid = new Map<number, Bit[]>(), key = (i: number, j: number) => (i + 512) * 1024 + j + 512;
  for (const b of list) {
    const x0 = Math.min(b.ax, b.ax + b.dx) - reach, x1 = Math.max(b.ax, b.ax + b.dx) + reach, z0 = Math.min(b.az, b.az + b.dz) - reach, z1 = Math.max(b.az, b.az + b.dz) + reach;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)!).push(b); }
  }
  return (x: number, z: number) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
}
export const REACH = 21;
const benches = file(way.filter((b) => b.how === 'bench'), REACH), cuts = file([...way, ...creek].filter((b) => b.how === 'cut'), REACH);

/** Distance to the nearest stretch, and the height and width there, blended between neighbours so nothing jumps where two stretches meet. */
const hit = { d: 1e3, y: 0, w: 0 };
function nearest(list: Bit[] | undefined, x: number, z: number) {
  hit.d = 1e3;
  if (!list) return hit;
  let best = REACH * REACH, sum = 0, y = 0, w = 0;
  for (const b of list) {
    const t = clamp01(((x - b.ax) * b.dx + (z - b.az) * b.dz) / b.len2), d = (b.ax + b.dx * t - x) ** 2 + (b.az + b.dz * t - z) ** 2;
    if (d > REACH * REACH) continue;
    if (d < best) best = d;
    const k = 1 / (d + 0.3), q = k * k * k * k;
    sum += q; y += q * (b.ay + b.dy * t); w += q * (b.wa + (b.wb - b.wa) * t);
  }
  if (sum) { hit.d = Math.sqrt(best); hit.y = y / sum; hit.w = w / sum; }
  return hit;
}
export const toBench = (x: number, z: number) => nearest(benches(x, z), x, z);
export const toCut = (x: number, z: number) => nearest(cuts(x, z), x, z);

/** Short detours to the crates, kept free of trees and boulders. */
export const SIDES: [number, number][][] = [
  [[-53, 27], [-64, 27], [-73, 33], [-76, 40]], // along the shore to the beaver lodge
  [[-3, -47], [-1, -38], [5, -26], [12, -13]], // down the creek
  [[-77, -98], [-88, -90], [-101, -84], [-112, -80]], // under the root arch
];
const lines = [
  ...way.map((b) => [b.ax, b.az, b.ax + b.dx, b.az + b.dz, 0]),
  ...TRACK.slice(0, 5).flatMap(([x, z], i, l) => (i > 0 ? [[l[i - 1][0], l[i - 1][1], x, z, 0]] : [])),
  ...SIDES.flatMap((l) => l.slice(1).map(([x, z], i) => [l[i][0], l[i][1], x, z, 1.2])),
];
const squares = new Map<number, number[][]>();
/** Lines within 45 m of a 16 m square, in the same order. */
function linesBy(x: number, z: number) {
  const i = Math.floor(x / 16), j = Math.floor(z / 16), key = (i + 4096) * 8192 + j + 4096; let l = squares.get(key);
  if (!l) squares.set(key, (l = lines.filter(([ax, az, bx, bz]) => Math.min(ax, bx) - 45 <= (i + 1) * 16 && Math.max(ax, bx) + 45 >= i * 16 && Math.min(az, bz) - 45 <= (j + 1) * 16 && Math.max(az, bz) + 45 >= j * 16)));
  return l;
}
/** Metres to the way or a detour, 45 at most. For keeping things off it. */
export function toWay(x: number, z: number) {
  let best = 45;
  for (const [ax, az, bx, bz, less] of linesBy(x, z)) {
    if (Math.min(ax, bx) - x > best || x - Math.max(ax, bx) > best || Math.min(az, bz) - z > best || z - Math.max(az, bz) > best) continue;
    const dx = bx - ax, dz = bz - az, t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z) + less);
  }
  return best;
}
