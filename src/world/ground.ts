import { Color, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three/webgpu';
import { Fn, cameraPosition, dot, float, max, mix, normalize, reflect, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl';
import { map } from '../maps/current';
import type { Surface } from '../maps/types';
import { palette } from '../look/palette';
import { skyTint } from '../look/skytint';
import { sunNode } from '../look/lights';
import { clamp01, noise, smooth } from './noise';
import { bilinear, dug, flatness, GRID, HALF, heightGrid, insideMap, SIZE, trailGrid, wadeAt, WATER_LEVEL } from './height';
import { pressedNode } from './soft';

const WATER = map.water?.level ?? 0, WORN = map.worn === undefined ? null : new Color(map.worn), LAYERS = map.backdrop.layers;
type N = any; // TSL's generated types fight composition; nodes are untyped at this boundary on purpose

// Land: R height in metres, G signed distance to the trail, B the same without its sign, A standing water.
// Cover, one texel per metre: R grass blades, G hue across the field colours, B dirt, A rock.
const land = new Float32Array(GRID * GRID * 4), cover = new Uint8Array(GRID * GRID * 4), softGrid = new Float32Array(GRID * GRID);
for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
  const x = i - HALF, z = j - HALF, k = j * GRID + i, at = { height: heightGrid[k], flat: flatness(x, z), trail: Math.abs(trailGrid[k]) };
  const c = map.cover(x, z, at);
  const bare = dug.bare[k] * smooth(0.55, 0.75, at.flat), mire = dug.mire[k], open = 1 - Math.max(bare, clamp01(mire * 6)); // grass that is left
  softGrid[k] = mire > 0 ? Math.max(mire, map.soft(x, z, at) * open) : map.soft(x, z, at);
  land.set([at.height, trailGrid[k], at.trail, Math.max(dug.wet[k], map.wet?.(x, z, at) ?? 0)], k * 4);
  cover.set([clamp01(c.grass) * open * 255, clamp01(c.hue) * 255, Math.max(clamp01(c.dirt), bare) * 255, clamp01(c.rock) * (mire > 0 ? open : 1 - bare * 0.7) * 255], k * 4);
}
const heightTex = new DataTexture(land, GRID, GRID, RGBAFormat, FloatType);
heightTex.minFilter = heightTex.magFilter = LinearFilter;
heightTex.needsUpdate = true;
const coverTex = new DataTexture(cover, GRID, GRID, RGBAFormat, UnsignedByteType);
coverTex.minFilter = coverTex.magFilter = LinearFilter;
coverTex.needsUpdate = true;
export const grassAt = (x: number, z: number) => {
  const i = Math.round(x + HALF), j = Math.round(z + HALF);
  return i < 0 || j < 0 || i >= GRID || j >= GRID ? 0 : cover[(j * GRID + i) * 4] / 255;
};

// Four tiling noises in one texture, so shaders never compute noise themselves.
const NT = 256, nd = new Uint8Array(NT * NT * 4);
for (let j = 0; j < NT; j++) for (let i = 0; i < NT; i++) {
  const u = i / NT, v = j / NT;
  const f = (p: number, o: number) => noise(u * p + o, v * p, p) * 0.6 + noise(u * p * 2, v * p * 2 + o, p * 2) * 0.28 + noise(u * p * 4 + o, v * p * 4, p * 4) * 0.12;
  const b = (n: number) => clamp01(0.5 + 0.62 * n) * 255;
  nd.set([b(f(4, 0)), b(f(8, 3)), b(f(16, 7)), b(f(32, 11))], (j * NT + i) * 4);
}
export const noiseTex = new DataTexture(nd, NT, NT, RGBAFormat, UnsignedByteType);
noiseTex.wrapS = noiseTex.wrapT = RepeatWrapping;
noiseTex.magFilter = LinearFilter; noiseTex.minFilter = LinearMipmapLinearFilter; noiseTex.generateMipmaps = true;
noiseTex.needsUpdate = true;

export const groundUV = (xz: N): N => xz.add(HALF + 0.5).div(GRID);
const landAt = (xz: N): N => (texture(heightTex, groundUV(xz)) as N).level(0);
export const groundHeight = (xz: N): N => (texture(heightTex, groundUV(xz)) as N).level(0).r;
export const groundCover = (xz: N): N => (texture(coverTex, groundUV(xz)) as N).level(0);

// The signed distance reads cleanly across the middle of the trail, but jumps from one side to the other further out
// and would pass through zero there. The unsigned one tells those places apart.
const nearTrail = (l: N, nudge: N): N => l.b.greaterThan(2.5).select(l.b.add(nudge), l.g.add(nudge).abs());
export const trailOffset = (xz: N): N => nearTrail(landAt(xz).toVar(), float(0));

/** How worn the trail is here, 0..1: two wheel tracks, ragged shoulders, and a grassy strip that comes and goes. */
export const trailWear = Fn(([xz]: [N]) => {
  const n = (texture(noiseTex, xz.div(13)) as N).level(0), f = (texture(noiseTex, xz.div(3.7)) as N).level(0);
  const d = nearTrail(landAt(xz).toVar(), n.g.sub(0.5).mul(0.5)) as N;
  const ragged = d.add(f.b.sub(0.5).mul(0.55)) as N;
  const tracks = smoothstep(0.62, 0.30, ragged.sub(0.92).abs()) as N;
  const strip = smoothstep(1.5, 1.1, ragged).mul(smoothstep(0.50, 0.62, (texture(noiseTex, xz.div(47)) as N).level(0).g)) as N;
  return max(tracks, strip);
}) as unknown as (xz: N) => N;

export const groundNormal = Fn(([xz]: [N]) => {
  const e = 1.0;
  const l = groundHeight(xz.sub(vec2(e, 0))), r = groundHeight(xz.add(vec2(e, 0)));
  const b = groundHeight(xz.sub(vec2(0, e))), f = groundHeight(xz.add(vec2(0, e)));
  return normalize(vec3(l.sub(r), 2 * e, b.sub(f)));
}) as unknown as (xz: N) => N;

/** The same, with the finer relief of tyre tracks. Only worth its cost close to the truck. */
export const pressedNormal = Fn(([xz]: [N]) => {
  const n = groundNormal(xz), e = 0.13;
  const dx = pressedNode(xz.add(vec2(e, 0))).sub(pressedNode(xz.sub(vec2(e, 0)))), dz = pressedNode(xz.add(vec2(0, e))).sub(pressedNode(xz.sub(vec2(0, e))));
  return normalize(n.add(vec3(dx.div(2 * e), 0, dz.div(2 * e))));
}) as unknown as (xz: N) => N;

/**
 * At sunset the sun barely grazes level ground, which turns it to mud. Leaning ground and grass normals
 * toward the sun keeps fields glowing while slopes still read. Both must use the same lean to blend.
 */
export const sunLean = uniform(map.sunLean);
const flatSun = vec3(sunNode.x, 0.25, sunNode.z) as N;
export const leanToSun = (n: N): N => normalize(n.add(flatSun.mul(sunLean)));

/** Colour of a grassy field at a point. Terrain and blades share it, which is what hides the seam. */
export const fieldColor = Fn(([xz, hue]: [N, N]) => {
  const broad = (texture(noiseTex, xz.div(170)) as N).g, fine = (texture(noiseTex, xz.div(23)) as N).b;
  const h: N = hue.add(broad.sub(0.5).mul(0.35)).add(fine.sub(0.5).mul(0.22));
  const a = mix(palette.fieldA, palette.fieldB, smoothstep(0.30, 0.55, h));
  const b = mix(a, palette.fieldC, smoothstep(0.55, 0.85, h));
  return b.mul(fine.mul(0.30).add(0.85));
}) as unknown as (xz: N, hue: N) => N;

/** Fronts of ledges are darker than their tops, on maps with a `worn` colour. */
export const steepShade = (up: N): N => smoothstep(0.45, 0.93, up).mul(0.3).add(0.7);

export const groundColor = Fn(([xz, y, n, pressed]: [N, N, N, N]) => {
  const c = groundCover(xz), l = landAt(xz).toVar() as N;
  const d = texture(noiseTex, xz.div(9)) as N, w = texture(noiseTex, xz.div(41)) as N, pebble = (texture(noiseTex, xz.div(2.3)) as N).a;
  const field = fieldColor(xz, c.g);
  const dirt = mix(palette.dirt.mul(0.92), palette.dirt.mul(1.10), d.b.mul(0.5).add(w.b.mul(0.5))).mul(smoothstep(0.68, 0.74, pebble).mul(0.10).add(1));
  // rock: two tones, plus bands that follow height on maps that want them
  const band = (texture(noiseTex, vec2(y.div(23).add(w.g.mul(LAYERS ? 0.07 : 0.3)), 0.37)) as N).b.sub(0.5) as N;
  let rock: N = mix(palette.rock, palette.rockWarm, smoothstep(0.35, 0.65, w.g)).mul(d.g.mul(0.10).add(0.95)).mul(band.mul(LAYERS ?? map.backdrop.strata * 0.45).add(1));
  // thin dark seams between the layers and upright joints across them, on faces only
  if (LAYERS) rock = rock.mul(smoothstep(0.05, 0.02, band.sub(0.14).abs()).add(smoothstep(0.03, 0.01, d.r.sub(0.62).abs()).mul(0.5)).min(1).mul(smoothstep(0.93, 0.78, n.y)).mul(LAYERS * 0.7).oneMinus());
  const edge = d.g.sub(0.5).mul(0.5) as N;
  if (WORN) rock = mix(rock.mul(steepShade(n.y)), vec3(WORN.r, WORN.g, WORN.b).mul(d.b.mul(0.16).add(0.92)), smoothstep(0.42, 0.58, c.b.add(edge)).mul(smoothstep(0.72, 0.9, n.y)).mul(0.8)); // blown sand does not stay on a wall
  let col: N = mix(field, dirt, max(smoothstep(0.46, 0.54, c.b.add(edge)), trailWear(xz)));
  const above = y.sub(WATER) as N;
  if (map.water && !map.water.frozen && map.beach > 0) {
    col = mix(palette.shore.mul(d.a.mul(0.12).add(0.94)), col, smoothstep(map.beach * 0.65, map.beach * 1.4, above.add(edge.mul(map.beach))));
  }
  col = mix(col, rock, smoothstep(0.46, 0.52, c.a.add(edge.mul(0.8)).add(pebble.sub(0.5).mul(0.12))));
  if (map.water && !map.water.frozen) col = mix(col.mul(0.62), col, smoothstep(0.05, 0.45, above)); // wet by the water, then lake bed
  col = mix(col, col.mul(palette.track), smoothstep(0.015, 0.13, pressed).mul(0.9));
  // standing water: dark, and it mirrors the sky, most of all in the bottom of ruts
  const wet = smoothstep(0.25, 0.75, l.a.add(d.b.sub(0.5).mul(0.7)).add(pressed.mul(2.2))).mul(smoothstep(0.02, 0.2, l.a)).toVar() as N;
  const eye = normalize(cameraPosition.sub(vec3(xz.x, y, xz.y))) as N;
  const shine = wet.mul(max(dot(eye, n), 0).oneMinus().pow(4).mul(0.42).add(0.03)) as N;
  col = mix(col.mul(wet.mul(smoothstep(0.75, 1, l.a).mul(0.2).add(0.5)).oneMinus()), skyTint(reflect(eye.negate(), normalize(mix(n, vec3(0, 1, 0), 0.6)))), shine);
  return col.mul(n.y.mul(0.15).add(0.85));
}) as unknown as (xz: N, y: N, n: N, pressed: N) => N;

/** How deep the mud of an obstacle is here, which drags at the wheels on top of being slippery. */
export const mireAt = (x: number, z: number) => (insideMap(x, z) ? bilinear(dug.mire, x, z) : 0);

/** What is under a tyre, for grip, dust and how far it sinks. */
export function groundAt(x: number, z: number, y: number): { surface: Surface; soft: number } {
  if (y < wadeAt(x, z) - 0.05) return { surface: 'water', soft: 0 };
  if (!insideMap(x, z)) return { surface: map.field, soft: 0 };
  const k = Math.round(z + HALF) * GRID + Math.round(x + HALF), soft = bilinear(softGrid, x, z);
  if (cover[k * 4 + 3] > 110) return { surface: 'cliff', soft: 0 };
  if (soft > 0.17) return { surface: map.deep, soft };
  if (map.water && y < WATER_LEVEL + map.beach * 0.9) return { surface: 'sand', soft };
  return { surface: cover[k * 4 + 2] > 120 || Math.abs(trailGrid[k]) < 1.5 ? 'dirt' : map.field, soft };
}
export { SIZE };
