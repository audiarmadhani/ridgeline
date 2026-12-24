import { clamp01, lerp } from '../../world/noise';

/**
 * The way through. The engine's own trail follows the lie of the land, and this way does not: it cuts, fills, drops and doubles back.
 * So the map lays its own: a bench at a chosen height, with the land on both sides shaped by the stage it runs through.
 */
export type Stage = 'pines' | 'ice' | 'isle' | 'gorge' | 'glacier' | 'drift' | 'ledge' | 'debris' | 'hollow' | 'turns' | 'crest';
interface Point { x: number; z: number; y: number; half: number; stage: Stage; tag?: string }
const P = (stage: Stage, half: number, list: [number, number, number, string?][]): Point[] => list.map(([x, z, y, tag]) => ({ x, z, y, half, stage, tag }));

const POINTS: Point[] = [
  ...P('pines', 3.2, [[58, 330, 37], [22, 290, 33], [-2, 256, 31, 'start'], [-11, 233, 28.2], [-30, 210, 22.8, 'logs'], [-56, 195, 17], [-72, 175, 11.4, 'moguls'], [-66, 153, 5.8], [-56, 137, 0.8]]),
  ...P('ice', 5, [[-49, 122, -1.4], [-42, 106, -0.9, 'lead'], [-34, 89, -1.1]]),
  ...P('isle', 3.8, [[-25, 76, 1.9], [-12, 66, 2.8, 'camp'], [-9, 52, 2.9, 'camppool'], [-20, 41, 2.7], [-36, 34, 0.7]]),
  ...P('ice', 5, [[-50, 26, -1.5], [-68, 8, -1.6]]),
  ...P('gorge', 3.3, [[-81, -11, 0.7, 'moraine'], [-93, -29, 3.4], [-90, -47, 6.6, 'chamber'], [-102, -63, 10.2], [-121, -73, 14.0, 'stairs'], [-133, -90, 18.6]]),
  ...P('glacier', 4.2, [[-131, -109, 20.4, 'crevasse'], [-123, -126, 21.6]]),
  ...P('drift', 5, [[-107, -133, 21.8, 'drift'], [-90, -124, 21.6]]),
  ...P('ledge', 3.9, [[-73, -112, 21.2, 'runnel'], [-52, -100, 20.4, 'falls'], [-28, -89, 18.6], [-3, -81, 17, 'lean'], [22, -76, 15.8]]),
  ...P('debris', 3.0, [[41, -71, 15, 'debris'], [56, -77, 15.2], [71, -72, 14.8], [86, -75, 14.2]]),
  ...P('hollow', 4.6, [[104, -82, 13.8, 'tarn'], [122, -87, 14.8]]),
  ...P('turns', 4.0, [[143, -98, 19.6], [153, -117, 25.6, 'turn'], [142, -136, 30.4], [118, -143, 31.6, 'shelf'], [100, -156, 32.8, 'pitch'], [98, -174, 39.2], [112, -190, 45.4], [129, -204, 50.8]]),
  ...P('crest', 4.2, [[134, -223, 55.8, 'pass'], [121, -240, 59.2], [102, -248, 62.4], [82, -245, 65.6], [64, -236, 68]]),
];

/** How steeply the land may rise above the track and fall below it, by stage. */
const SHAPE: Record<Stage, [number, number]> = {
  pines: [0.9, 0.72], ice: [0.95, 0.72], isle: [0.7, 0.6], gorge: [3.4, 0.72], glacier: [1.1, 0.6], drift: [0.8, 0.5], ledge: [1.5, 0.9], debris: [0.95, 0.72], hollow: [0.8, 0.5], turns: [1.1, 0.72], crest: [0.55, 0.72],
};

