import { clamp01, fbm, lerp, noise, ridged, smooth } from '../../world/noise';

/** The hill the lookout stands on: granite in steps, with one ledge up its lake side that doubles back over itself. */
export const CRAG = { x: 178, z: -352, base: 100, top: 19, summit: 64 };
export const SUN: [number, number, number] = [-0.9, 0.34, 0.16];
const SUN_AZ = Math.atan2(SUN[2], SUN[0]);

/** 0 at the lake centre, 1 on the shoreline, more outside. */
export function lakeRadius(x: number, z: number) {
  const dx = (x + 55) / 150, dz = (z + 285) / 128, a = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) * (1 + 0.13 * Math.sin(a * 3 + 1.2) + 0.08 * Math.sin(a * 5 - 0.6) + 0.05 * noise(x / 26, z / 26));
}
/** How much of a granite shore this is, 0..1: the south-east bay, where the way runs along the water. */
export function granite(x: number, z: number) {
  const a = Math.atan2((z + 285) / 128, (x + 55) / 150);
  return smooth(1.36, 1.22, a) * smooth(0.12, 0.3, a);
}

type Line = [number, number][];
/** Distance to a line of points, and how far along it, counted in points. */
function toLine(line: Line, x: number, z: number) {
  let d = 1e9, along = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az;
    const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), e = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (e < d) { d = e; along = i + t; }
  }
  return { d, along };
}

/** An arm of the lake that runs into the high ground between walls of granite, up to a waterfall. */
export const GORGE: Line = [[40, -212], [62, -210], [80, -208], [92, -206], [104, -202.6], [118, -198], [132, -191], [148, -185]];
/** Where the creek goes over the edge, and the pool it falls into. */
export const FALL = { x: 163, z: -183.5, y: 13.6, poolX: 157, poolZ: -184 };
/** The creek on the high ground, from the hills to the edge. */
export const CREEK: Line = [[330, -118], [285, -132], [246, -152], [212, -172], [186, -182], [163, -183.5]];
/** An old trapper's cabin on the high ground, on level grass above the creek. */
export const CABIN = { x: 190, z: -216 };
/** A sandbar off the south shore. */
export const SPIT: Line = [[-52, -126], [-60, -142], [-63, -158], [-59, -172]];
/** Side tracks to the finds, kept open and faintly worn. */
const DETOURS: Line[] = [[[-47, -103], [-51, -115], ...SPIT], [[151, -240], [163, -229], [174, -217], [183, -209]]];
export const detourAt = (x: number, z: number) => (x > 135 && x < 195 && z < -195 && z > -252 ? toLine(DETOURS[1], x, z).d : x > -80 && x < -30 && z < -90 && z > -190 ? toLine(DETOURS[0], x, z).d : 1e9);
const FLOOR = -0.42, SHOAL = -0.14;
/** Distance to the middle of the gorge; past its last point the bowl of the waterfall begins. */
export const gorgeAt = (x: number, z: number) => (x < 30 || x > 185 || z < -230 || z > -160 ? 1e9 : toLine(GORGE, x, z).d);

/**
 * The way, leg by leg: x, z and height. Legs marked `cut` only dig (they run inside the gorge), the others shape the land both ways.
 * `half` is how wide the level part is to each side, `bank` how far it takes to blend into the land.
 */
