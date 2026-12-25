import { clamp01, fbm, lerp, noise, ridged, smooth } from '../../world/noise';
import { mark, onTrack, REACH, stretches, trackPoint } from './track';

export const SUN: [number, number, number] = [0.9, 0.40, -0.29];
const SUN_AZ = Math.atan2(SUN[2], SUN[0]);
export const LOOKOUT = { x: 64, z: -236, y: 68 };
export const LAKE = { x: 5, z: 60, rx: 150, rz: 88 };
/** The island with the cabin, in the middle of the ice. */
export const ISLE = { x: -2, z: 58, rx: 38, rz: 25 };

/** 0 at the middle of the lake, 1 on the shoreline, more outside. */
export function lakeRadius(x: number, z: number) {
  const dx = (x - LAKE.x) / LAKE.rx, dz = (z - LAKE.z) / LAKE.rz, a = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) * (1 + 0.10 * Math.sin(a * 3 + 0.4) + 0.06 * Math.sin(a * 5 + 2) + 0.06 * noise(x / 26, z / 26));
}
/** The same for the island: under 1 is snow, over it is ice. */
export function isleRadius(x: number, z: number) {
  const dx = (x - ISLE.x) / ISLE.rx, dz = (z - ISLE.z) / ISLE.rz;
  if (dx * dx + dz * dz > 2.2) return 2;
  return Math.hypot(dx, dz) * (1 + 0.07 * Math.sin(Math.atan2(dz, dx) * 3 + 1) + 0.10 * noise(x / 10, z / 10));
}

/** Height of the crest that carries the lookout, from a saddle under the west wall down to the open east. */
const CREST: [number, number][] = [[-560, 118], [-330, 88], [-200, 64], [-100, 71], [-60, 66], [-14, 62], [38, 66], [66, 68], [100, 67], [140, 64], [200, 50], [270, 30], [380, 17], [600, 16]];
function crestHeight(x: number) {
  if (x <= CREST[0][0]) return CREST[0][1];
  for (let i = 1; i < CREST.length; i++) if (x < CREST[i][0]) { const [a, ya] = CREST[i - 1], [b, yb] = CREST[i]; return lerp(ya, yb, smooth(0, 1, (x - a) / (b - a))); }
  return CREST[CREST.length - 1][1];
}
export const crestZ = (x: number) => -252 - 10 * Math.sin((x + 20) / 60) * smooth(420, 100, Math.abs(x));

/** Rock standing out of the crest, and the cliff the frozen waterfall hangs from. */
const RIB = { ax: -84, az: -208, bx: -34, bz: -227 };
function rib(x: number, z: number) {
  const dx = RIB.bx - RIB.ax, dz = RIB.bz - RIB.az, t = clamp01(((x - RIB.ax) * dx + (z - RIB.az) * dz) / (dx * dx + dz * dz));
  return Math.hypot(RIB.ax + dx * t - x, RIB.az + dz * t - z);
}

/** 1 in the snow chute straight below the lookout, which the avalanche has swept clean. */
export const chute = (x: number) => smooth(24, 11, Math.abs(x - 58));

