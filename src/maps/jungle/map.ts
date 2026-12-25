import { clamp01, fbm, noise, smooth } from '../../world/noise';
import type { MapDef, Obstacle } from '../types';
import { BRIDGES, FALL_HILL, filled, FINDS, FIRST, gorge, land, onDetour, onWay, ravine, river, swamp, WAY, wayAt } from './land';

/** The slow parts, as stretches of WAY: from, to, speed. In between the truck rolls along in high range. */
const SLOW: [from: number, to: number, speed: number][] = [
  [4.6, 6.3, 2.4], [7.6, 9.4, 2.2], [11, 15.4, 2.8], [15.4, 16.7, 2.2], [17.2, 18.9, 2.4], [20.2, 21.8, 2.4], [23.2, 25.4, 2.2], [26.4, 28, 2.4], [29.9, 31.3, 2.4],
  [33.3, 34.8, 2.2], [35.3, 38.4, 2.4], [38.4, 41.9, 2.4], [47.3, 49.3, 2], [50.8, 58, 2.6],
];
/** The winch post beside the last climb. */
const PITCH = (() => { const p = wayAt(58.25), q = wayAt(58.2), turn = Math.atan2(q.x - p.x, q.z - p.z); return { x: p.x + Math.cos(turn) * 3.6, z: p.z - Math.sin(turn) * 3.6, turn: turn + Math.PI }; })();
/** Out of a hollow the winch may have to help. */
const PULL = [18.9, 28, 38.2];

const route: MapDef['route'] = [];
for (let a = FIRST + 0.5, last = wayAt(FIRST); a < WAY.length - 1.02; a += 0.05) {
  const p = wayAt(a), slow = SLOW.find(([from, to]) => a >= from && a <= to), pull = PULL.some((k) => Math.abs(a - k) < 0.025);
  if (!pull && Math.hypot(p.x - last.x, p.z - last.z) < (slow ? 6 : 9)) continue;
  route.push({ x: p.x, z: p.z, speed: slow ? slow[2] : 4.5, low: !!slow, ...(pull && { winch: true }) });
  last = p;
}
{ const end = WAY[WAY.length - 1]; route.push({ x: end[0], z: end[1], speed: 2, low: true }, { x: 45.5, z: -215.5, speed: 2, low: true }); } // up to the tower's feet

/** Puts an obstacle on the way, turned along it. */
type Bare = Obstacle extends infer O ? (O extends unknown ? Omit<O, 'x' | 'z' | 'turn'> : never) : never;
const on = (along: number, what: Bare): Obstacle => { const p = wayAt(along); return { ...what, x: p.x, z: p.z, turn: Math.atan2(-p.dx, -p.dz) } as Obstacle; };
const span = (b: { x: number; z: number; ux: number; uz: number; length: number }, what: Bare): Obstacle => ({ ...what, x: b.x, z: b.z, length: b.length, turn: Math.atan2(-b.ux, -b.uz) }) as Obstacle;

