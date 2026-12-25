import { Color, Vector3, type BufferGeometry } from 'three/webgpu';
import { crown, type Clump, type Leaves, type Shade } from './crown';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { column, Mesher, tube, type Plant } from './mesher';
import { lerp, Rng, smooth } from './rng';

/** The lower storeys of a rainforest. Each maker returns one family of models that share a material; all of them take their tint from the instance. */

const UP = new Vector3(0, 1, 0);
const plant = (flutter: number, phase: number): Plant => ({ leaf: 1, sway: 0, flutter, phase });

/** A line that leaves `root` at `rise` radians above level and bends down by `curl` radians over its length. */
function arch(root: Vector3, angle: number, rise: number, curl: number, len: number, steps: number) {
  const out = new Vector3(Math.cos(angle), 0, Math.sin(angle)), side = new Vector3(-out.z, 0, out.x), points = [root.clone()];
  for (let i = 0; i < steps; i++) { const a = rise - (curl * (i + 0.5)) / steps; points.push(points[i].clone().addScaledVector(out, (Math.cos(a) * len) / steps).addScaledVector(UP, (Math.sin(a) * len) / steps)); }
  const at = (s: number) => { const f = Math.min(steps - 1e-4, Math.max(0, s * steps)), i = Math.floor(f); return points[i].clone().lerp(points[i + 1], f - i); };
  return { out, side, at };
}

interface Blade { angle: number; rise: number; curl: number; len: number; width: number; steps: number; dark: Color; light: Color; /** Half width along the leaf, 0 to 1. */ shape: (s: number) => number; fold?: number; phase: number }
/** One broad leaf, folded along its rib. */
function leaf(m: Mesher, root: Vector3, b: Blade) {
  const { out, side, at } = arch(root, b.angle, b.rise, b.curl, b.len, b.steps), fold = b.fold ?? 0.35, c = new Color();
  let last: number[] = [];
  for (let i = 0; i <= b.steps; i++) {
    const s = i / b.steps, w = b.width * b.shape(s), p = at(s), n = out.clone().multiplyScalar(0.5 * s).add(UP);
    const put = (k: number) => m.vertex(p.clone().addScaledVector(side, k * w).addScaledVector(UP, Math.abs(k) * w * (i === b.steps ? 0 : fold)), n.clone().addScaledVector(side, -k * 0.35), c.copy(b.dark).lerp(b.light, k ? 0.35 + 0.65 * s : 0.12 + 0.4 * s), plant(0.05 * s * s, b.phase));
    const row = [put(-1), put(0), put(1)];
    if (i) { m.tri(last[0], last[1], row[0]); m.tri(last[1], row[1], row[0]); m.tri(last[1], last[2], row[1]); m.tri(last[2], row[2], row[1]); }
    last = row;
  }
}

/** A feather leaf: leaflets to both sides of an arching rib. */
function plume(m: Mesher, root: Vector3, angle: number, rise: number, curl: number, len: number, width: number, pairs: number, dark: Color, light: Color, phase: number) {
  const { out, side, at } = arch(root, angle, rise, curl, len, 6), step = 0.92 / pairs, c = new Color();
  for (let k = 0; k < pairs; k++) {
    const s = 0.07 + k * step, w = width * Math.sin(Math.PI * lerp(0.17, 0.94, k / pairs)) ** 0.8, a = at(s), b = at(s + step * 1.2), tip = at(Math.min(1, s + 0.13));
    const e = m.vertex(a, out.clone().multiplyScalar(0.4 * s).add(UP), c.copy(dark).lerp(light, s * 0.35), plant(0.05 * s * s, phase)), f = m.vertex(b, out.clone().multiplyScalar(0.4 * s).add(UP), c, plant(0.05 * s * s, phase));
    for (const d of [-1, 1]) {
      const t = m.vertex(tip.clone().addScaledVector(side, d * w).addScaledVector(UP, -w * 0.34), side.clone().multiplyScalar(d * 0.5).add(UP), c.copy(dark).lerp(light, 0.6 + 0.4 * s), plant(0.06 * s, phase));
      if (d > 0) m.tri(e, t, f); else m.tri(e, f, t);
    }
  }
}

const family = (forms: { grow: (lod: number) => Mesher; height: number; radius: number; trunkRadius?: number }[], lods: number, sway: (y: number) => number, glow = 0.9, shadowLift = 0.6): Model[] => {
  const material = foliageMaterial({ glow, shadowLift, underside: 0.8 });
  return forms.map(({ grow, height, radius, trunkRadius }) => ({ lods: Array.from({ length: lods }, (_, l): BufferGeometry => grow(l).build(sway)), material, height, radius, trunkRadius }));
};