interface Sample { x: number; z: number; y: number; half: number; stage: Stage; s: number; wall: number; fall: number }
const spline = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const LINE: Sample[] = [], TAGS = new Map<string, number>();
for (let i = 0; i < POINTS.length - 1; i++) {
  const a = POINTS[Math.max(0, i - 1)], b = POINTS[i], c = POINTS[i + 1], d = POINTS[Math.min(POINTS.length - 1, i + 2)];
  for (let k = 0; k < 10; k++) {
    const t = k / 10, x = spline(a.x, b.x, c.x, d.x, t), z = spline(a.z, b.z, c.z, d.z, t), last = LINE[LINE.length - 1];
    const s = last ? last.s + Math.hypot(x - last.x, z - last.z) : 0;
    if (!k && b.tag) TAGS.set(b.tag, s);
    LINE.push({ x, z, y: spline(a.y, b.y, c.y, d.y, t), half: lerp(b.half, c.half, t), wall: lerp(SHAPE[b.stage][0], SHAPE[c.stage][0], t), fall: lerp(SHAPE[b.stage][1], SHAPE[c.stage][1], t), stage: b.stage, s });
  }
}
{ const e = POINTS[POINTS.length - 1], l = LINE[LINE.length - 1]; LINE.push({ ...e, wall: SHAPE[e.stage][0], fall: SHAPE[e.stage][1], s: l.s + Math.hypot(e.x - l.x, e.z - l.z) }); }

/** Metres from the middle of the track at which it stops shaping the land. */
export const REACH = 28;
// Which segments can matter in each 16 m cell, so most of the map costs one lookup.
const CELL = 16, SIDE = 80, cells: number[][] = [];
for (let i = 0; i < LINE.length - 1; i++) {
  const a = LINE[i], b = LINE[i + 1], x0 = Math.min(a.x, b.x) - REACH, x1 = Math.max(a.x, b.x) + REACH, z0 = Math.min(a.z, b.z) - REACH, z1 = Math.max(a.z, b.z) + REACH;
  for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) (cells[(cz + SIDE / 2) * SIDE + cx + SIDE / 2] ??= []).push(i);
}

export interface OnTrack { /** Metres from the middle, and which side: + is to the right going up. */ d: number; side: number; y: number; half: number; s: number; stage: Stage; /** Slopes the land may take above and below the track. */ wall: number; fall: number }
/** Where a point lies along the track, or null when it is out of reach. */
export function onTrack(x: number, z: number): OnTrack | null {
  const cx = Math.floor(x / CELL) + SIDE / 2, cz = Math.floor(z / CELL) + SIDE / 2;
  const near = cx < 0 || cz < 0 || cx >= SIDE || cz >= SIDE ? undefined : cells[cz * SIDE + cx];
  if (!near) return null;
  let best = REACH * REACH, at = -1, u = 0;
  for (const i of near) {
    const a = LINE[i], b = LINE[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = clamp01(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
    const ex = a.x + dx * t - x, ez = a.z + dz * t - z, d = ex * ex + ez * ez;
    if (d < best) { best = d; at = i; u = t; }
  }
  if (at < 0) return null;
  const a = LINE[at], b = LINE[at + 1];
  const side = (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) > 0 ? 1 : -1;
  return { d: Math.sqrt(best), side, y: lerp(a.y, b.y, u), half: lerp(a.half, b.half, u), s: lerp(a.s, b.s, u), stage: a.stage, wall: lerp(a.wall, b.wall, u), fall: lerp(a.fall, b.fall, u) };
}

export const LENGTH = LINE[LINE.length - 1].s;
/** Distance along the track of a tagged point. */
export const mark = (tag: string) => { const s = TAGS.get(tag); if (s === undefined) throw new Error(`no mark ${tag}`); return s; };
/** The stretches of a stage, as [from, to] along the track. */
export function stretches(stage: Stage) {
  const out: [number, number][] = [];
  LINE.forEach((l, i) => { if (l.stage !== stage) return; if (!i || LINE[i - 1].stage !== stage) out.push([l.s, l.s]); out[out.length - 1][1] = LINE[Math.min(LINE.length - 1, i + 1)].s; });
  return out;
}
/** A point `s` metres along the track, moved `side` metres to the right. `turn` faces up the track. */
export function trackPoint(s: number, side = 0) {
  let i = 1; while (i < LINE.length - 1 && LINE[i].s < s) i++;
  const a = LINE[i - 1], b = LINE[i], t = clamp01((s - a.s) / (b.s - a.s)), l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
  return { x: lerp(a.x, b.x, t) - dz * side, z: lerp(a.z, b.z, t) + dx * side, y: lerp(a.y, b.y, t), stage: a.stage, turn: Math.atan2(-dx, -dz) };
}