/** The glacier: it comes down from the saddle in the west and breaks off in the lake. Middle line, from its front upward. */
const GLACIER = [{ x: -76, z: -3, y: 11, w: 28 }, { x: -96, z: -48, y: 15, w: 32 }, { x: -122, z: -98, y: 19.4, w: 34 }, { x: -156, z: -165, y: 31, w: 34 }, { x: -196, z: -240, y: 52, w: 38 }, { x: -232, z: -320, y: 74, w: 40 }];
export interface OnIce { /** 1 on the glacier, 0 off it. */ m: number; y: number; /** Metres up from its front. */ up: number }
const OFF: OnIce = { m: 0, y: 0, up: 0 };
export function glacier(x: number, z: number): OnIce {
  if (x > -20 || x < -300 || z > 20 || z < -380) return OFF;
  let best = 1e9, y = 0, w = 1, up = 0, front = 0, run = 0;
  for (let i = 0; i < GLACIER.length - 1; i++) {
    const a = GLACIER[i], b = GLACIER[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), raw = ((x - a.x) * dx + (z - a.z) * dz) / (l * l), t = clamp01(raw);
    const d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
    if (d < best || i === 0) { best = i === 0 && raw < 0 ? Math.abs((x - a.x) * dz - (z - a.z) * dx) / l : d; y = lerp(a.y, b.y, t); w = lerp(a.w, b.w, t); up = run + t * l; front = i === 0 && raw < 0 ? -raw * l : 0; }
    run += l;
  }
  const ragged = noise(x / 11 + 3, z / 11), m = smooth(w + 4, w - 2.5, best + 5 * ragged) * smooth(2.6, -0.6, front + (1.2 + 3.4 * noise(x / 7, 4.2) + 1.4 * ragged) * smooth(9, 0, up));
  if (m <= 0) return OFF;
  const across = Math.min(1, best / w);
  return { m, up, y: y - 3.2 * across ** 4 + 1.3 * noise(x / 24, z / 24 + 8) + 0.9 * noise(x / 9, z / 9) * smooth(60, 0, up) };
}
/** Long cracks across the glacier, 0..1, where nobody drives. */
function cracks(x: number, z: number, up: number) {
  const u = up + 5 * noise(x / 26, z / 26 + 2), k = Math.abs(((u / 27) % 1) - 0.5) * 27;
  return smooth(118, 135, up) * smooth(1.9, 0.7, k) * smooth(-0.3, 0.15, noise(x / 31 + 9, z / 31));
}

// Turned frames of the two big cuts: `a` runs along the way, `b` across it.
const frame = (tag: string) => { const p = trackPoint(mark(tag)), s = Math.sin(p.turn), c = Math.cos(p.turn); return { ...p, at: (x: number, z: number) => ({ a: -(x - p.x) * s - (z - p.z) * c, b: (x - p.x) * c - (z - p.z) * s }) }; };
/** Open water between two pressure ridges of snow and ice, crossed on planks. */
export const LEAD = { ...frame('lead'), gap: 5.2, reach: 36 };
/** Folds of pressed-up ice right across the track on the far side of the island. */
export const RIDGE = (() => { const s = mark('camppool') + 63, p = trackPoint(s); return { ...p, s, sin: Math.sin(p.turn), cos: Math.cos(p.turn), folds: [-6.5, 0, 6.5], reach: 15 }; })();
/** The crevasse. Its floor climbs out to both sides, so whoever falls in can drive out. */
export const CREVASSE = { ...frame('crevasse'), depth: 8 };
/** A blind arm of the gorge that ends in a round chamber of ice. */
export const CHAMBER = (() => { const p = trackPoint(mark('chamber')); return { ax: p.x, az: p.z, x: p.x - 19, z: p.z + 6, y: p.y, half: 2.7, r: 5.6 }; })();
/** A hollow behind the frozen waterfall. */
export const FALLS = (() => { const p = trackPoint(mark('falls')), q = trackPoint(mark('falls'), -10.5); return { ax: p.x, az: p.z, x: q.x, z: q.z, y: p.y, half: 5.4, r: 5, turn: p.turn }; })();
/** The hollow way into a side place: metres outside its floor, negative inside. */
const outside = (o: { ax: number; az: number; x: number; z: number; half: number; r: number }, x: number, z: number) => {
  const dx = o.x - o.ax, dz = o.z - o.az, t = clamp01(((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz));
  return Math.min(Math.hypot(o.ax + dx * t - x, o.az + dz * t - z) - o.half, Math.hypot(o.x - x, o.z - z) - o.r);
};

/** The cabin on the island: its middle, the height of the yard, and the way it faces. */
export const CABIN = { x: 11, z: 50, y: 3.1, turn: -0.12 };

/** Ponds of meltwater to look at: on the island, on the glacier and under the ledge. `level` is their water. */
export const MELTS = [
  { x: 13, z: 74, rx: 8.5, rz: 4.6, level: 1.95, depth: 1.3 },
  { x: -26, z: -52, rx: 17, rz: 10, level: 6.4, depth: 2.2 },
  { x: -147, z: -86, rx: 6, rz: 8, level: 18.6, depth: 1.6 },
  { x: 128, z: -58, rx: 14, rz: 8, level: 9.4, depth: 1.8 },
];
const pond = (o: (typeof MELTS)[number], x: number, z: number) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) * (1 + 0.16 * noise(x / 5 + o.x, z / 5));