interface Leg { points: [number, number, number][]; half: number; bank: number; cut?: boolean }
const crag = (deg: number, r: number, y: number): [number, number, number] => [CRAG.x + Math.cos((deg * Math.PI) / 180) * r, CRAG.z + Math.sin((deg * Math.PI) / 180) * r, y];
const LEGS: Leg[] = [
  // from the meadow down through the aspens, over the wet hollow, and across a granite hump to the water
  { half: 3, bank: 9, points: [[0, 0, 18.6], [9, -4, 18.1], [12.5, -16, 17], [8.5, -29, 15.6], [2.5, -41, 14], [-10, -56, 11.2], [-31, -66, 7.6], [-46, -80, 5], [-49, -94, 4.6], [-43, -108, 4.6], [-31, -118, 4.7], [-17, -122, 6.6], [-4, -121, 8], [9, -119, 6.6], [24, -123, 2.9]] },
  // the shelf at the water's edge
  { half: 3.6, bank: 5, points: [[24, -123, 2.9], [36, -132, 2.2], [47, -141, 2.9], [57, -150, 2], [65, -162, 3], [70, -176, 2.2], [69, -190, 1.9], [71, -201, 0.4]] },
  // up the stream bed, under the bridge, and out by a steep cleft
  { half: 3, bank: 3.5, cut: true, points: [[71, -201, 0.4], [79, -207, FLOOR], [92, -206, FLOOR], [104, -202.6, FLOOR], [112, -200.4, -0.16], [118, -198, SHOAL], [125, -194, -0.16], [130, -190, -0.3], [135, -182, 0.5], [136, -171, 2.6], [132, -159, 6.3], [125, -148, 9.2], [115, -140, 11.4], [104, -141, 13], [97.5, -151, 14], [97.5, -165, 14.5], [98.8, -181, 14.5], [101.4, -194, 14.5]] },
  // over the bridge, through the high bog, round and onto the crag above the lake
  { half: 3.4, bank: 7, points: [[106.6, -211.2, 14.5], [110, -222, 14.4], [121, -231, 14.2], [136, -235, 14.2], [150, -239, 14.3], [159, -248, 14.8], [156, -260, 15.8], [142, -266, 17.2], [125, -277, 19.2], [112, -295, 21.8], [106, -314, 25.4], crag(170, 74, 28.4), crag(180, 71.5, 29.6), crag(196, 70, 29.8), crag(208, 67, 32), crag(224, 62, 36.2), crag(234, 59.5, 38.8), [150, -402.5, 40.2], [159, -403, 41], [166, -398, 41.5], [168, -389.5, 42], [163, -382.5, 43.3], [154.5, -379, 47.5], crag(214, 38.5, 52), crag(195, 40, 53.8), crag(165, 38, 56.8), crag(140, 34, 59.6), crag(114, 28.5, 62), [177, -327.5, 63.4], [183.5, -335, 64], [183, -343, 64]] },
];

export interface Step { x: number; z: number; y: number; /** Metres since the start. */ s: number; leg: number; half: number; bank: number }
/** Every metre of the way. The bridge over the gorge is a gap in it. */
export const WAY: Step[] = [];
{
  let s = 0, last: Step | null = null;
  LEGS.forEach(({ points: p, half, bank }, leg) => {
    for (let i = 0; i < p.length - 1; i++) {
      // the curve runs on smoothly from one leg into the next, but not across the gap of the bridge
      const before = LEGS[leg - 1]?.points, after = LEGS[leg + 1]?.points, joins = (u: [number, number, number][] | undefined, v: [number, number, number][] | undefined) => !!u && !!v && u[u.length - 1][0] === v[0][0];
      const b = p[i], c = p[i + 1], a = i ? p[i - 1] : joins(before, p) ? before[before.length - 2] : b, d = i < p.length - 2 ? p[i + 2] : joins(p, after) ? after![1] : c, n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]));
      for (let k = 0; k < n + (i === p.length - 2 ? 1 : 0); k++) {
        const t = k / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
        const x = f(0), z = f(1);
        if (last) s += Math.hypot(x - last.x, z - last.z);
        WAY.push(last = { x, z, y: lerp(b[2], c[2], t), s, leg, half, bank });
      }
    }
  });
  // round off the kinks where one gradient turns into the next
  for (let pass = 0; pass < 10; pass++) for (let i = 1; i < WAY.length - 1; i++) if (WAY[i - 1].leg === WAY[i + 1].leg) WAY[i].y = (WAY[i - 1].y + 2 * WAY[i].y + WAY[i + 1].y) / 4;
}

const CELL = 16, near = new Map<number, Step[]>();
const key = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
for (const w of WAY) { const seen = new Set<number>(); for (const dx of [-13, 0, 13]) for (const dz of [-13, 0, 13]) seen.add(key(w.x + dx, w.z + dz)); for (const k of seen) { const l = near.get(k); if (l) l.push(w); else near.set(k, [w]); } }

/** Metres to the middle of the way (13 at most), and its height there. */
export function wayAt(x: number, z: number) {
  let d = 13, at: Step | null = null;
  for (const w of near.get(key(x, z)) ?? []) { const e = Math.hypot(w.x - x, w.z - z); if (e < d) { d = e; at = w; } }
  return { d, at };
}
/** The point `s` metres along the way, `side` metres to its right, with the heading of travel there. */
export function along(s: number, side = 0) {
  let i = 1; while (i < WAY.length - 1 && WAY[i].s < s) i++;
  const a = WAY[Math.max(0, i - 2)], b = WAY[Math.min(WAY.length - 1, i + 2)], w = WAY[i], l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
  return { x: w.x - dz * side, z: w.z + dx * side, y: w.y, heading: Math.atan2(-dx, -dz) };
}

