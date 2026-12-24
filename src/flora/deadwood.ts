import { BackSide, Color, Vector3 } from 'three/webgpu';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { column, Mesher, tube } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface Snag { seed: number; height: number; trunk: number; branches: number; reach: number; lean: number; broken: boolean }
const SNAGS: Snag[] = [
  { seed: 4, height: 11.5, trunk: 0.24, branches: 22, reach: 1.7, lean: 0.4, broken: false },
  { seed: 15, height: 7.4, trunk: 0.3, branches: 10, reach: 1.3, lean: -0.5, broken: true },
  { seed: 26, height: 9.2, trunk: 0.2, branches: 16, reach: 2.2, lean: 1.0, broken: false },
];
const SILVER = new Color(0xc6c4c6), CRACK = new Color(0x6f635f);

/** Rings of a trunk with shallow furrows and roots spreading at the foot. */
function bole(m: Mesher, rng: Rng, o: { axis: (y: number) => Vector3; width: (y: number) => number; heights: number[]; ribs: number; sides: number; root: number; light: Color; dark: Color; jag?: number; cap?: Color }) {
  const turn = rng.next() * 6.28, wave = Array.from({ length: o.ribs }, () => rng.range(0.5, 1.4)), teeth = Array.from({ length: o.sides }, () => rng.next());
  const rib = (a: number) => { const w = (((a - turn) / 6.2832) * o.ribs + o.ribs * 2) % o.ribs, k = Math.round(w) % o.ribs; return (1 - Math.min(1, Math.abs(w - Math.round(w)) * 2)) * wave[k]; };
  const edge = (y: number) => {
    const low = Math.max(0, 1 - Math.max(0, y) / (o.width(0) * 2.2)) ** 2;
    return (a: number) => o.width(y) * (0.94 + 0.12 * rib(a) + o.root * low * rib(a));
  };
  column(m, o.heights.map((y) => {
    return {
      p: o.axis(y), r: edge(y),
      c: (a: number) => o.dark.clone().lerp(o.light, smooth(0, 0.6, rib(a)) * 0.5 + 0.5).multiplyScalar(lerp(0.7, 1, smooth(-0.1, 0.8, y))),
    };
  }), o.sides, undefined, o.cap);
  if (!o.jag) return edge;
  // Splinters standing up where the trunk snapped.
  const y = o.heights[o.heights.length - 1], c = o.axis(y), r = o.width(y), plant = { leaf: 0, sway: 0, flutter: 0, phase: 0 };
  for (let k = 0; k < o.sides; k++) {
    const a0 = (k / o.sides) * 6.2832, a1 = ((k + 1) / o.sides) * 6.2832, p = (a: number, q: number, h: number) => new Vector3(Math.cos(a) * r * q, h, Math.sin(a) * r * q).add(c), n = new Vector3(Math.cos(a0), 0.2, Math.sin(a0));
    const l = m.vertex(p(a0, 1, -0.03), n, o.light, plant), q = m.vertex(p(a1, 1, -0.03), n, o.light, plant), t = m.vertex(p((a0 + a1) / 2, 0.8, o.jag * (0.12 + teeth[Math.floor(k / 2)] ** 2 * (k % 2 ? 1 : 0.6))), n, o.light, plant);
    m.tri(l, t, q);
  }
  return edge;
}

function snag(s: Snag, lod: number) {
  const rng = new Rng(s.seed), m = new Mesher(), end = s.broken ? s.height - 0.8 : s.height;
  const axis = (y: number) => { const k = Math.max(0, y) / s.height; return new Vector3(s.lean * k * k + Math.sin(k * 5) * 0.09, y, Math.sin(k * 4 + 1) * 0.11 - 0.09); };
  const width = (y: number) => s.trunk * (lerp(1, s.broken ? 0.6 : 0.07, Math.max(0, y) / s.height) + 0.3 * Math.max(0, 1 - Math.max(0, y) / 0.7) ** 2);
  const n = [8, 4, 2][lod];
  bole(m, rng, { axis, width, heights: Array.from({ length: n + 1 }, (_, i) => lerp(-0.6, end, (i / n) ** 1.2)), ribs: 5, sides: [10, 5, 3][lod], root: 0.5, light: SILVER, dark: CRACK, jag: s.broken && lod < 2 ? 1.1 : 0 });
  if (s.broken && lod === 2) tube(m, [{ p: axis(end), r: width(end) * 0.8, c: SILVER }, { p: axis(s.height), r: 0.02, c: SILVER }], 3);
  // The same branches in every lod, thinnest ones left out first.
  const all = Array.from({ length: s.branches }, (_, i) => {
    const t = lerp(0.24, 0.95, (i + rng.next() * 0.7) / s.branches), a = i * 2.39996 + rng.jitter(0.4), len = s.reach * lerp(1, 0.32, t) * rng.range(0.45, 1.15);
    return { y: t * end, a, len, up: rng.range(-0.15, 0.55), kink: rng.range(0.1, 0.5) };
  }).sort((p, q) => q.len - p.len);
  for (const b of all.slice(0, Math.round(all.length * [1, 0.75, 0.4][lod]))) {
    const from = axis(b.y), d = new Vector3(Math.cos(b.a), b.up, Math.sin(b.a)), r = Math.min(width(b.y) * 0.5, 0.022 + b.len * 0.026), c = SILVER.clone().multiplyScalar(0.88);
    const mid = from.clone().addScaledVector(d, b.len * 0.5), tip = from.clone().addScaledVector(d, b.len).add(new Vector3(0, b.len * b.kink, 0));
    tube(m, lod ? [{ p: from, r: r * 1.15, c }, { p: tip, r: 0.012, c }] : [{ p: from, r, c }, { p: mid, r: r * 0.62, c }, { p: tip, r: 0.008, c }], lod ? 3 : 4);
    if (lod === 0 && b.len > 0.8) { const e = mid.clone().add(new Vector3(Math.cos(b.a + 0.8), b.up + 0.5, Math.sin(b.a + 0.8)).multiplyScalar(b.len * 0.4)); tube(m, [{ p: mid, r: r * 0.45, c }, { p: e, r: 0.007, c }], 3); }
  }
  return m;
}

