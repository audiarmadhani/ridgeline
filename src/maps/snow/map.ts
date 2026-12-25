import { fbm, lerp, noise, smooth } from '../../world/noise';
import type { MapDef, Obstacle } from '../types';
import { cornice, FINDS, glacier, isleRadius, LAKE, lakeRadius, land, LOOKOUT, RIDGE, SUN } from './land';
import { LENGTH, mark, onTrack, trackPoint, type OnTrack, type Stage } from './track';

/** Places where stones and dry grass stick out of the snow. */
export const stony = (x: number, z: number) => smooth(0.34, 0.52, fbm(x / 38 + 21, z / 38 - 4, 2));

/** The start, in metres along the track. */
export const START = mark('start') + 20;
/** Where an arch of old ice stands over the climb out of the hollow. */
export const ARCH = mark('tarn') + 28;
const from = trackPoint(START);

/** Puts an obstacle on the track, `s` metres along it and `side` metres to the right. */
type Shape = Obstacle extends infer O ? (O extends Obstacle ? Omit<O, 'x' | 'z' | 'turn'> : never) : never;
const on = (s: number, o: Shape, side = 0) => { const p = trackPoint(s, side); return { ...o, x: p.x, z: p.z, turn: p.turn } as Obstacle; };
const obstacles: Obstacle[] = [
  on(mark('logs') + 4, { kind: 'logs', count: 3, spacing: 2.6, radius: 0.17, width: 5.4, name: 'Snowed-in Logs', tip: 'Slowly, one axle at a time' }),
  on(mark('moguls') + 2, { kind: 'waves', length: 18, width: 6, height: 0.3, wave: 6 }),
  on(mark('lead'), { kind: 'bridge', deck: 'planks', length: 12.4, width: 3.3, rail: true, sag: 0.12, name: 'The Open Lead', tip: 'Line up on the ice and roll across' }),
  on(mark('camppool'), { kind: 'pool', length: 10, width: 6, depth: 0.5, name: 'Camp Pool' }),
  on(RIDGE.s, { kind: 'lean', length: 19, width: 9, lean: 0, name: 'Pressure Ridge', tip: 'The lake pushed its ice up here. Take each fold square' }),
  on(mark('moraine') + 13, { kind: 'rocks', length: 13, width: 6, size: 0.26, count: 30, name: 'The Blue Gorge', tip: 'Low range over the stones' }),
  on(mark('stairs') + 9, { kind: 'steps', count: 13, tread: 1.1, width: 5, name: 'The Old Stairs' }),
  on(mark('crevasse'), { kind: 'bridge', deck: 'planks', length: 12.6, width: 3.2, rail: true, sag: 0.4, name: 'The Crevasse', tip: 'Straight on, and do not look down' }),
  on(mark('drift') + 7, { kind: 'mud', length: 15, width: 8, depth: 0.52, name: 'The Deep Drift', tip: 'Lock the diffs, or winch to the post' }),
  on(mark('runnel') - 1, { kind: 'gully', length: 6.4, width: 26, depth: 1.3 }),
  on(mark('runnel') - 1, { kind: 'bridge', deck: 'beams', length: 7.4, width: 3.0, name: 'Meltwater Runnel', tip: 'A wheel on each beam' }),
  on(mark('lean') + 2, { kind: 'lean', length: 20, width: 7, lean: 0.17, name: 'The Leaning Ledge', tip: 'Keep to the hill, no sudden moves' }),
  on(mark('debris') + 24, { kind: 'rocks', length: 20, width: 6.4, size: 0.34, count: 34, name: 'The Avalanche', tip: 'Pick a line between the blocks' }),
  on(mark('tarn') + 2, { kind: 'pool', length: 13, width: 7, depth: 0.72, name: 'Hollow Tarn', tip: 'Deep in the middle: have the winch ready' }),
  on(ARCH, { kind: 'waves', length: 13, width: 6, height: 0.24, wave: 6.5, name: 'The Ice Gate', tip: 'Under the arch, one wheel at a time' }),
  on(mark('turn') + 38, { kind: 'logs', count: 4, spacing: 3.1, radius: 0.16, width: 5.6 }),
  on(mark('pitch') + 7, { kind: 'post', name: 'The Last Pitch', tip: 'Steep: low range, locked, or winch to the post' }, 4.6),
  on(mark('pass') + 4, { kind: 'rocks', length: 14, width: 6, size: 0.28, count: 26, name: 'The Gate', tip: 'The pass is through. Pick your way over the scree' }),
  on(mark('pass') + 44, { kind: 'logs', count: 3, spacing: 3, radius: 0.16, width: 5.4 }),
];