/** Lays the way into the land. Close points count most, so it is level across and two legs near each other share the slope between them. */
function settle(h: number, x: number, z: number, cut: boolean) {
  const list = near.get(key(x, z));
  if (!list) return h;
  let sum = 0, y = 0, most = 0;
  for (const w of list) {
    if (!!LEGS[w.leg].cut !== cut) continue;
    const d2 = (w.x - x) ** 2 + (w.z - z) ** 2, reach = w.half + w.bank;
    if (d2 >= reach * reach) continue;
    const d = Math.sqrt(d2), k = smooth(reach, w.half, d), g = (k + 1e-5) / (d2 + 0.6) ** 2.5;
    sum += g; y += g * w.y; if (k > most) most = k;
  }
  if (!most) return h;
  const to = y / sum + 0.07 * noise(x / 3.4, z / 3.4);
  return cut && h < to ? h : lerp(h, to, most);
}

const DICE = Float32Array.from({ length: 4096 }, (_, i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); });
/** Rounded blocks fitted together, like worn granite: up to 1 on their backs, each at a height of its own, 0 in the joints. */
function blocks(x: number, z: number, size: number) {
  const u = x / size, v = z / size, i = Math.floor(u), j = Math.floor(v);
  let a = 9, b = 9, own = 0;
  for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
    const k = p * 73 + q * 1301, r = DICE[k & 4095], du = p + 0.15 + 0.7 * r - u, dv = q + 0.15 + 0.7 * DICE[(k * 7 + 911) & 4095] - v, d = Math.sqrt(du * du + dv * dv);
    if (d < a) { b = a; a = d; own = r; } else if (d < b) b = d;
  }
  return smooth(0, 0.5, b - a) * (0.35 + 0.65 * own);
}
/** 1 in the joints between the blocks of the shore, 0 on their backs. */
export const joints = (x: number, z: number) => smooth(0.17, 0.05, blocks(x, z, 11));
/** Turns a slope into broad treads and steep, rounded risers `step` metres high. */
const terrace = (y: number, step: number) => { const q = y / step, f = Math.floor(q); return (f + smooth(0.42, 0.92, q - f)) * step; };

function base(x: number, z: number) {
  const side = Math.abs(x - 50 * Math.sin(z / 240) - 10), r = Math.hypot(x, z + 80);
  // valley floor rises gently toward the south; walls are a soft lower shelf, then a steeper shoulder
  let h = 5 + 24 * smooth(-170, 260, z) + 14 * smooth(-420, -620, z);
  h += 20 * smooth(50, 190, side) + 95 * smooth(170, 560, side) * (0.75 + 0.45 * fbm(x / 210, z / 210, 3));
  h += 7 * fbm(x / 95 + 3, z / 95, 3) * smooth(6, 60, side + 20) + 0.9 * fbm(x / 21, z / 21, 2);
  h += 5.5 * smooth(120, 20, Math.hypot(x, z - 26)); // the start looks out over the valley from a knoll

  // mountains ring the valley and open toward the sun
  const far = smooth(520, 3300, r);
  if (far > 0) {
    let da = Math.abs(Math.atan2(z + 80, x) - SUN_AZ); if (da > Math.PI) da = 2 * Math.PI - da;
    const open = 1 - 0.62 * (1 - smooth(0.05, 0.62, da)), warp = 260 * fbm(x / 1500, z / 1500, 2);
    const m = ridged((x + warp) / 1750 + 4.2, (z - warp) / 1750 + 1.7, 9);
    h += far * open * (70 + 820 * Math.pow(m, 1.3));
    const p = Math.hypot(x - 1000, z + 4300) / 1500; // one hero peak
    if (p < 1) h += 760 * Math.pow(1 - p, 1.5) * (0.55 + 0.7 * m);
  }
  return h;
}

/** The high ground east of the lake that the gorge is cut into. 1 on it, 0 off it. */
export function upland(x: number, z: number) {
  if (x < 60 || x > 262 || z > -80 || z < -330) return 0;
  return smooth(76, 94, x + 5 * noise(x / 17, z / 17)) * smooth(-88, -122, z) * smooth(262, 208, x) * smooth(-330, -285, z);
}

/** Across the lake from the start stands a wall of granite with a second waterfall. */
export const WALL = { x: -34, z: -468, r: 86, top: 52 };
export const WALL_FALL: Line = [[-30, -478], [-30, -466], [-30, -452], [-30, -440], [-30, -428], [-30, -418]];

