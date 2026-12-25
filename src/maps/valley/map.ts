import { clamp01, fbm, lerp, noise, smooth } from '../../world/noise';
import type { MapDef, Obstacle } from '../types';
import { along, CRAG, detourAt, gorgeAt, granite, height, joints, lakeRadius, SUN, upland, WAY, wayAt } from './land';

/** Puts an obstacle on the way, `s` metres from the start. */
const on = <T extends object>(s: number, o: T) => { const { x, z, heading } = along(s); return { x, z, turn: heading, ...o } as unknown as Obstacle; };
/** The bridge over the gorge spans the gap in the way. */
const LIP = WAY.findIndex((w, i) => i > 0 && w.s - WAY[i - 1].s > 6), A = WAY[LIP - 1], B = WAY[LIP];
export const BRIDGE = { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, turn: Math.atan2(A.x - B.x, A.z - B.z), length: 17, width: 3.6, sag: 0.35 };
/** A place beside the way, facing whoever comes up it. */
const at = (s: number, side: number) => { const p = along(s, side); return { x: p.x, z: p.z, turn: p.heading }; };

// How a careful driver takes each stretch: from here on, this fast, in low range, ready to winch.
const PACE: [number, number, boolean?, boolean?][] = [
  [0, 4.5], [14, 5.5], [50, 2.4, true], [100, 4], [114, 2.4, true, true], [138, 2.2, true], [160, 4], [190, 2.2, true], [211, 3.6], [230, 2, true], [254, 4], [300, 3], [330, 2.2, true], [376, 2.4, true],
  [424, 2.6], [452, 3.5], [465, 2.2, true], [520, 4], [550, 2.4, true, true], [576, 3.6], [612, 2.2, true], [632, 3.4], [655, 2.4, true],
];
const route: MapDef['route'] = [];
for (let s = 9; s < WAY[WAY.length - 1].s - 2;) {
  const [, speed, low = false, winch = false] = PACE.findLast((p) => s >= p[0])!, p = along(s), bend = Math.abs(Math.sin(along(s - 5).heading - along(s + 5).heading));
  if (s < A.s || s > B.s) route.push({ x: p.x, z: p.z, speed, low, winch });
  s += bend > 0.45 ? 6 : 10;
}
route.push({ x: 183, z: -343, speed: 2 });