/** The land before the track is cut into it. */
export function wild(x: number, z: number) {
  const r = Math.hypot(x, z);
  let h = 6 + 5 * fbm(x / 90 + 3, z / 90, 2) + 1.1 * fbm(x / 26, z / 26, 2);
  h += (28 + 14 * noise(x / 120 + 1.5, 0.3)) * smooth(142, 262, z) + 46 * smooth(275, 540, z) * (0.8 + 0.5 * fbm(x / 160, z / 160, 2)); // the shoulder with the start
  h += 40 * smooth(190, 520, x) * (0.7 + 1.1 * fbm(x / 130 + 2, z / 130, 2)) * smooth(-420, -100, z);

  // north: a long face down to the lake, a crest, and an abrupt lee side that runs out in a bowl
  const cz = crestZ(x), d = z - cz;
  if (d < 260 && z > -900) {
    const top = crestHeight(x), drop = 226;
    let n: number;
    if (d >= 0) {
      const t = clamp01(1 - d / drop), rough = smooth(0.97, 0.78, t) * smooth(0.08, 0.4, t) * smooth(16, 52, top), bands = clamp01(0.35 + 1.6 * noise(x / 52 + 4, 7.7)) * (1 - chute(x));
      n = (top - 6) * t + 2.0 * Math.max(0, 1 - d / 7) ** 2;
      // two bands of cliff that come and go along the face, buttresses and gullies between them; nothing on the crest or at the foot
      n += 7 * bands * (smooth(0.47, 0.53, t) + 0.5 * smooth(0.68, 0.76, t) - 1.5 * smooth(0.3, 0.95, t)) + rough * (9 * fbm(x / 44 + 9, z / 80, 3) + 2.2 * noise(x / 13, z / 13));
    } else {
      const bowl = Math.min(lerp(22, 38, smooth(260, -40, x)), top - 7) + 40 * smooth(-60, -420, d);
      // a cornice: the snow breaks off at the crest and drops a few metres, then rolls over into a slope a truck can slide down
      n = bowl + (top - 4 - 4 * smooth(0, -5, d) - bowl) / (1 + (d / 48) ** 2);
    }
    n += 9 * fbm(x / 75 + 2, z / 75, 2) * smooth(-4, -70, d);
    h = lerp(h, h * smooth(80, 226, d) + n, smooth(345, 170, x + 30 * noise(z / 70, 3.1)) * smooth(-340, -190, x)); // the crest runs out into the hills of the east
  }
  // dunes of blown snow, sharp along the top, east of the ledge
  const field = Math.hypot((x - 168) / 70, (z + 36) / 52);
  if (field < 1) {
    const u = (x * 0.8 - z * 0.45) / 15 + 1.1 * noise(x / 34, z / 34), c = 1 - Math.abs(Math.sin(u));
    h += 4.6 * c * c * smooth(1, 0.55, field) * smooth(-0.35, 0.3, noise(x / 40 + 7, z / 40));
  }
  const k = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z);
  if (k < 60) h = Math.max(h, LOOKOUT.y - 0.5 - 0.58 * Math.max(0, k - 12 + 2 * noise(x / 14, z / 14)));
  // the chute is a hollow run of snow that flattens out above the ledge
  const run = smooth(38, 15, Math.abs(x - 58)) * smooth(-228, -206, z) * smooth(-90, -124, z);
  if (run > 0) h = lerp(h, 31 - 0.112 * (x - 58) + 36 * clamp01((-134 - z) / 86) ** 1.25 + 0.8 * noise(x / 16, z / 22), run);
  const rb = rib(x, z);
  if (rb < 44) h += 13 * smooth(40, 14, rb) * (1 + 0.35 * noise(x / 11, z / 11));
  const fc = Math.hypot((x - FALLS.x) / 1.3, z - FALLS.z + 14);
  if (fc < 26) h += 7 * smooth(25, 12, fc);

  // west: a great wall of rock over the lake, with a dip where the crest runs into it
  if (x < -90) {
    const edge = 34 * Math.sin(z / 88 + 0.6) + 46 * fbm(x / 95, z / 95, 2), w = smooth(-150, -400, x + edge);
    if (w > 0) h += w * (0.42 + 0.58 * smooth(-280, -90, z) + 0.5 * smooth(-330, -520, z)) * (150 + 150 * ridged(x / 300 + 1.3, z / 300 + 0.4, 5)) + w * (1 - w) * 60 * fbm(x / 60 + 4, z / 60, 3) + w * 10 * noise(x / 22, z / 22);
  }

  // beyond the map: a ring of mountains, lowest toward the sun
  const far = smooth(620, 3400, r);
  if (far > 0) {
    let da = Math.abs(Math.atan2(z, x) - SUN_AZ); if (da > Math.PI) da = 2 * Math.PI - da;
    const open = 1 - 0.55 * (1 - smooth(0.05, 0.75, da)), warp = 260 * fbm(x / 1500, z / 1500, 2);
    const m = ridged((x + warp) / 1650 + 2.2, (z - warp) / 1650 + 5.3, 8);
    h += far * open * (60 + 520 * Math.pow(m, 1.25));
    const p = Math.hypot(x + 900, z + 3600) / 1700; // the hero peak, left of the lookout
    if (p < 1) h += 900 * Math.pow(1 - p, 1.4) * (0.5 + 0.75 * m);
  }

  // the lake basin, with a short bank all round
  const l = lakeRadius(x, z);
  if (l < 1.6) h = lerp(l < 1 ? lerp(-6, -0.2, Math.pow(l, 6)) : 1.1 * smooth(1, 1.035, l) + (l - 1) * 7, h, smooth(1.02, 1.5, l));
  // the island: cut banks all round, a flat back, a low rise at its eastern end
  const i = isleRadius(x, z);
  if (i < 1.1) h = Math.max(h, lerp(-4, 2.3, smooth(1.03, 0.94, i)) + 1.5 * smooth(0.85, 0.2, i) * (0.6 + 0.6 * noise(x / 13, z / 13)));
  const g = glacier(x, z);
  if (g.m > 0) h = lerp(h, g.y - 3.2 * cracks(x, z, g.up), g.m);
  return h;
}