export function height(x: number, z: number) {
  let h = base(x, z);
  if (Math.abs(x) > 420 || z > 120 || z < -620) return h;

  const far = ((x + 55) / 150) ** 2 + ((z + 285) / 128) ** 2 > 6.5, l = far ? 9 : lakeRadius(x, z), rocky = l < 1.8 ? granite(x, z) : 0;
  const up = upland(x, z);
  if (up > 0) h = lerp(h, 14.6 + 2.6 * fbm(x / 36, z / 36, 2), up);
  const pad = Math.hypot(x - CABIN.x, z - CABIN.z);
  if (pad < 24) h = lerp(15, h, smooth(10, 24, pad));
  // behind the granite shelf the land stands higher, so there is a wall to drive along
  if (rocky > 0) h += rocky * (1 - up) * 5 * smooth(1.8, 1.4, l);

  const wd = Math.hypot(x - WALL.x, (z - WALL.z) * 1.15);
  if (wd < WALL.r + 14) {
    const u = clamp01((WALL.r + 11 * noise(x / 30, z / 30) - wd) / 34), y = h + (WALL.top - h) * Math.pow(u, 0.8);
    h = lerp(y, terrace(y + 4 * noise(x / 22, z / 22), 17), 0.85 * smooth(0, 0.15, u)) + 2.6 * blocks(x, z, 17) * smooth(0, 0.1, u);
  }

  if (l < 1.7) {
    // a soft beach on most of the lake; in the granite bay a shelf, then a stepped wall
    const beach = l < 1 ? lerp(-11, 0, Math.pow(l, 2.6)) : (0.9 + 0.35 * noise(x / 18, z / 18)) * smooth(1, 1.22, l) + (l - 1) * 3;
    const soft = lerp(beach, h, smooth(1.05, 1.62, l));
    if (rocky > 0) {
      const w = l + 0.03 * noise(x / 13, z / 13), shelf = l < 1 ? beach : 2.3 * smooth(1, 1.05, l) + 1.3 * blocks(x, z, 11) * smooth(1, 1.03, l);
      const wall = shelf + (h - shelf) * (0.45 * smooth(1.145, 1.175, w) + 0.55 * smooth(1.2, 1.24, w)) + 2.2 * blocks(x + 40, z, 13) * smooth(1.15, 1.2, w) * smooth(1.42, 1.25, w);
      h = lerp(soft, wall, rocky);
    } else h = soft;
  }

  // a spit of sand reaches into the lake below the wet hollow
  if (x > -90 && x < -30 && z < -110 && z > -195) h = Math.max(h, lerp(h, 1.15 + 0.12 * noise(x / 5, z / 5), smooth(11, 4.2, toLine(SPIT, x, z).d)));

  // the crag
  const cd = Math.hypot(x - CRAG.x, z - CRAG.z);
  if (cd < CRAG.base + 14) {
    const wobble = 9 * noise(x / 34, z / 34), u = clamp01((CRAG.base + wobble - cd) / (CRAG.base - CRAG.top));
    if (u > 0) {
      const y = h + (CRAG.summit - h) * Math.pow(u, 0.85), rough = smooth(0, 0.08, u) * smooth(1, 0.88, u);
      h = lerp(y, terrace(y + 4.5 * fbm(x / 40, z / 40, 2), 8.5) + 2.4 * blocks(x, z, 15) - 0.6, 0.78 * rough);
    }
  }

  h = settle(h, x, z, false);

  if (x > 26 && x < 345 && z > -235 && z < -95) {
    // the creek on the high ground
    if (x > 158) {
      const { d, along: a } = toLine(CREEK, x, z), wide = 2.6 + 0.9 * noise(x / 13, z / 13);
      if (d < 16) h = Math.min(h, lerp(FALL.y - 0.5 + 16 * smooth(3.2, 0, a), h, smooth(wide, wide + 6 + 9 * smooth(3.4, 0, a), d)));
    }
    // the gorge: sheer, narrowest under the bridge, opening into a bowl at the waterfall
    const g = toLine(GORGE, x, z), bowl = Math.hypot(x - 150, z + 185);
    if (x < 185 && (g.d < 20 || bowl < 24)) {
      const squeeze = smooth(16, 7, Math.hypot(x - 104, z + 202.6)), w = lerp(5.4 + 1.1 * noise(x / 11, z / 11), 4, squeeze);
      const out = Math.min(g.d - w, bowl - 12.5 - 1.2 * noise(x / 7, z / 7)); // metres outside the floor
      if (out < 10) {
        const pool = smooth(6.5, 2.5, Math.hypot(x - FALL.poolX, z - FALL.poolZ)), bar = smooth(8.5, 5, Math.hypot(x - 149, z + 176));
        // a bank of gravel under the stones of the crossing, so they stand out of the water
        const shoal = smooth(12, 7, Math.hypot(x - 118.5, z + 197.6)), floor = lerp(lerp(FLOOR + 0.1 * noise(x / 4, z / 4), SHOAL, shoal), 0.35, bar) - 1.1 * pool;
        // two sheer lifts with a narrow shelf between them
        const wall = floor + (Math.max(h, floor) - floor) * (0.52 * smooth(0, 1.7, out) + 0.48 * smooth(2.1, 3.7, out));
        h = Math.min(h, wall);
      }
    }
    h = settle(h, x, z, true);
  }
  return h;
}