const valley: MapDef = {
  id: 'valley', name: 'Autumn Valley', blurb: 'Through the aspens to the lake, up a flooded gorge and along the ledge',
  palette: {
    sun: 0xffe2bd, ambientSky: 0xb9b4ea, ambientGround: 0xa07a86,
    skyZenith: 0xa9d3ea, skyMid: 0xdbe2ea, skyHorizon: 0xffe0cf, cloud: 0xfff0e2, fogNear: 0xd9b3c4, fogFar: 0xf4c6c2, fogSun: 0xffdcae,
    fieldA: 0xf2b04e, fieldB: 0xe0a046, fieldC: 0xa9a045, dirt: 0xc98a62, shore: 0xdcbb9a, rock: 0xa19ba4, rockWarm: 0xb4a8a5, peak: 0xfbe9e8,
    track: 0xa8866f, waterShallow: 0x86dcdc, waterDeep: 0x2f9dbf,
  },
  sun: SUN, sunIntensity: 3.7, ambientIntensity: 2.2, sunLean: 0.42,
  fog: { distance: 760, fade: 520, near: 250, far: 2600 }, clouds: 0.35,
  weather: { leaves: 0.45, wind: 1 },
  start: { x: 0, z: 0, heading: -1.75 },
  opening: { from: [2.6, 1.7, 13.5], to: [7.4, 4.2, -30], fov: 38 },
  lookout: { x: CRAG.x, z: CRAG.z - 2, turn: 0.5 },
  route,
  // a worn track as far as the lake; from there on the rock shows none, and past the bridge `cover` wears one into the grass
  trail: [[-60, 560], [10, 430], [62, 330], [18, 220], [-14, 140], [14, 74], [-4, 34], [-9, 10], [0, 0], [9, -4], [12.5, -16], [8.5, -29], [2.5, -41], [-10, -56], [-31, -66], [-46, -80], [-49, -94], [-43, -108], [-31, -118], [-17, -122], [-4, -121], [9, -119], [24, -123]],

  obstacles: [
    on(68, { kind: 'waves', length: 18, width: 6, height: 0.26, wave: 6, name: 'Root Rollers', tip: 'Slow and straight. Let the wheels hang' }),
    on(94, { kind: 'logs', count: 3, spacing: 2.6, radius: 0.19, width: 6, name: 'Fallen Aspens', tip: 'One axle at a time' }),
    on(126, { kind: 'mud', length: 11, width: 8, depth: 0.55, posts: false, name: 'Moose Wallow', tip: 'Q for low range, E locks the diffs, F hooks the winch' }),
    // its own posts would stand where the way bends
    { kind: 'post', ...at(139, 3.7) }, { kind: 'post', ...at(113, 3.7) }, { kind: 'post', ...at(164, 3.7) },
    on(150.5, { kind: 'pool', length: 13, width: 13, depth: 0.7, posts: false, name: 'Drowned Log Road', tip: 'The logs roll. Keep to the middle' }),
    on(150.5, { kind: 'bridge', deck: 'logs', length: 14, width: 3.6, sag: 0.18 }),
    on(200.5, { kind: 'steps', count: 8, tread: 1.6, width: 5, name: 'Quarry Steps', tip: 'Low range, and let the engine hold her back' }),
    on(243, { kind: 'rocks', length: 16, width: 7, size: 0.3, count: 26, name: 'Whaleback Shelf', tip: 'Put a wheel on the stones, not between them' }),
    on(296, { kind: 'lean', length: 7, width: 4, lean: 0.03, name: "The Needle's Eye", tip: 'Tight, but you fit. Straighten up first' }),
    on(365, { kind: 'rocks', length: 13, width: 5.5, size: 0.36, count: 16, name: 'The Flooded Gorge', tip: 'The waterfall is straight ahead, the way out is on the right' }),
    on(408, { kind: 'steps', count: 7, tread: 1.6, width: 5, name: "Giant's Stairs", tip: 'Low range, steady throttle' }),
    on(479, { kind: 'waves', length: 19, width: 6, height: 0.36, wave: 7, name: 'Elk Wallows', tip: 'Deep holes, left and right in turn. Crawl through' }),
    { kind: 'bridge', deck: 'planks', rail: 'own', ...BRIDGE, name: 'Thunder Bridge', tip: 'Slow, and keep to the middle' },
    on(565, { kind: 'pool', length: 13, width: 9, depth: 0.75, name: 'Black Pool', tip: 'Deeper than it looks. The post is for the winch' }),
    on(624, { kind: 'gully', length: 6.4, width: 15, depth: 1.7 }),
    on(624, { kind: 'bridge', deck: 'logs', length: 7.6, width: 3.4, name: 'Spring Crossing', tip: 'Fresh logs over a wet cleft. Straight on' }),
    on(672, { kind: 'lean', length: 18, width: 6, lean: -0.15, name: 'The Long Ledge', tip: 'It leans toward the lake. Stay close to the wall' }),
    on(729, { kind: 'gully', length: 8, width: 14, depth: 2 }),
    on(729, { kind: 'bridge', deck: 'beams', length: 9, width: 2.8, name: 'Eagle Notch', tip: 'Line up first, then go' }),
    on(772, { kind: 'rocks', length: 12, width: 4.4, size: 0.28, count: 12, name: 'Rockfall' }),
    on(790, { kind: 'logs', count: 3, spacing: 2.6, radius: 0.13, width: 5.2, name: 'Storm Logs', tip: 'One axle at a time' }),
    on(886, { kind: 'rocks', length: 13, width: 5.5, size: 0.26, count: 20, name: 'The Crown', tip: 'Last stones before the lookout' }),
    { kind: 'post', ...at(851, 3.4), name: 'The Last Pitch', tip: 'Too steep? There is a post at the top' },
  ],
  finds: [{ x: -62, z: -163, name: 'Canoe Landing' }, { x: 149, z: -176, name: 'Behind the Falls' }, { x: 181, z: -209, name: "Trapper's Cabin" }],

  height,
  water: { level: 0, x: 20, z: -285, width: 600, depth: 400 }, beach: 1.5,

  cover(x, z, spot) {
    if (Math.abs(x) > 420 || z > 130 || z < -600) {
      const rock = smooth(0.80, 0.66, spot.flat), patch = smooth(0.42, 0.62, fbm(x / 34 + 9, z / 34, 3));
      return { grass: (1 - rock) * (1 - 0.72 * patch), hue: 0.22 + 0.7 * fbm(x / 95 - 5, z / 95, 3), dirt: patch * 0.75, rock };
    }
    const lake = lakeRadius(x, z), n = noise(x / 9, z / 9), wide = fbm(x / 15 + 4, z / 15, 2), { d, at: w } = wayAt(x, z);
    const shelf = granite(x, z) * smooth(1.34, 1.24, lake + 0.05 * wide), gorge = smooth(17, 11, gorgeAt(x, z) + 2 * n), r = Math.hypot(x - CRAG.x, z - CRAG.z);
    // bare granite on the shelf, round the gorge and on the crag; grass keeps to the treads of its steps and to the joints of the shelf
    const tread = smooth(0.90, 0.97, spot.flat + 0.05 * n), crag = smooth(CRAG.base + 4, CRAG.base - 10, r) * smooth(CRAG.top + 4, CRAG.top + 12, r) * (1 - tread * smooth(-0.5, -0.1, wide));
    const stone = Math.max(shelf * (1 - joints(x, z) * smooth(0, 0.32, wide)), gorge * (1 - tread * smooth(0.1, 0.35, wide)), crag);
    // banks in the meadow stay grass; the high ground breaks into rock sooner
    const loose = 0.12 * smooth(-138, -118, z) * smooth(60, 40, x), rock = Math.max(smooth(0.82 - loose, 0.70 - loose, spot.flat + 0.08 * wide), stone);
    // past the bridge the way is worn here and there, just enough to be read; not on the walls below the bridge, nor on their rim, from where it would run down
    const worn = w && w.leg >= 2 && w.y > 1.5 ? smooth(2.7, 1.7, d + 0.7 * n) * smooth(-0.55, -0.1, noise(x / 7 + 3, z / 7)) * smooth(1.2, 0.5, w.y - spot.height) * smooth(0.7, 0.88, spot.flat) : 0, side = 0.75 * smooth(1.9, 1.1, detourAt(x, z) + 0.8 * n) * smooth(-0.35, 0.05, noise(x / 6 + 9, z / 6));
    const patch = 0.7 * smooth(0.5, 0.68, fbm(x / 34 + 9, z / 34, 3)), dirt = Math.max(patch, 0.85 * worn, side), beach = 1 - smooth(1.08, 1.24, lake + 0.03 * n);
    return {
      grass: (1 - rock) * (1 - 0.96 * dirt) * (1 - beach) * (0.72 + 0.28 * fbm(x / 11, z / 11, 2)) * smooth(0.5, 1.2, spot.height),
      // the meadows are gold; under the aspens, in the hollow and on the high bog the grass is greener
      hue: 0.2 + 0.7 * fbm(x / 95 - 5, z / 95, 3) + 0.25 * smooth(1.7, 1.15, lake) + 0.12 * noise(x / 13, z / 13) + 0.3 * smooth(34, 12, Math.hypot(x + 42, z + 103)) + 0.22 * upland(x, z) * smooth(46, 18, Math.hypot(x - 138, z + 236)),
      dirt, rock: worn > 0.5 ? rock * lerp(1, 0.3, clamp01(worn)) : rock,
    };
  },
  soft: (x, z, at) => Math.max(at.trail < 2 ? 0.05 : 0.025, at.height < 1.2 && lakeRadius(x, z) < 1.3 && granite(x, z) < 0.3 ? 0.09 : 0) * smooth(0.6, 0.8, at.flat),
  field: 'grass', deep: 'mud',
  grass: { short: 0.30, tall: 0.62 },
  backdrop: { rock: 260, peak: 380, strata: 0.2, layers: 0.24 },
};
export default valley;