const PACE: Record<Stage, { speed: number; low?: boolean }> = {
  pines: { speed: 4.2 }, ice: { speed: 3.6 }, isle: { speed: 3.6 }, gorge: { speed: 2.4, low: true }, glacier: { speed: 2.4, low: true }, drift: { speed: 2.4, low: true },
  ledge: { speed: 2.4, low: true }, debris: { speed: 2.2, low: true }, hollow: { speed: 2.4, low: true }, turns: { speed: 2.4, low: true }, crest: { speed: 2.4, low: true },
};
/** Stretches that ask for more care, or the winch: from, to, and how. */
const CARE: [number, number, { speed: number; low: boolean; winch?: boolean }][] = [
  [mark('logs') - 8, mark('logs') + 14, { speed: 2, low: true }],
  [mark('moguls') - 10, mark('moguls') + 14, { speed: 2, low: true }],
  [mark('lead') - 14, mark('lead') + 10, { speed: 2.2, low: true }],
  [RIDGE.s - 12, RIDGE.s + 11, { speed: 2.4, low: true }],
  [mark('camppool') - 9, mark('camppool') + 12, { speed: 2.4, low: true }],
];
const route: MapDef['route'] = [];
for (let s = START + 10; s < LENGTH - 9; s += 9) {
  const p = trackPoint(s), care = CARE.find(([a, b]) => s > a && s < b);
  route.push({ x: p.x, z: p.z, ...PACE[p.stage], ...care?.[2] });
}
route.push({ x: LOOKOUT.x + 8, z: LOOKOUT.z - 3, speed: 2, low: true });

const BARE: Record<Stage, number> = { pines: 0.02, ice: -9, isle: -0.1, gorge: 0.45, glacier: 0.1, drift: -9, ledge: 0, debris: -0.2, hollow: -0.2, turns: 0.05, crest: -0.16 };
/** Glare ice along the track, 0..1: long ragged islands stretched the way the tyres go, wandering from side to side. */
function polished(t: OnTrack) {
  if (BARE[t.stage] < -1 || t.d > t.half + 1) return 0;
  const across = t.d * t.side;
  const n = noise(t.s / 21, across / 5 + 4.4) + 0.45 * noise(t.s / 6, across / 1.8);
  return smooth(-0.14, 0.14, n + BARE[t.stage] - 0.55 * smooth(0.35, 1.05, t.d / t.half) - 0.75 * smooth(40, 14, Math.abs(t.s - START + 12)));
}