// ---- Understorey trees: a wall of leaves from the ground up ------------------------------------------------------------
const TREE: Shade = { lit: new Color(0x6fae3e), dim: new Color(0x0d3a28) };
const BARK = new Color(0x7d6d5c), MOSS = new Color(0x567a38), AIR = [new Color(0x2f6a34), new Color(0x9cc455)], BLOOM = new Color(0xe0503a);
interface Tree { seed: number; height: number; radius: number; trunk: number; clumps: number; low: number }
const TREES: Tree[] = [
  { seed: 41, height: 10.5, radius: 3.0, trunk: 0.17, clumps: 7, low: 0.28 },
  { seed: 58, height: 7.6, radius: 3.3, trunk: 0.15, clumps: 6, low: 0.3 },
  { seed: 73, height: 14.0, radius: 3.2, trunk: 0.22, clumps: 7, low: 0.42 },
];
const TREE_LEAVES: Leaves[] = [
  { count: 520, size: 0.3, sides: [4, 5], contrast: 0.1, loose: 0.34, long: 1.45, pointed: true, body: { rings: 2, sides: 7, size: 0.74, tone: 0.6 } },
  { count: 140, size: 0.52, sides: [4, 4], contrast: 0.09, loose: 0.24, long: 1.35, pointed: true, body: { rings: 2, sides: 5, size: 0.84, tone: 0.74 } },
  { count: 16, size: 0.85, sides: [4, 4], contrast: 0.06, loose: 0.12, long: 1.2, pointed: true, body: { rings: 1, sides: 5, size: 1.04, tone: 0.92 } },
];
function tree(f: Tree, lod: number) {
  const rng = new Rng(f.seed), m = new Mesher(), clumps: Clump[] = [], bend = rng.range(0.3, 0.8);
  const axis = (y: number) => new Vector3(Math.sin((y / f.height) * 2.6) * bend, y, Math.sin((y / f.height) * 1.7) * bend * 0.7);
  for (let i = 0; i < f.clumps; i++) {
    const t = i / (f.clumps - 1), a = i * 2.4 + rng.jitter(0.4), r = f.radius * lerp(0.62, 0.52, t) * rng.range(0.85, 1.12), h = r * rng.range(0.62, 0.8), off = f.radius * lerp(0.46, 0.05, t ** 2) * rng.range(0.85, 1.1);
    const c = axis(lerp(f.height * f.low + h * 0.4, f.height - h, t)); c.x += Math.cos(a) * off; c.z += Math.sin(a) * off;
    clumps.push({ c, r: new Vector3(r, h, r) });
  }
  const heights = lod === 2 ? [-0.4, f.height * 0.7] : lod ? [-0.4, f.height * 0.3, f.height * 0.85] : [-0.4, 0.5, f.height * 0.2, f.height * 0.5, f.height * 0.9];
  tube(m, heights.map((y) => ({ p: axis(y), r: f.trunk * lerp(1.25, 0.4, Math.max(0, y) / f.height), c: BARK.clone().lerp(MOSS, 0.6 * smooth(f.height * 0.5, 0, y)) })), lod === 2 ? 3 : lod ? 4 : 6);
  crown(m, clumps, TREE_LEAVES[lod], TREE, f.seed);
  // epiphytes: rosettes sitting on the trunk, one in three with a flower
  if (lod < 2) for (let i = 0; i < 3; i++) {
    const p = axis(lerp(1.4, f.height * (f.low + 0.12), i / 2)), a = rng.next() * 6.28; p.x += Math.cos(a) * f.trunk; p.z += Math.sin(a) * f.trunk;
    for (let k = 0; k < (lod ? 4 : 8); k++) leaf(m, p, { angle: a + (k % 2 ? 1 : -1) * k * 0.24, rise: rng.range(0.5, 1.2), curl: 1.4, len: rng.range(0.4, 0.62), width: 0.055 * (lod ? 1.6 : 1), steps: lod ? 1 : 2, dark: AIR[0], light: i === 1 && k < 2 ? BLOOM : AIR[1], shape: (s) => 1 - s * 0.95, phase: rng.next() });
  }
  return m;
}
/** Slim broadleaf trees of 7 to 14 m whose leaves begin a couple of metres above the ground. */
export const createUnderstorey = () => family(TREES.map((f) => ({ grow: (l: number) => tree(f, l), height: f.height, radius: f.radius, trunkRadius: f.trunk * 1.2 })), 3, (y) => 0.0022 * y * y, 0.9, 1.6);

