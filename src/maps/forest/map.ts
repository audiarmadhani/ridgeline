import { clamp01, fbm, lerp, noise, ridged, smooth } from '../../world/noise';
import type { MapDef, Obstacle } from '../types';
import { KNOLL, LENGTH, stationOf, toBench, toCut, TRACK, wayPoint } from './way';

/** The stream: it leaves the beaver pond, takes in the creek from the ravine and wanders off eastward. */
const STREAM: [number, number][] = [[-60, 44], [-30, 41], [-6, 32], [30, 38], [66, 22], [112, 34], [160, 18]];
/** Metres to the middle of the stream, and `ends` 0 along its water, 1 where it is lost among boulders. */
export function stream(x: number, z: number) {
  if (z < -50 || z > 118 || x < -130 || x > 240) return { d: 1e3, ends: 1 };
  let best = 1e9;
  for (let i = 0; i < STREAM.length - 1; i++) {
    const [ax, az] = STREAM[i], [bx, bz] = STREAM[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2);
  }
  return { d: Math.sqrt(best) + 1.5 * noise(x / 13, z / 13), ends: smooth(92, 132, x + 20) };
}

/** Quick test that keeps the noise away from most of the map. */
const near = (dx: number, dz: number, r: number) => dx < r && dx > -r && dz < r && dz > -r;

/** The beaver pond, 1 at its shore. The causeway crosses its narrow middle. */
export const POND = { x: -50, z: 44, long: 27, wide: 9.2 };
export const pond = (x: number, z: number) => !near(x - POND.x, z - POND.z, 66) ? 9 : Math.hypot((x - POND.x) / POND.long, (z - POND.z) / POND.wide) + 0.10 * noise(x / 7, z / 7);
/** The spit with the beaver lodge, and the gravel bank down the creek: just above the water. */
export const LODGE = { x: -78, z: 41 }, GRAVEL = { x: 14, z: -14 };

/** The logging camp: a cleared shelf. */
export const CAMP = { x: -64, z: -8, y: 5 };
/** The hollow: a bowl among the oldest giants, full of mist and light. */
export const HOLLOW = { x: -79, z: -99, y: 5.5 };
export const ARCH = { x: -103, z: -83.5 }, RING = { x: -113, z: -79.5 };

/** Middle of the cleft and the direction of travel over it. */
const CLEFT = { x: -25, z: -179, dx: 0.2, dz: -0.98 };

/** The knoll: a bare cliff toward the start, a long wooded back on the other side. */
export function knoll(x: number, z: number) {
  const dx = x - KNOLL.x, dz = z - KNOLL.z, r = Math.hypot(dx, dz);
  return { r, south: smooth(-0.1, 0.75, r > 1 ? dz / r : 0) };
}

function base(x: number, z: number) {
  const r = Math.hypot(x, z);
  let h = 9 + 5.5 * fbm(x / 120 + 3, z / 120, 3) + 1.0 * fbm(x / 26, z / 26, 2);
  h += 8.5 * Math.exp(-(x * x + (z - 178) ** 2) / 2600) + 10 * smooth(230, 460, z); // the start lies on a low swell
  h += 14 * smooth(230, 480, Math.abs(x));
  const far = smooth(480, 1500, r);
  if (far > 0) h += far * (40 + 330 * Math.pow(ridged(x / 1500 + 2.3, z / 1500 + 0.4, 5), 1.5));
  return h;
}

/** How high the wall of the ravine stands `out` metres behind the foot: a scree foot, then rock in worn ledges. */
const wall = (out: number, x: number, z: number) => {
  if (out <= 0) return 0;
  // buttresses and clefts, then a face that goes up in worn ledges
  const o = Math.max(0, out + 1.3 * noise(x / 6.5, z / 6.5) + 0.5 * noise(x / 2.6, z / 2.6)), u = o / 1.7, ledge = Math.floor(u) + smooth(0.3, 0.9, u - Math.floor(u));
  return Math.min(out * 1.1, 1.2) * smooth(0, 1, out) + 3.7 * (0.28 * u + 0.72 * ledge);
};

