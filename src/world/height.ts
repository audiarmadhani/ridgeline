import { map } from '../maps/current';
import { clamp01, lerp, smooth } from './noise';
import { covers, decksOf, settle, shape, stakesOf, wayOf } from './obstacles';

/**
 * The land, baked from the current map to a 1 m grid over the playable square; beyond it the map's height
 * function is used directly. Rendering, scattering and physics all read `heightAt`.
 */
export const SIZE = 1024, HALF = SIZE / 2, GRID = SIZE + 1;
const W = map.water;
export const WATER_LEVEL = W?.level ?? -1e6;
const onWater = (x: number, z: number) => !!W && Math.abs(x - W.x) < W.width / 2 && Math.abs(z - W.z) < W.depth / 2;
/** Surface of solid ice here, or far below when there is none. */
export const iceAt = (x: number, z: number) => (W?.frozen && onWater(x, z) ? WATER_LEVEL : -1e6);
const FAR = 20;

const line: [number, number][] = [];
const T = map.trail ?? [];
for (let i = 0; i < T.length - 1; i++) {
  const p0 = T[Math.max(0, i - 1)], p1 = T[i], p2 = T[i + 1], p3 = T[Math.min(T.length - 1, i + 2)];
  for (let s = 0; s < 24; s++) {
    const t = s / 24, t2 = t * t, t3 = t2 * t;
    const f = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
    line.push([f(0), f(1)]);
  }
}
if (T.length) line.push(T[T.length - 1]);

// The trail's own height: the land under it, dug out wherever it would be steeper than a trail may be. It never fills, so fords stay fords.
const profile = line.map(([x, z]) => Math.min(map.height(x, z), (map.height(x + 3, z) + map.height(x - 3, z) + map.height(x, z + 3) + map.height(x, z - 3)) / 4 + 0.6));
const GRADE = map.trailGrade ?? 0.34;
const run = (i: number) => Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) * GRADE;
for (let i = 1; i < line.length; i++) profile[i] = Math.min(profile[i], profile[i - 1] + run(i));
for (let i = line.length - 1; i > 0; i--) profile[i - 1] = Math.min(profile[i - 1], profile[i] + run(i));
for (let pass = 0; pass < 4; pass++) for (let i = 1; i < line.length - 1; i++) profile[i] = (profile[i - 1] + 2 * profile[i] + profile[i + 1]) / 4;

export const heightGrid = new Float32Array(GRID * GRID);
/**
 * Signed distance to the middle of the trail, 20 m at most. The sign tells the two sides apart, so it interpolates cleanly
 * across the centre. Each stretch of trail only visits the cells within its reach.
 */
export const trailGrid = new Float32Array(GRID * GRID).fill(FAR);
const trailHeight = new Float32Array(GRID * GRID), REACH = Math.ceil(FAR);
const cell = (v: number) => Math.min(SIZE, Math.max(0, Math.round(v + HALF)));
for (let s = 0; s < line.length - 1; s++) {
  const [ax, az] = line[s], [bx, bz] = line[s + 1], dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz;
  if (!len) continue;
  for (let j = cell(Math.min(az, bz) - REACH); j <= cell(Math.max(az, bz) + REACH); j++) for (let i = cell(Math.min(ax, bx) - REACH); i <= cell(Math.max(ax, bx) + REACH); i++) {
    const x = i - HALF, z = j - HALF, t = clamp01(((x - ax) * dx + (z - az) * dz) / len);
    const ex = ax + dx * t - x, ez = az + dz * t - z, d = Math.sqrt(ex * ex + ez * ez), k = j * GRID + i;
    if (d >= Math.abs(trailGrid[k])) continue;
    trailGrid[k] = dx * ez - dz * ex > 0 ? d : -d;
    trailHeight[k] = lerp(profile[s], profile[s + 1], t);
  }
}
for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
  const x = i - HALF, z = j - HALF, k = j * GRID + i, d = Math.abs(trailGrid[k]), y = trailHeight[k], h = map.height(x, z);
  // level across the trail, then out into the land; a deep cut gets wider banks
  const bank = Math.min(18.5, 9 + 2.2 * Math.max(0, h - y));
  heightGrid[k] = d < bank ? lerp(y - 0.1, h, smooth(2.2, bank, d)) : h;
}

export function bilinear(a: Float32Array, x: number, z: number) {
  const fx = Math.min(SIZE - 1e-3, Math.max(0, x + HALF)), fz = Math.min(SIZE - 1e-3, Math.max(0, z + HALF));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * GRID + i;
  return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + GRID] * (1 - u) + a[k + GRID + 1] * u) * v;
}

/** The map's obstacles, cut into the land. `dug` tells the ground what they left behind. */
export const obstacles = settle(map, line);
export const dug = { bare: new Float32Array(GRID * GRID), mire: new Float32Array(GRID * GRID), wet: new Float32Array(GRID * GRID) };
shape(obstacles, (x, z) => bilinear(heightGrid, x, z), heightGrid, dug, map.deep === 'mud', (x, z, r, visit) => {
  for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) visit(i - HALF, j - HALF, j * GRID + i);
});
export const pools = obstacles.filter((o) => o.kind === 'pool');
/** Surface of open water here, or far below when there is none. */
export function wadeAt(x: number, z: number) {
  let y = !W?.frozen && onWater(x, z) ? WATER_LEVEL : -1e6;
  for (const p of pools) if (p.water > y && ((x - p.x) ** 2 + (z - p.z) ** 2) < (p.a + p.b) ** 2 && covers([p], x, z, 0.3)) y = p.water;
  return y;
}

export const insideMap = (x: number, z: number, margin = 0) => Math.abs(x) < HALF - margin && Math.abs(z) < HALF - margin;
export const heightAt = (x: number, z: number) => (insideMap(x, z) ? bilinear(heightGrid, x, z) : map.height(x, z));
const trailApart = trailGrid.map(Math.abs);
/** Distance to the middle of the trail. The sign jumps far from it, so out there only the unsigned grid can be trusted. */
export const trailAt = (x: number, z: number) => { if (!insideMap(x, z)) return 1e9; const d = bilinear(trailApart, x, z); return d > 2.5 ? d : Math.abs(bilinear(trailGrid, x, z)); };

export const decks = decksOf(obstacles, heightAt);
export const stakes = stakesOf(obstacles, heightAt, wayOf(map, line), wayOf(map, []));
/** Something is in the way here: nothing should grow, stand or stop within `margin` metres of it. */
export const inObstacle = (x: number, z: number, margin = 0) => covers(obstacles, x, z, margin);

/** How far the ground falls away below (x, z) anywhere on a ring `r` metres around it. A stone must be sunk about that much, or part of it hangs in the air. */
export function fallAt(x: number, z: number, r: number) {
  const y = heightAt(x, z); let low = y;
  for (let k = 0; k < 8; k++) low = Math.min(low, heightAt(x + Math.cos(k * 0.7854) * r, z + Math.sin(k * 0.7854) * r));
  return y - low;
}

/** Up component of the surface normal: 1 is flat, 0 is a wall. */
export function flatness(x: number, z: number, e = 1.5) {
  const dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  return (2 * e) / Math.sqrt(dx * dx + dz * dz + 4 * e * e);
}