const snow: MapDef = {
  id: 'snow', name: 'Frozen Pass', blurb: 'Over the lake ice, up through a glacier and along the ledge to the pass',
  palette: {
    sun: 0xffdcc4, ambientSky: 0x8fd0fb, ambientGround: 0xb4cdf0,
    skyZenith: 0xa8dcf2, skyMid: 0xdfeef4, skyHorizon: 0xffdcd8, cloud: 0xfff4f2, fogNear: 0xb9def0, fogFar: 0xf8cfd2, fogSun: 0xffb6ac,
    // no earth shows on this map: `dirt` is glacier ice, on the walls of the gorge and polished along the way
    fieldA: 0xd3e9f5, fieldB: 0xecf5fa, fieldC: 0xf3ebf3, dirt: 0xabd8e8, shore: 0xdfeefa, rock: 0xa09aa4, rockWarm: 0xb0a5a6, peak: 0xf3f4fa,
    track: 0xa6d4ee, waterShallow: 0x8fd3e6, waterDeep: 0x3f93b8,
  },
  sun: SUN, sunIntensity: 3.0, ambientIntensity: 2.45, sunLean: 0.12,
  fog: { distance: 1250, fade: 700, near: 250, far: 2600 }, clouds: 0.3,
  weather: { snow: 0.35, wind: 0.6 },
  start: { x: from.x, z: from.z, heading: from.turn },
  opening: { from: [-4.5, 2.5, 257], to: [6, 19, 150], fov: 40 },
  lookout: { x: LOOKOUT.x, z: LOOKOUT.z, turn: 0.4 },
  route, obstacles,
  finds: FINDS.map(({ x, z, name }) => ({ x, z, name })),

  height: land,
  water: { level: 0, x: LAKE.x, z: LAKE.z, width: 380, depth: 240, frozen: true }, beach: 0,

  cover(x, z, at) {
    const t = onTrack(x, z), l = Math.min(lakeRadius(x, z), 9), i = isleRadius(x, z), n = fbm(x / 9, z / 9, 2), g = glacier(x, z);
    const near = t ? smooth(t.half + 1.5, t.half + 4, t.d) : 1, ashore = Math.max(smooth(0.99, 1.02, l), smooth(1.08, 1.02, i));
    // snow holds on wherever the rock leans back, so faces come out streaked
    const streak = x < -100 ? noise(z / 7, x / 46) : noise(x / 7, z / 46);
    const rock = smooth(0.70, 0.56, at.flat + 0.36 * fbm(x / 17, z / 17, 3) + 0.15 * streak + 0.06 * n) * near * ashore * (1 - cornice(x, z)) * (1 - smooth(0.1, 0.5, g.m));
    // the lookout's knoll is a snow slope with bare rock showing through its southern side
    const k = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z), knoll = k < 52 && z > LOOKOUT.z - 4 ? smooth(17, 23, k) * smooth(52, 38, k) * smooth(-0.10, 0.02, fbm(x / 21 + 3, z / 13, 2)) * near : 0;
    // blue ice: every steep side of the glacier, and long polished streaks across its back; the sides of the pressure ridges too
    const swept = g.m > 0.6 ? 0.75 * smooth(0.16, 0.42, noise(x / 26 + z / 60, z / 9 - x / 40)) : 0;
    const blue = g.m > 0.15 ? Math.max(smooth(0.93, 0.80, at.flat + 0.05 * n), swept) : l < 0.96 && i > 1.1 ? smooth(0.92, 0.80, at.flat + 0.04 * n) * smooth(-0.6, 0.1, at.height) : 0;
    const dirt = Math.max(blue, t ? polished(t) : 0);
    const tufts = stony(x, z) * (1 - rock) * (1 - dirt) * smooth(1.05, 1.2, l) * (1 - g.m);
    return { grass: 0.13 * tufts, hue: 0.56 + 0.7 * fbm(x / 80 - 5, z / 80, 2), dirt, rock: Math.max(rock, knoll) };
  },
  soft(x, z, at) {
    const t = onTrack(x, z), deep = lerp(0.24 + 0.1 * fbm(x / 30, z / 30, 2), 0.1, glacier(x, z).m);
    const packed = !t ? deep : t.stage === 'drift' ? 0.24 : t.d < t.half ? (t.stage === 'crest' ? 0.13 : 0.09) : 0.09 + (Math.max(0.09, deep) - 0.09) * smooth(t.half, t.half + 2, t.d);
    return packed * smooth(0.62, 0.8, at.flat) * smooth(0, 0.3, at.height);
  },
  field: 'snow', deep: 'snow',
  // glare ice under snow tyres: worse than earth, better than the lake
  beams: 0.28,
  grip: { dirt: { grip: 0.7, drag: 0.02 } },
  grass: { short: 0.18, tall: 0.5, color: 0xd8b78c, tint: 0.85 },
  backdrop: { rock: 9000, peak: -500, strata: 0.08 },
};
export default snow;