function land(x: number, z: number) {
  let h = base(x, z);
  const { r, south } = knoll(x, z);
  // the shelf the ravine is cut into
  const shelf = near(x - 12, z + 74, 84) ? Math.hypot((x - 12) / 1.15, z + 74) + 5 * noise(x / 21, z / 21) : 99;
  if (shelf < 66) h = lerp(11.6 + 1.5 * fbm(x / 19, z / 19, 2), h, smooth(36, 66, shelf));
  if (r < 190) {
    const wide = lerp(172, 112, south) + 10 * noise(x / 45, z / 45), t = clamp01((r - KNOLL.flat) / (wide - KNOLL.flat));
    // the back is a hollow slope; the front drops off a cliff and then eases out
    const back = Math.pow(1 - t, 2.7), front = (1 - 0.42 * smooth(0.0, 0.10, t)) * Math.pow(1 - t, 1.25);
    let hill = h + (KNOLL.top - h) * lerp(back, front, south);
    const wild = Math.sin(Math.PI * Math.pow(t, 0.6));
    hill += wild * (4.5 * fbm(x / 30 + 5, z / 30, 2) + 1.2 * noise(x / 9, z / 9)) * (r < KNOLL.flat ? 0 : 1);
    h = r < KNOLL.flat ? KNOLL.top + 0.3 * fbm(x / 11, z / 11, 2) * smooth(0, 6, KNOLL.flat - r) : hill;
  }
  const camp = near(x - CAMP.x, z - CAMP.z, 50) ? Math.hypot(x - CAMP.x, z - CAMP.z) + 4 * noise(x / 14, z / 14) : 99;
  if (camp < 44) h = lerp(CAMP.y + 0.25 * noise(x / 9, z / 9), h, smooth(19, 44, camp));
  // the hollow, with a wooded rim that hides it until you drop in
  const bowl = near(x - HOLLOW.x, z - HOLLOW.z, 70) ? Math.hypot(x - HOLLOW.x, z - HOLLOW.z) + 4 * noise(x / 17, z / 17) : 99;
  if (bowl < 64) {
    h += 6.5 * Math.exp(-(((bowl - 40) / 10) ** 2)) * smooth(64, 54, bowl);
    h = lerp(HOLLOW.y + 0.30 * noise(x / 8, z / 8) + 0.0016 * bowl * bowl, h, smooth(19, 40, bowl));
  }
  const nook = Math.hypot(x - RING.x, z - RING.z);
  if (nook < 26) h = lerp(8.2, h, smooth(8, 26, nook));

  const c = toBench(x, z);
  if (c.d < 20) {
    // dug steeply into the slope above, falling away gently where the bench stands proud of it
    const bank = Math.min(15, Math.max(6, (h - c.y) * 1.2, (c.y - h) * 1.9));
    h = lerp(c.y + 0.10 * noise(x / 3.4, z / 3.4), h, smooth(c.w - 0.1, c.w - 0.1 + bank, c.d));
  }
  // a cleft where rain comes down the hill; two beams lie across it
  if (near(x - CLEFT.x, z - CLEFT.z, 22)) {
    const u = (x - CLEFT.x) * CLEFT.dx + (z - CLEFT.z) * CLEFT.dz, v = (z - CLEFT.z) * CLEFT.dx - (x - CLEFT.x) * CLEFT.dz;
    h -= 1.8 * (1 - smooth(1.0, 2.9, Math.abs(u + 0.5 * noise(v / 4, 2.7) * smooth(2, 6, Math.abs(v))))) * (1 - smooth(8, 20, Math.abs(v)));
  }

  // Water comes last and only ever digs.
  const s = stream(x, z);
  if (s.d < 60) h = Math.min(h, lerp(lerp(-0.42, 1.6, s.ends) + 0.08 * noise(x / 3, z / 3), h, smooth(3.4, 43, s.d) * 0.55 + 0.45 * smooth(3.0, 14, s.d)));
  const e = pond(x, z);
  if (e < 2.2) {
    h = Math.min(h, e < 1.15 ? lerp(-0.62, 0.95, smooth(0.78, 1.15, e)) : lerp(0.95, h, smooth(1.15, 2.2, e)));
    h = Math.max(h, 0.55 - 0.05 * ((x - LODGE.x) ** 2 + (z - LODGE.z) ** 2 - 12) * 0.35);
  }
  const g = toCut(x, z);
  if (g.d < 20) {
    const pebbles = 0.07 * noise(x / 1.9, z / 1.9) + 0.07 * noise(x / 4.3, z / 4.3), bar = (x - GRAVEL.x) ** 2 + (z - GRAVEL.z) ** 2;
    h = Math.min(h, g.y + pebbles + wall(g.d - g.w, x, z));
    if (bar < 70) h = Math.max(h, 0.42 - 0.9 * smooth(3.4, 8, Math.sqrt(bar)));
  }
  return h;
}