/** Bare silvery trunks, standing where a tree died. */
export function createDeadTrees(): Model[] {
  const material = foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 });
  return SNAGS.map((s) => ({
    lods: [0, 1, 2].map((l) => snag(s, l).build((y) => 0.006 * s.height * (y / s.height) ** 2)),
    material, height: s.height, radius: s.reach, trunkRadius: s.trunk * 1.1,
  }));
}

interface Stump { seed: number; height: number; r: number; broken: boolean }
const STUMPS: Stump[] = [{ seed: 6, height: 0.6, r: 0.42, broken: false }, { seed: 17, height: 0.95, r: 0.34, broken: true }, { seed: 28, height: 0.42, r: 0.62, broken: false }];
const BARK = new Color(0x6d5145), CUT = new Color(0xd9b184), RING = new Color(0xa87a52);

function stump(s: Stump, lod: number) {
  const rng = new Rng(s.seed), m = new Mesher(), top = s.broken ? s.height * 0.6 : s.height, sides = [16, 10, 6][lod];
  const axis = (y: number) => new Vector3(0, y, 0), width = (y: number) => s.r * lerp(1.08, 0.92, Math.max(0, y) / s.height);
  const edge = bole(m, rng, { axis, width, heights: [[-0.35, 0, 0.12, 0.28, top], [-0.35, 0.1, top], [-0.35, top]][lod], ribs: 6, sides, root: 0.75, light: BARK, dark: BARK.clone().multiplyScalar(0.5), jag: s.broken ? s.height * 0.5 : 0, cap: s.broken ? RING : undefined });
  if (s.broken) return m;
  // The cut, with growth rings painted between circles that all lie in one plane.
  const rim = edge(top), up = new Vector3(0, 1, 0), plant = { leaf: 0, sway: 0, flutter: 0, phase: 0 };
  const circles = [[1.0, CUT], [0.8, CUT], [0.79, RING], [0.72, RING], [0.71, CUT], [0.45, CUT], [0.44, RING], [0.38, RING], [0.37, CUT], [0, CUT]] as const;
  // The outer edge follows the outline of the trunk, the rings inside grow rounder.
  const round = (k: number, q: number) => { const a = (k / sides) * 6.2832, r = q * lerp(rim(0.3), rim(a), q ** 3); return new Vector3(Math.cos(a) * r, top, Math.sin(a) * r); };
  const kept = lod ? circles.filter(([q]) => q === 1 || q === 0) : circles;
  const ids = kept.map(([q, c]) => Array.from({ length: sides }, (_, k) => m.vertex(round(k, q), up, c, plant)));
  for (let i = 0; i + 1 < ids.length; i++) for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides;
    m.tri(ids[i][k], ids[i + 1][k], ids[i][l]);
    if (i + 2 < ids.length) m.tri(ids[i][l], ids[i + 1][k], ids[i + 1][l]);
  }
  return m;
}

/** Sawn and broken stumps with spreading roots. */
export function createStumps(): Model[] {
  const material = foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 });
  // Only the far side casts, so the flat cut does not shade itself.
  material.shadowSide = BackSide;
  return STUMPS.map((s) => ({ lods: [0, 1, 2].map((l) => stump(s, l).build(() => 0)), material, height: s.height, radius: s.r * 1.6, trunkRadius: s.r }));
}
