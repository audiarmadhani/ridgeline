import { fbm, noise, smooth } from '../../world/noise';
import type { MapDef, Obstacle } from '../types';
import { bareAt, CLIMB, COVE, DUNES, FLOOR, height, HIGH, LEDGE, MESA, PLANKS, RIVER, ROUND, SLOT, SPUR, stream } from './land';
import type { Line } from './path';

/** Where on a line an obstacle lies, in metres along it (from the end when negative). */
const on = (l: Line, m: number) => { const { x, z, turn } = l.at(m); return { x, z, turn }; };
const split = on(CLIMB, 72), notch = on(LEDGE, 40);

const obstacles: Obstacle[] = [
  { ...on(DUNES, 31), kind: 'waves', length: 23, width: 6.4, height: 0.26, wave: 5.8, name: 'Camel Backs', tip: 'Slowly. Let one wheel at a time find its hump.' },
  { ...on(DUNES, 92.5), kind: 'mud', length: 15, width: 7.5, depth: 0.36, posts: false, name: 'The Hollow', tip: 'Soft sand. Keep rolling, and do not spin the wheels.' },
  { ...beside(DUNES, 107, 3.4), kind: 'post' }, // the way bends right before and after the hollow, so its post is set by hand
  { ...on(DUNES, 126), kind: 'rocks', length: 13, width: 7, size: 0.26, count: 20, name: 'Ford of Broken Arches', tip: 'Low range, straight through the middle arch.' },
  { ...on(SLOT, 53), kind: 'steps', count: 7, tread: 1.55, width: 6, name: 'Mason\'s Stair', tip: 'The builders of the aqueduct cut these.' },
  { ...on(SLOT, 88), kind: 'lean', length: 12, width: 4, lean: 0.17, name: 'The Squeeze', tip: 'Fold your mirrors.' },
  { ...on(FLOOR, 21), kind: 'pool', length: 14, width: 6.4, depth: 0.62, name: 'Cold Pool', tip: 'Deeper than it looks. There are posts to winch from.' },
  { ...on(FLOOR, 60), kind: 'logs', count: 4, spacing: 3.5, radius: 0.15, width: 6, name: 'Driftwood', tip: 'The river brought it. Cross it square.' },
  { ...on(ROUND, 66), kind: 'lean', length: 17, width: 5, lean: -0.19, name: 'Leaning Ledge', tip: 'It tips toward the drop. Stay close to the tower.' },
  { x: PLANKS.x, z: PLANKS.z, turn: Math.PI / 2, kind: 'bridge', deck: 'planks', length: 2 * PLANKS.half - 2, width: 3.2, sag: 1.5, rail: 'own', name: 'The Long Planks', tip: 'You drove under this. Now over it, gently.' },
  { ...on(HIGH, 62), kind: 'mud', length: 19, width: 9, depth: 0.56, name: 'The Hourglass', tip: 'Deep, dry and patient. The winch is quicker than the shovel.' },
  { ...split, kind: 'gully', length: 6.4, width: 22, depth: 2.4 },
  { ...split, kind: 'bridge', deck: 'beams', length: 8, width: 2.8, name: 'The Split', tip: 'Two beams. Line up before you roll.' },
  { ...on(CLIMB, 121), kind: 'rocks', length: 17, width: 8, size: 0.36, count: 38, name: 'Marble Yard', tip: 'Lock the diffs and crawl.' },
  { ...notch, kind: 'gully', length: 5.2, width: 24, depth: 1.8 },
  { ...notch, kind: 'bridge', deck: 'logs', length: 7, width: 3.2, name: 'Broken Ledge', tip: 'Someone patched it with palm trunks.' },
  { ...beside(LEDGE, -7, 3.1), kind: 'post', name: 'The Last Pitch', tip: 'Steep. If it slips, there is a post at the top.' },
];
/** A place next to a line, `off` metres to the right of it. */
function beside(l: Line, m: number, off: number) { const p = on(l, m); return { ...p, x: p.x + Math.cos(p.turn) * off, z: p.z - Math.sin(p.turn) * off }; }

/** The way as waypoints. Where an obstacle lies it is taken in low range, with the winch ready on deep sand and at the last pitch. */
type Stop = MapDef['route'][number];
const drive = (l: Line, step: number, speed: number, from = 0, to = 0): Stop[] => l.every(step, from, to).map(({ x, z }) => {
  const near = obstacles.find((o) => Math.hypot(o.x - x, o.z - z) < ('length' in o ? o.length / 2 : 6) + 5);
  const slow = !!near || speed < 3, winch = !!near && ((near.kind === 'mud' && near.depth > 0.5) || near.kind === 'pool' || near.kind === 'post');
  return { x, z, speed: slow ? 2.4 : speed, ...(slow && { low: true }), ...(winch && { winch: true }) };
});