/** On the way beside (x, z), or `side` metres to the right of it. */
const by = (x: number, z: number, side = 0) => { const p = wayPoint(stationOf(x, z), side); return { x: p.x, z: p.z, turn: p.turn }; };
/** Middle of a span, by the points at its ends. */
const across = (ax: number, az: number, bx: number, bz: number) => ({ x: (ax + bx) / 2, z: (az + bz) / 2, turn: Math.atan2(ax - bx, az - bz) });

const obstacles: Obstacle[] = [
  { ...by(3, 138), kind: 'waves', length: 15, width: 5, height: 0.3, wave: 6, name: 'Root Heaves', tip: 'Take them slowly, one wheel at a time' },
  { ...by(-13.5, 86), kind: 'lean', length: 30, width: 4.4, lean: 0.05, name: 'Grandfather', tip: 'He fell four hundred years ago. Drive on through' },
  { ...across(-42, 55, -50, 33), kind: 'bridge', deck: 'logs', length: 24.4, width: 3.4, rise: 0.12, name: 'Beaver Causeway', tip: 'The logs roll. Keep straight and steady' },
  { ...by(-61.5, 3), kind: 'logs', count: 9, spacing: 1.1, radius: 0.17, width: 4.6, name: 'Corduroy Road' },
  { ...by(-50, -30.5), kind: 'mud', length: 13, width: 8, depth: 0.6, name: "Skidder's Grave", tip: 'Low range, lock the diffs, and F for the winch' },
  { ...by(4.6, -75), kind: 'rocks', length: 15, width: 6.4, size: 0.24, count: 30, name: 'Stone Creek', tip: 'Follow the water upstream' },
  { ...by(20.4, -112.4), kind: 'steps', count: 8, tread: 1.5, width: 5, name: 'Moss Stairs', tip: 'Low range, and no stopping halfway' },
  { ...by(33, -115, 3.6), kind: 'post' },
  { ...across(12.5, -66.8, -7.5, -63), kind: 'bridge', deck: 'planks', length: 21.4, width: 3.3, sag: 0.35, rise: 0.05, rail: 'own', name: 'Widow Bridge', tip: 'First under it, then over it. One truck at a time' },
  { ...by(-39, -68.6), kind: 'rocks', length: 17, width: 6, size: 0.36, count: 26, name: 'The Marbles', tip: 'Put your tyres on the stones, not between them' },
  { ...by(-79, -99.5), kind: 'pool', length: 13, width: 10, depth: 0.65, name: 'Candle Hollow', tip: 'Deeper than it looks. The posts are there for a reason' },
  { ...by(-105.5, -123), kind: 'logs', count: 9, spacing: 1.75, radius: 0.13, width: 4.8, name: 'Root Ladder', tip: 'Rung by rung. Low range and an even foot' },
  { ...by(-76, -156.5), kind: 'logs', count: 3, spacing: 3.4, radius: 0.17, width: 5, name: 'Windfall' },
  { x: CLEFT.x, z: CLEFT.z, turn: Math.atan2(-CLEFT.dx, -CLEFT.dz), kind: 'bridge', deck: 'beams', length: 7.2, width: 2.8, name: 'Two Beams', tip: 'Line up before you roll' },
  { ...by(-15, -211), kind: 'lean', length: 17, width: 7, lean: -0.15, name: 'Tilted Ledge', tip: 'Slow, and hug the hill' },
  { ...by(20, -221), kind: 'rocks', length: 14, width: 5.5, size: 0.27, count: 22, name: 'Badger Rocks', tip: 'Tyres on the stones' },
  { ...by(55, -227.5, -3.6), kind: 'post', name: 'Last Pull', tip: 'Steep. Low range, or hook the winch to the post' },
];