// ---- Tree ferns ----------------------------------------------------------------------------------------------------------
const FROND = [new Color(0x174a2a), new Color(0x7fbb48)], FIBRE = [new Color(0x3a2a22), new Color(0x6a4a34)];
interface Fern { seed: number; trunk: number; reach: number; fronds: number }
const FERNS: Fern[] = [{ seed: 5, trunk: 3.4, reach: 2.5, fronds: 16 }, { seed: 13, trunk: 5.2, reach: 2.8, fronds: 17 }, { seed: 23, trunk: 0.15, reach: 2.0, fronds: 13 }];
function treeFern(f: Fern, lod: number) {
  const rng = new Rng(f.seed), m = new Mesher(), lean = rng.range(0.25, 0.6), count = Math.round(f.fronds * [1, 0.75, 0.55][lod]);
  const axis = (t: number) => new Vector3(lean * t * t, f.trunk * t, 0);
  if (f.trunk > 1) {
    const rings = [7, 3, 1][lod];
    column(m, Array.from({ length: rings + 1 }, (_, i) => { const t = lerp(-0.08, 1, i / rings), r = lerp(0.2, 0.12, Math.max(0, t)) * (i % 2 ? 1.12 : 1); return { p: axis(t), r: () => r, c: () => FIBRE[i % 2].clone() }; }), [7, 5, 3][lod]);
  }
  for (let i = 0; i < count; i++) {
    const t = i / count, a = i * 2.39996 + rng.jitter(0.2), len = f.reach * rng.range(0.9, 1.1);
    plume(m, axis(1), a, lerp(1.15, 0.35, t) + rng.jitter(0.08), lerp(1.7, 1.35, t), len, len * 0.24 * (lod === 2 ? 1.3 : 1), [12, 6, 3][lod], FROND[0], FROND[1], rng.next());
  }
  return m;
}
/** Two tree ferns, and a big fern without a trunk. */
export const createTreeFerns = () => family(FERNS.map((f) => ({ grow: (l: number) => treeFern(f, l), height: f.trunk + f.reach * 0.7, radius: f.reach * 0.9, trunkRadius: 0.16 })), 3, (y) => 0.006 * y * y);

// ---- Bananas and heliconias ----------------------------------------------------------------------------------------------
const PALE = [new Color(0x2f7a34), new Color(0xa6d050)], STALK = [new Color(0x7c8a3c), new Color(0x5a6a34)], RED = [new Color(0xd8352a), new Color(0xf59a30)];
const paddle = (s: number) => Math.min(1, 0.12 + 4.2 * s) * (s > 0.72 ? Math.sqrt(Math.max(0, 1 - ((s - 0.72) / 0.29) ** 2)) : 1);
function banana(lod: number) {
  const rng = new Rng(31), m = new Mesher(), n = lod ? 7 : 10, top = 1.9;
  tube(m, [{ p: new Vector3(0, -0.2, 0), r: 0.17, c: STALK[1] }, { p: new Vector3(0.04, top * 0.6, 0), r: 0.13, c: STALK[0] }, { p: new Vector3(0.06, top, 0), r: 0.08, c: STALK[0] }], lod ? 4 : 7);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    leaf(m, new Vector3(0.06, top - 0.1, 0), { angle: i * 2.39996 + rng.jitter(0.3), rise: lerp(1.35, 0.55, t), curl: lerp(0.9, 1.9, t), len: rng.range(1.9, 2.6), width: rng.range(0.3, 0.38), steps: lod ? 3 : 7, dark: PALE[0], light: PALE[1], shape: paddle, fold: 0.3, phase: rng.next() });
  }
  return m;
}
function heliconia(lod: number) {
  const rng = new Rng(37), m = new Mesher(), stems = lod ? 5 : 8;
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4, foot = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.12 + 0.05 * i), h = rng.range(0.7, 1.3), top = foot.clone().multiplyScalar(1.6).setY(h);
    tube(m, [{ p: foot, r: 0.03, c: STALK[1] }, { p: top, r: 0.02, c: STALK[0] }], 3);
    for (let k = 0; k < 2; k++) leaf(m, top, { angle: a + (k ? 1.1 : -1.1) + rng.jitter(0.4), rise: rng.range(0.9, 1.25), curl: rng.range(1.1, 1.6), len: rng.range(1.0, 1.45), width: rng.range(0.16, 0.21), steps: lod ? 2 : 5, dark: PALE[0], light: PALE[1], shape: paddle, fold: 0.3, phase: rng.next() });
    if (i % 3 === 0) for (let k = 0; k < (lod ? 3 : 6); k++) { // the flower: a zigzag of red boats
      const p = top.clone().add(new Vector3(0, 0.12 + k * (lod ? 0.18 : 0.09), 0));
      leaf(m, p, { angle: a + (k % 2) * Math.PI, rise: 0.75, curl: -0.2, len: 0.24 - 0.018 * k, width: 0.05, steps: 1, dark: RED[0], light: RED[1], shape: (s) => 1 - s, fold: 0.6, phase: 0.3 });
    }
  }
  return m;
}
/** [0] banana, 3.5 m; [1] heliconia with red flowers, 2 m. */
export const createBananas = () => family([{ grow: banana, height: 3.7, radius: 1.8 }, { grow: heliconia, height: 2.1, radius: 1.2 }], 2, (y) => 0.02 * y * y);

