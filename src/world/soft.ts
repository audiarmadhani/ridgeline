import { DataTexture, FloatType, LinearFilter, RedFormat, RepeatWrapping, Vector2 } from 'three/webgpu';
import { float, max, smoothstep, texture, uniform } from 'three/tsl';
import { clamp01 } from './noise';

/**
 * How far the ground has been pressed down by tyres, in metres; negative where it was pushed up beside them.
 * Tiles keep every mark for the whole session and are what the physics reads. The shader sees a square window
 * around the truck, stored so that moving it only rewrites the strip that comes into view.
 */
type N = any;
export const CELL = 0.15;
const N_CELLS = 384, TILE = 64;
export const WINDOW = N_CELLS * CELL; // 57.6 m
const tiles = new Map<number, Float32Array>();
const key = (i: number, j: number) => (Math.floor(i / TILE) + 4096) * 8192 + Math.floor(j / TILE) + 4096;
const mod = (v: number, n: number) => ((v % n) + n) % n;

const data = new Float32Array(N_CELLS * N_CELLS);
const tex = new DataTexture(data, N_CELLS, N_CELLS, RedFormat, FloatType);
tex.wrapS = tex.wrapT = RepeatWrapping; tex.minFilter = tex.magFilter = LinearFilter; tex.needsUpdate = true;

let ci = 1e9, cj = 1e9; // window centre, in cells
export const softCentre = uniform(new Vector2(1e6, 1e6));

const read = (i: number, j: number) => { const t = tiles.get(key(i, j)); return t ? t[mod(j, TILE) * TILE + mod(i, TILE)] : 0; };
function write(i: number, j: number, v: number) {
  const k = key(i, j);
  let t = tiles.get(k);
  if (!t) tiles.set(k, (t = new Float32Array(TILE * TILE)));
  t[mod(j, TILE) * TILE + mod(i, TILE)] = v;
  if (Math.abs(i - ci) < N_CELLS / 2 && Math.abs(j - cj) < N_CELLS / 2) { data[mod(j, N_CELLS) * N_CELLS + mod(i, N_CELLS)] = v; tex.needsUpdate = true; }
}

export function pressedAt(x: number, z: number) {
  const fx = x / CELL - 0.5, fz = z / CELL - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  if (!tiles.has(key(i, j)) && !tiles.has(key(i + 1, j + 1))) return 0;
  return (read(i, j) * (1 - u) + read(i + 1, j) * u) * (1 - v) + (read(i, j + 1) * (1 - u) + read(i + 1, j + 1) * u) * v;
}

/** Push a round footprint toward `depth`; a share of what it displaces piles up around the rim. */
export function press(x: number, z: number, radius: number, depth: number, rate: number) {
  if (depth < 0.004) return;
  const reach = Math.ceil((radius * 1.9) / CELL), i0 = Math.floor(x / CELL), j0 = Math.floor(z / CELL);
  for (let j = j0 - reach; j <= j0 + reach; j++) for (let i = i0 - reach; i <= i0 + reach; i++) {
    const d = Math.hypot((i + 0.5) * CELL - x, (j + 0.5) * CELL - z) / radius;
    if (d > 1.9) continue;
    const now = read(i, j), target = d < 1 ? depth * Math.sqrt(1 - d * d * 0.55) : -depth * 0.26 * (1 - Math.abs(d - 1.4) / 0.5);
    if (d < 1 ? now < target : d > 1.02 && now <= 0.01 && now > target) write(i, j, now + (target - now) * clamp01(rate));
  }
}

export function moveSoftWindow(x: number, z: number) {
  const ni = Math.round(x / CELL / 8) * 8, nj = Math.round(z / CELL / 8) * 8;
  if (ni === ci && nj === cj) return;
  const h = N_CELLS / 2, fresh = Math.abs(ni - ci) >= N_CELLS || Math.abs(nj - cj) >= N_CELLS;
  for (let j = nj - h; j < nj + h; j++) {
    const oldRow = !fresh && j >= cj - h && j < cj + h;
    for (let i = ni - h; i < ni + h; i++) {
      if (oldRow && i >= ci - h && i < ci + h) { i = ci + h - 1; continue; }
      data[mod(j, N_CELLS) * N_CELLS + mod(i, N_CELLS)] = read(i, j);
    }
  }
  ci = ni; cj = nj; softCentre.value.set(ci * CELL, cj * CELL); tex.needsUpdate = true;
}

/** Pressed depth for shaders; fades to zero at the edge of the window. */
export const pressedNode = (xz: N): N => {
  const from = xz.sub(softCentre).abs();
  return (texture(tex, xz.div(WINDOW)) as N).level(0).r.mul(smoothstep(float(WINDOW / 2 - 1), WINDOW / 2 - 5, max(from.x, from.y)));
};