const jungle: MapDef = {
  id: 'jungle', name: 'Rainforest', blurb: 'A rope bridge, a drowned road and a ledge behind the falls',
  palette: {
    sun: 0xeafff0, ambientSky: 0x9fdcd6, ambientGround: 0x3f8078,
    skyZenith: 0x5ea9b0, skyMid: 0x8ccbc6, skyHorizon: 0xc4e8da, cloud: 0xd8f0e6, fogNear: 0x4ba0a4, fogFar: 0x9fd4d0, fogSun: 0xdcf2d2,
    fieldA: 0x589a40, fieldB: 0x368646, fieldC: 0x27744c, dirt: 0xc05a2c, shore: 0xb06a42, rock: 0x3f6a5c, rockWarm: 0x35604a, peak: 0x4f9266,
    track: 0x8f6a58, waterShallow: 0x9ae6d4, waterDeep: 0x3aaeac,
  },
  sun: [-0.62, 0.86, -0.28], sunIntensity: 2.4, ambientIntensity: 2.45, sunLean: 0.15,
  fog: { distance: 430, fade: 95, near: 60, far: 900 }, clouds: 0.85,
  weather: { rain: 0.8, wind: 0.8 },
  start: { x: -36, z: 178, heading: -1.15 },
  opening: { from: [-45, 4.6, 197], to: [-14, 6, -215], fov: 43 },
  lookout: { x: 54, z: -222, turn: 0.2 },
  route,
  obstacles: [
    on(5.5, { kind: 'steps', count: 12, tread: 1.2, width: 4.6, name: 'Root Stairs', tip: 'Low range, and let her walk down' }),
    span(BRIDGES.gorge, { kind: 'bridge', deck: 'planks', length: 0, width: 3.2, rail: true, sag: 0.7, name: 'Weeping Gorge', tip: 'Keep to the middle, she sways' }),
    on(11.62, { kind: 'logs', count: 3, spacing: 2.6, radius: 0.16, width: 5, name: 'Under the Giant' }),
    on(16, { kind: 'rocks', length: 11, width: 7, size: 0.26, count: 26, name: 'Gorge Mouth', tip: 'There is something upstream' }),
    on(18, { kind: 'mud', length: 14, width: 7, depth: 0.36, name: 'Red Soup', tip: 'Steady throttle, do not stop' }),
    on(21, { kind: 'rocks', length: 20, width: 7.5, size: 0.2, count: 34, name: 'The Wide Ford', tip: 'Stay on the bar between the boulders' }),
    span(BRIDGES.logs, { kind: 'bridge', deck: 'logs', length: 0, width: 3.5, sag: 0.18, name: 'Drowned Log Road', tip: 'The swamp is deeper than it looks' }),
    on(27.2, { kind: 'pool', length: 11, width: 6.5, depth: 0.6, name: 'Frog Pool', tip: 'Lockers in, or hook the winch' }),
    on(30.6, { kind: 'steps', count: 12, tread: 1.15, width: 5, name: 'Temple Stairs' }),
    on(34.05, { kind: 'waves', length: 16, width: 6.5, height: 0.28, wave: 6, name: 'Elephant Walk', tip: 'Crawl, and keep a wheel on the ground' }),
    on(37.3, { kind: 'mud', length: 17, width: 7.5, depth: 0.55, name: 'The Red Throat', tip: 'This one wants the winch' }),
    on(41.1, { kind: 'lean', length: 14, width: 6, lean: 0.09, name: 'Behind the Falls', tip: 'Hug the wall' }),
    span(BRIDGES.beams, { kind: 'bridge', deck: 'beams', length: 0, width: 3.2, name: 'Two Trunks', tip: 'Line up first, then do not steer' }),
    on(52.5, { kind: 'rocks', length: 13, width: 5.5, size: 0.24, count: 22, name: 'Broken Terrace', tip: 'Crawl over the old stones' }),
    on(56.75, { kind: 'logs', count: 4, spacing: 3, radius: 0.13, width: 4.8, name: 'The Last Pitch', tip: 'Low range and patience' }),
    { kind: 'post', ...PITCH },
  ],
  finds: [
    { ...FINDS[0], name: 'Under the Weeping Fall' },
    { ...FINDS[1], name: 'Heron Island' },
    { ...FINDS[2], name: 'The Hidden Court' },
  ],
  // No `trail`: the way is shaped in land.ts, because the engine would dig its trail down into the gorge under the bridges.

  height: land,
  water: { level: 0, x: 0, z: 60, width: 1900, depth: 420 }, beach: 0.9,

  cover(x, z, at) {
    const w = onWay(x, z), { d } = river(x, z), g = gorge(x, z), v = ravine(x, z), bridge = w.d < 8 ? filled(x, z) : 1, m = noise(x / 6, z / 6);
    const fx = x - FALL_HILL[0], fz = z - FALL_HILL[1], fr = fx * fx + fz * fz;
    // walls show dark wet rock in tall streaks, green everywhere else
    const streak = (fr < 9000 ? 0.45 * noise(Math.atan2(fz, fx) * 7, Math.sqrt(fr) / 26) : 0) + fbm(x / 24, z / 24, 2);
    // the way is cut into red earth, and the raw bank beside it shows; the ledge and the gorge are rock, and no path shows down a wall
    const stony = w.along > 39.6 && w.along < 44.3 ? 1 : 0, raw = 2.4 * noise(x / 9, z / 9) + 1.4 * noise(x / 4, z / 4);
    const cut = smooth(8.4, 6.6, w.d + raw) * bridge * (1 - stony * smooth(3, 4, w.d)) * (w.d < 3 ? 1 : smooth(13, 16, g.d)); // and none on the walls of the gorge
    const rock = smooth(0.70, 0.48, at.flat + 0.30 * streak) * (1 - cut);
    const track = Math.max(smooth(4.7, 2.7, w.d + 1.5 * m) * bridge, smooth(3.4, 1.6, onDetour(x, z) + 1.4 * m) * smooth(0.6, 0.8, at.flat), cut * smooth(0.95, 0.85, at.flat));
    // elsewhere the forest floor is green, but for clay along the water and a few bare patches
    const bare = smooth(0.24, 0.36, fbm(x / 40 + 9, z / 40, 2) + 0.40 * smooth(22, 4, d) + 0.16 * smooth(16, 6, w.d)) * smooth(0.6, 0.8, at.flat);
    const bed = Math.max(smooth(6, 4, g.d), v.d < 3 ? 1 : 0), marsh = smooth(0.4, 0.1, at.height) * smooth(1.05, 0.95, swamp(x, z));
    const dirt = Math.max(bare, track, bed, marsh);
    return {
      grass: (1 - rock) * (1 - 0.97 * dirt) * smooth(0.3, 0.9, d) * (0.66 + 0.34 * fbm(x / 11, z / 11, 2)),
      hue: 0.46 + 0.8 * fbm(x / 90 - 5, z / 90, 3) + 0.14 * noise(x / 13, z / 13), dirt, rock,
    };
  },
  soft(x, z, at) {
    const w = onWay(x, z); // wet clay takes a rut everywhere on the way
    return Math.max(0.10 * smooth(6, 3.4, w.d), 0.035) * smooth(0.6, 0.8, at.flat) * (river(x, z).d < 0 ? 0.3 : 1);
  },
  wet(x, z, at) {
    // damp everywhere on the way, so ruts fill and shine, and dripping wet behind the falls
    const w = onWay(x, z), track = smooth(5, 2.5, w.d), spray = smooth(1.2, 0.3, Math.abs(w.along - 41.1));
    const puddle = smooth(0.25, 0.42, fbm(x / 5, z / 5, 2)) * smooth(0.95, 0.99, at.flat) * track * 0.55;
    return clamp01(Math.max(0.24 * track, puddle, spray * 0.6, smooth(5.4, 2.6, ravine(x, z).d + 1.3 * noise(x / 3, z / 3)) * 0.52, smooth(5, 2, gorge(x, z).d) * 0.5, smooth(3, 0, river(x, z).d) * 0.4));
  },
  field: 'grass', deep: 'mud',
  grip: { dirt: { grip: 0.86, drag: 0.024 } },
  grass: { short: 0.3, tall: 0.78 },
  backdrop: { rock: 900, peak: 1200, strata: 0.1 },
  times: {
    dusk: {
      sunIntensity: 2.6, ambientIntensity: 2.2,
      palette: { sun: 0xffc890, ambientSky: 0xa0b8b0, ambientGround: 0x607c78, skyZenith: 0x4f7aa8, skyMid: 0x9c8fb8, skyHorizon: 0xffb89a, cloud: 0xe8a4a0, fogNear: 0x5a8496, fogFar: 0xc0a4a8, fogSun: 0xffb890 },
    },
    night: {
      sunIntensity: 1.35, ambientIntensity: 1.7,
      palette: { sun: 0x8accff, ambientSky: 0x4488e0, ambientGround: 0x1f5284, skyZenith: 0x164480, skyMid: 0x2768b0, skyHorizon: 0x4a90d0, cloud: 0x3a7cc0, fogNear: 0x2260a0, fogFar: 0x3a80c0, fogSun: 0x66a8e0 },
    },
  },
  grade: { saturation: 1.1, lift: [0.004, 0.016, 0.024] },
};
export default jungle;