// ---- Big leaves on the ground ----------------------------------------------------------------------------------------------
const EAR = [new Color(0x1f6238), new Color(0x74b04c)];
const heart = (s: number) => (s < 0.22 ? lerp(0.62, 1, s / 0.22) : Math.max(0, Math.cos(((s - 0.22) / 0.78) * 1.5708)) ** 0.75);
/** Elephant ears: heart-shaped leaves hanging from tall stalks. */
function ears(lod: number) {
  const rng = new Rng(43), m = new Mesher(), n = lod ? 6 : 9;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, t = i / n, stalk = arch(new Vector3(), a, lerp(1.45, 0.75, t), 0.5, lerp(1.25, 0.75, t) * rng.range(0.9, 1.1), 3), top = stalk.at(1);
    tube(m, [{ p: new Vector3(), r: 0.026, c: STALK[1] }, { p: stalk.at(0.55), r: 0.02, c: STALK[0] }, { p: top, r: 0.014, c: STALK[0] }], 3);
    leaf(m, top.clone().addScaledVector(stalk.out, -0.12), { angle: a + rng.jitter(0.25), rise: rng.range(-0.25, 0.1), curl: rng.range(0.6, 1.0), len: rng.range(0.75, 1.05), width: rng.range(0.32, 0.42), steps: lod ? 2 : 5, dark: EAR[0], light: EAR[1], shape: heart, fold: 0.22, phase: rng.next() });
  }
  return m;
}
/** A rosette of long straps, like a bird's nest fern. */
function nest(lod: number) {
  const rng = new Rng(47), m = new Mesher(), n = lod ? 9 : 16;
  for (let i = 0; i < n; i++) { const t = i / n; leaf(m, new Vector3(), { angle: i * 2.39996, rise: lerp(1.35, 0.5, t), curl: lerp(0.8, 1.5, t), len: rng.range(0.85, 1.2), width: rng.range(0.085, 0.12), steps: lod ? 2 : 4, dark: PALE[0], light: PALE[1], shape: (s) => Math.sin(Math.PI * lerp(0.2, 1, s)) ** 0.6, fold: 0.4, phase: rng.next() }); }
  return m;
}
/** [0] elephant ears, [1] nest fern. About a metre high. */
export const createBigLeaves = () => family([{ grow: ears, height: 1.5, radius: 1.2 }, { grow: nest, height: 1.0, radius: 0.9 }], 2, (y) => 0.05 * y * y);