/** The test drive: a waypoint every 8 m, slow near anything that wants care and on steep ground. */
const care = obstacles.filter((o) => o.name).map((o) => ({ s: stationOf(o.x, o.z), half: ('length' in o ? o.length : 'spacing' in o ? o.count * o.spacing : 'tread' in o ? o.count * o.tread : 14) / 2 + 6, winch: o.kind === 'mud' || o.kind === 'pool' || o.kind === 'post' }));
const route: MapDef['route'] = [], beams = stationOf(CLEFT.x, CLEFT.z);
for (let n = Math.round((LENGTH - 14) / 8), i = 1; i <= n; i++) {
  let s = 14 + ((LENGTH - 14) * i) / n;
  if (Math.abs(s - beams) < 7) { if (s < beams) s = beams - 7; else if (s - beams < 8) s = beams + 7; } // line up, then straight over
  const p = wayPoint(s), near = care.find((c) => Math.abs(c.s - s) < c.half), grade = (wayPoint(s + 5).y - wayPoint(s - 5).y) / 10, low = !!near || p.how === 'cut' || grade > 0.17 || grade < -0.24;
  route.push({ x: p.x, z: p.z, speed: low ? 2.4 : s < 90 ? 5 : 4.2, low, ...(near?.winch ? { winch: true } : {}) });
}