const desert: MapDef = {
  id: 'desert', name: 'Red Rock', blurb: 'A ford under a ruined aqueduct, a river gorge, and a plank bridge high above it',
  palette: {
    sun: 0xffeeda, ambientSky: 0xf0d2cc, ambientGround: 0xe0a083,
    skyZenith: 0xb4e0f2, skyMid: 0xd4eef7, skyHorizon: 0xf0f7f7, cloud: 0xffffff, fogNear: 0xe8ab9c, fogFar: 0xf2c2bd, fogSun: 0xffdfc8,
    fieldA: 0xf2c198, fieldB: 0xf0b88b, fieldC: 0x949c4c, dirt: 0xdb9d7c, shore: 0xecc6a0, rock: 0xd9937a, rockWarm: 0xe4a489, peak: 0xf0b090,
    track: 0xd0a592, waterShallow: 0x62d9df, waterDeep: 0x2f9fd2,
  },
  worn: 0xf4cfa6, pool: 0x5cc6c8,
  sun: [-0.7, 0.66, 0.4], sunIntensity: 3.3, ambientIntensity: 2.3, sunLean: 0.12,
  times: {
    dusk: { sun: [-0.86, 0.15, -0.3], ambientIntensity: 2.5, palette: { sun: 0xffa866, ambientSky: 0x7f84dc, ambientGround: 0x8a5a9a, skyZenith: 0x8a6cc4, skyMid: 0xe8829a, skyHorizon: 0xffb68c, cloud: 0xffa294, fogNear: 0x9a6aa8, fogFar: 0xf0a090, fogSun: 0xffb87c } },
    night: { palette: { sun: 0x8a86ff, ambientSky: 0x5a48c8, ambientGround: 0x4c2468, skyZenith: 0x24164a, skyMid: 0x48286e, skyHorizon: 0x7a4486, cloud: 0x4a3278, fogNear: 0x3a2258, fogFar: 0x5c3676, fogSun: 0x7a5aa8 } },
  },
  fog: { distance: 660, fade: 420, near: 180, far: 2200 }, clouds: 0.12,
  weather: { dust: 0.12, wind: 0.8 },
  start: { x: 65, z: 330, heading: 0.95 },
  opening: { from: [73.5, 3.4, 341.5], to: [22, 12, 222], fov: 42 },
  lookout: { x: MESA.x - 4, z: MESA.z + 6, turn: 0.4 },
  route: [
    ...drive(DUNES, 9, 4.6, 9, 4),
    ...drive(SLOT, 8, 3.6, 6),
    ...drive(FLOOR, 8, 4.2, 6),
    ...drive(ROUND, 8, 3.2, 6, 5),
    { x: PLANKS.x + 12, z: PLANKS.z, speed: 2.2, low: true }, { x: PLANKS.x, z: PLANKS.z, speed: 2.2, low: true }, { x: PLANKS.x - 12, z: PLANKS.z, speed: 2.2, low: true },
    ...drive(HIGH, 7, 3.6, 3),
    ...drive(CLIMB, 7, 3, 7),
    { x: -42, z: -217.75, speed: 3 },
    ...drive(LEDGE, 7, 3.2, 3),
    { x: MESA.x + 2, z: MESA.z + 1, speed: 2 },
  ],
  obstacles,
  finds: [
    { x: -47, z: 226, name: 'The Water Carrier\'s Spit' },
    { ...at(COVE, -1, 0), name: 'Shade under the Overhang' },
    { ...at(SPUR, -4, 0), name: 'The Balcony' },
  ],
  trail: [[150, 540], [120, 450], [86, 385], [65, 331], [46, 319], [28, 308], [16, 293], [13, 276], [25, 259], [17, 239], [6, 221], [-3, 205], [4, 189]],
  trailGrade: 0.36,

  height,
  water: { level: 0, x: 0, z: 118.5, width: 1600, depth: 327 }, beach: 1.1,

  cover(x, z, at) {
    const b = bareAt(x, z), s = stream(x, z), q = RIVER.near(x, z), out = Math.max(0, Math.min(Math.abs(s.off) - s.half, (q - 6) * 1.6)), n = fbm(x / 15 + 3, z / 15, 2);
    const slot = SLOT.near(x, z) < 9 && SLOT.t > 0.12, floor = slot || FLOOR.near(x, z) < 7 || COVE.near(x, z) < 6 || HIGH.near(x, z) < 8;
    const rock = Math.max(b * smooth(-0.55, -0.2, n + 0.9 * (1 - at.flat) + (CLIMB.near(x, z) < 40 || ROUND.near(x, z) < 9 ? 1 : 0)), smooth(0.80, 0.68, at.flat) * (s.off > 20 ? 0 : 1));
    const oasis = smooth(46, 14, out + 26 * noise(x / 30, z / 30 + 4)) * smooth(0.7, 2.5, out) * (1 - rock) * smooth(-0.12, 0.2, noise(x / 13 + 8, z / 13) + 0.55 * smooth(22, 5, out)) * (slot ? 0 : 1);
    const tufts = 0.5 * smooth(0.30, 0.52, noise(x / 19 - 6, z / 19)) * (1 - rock) * (floor ? 0 : 1);
    // over bare rock the way shows as a ragged band of blown sand
    const line = Math.min(CLIMB.near(x, z), LEDGE.near(x, z), ROUND.near(x, z), SPUR.near(x, z) + 0.5), worn = line < 4 ? 0.9 * smooth(2.3, 1.5, line + 0.8 * noise(x / 2.8, z / 2.8)) * smooth(-0.7, -0.3, noise(x / 8, z / 8 + 5)) : 0;
    return { grass: Math.max(oasis, tufts), hue: Math.max(oasis * 1.05, 0.16 + 0.3 * fbm(x / 80, z / 80 + 7, 2)), dirt: slot || (FLOOR.near(x, z) < 3 && FLOOR.t > 0.05) ? 0.8 : worn, rock };
  },
  soft: (x, z, at) => smooth(0.6, 0.8, at.flat) * (at.height < 1 ? 0.07 : SLOT.near(x, z) < 12 || FLOOR.near(x, z) < 8 || HIGH.near(x, z) < 6 ? 0.05 : at.trail < 2 ? 0.09 : 0.13),
  field: 'sand', deep: 'sand',
  grip: { cliff: { grip: 1.0, drag: 0.015 }, sand: { grip: 0.74, drag: 0.05 } },
  grass: { short: 0.22, tall: 0.55 },
  backdrop: { rock: -2000, peak: 9000, strata: 0.55 },
};
export default desert;

/** A place beside a line without its direction. */
function at(l: Line, m: number, off: number) { const { x, z } = beside(l, m, off); return { x, z }; }