/** 1 on the snow of the cornice, which must not turn to rock however steep it is. */
export const cornice = (x: number, z: number) => { const d = z - crestZ(x); return smooth(-11, -7, d) * smooth(5, 1, d); };

const [LEDGE0, LEDGE1] = stretches('ledge')[0];
/** Half the width of the crevasse, which wanders a little away from the bridge, and how deep it is there. */
const crack = (a: number, b: number) => smooth(5.3, 3.0, Math.abs(a + 1.6 * noise(b / 8, 3.3) * smooth(4, 12, Math.abs(b))) + 0.5 * noise(b / 3, 6)) * smooth(38, 9, Math.abs(b));

export function land(x: number, z: number) {
  let h = wild(x, z);
  const t = onTrack(x, z);
  if (t) {
    const ice = x < -40 && z < 14 ? glacier(x, z).m : 0;
    const e = Math.max(0, t.d - t.half - 0.7 - 0.9 * noise(x / 8, z / 8)), wall = t.stage === 'ice' ? lerp(t.wall, 3.4, ice) : t.wall;
    // cut into what is higher, filled where it is lower; a rounded shoulder on both sides
    const up = t.y + wall * e * smooth(0, wall > 2 ? 1 : 3, e), fall = t.stage === 'crest' && t.side > 0 ? lerp(t.fall, 0.1, smooth(-10, 0, z - crestZ(x))) : t.fall, down = t.y - fall * e * smooth(0, 5, e); // on the crest the snow lies level out to the cornice
    let bench = e === 0 ? t.y : Math.min(Math.max(h, down), up);
    // the ledge hangs over a drop on the lake side
    if (t.side > 0 && t.s > LEDGE0 && t.s < LEDGE1) bench = Math.min(bench, t.y - Math.min(9, 1.15 * Math.max(0, t.d - t.half - 1.6)) * smooth(LEDGE0, LEDGE0 + 14, t.s) * smooth(LEDGE1, LEDGE1 - 14, t.s));
    h = lerp(bench, h, smooth(REACH - 11, REACH - 1, t.d));
    // what the avalanche left lies in lumps beside the way
    if (t.stage === 'debris' && t.s > LEDGE1 + 4) h += 1.7 * Math.max(0, noise(x / 4.2, z / 4.2) + 0.25) * smooth(0.8, 3.5, t.d - t.half) * smooth(24, 14, t.d) * smooth(LEDGE1 + 4, LEDGE1 + 12, t.s);
  }
  const s1 = Math.hypot(x - CHAMBER.x, z - CHAMBER.z);
  if (s1 < 34) { const e = outside(CHAMBER, x, z); if (e < 9) h = Math.min(h, CHAMBER.y + 3.4 * Math.max(0, e) * smooth(0, 1, e)); }
  const s2 = Math.hypot(x - FALLS.x, z - FALLS.z);
  if (s2 < 26) { const e = outside(FALLS, x, z); if (e < 9) h = Math.min(h, FALLS.y + 3.2 * Math.max(0, e) * smooth(0, 1, e)); }

  if (Math.abs(x - CREVASSE.x) < 42 && Math.abs(z - CREVASSE.z) < 42) { const { a, b } = CREVASSE.at(x, z); if (Math.abs(a) < 8 && Math.abs(b) < 38) h -= CREVASSE.depth * crack(a, b); }
  if (Math.abs(x - LEAD.x) < 46 && Math.abs(z - LEAD.z) < 46) {
    const { a, b } = LEAD.at(x, z), n = noise(b / 5, a > 0 ? 2.2 : 7.4), w = Math.abs(a) + 0.7 * n * smooth(3, 8, Math.abs(b));
    const m = smooth(5.0, 5.9, w) * smooth(20, 8, w) * smooth(LEAD.reach + 6, LEAD.reach - 8, Math.abs(b));
    if (m > 0) h = lerp(h, Math.max(h, 1.1 + 0.5 * n * smooth(4, 9, Math.abs(b))), m);
  }
  if (Math.abs(x - RIDGE.x) < 24 && Math.abs(z - RIDGE.z) < 24) {
    const dx = x - RIDGE.x, dz = z - RIDGE.z, a = -dx * RIDGE.sin - dz * RIDGE.cos, b = dx * RIDGE.cos - dz * RIDGE.sin, side = smooth(RIDGE.reach, RIDGE.reach - 6, Math.abs(b));
    for (const f of RIDGE.folds) {
      const u = Math.abs(a - f - 0.9 * noise(b / 5, f + 0.7) - 0.05 * b);
      if (u < 2 && side > 0) h = Math.max(h, (0.3 + 0.08 * noise(b / 2.6, f) + 0.6 * smooth(4.5, 9, Math.abs(b)) * (0.6 + 0.6 * noise(b / 4, f + 3))) * side * Math.cos((u * Math.PI) / 4) ** 2 - 0.05);
    }
  }
  for (const o of MELTS) {
    if (Math.abs(x - o.x) > o.rx * 2 || Math.abs(z - o.z) > o.rz * 2) continue;
    const p = pond(o, x, z);
    h = p < 1 ? lerp(o.level - o.depth, Math.max(h, o.level + 0.35), smooth(0.72, 1, p)) : lerp(Math.max(h, o.level + 0.35), h, smooth(1.15, 1.75, p));
  }
  if (x > 76 && x < 150) { const c = z - crestZ(x); if (c > -5 && c < 8) h += 1.7 * smooth(7, 1, c) * smooth(-3.5, -0.3, c) * smooth(76, 88, x) * smooth(150, 134, x) * (0.75 + 0.6 * noise(x / 15, 5.5)); } // the lip the wind has built along the crest
  if (h > -1.6 && h < 1.6) h += 0.4 * noise(x / 4.5, z / 4.5) * smooth(1.6, 0.4, Math.abs(h)) * (t ? smooth(t.half, t.half + 3, t.d) : 1); // an uneven shoreline
  const s = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z);
  if (s < 24) h = lerp(LOOKOUT.y, h, smooth(12, 23, s));
  const c = Math.hypot(x - CABIN.x, z - CABIN.z - 1);
  if (c < 12) h = lerp(CABIN.y, h, smooth(8, 12, c));
  for (const f of FINDS) { const d = Math.hypot(x - f.x, z - f.z); if (d < 6) h = lerp(f.y, h, smooth(3, 6, d)); }
  return h;
}

/** Where the supply crates stand, on ground made level for them. */
export const FINDS = [
  { x: 26, z: 63, y: 2.8, name: 'Island Cache' },
  { x: CHAMBER.x, z: CHAMBER.z, y: CHAMBER.y, name: 'Ice Chamber' },
  { x: FALLS.x, z: FALLS.z, y: FALLS.y, name: 'Behind the Falls' },
];