const map: MapDef = {
  id: 'forest', name: 'Deep Forest', blurb: 'Ancient giants in the mist, and a knoll above the treetops',
  palette: {
    sun: 0xffdc98, ambientSky: 0x8cc4d8, ambientGround: 0x3a7470,
    skyZenith: 0x84c6cc, skyMid: 0xcde4c8, skyHorizon: 0xf6eab4, cloud: 0xfff6d8, fogNear: 0x6fa99c, fogFar: 0xdfe5b4, fogSun: 0xffe69a,
    fieldA: 0x7f8f48, fieldB: 0x527a42, fieldC: 0x7a6238, dirt: 0x76583f, shore: 0x7a7a5c, rock: 0x87968f, rockWarm: 0x9b9c8a, peak: 0xdfe8c8,
    track: 0x9a8070, waterShallow: 0x77b09a, waterDeep: 0x2f7468,
  },
  sun: [0.85, 0.54, -0.36], sunIntensity: 4.2, ambientIntensity: 2.3, sunLean: 0.2,
  times: {
    dusk: {
      sun: [0.85, 0.27, -0.36], sunIntensity: 3.6, ambientIntensity: 1.9,
      palette: { sun: 0xff9a60, ambientSky: 0x8c86cc, ambientGround: 0x54507c, skyZenith: 0x6c78b4, skyMid: 0xdc9c9c, skyHorizon: 0xffc48c, cloud: 0xffb090, fogNear: 0x7c6c94, fogFar: 0xf0a67e, fogSun: 0xffb264 },
    },
    night: {
      sunIntensity: 1.5, ambientIntensity: 1.8,
      palette: { sun: 0x8fb2ff, ambientSky: 0x4478d8, ambientGround: 0x24507c, skyZenith: 0x142a5a, skyMid: 0x2f5f94, skyHorizon: 0x6fa2c0, cloud: 0x3a6490, fogNear: 0x2a5478, fogFar: 0x5a90b0, fogSun: 0x7fb0c8 },
    },
  },
  grade: { saturation: 1.1, lift: [0.004, 0.014, 0.030] },
  fog: { distance: 180, fade: 26, near: 30, far: 380 }, clouds: 0.25,
  weather: { leaves: 0.18, wind: 0.5 },
  start: { x: 0, z: 170, heading: 0 },
  opening: { from: [6.0, 1.35, 182.2], to: [-1.5, 8.6, 120], fov: 37 },
  lookout: { x: KNOLL.x, z: KNOLL.z - 5, turn: 0.35 },
  route, obstacles,
  finds: [
    { x: LODGE.x + 1.5, z: LODGE.z, name: "The beavers' lodge" },
    { x: GRAVEL.x, z: GRAVEL.z, name: 'Otter gravel' },
    { x: RING.x, z: RING.z, name: 'The fairy ring' },
  ],
  trail: TRACK, trailGrade: 0.36,

  height: land,
  water: { level: 0, x: -10, z: -8, width: 230, depth: 200 }, beach: 0.5,

  cover(x, z, at) {
    const { r } = knoll(x, z), s = stream(x, z), high = smooth(44, 64, at.height) * smooth(120, 60, r), e = pond(x, z);
    const bench = toBench(x, z).d, cut = toCut(x, z), gorge = smooth(9, 5, cut.d) * smooth(-14, 2, -Math.abs(at.height)); // the floor of the ravine
    const cutD = cut.d, cutW = cut.w, line = Math.min(bench, cutD);
    const water = Math.min(s.d, (e - 0.95) * 11, cutD < 1e3 && at.height < 1 ? cutD - 1 : 1e3);
    // green slopes, rock only where they are steep; a little sooner on the walls of the ravine, where little soil is left
    const thin = 0.08 * smooth(19, 13, cutD), steep = smooth(0.70 + thin, 0.60 + thin, at.flat + 0.05 * fbm(x / 14, z / 14, 2));
    const rock = steep * smooth(4, 9, Math.min(s.d, (e - 0.95) * 11));
    const moss = Math.max(smooth(26, 5, s.d), gorge), glen = smooth(34, 18, Math.hypot(x - HOLLOW.x, z - HOLLOW.z)), camp = smooth(30, 16, Math.hypot(x - CAMP.x, z - CAMP.z));
    const needles = smooth(-0.12, 0.34, fbm(x / 30 + 9, z / 30, 3)) * smooth(0.72, 0.86, at.flat); // drifts of needles between cushions of moss
    const ragged = line + 0.7 * noise(x / 2.7, z / 2.7), worn = 0.9 * smooth(2.7, 1.5, ragged) * smooth(-0.75, -0.2, noise(x / 8, z / 8));
    const chips = camp * smooth(-0.1, 0.25, fbm(x / 9 + 3, z / 9, 2)) * 0.8; // sawdust and churned earth
    const dirt = Math.max(worn, chips, 0.75 * smooth(4.6, 3.4, cutD) * (cutW > 0 && at.height < 3 ? 1 : 0), 0.6 * (1 - glen) * smooth(0.72, 0.86, at.flat) * smooth(0.36, 0.5, fbm(x / 17 - 4, z / 17, 2)));
    return {
      grass: (1 - rock) * (1 - 0.95 * dirt) * (0.35 + 0.75 * smooth(-0.25, 0.25, fbm(x / 13, z / 13, 2)) * (1 - 0.6 * needles)) * smooth(1.5, 4, water),
      hue: clamp01(0.36 + 0.55 * needles * (1 - 0.8 * glen) + 0.14 * noise(x / 12, z / 12) - 0.34 * moss - 0.25 * high - 0.5 * smooth(26, 8, Math.hypot(x - 6, z - 172)) - 0.3 * glen), dirt, rock,
    };
  },
  soft: (x, z, at) => (at.trail < 2 || toBench(x, z).d < 2 ? 0.05 : 0.03) * smooth(0.6, 0.8, at.flat),
  wet: (x, z, at) => Math.max(0.5 * smooth(6.5, 3.5, stream(x, z).d), at.height < 2.5 ? 0.55 * smooth(6, 3, toCut(x, z).d) : 0, 0.5 * smooth(1.35, 1.0, pond(x, z)), 0.45 * smooth(13, 6, Math.hypot(x - HOLLOW.x, z - HOLLOW.z))),
  field: 'grass', deep: 'mud',
  grass: { short: 0.12, tall: 0.40 },
  backdrop: { rock: 900, peak: 1400, strata: 0.1 },
};
export default map;