// ---- Water's edge ------------------------------------------------------------------------------------------------------------
const REED = [new Color(0x3c6b34), new Color(0xa8bf5a)], PAD = [new Color(0x2f7a48), new Color(0x7cc060)], PETAL = [new Color(0xf28aa8), new Color(0xfff0ea)];
function reeds(lod: number) {
  const rng = new Rng(53), m = new Mesher(), n = lod ? 13 : 26;
  for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 0.55 * Math.sqrt((i + 0.5) / n); leaf(m, new Vector3(Math.cos(a) * r, -0.5, Math.sin(a) * r), { angle: a, rise: rng.range(1.3, 1.52), curl: rng.range(0.15, 0.75), len: rng.range(1.7, 2.7), width: 0.028 * (lod ? 1.8 : 1), steps: lod ? 1 : 3, dark: REED[0], light: REED[1], shape: (s) => 1 - s * 0.97, phase: rng.next() }); }
  return m;
}
/** Lily pads: flat discs with a notch, a flower among them. Stand it on the water. */
function lilies(lod: number) {
  const rng = new Rng(59), m = new Mesher(), sides = lod ? 6 : 11, c = new Color();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996, r = 0.42 * Math.sqrt(i + 0.3), size = rng.range(0.2, 0.36), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.02 + 0.006 * (i % 3), cut = rng.next() * 6.28;
    const mid = m.vertex(new Vector3(x, y, z), UP, c.copy(PAD[0]), plant(0, 0)), rim = Array.from({ length: sides + 1 }, (_, k) => { const an = cut + (k / sides) * 5.85; return m.vertex(new Vector3(x + Math.cos(an) * size, y + 0.02, z + Math.sin(an) * size), UP, c.copy(PAD[0]).lerp(PAD[1], 0.75 + 0.25 * (i % 2)), plant(0, 0)); });
    for (let k = 0; k < sides; k++) m.tri(mid, rim[k + 1], rim[k]);
  }
  for (let k = 0; k < (lod ? 5 : 10); k++) leaf(m, new Vector3(0.3, 0.04, 0.2), { angle: k * 2.4, rise: k % 2 ? 0.5 : 1.1, curl: -0.4, len: 0.2, width: 0.045, steps: 1, dark: PETAL[1], light: PETAL[0], shape: (s) => 1 - 0.9 * s, phase: 0 });
  return m;
}
/** [0] reeds, 2.3 m, rooted half a metre down; [1] a raft of lily pads. */
export const createSwampPlants = () => family([{ grow: reeds, height: 2.2, radius: 0.9 }, { grow: lilies, height: 0.25, radius: 1.5 }], 2, (y) => 0.03 * y * y);

// ---- Fallen wood ---------------------------------------------------------------------------------------------------------------
/** A rotting log along X, 5 m long and 0.7 m thick, green on top, with ferns and shelves growing out of it. */
export const LOG = { length: 5, radius: 0.34 } as const;
function mossLog(seed: number, lod: number) {
  const rng = new Rng(seed), m = new Mesher(), rows = [8, 4, 2][lod], sides = [11, 7, 4][lod], wave = rng.next() * 6, dark = new Color(0x4a382c), moss = [new Color(0x3f6a2c), new Color(0x86b044)];
  const ring = Array.from({ length: rows + 1 }, (_, i) => {
    const x = (i / rows - 0.5) * LOG.length, r = LOG.radius * (1 + 0.1 * Math.sin(i * 1.7 + wave)) * (i === rows ? 0.82 : 1);
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * 6.2832, up = Math.sin(a), n = new Vector3(0, up, Math.cos(a)), green = smooth(-0.1, 0.55, up + 0.35 * Math.sin(i * 1.3 + k + wave));
      return m.vertex(new Vector3(x, LOG.radius * 0.7 + up * r * (1 + 0.12 * green), n.z * r), n, dark.clone().lerp(moss[0].clone().lerp(moss[1], smooth(0.3, 1, up)), green), { leaf: green, sway: 0, flutter: 0, phase: 0 });
    });
  });
  for (let i = 0; i < rows; i++) for (let k = 0; k < sides; k++) { const l = (k + 1) % sides; m.tri(ring[i][k], ring[i + 1][k], ring[i][l]); m.tri(ring[i][l], ring[i + 1][k], ring[i + 1][l]); }
  for (const [end, s] of [[ring[0], -1], [ring[rows], 1]] as const) { const c = m.vertex(new Vector3((s * LOG.length) / 2 - s * 0.12, LOG.radius * 0.7, 0), new Vector3(s, 0.2, 0), new Color(0x2c2019), { leaf: 0, sway: 0, flutter: 0, phase: 0 }); for (let k = 0; k < sides; k++) { const l = (k + 1) % sides; if (s < 0) m.tri(c, end[k], end[l]); else m.tri(c, end[l], end[k]); } }
  if (lod < 2) for (let i = 0; i < (lod ? 3 : 5); i++) {
    const at = new Vector3(rng.jitter(LOG.length * 0.42), LOG.radius * 1.65, rng.jitter(0.12)), n = lod ? 5 : 8;
    for (let k = 0; k < n; k++) plume(m, at, k * 2.4, rng.range(0.7, 1.2), 1.6, rng.range(0.45, 0.75), 0.13, lod ? 2 : 5, FROND[0], FROND[1], rng.next());
  }
  return m;
}
export const createMossLogs = () => family([61, 67].map((seed) => ({ grow: (l: number) => mossLog(seed, l), height: 1.1, radius: 2.6 })), 3, () => 0, 0.5, 0.3);
