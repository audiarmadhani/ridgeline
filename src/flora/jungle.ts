import { Color, Vector3 } from 'three/webgpu';
import { crown, type Clump, type Leaves, type Shade } from './crown';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { column, Mesher, tube } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface Form { seed: number; height: number; spread: number; trunk: number; roots: number; limbs: number; vines: number }
const FORMS: Form[] = [
  { seed: 12, height: 25.5, spread: 8.2, trunk: 0.72, roots: 6, limbs: 6, vines: 11 },
  { seed: 27, height: 20.5, spread: 7.0, trunk: 0.62, roots: 5, limbs: 5, vines: 9 },
];

const SHADE: Shade = { lit: new Color(0x79ad3f), dim: new Color(0x0f3a26) };
const BARK = new Color(0x9b8a78), MOSS = new Color(0x5f7a3c), VINE = new Color(0x3f6a2c);

const LEAVES: Leaves[] = [
  { count: 1550, size: 0.42, sides: [5, 7], contrast: 0.09, loose: 0.24, long: 1.25, pointed: true, body: { rings: 2, sides: 8, size: 0.74, tone: 0.62 } },
  { count: 440, size: 0.68, sides: [4, 4], contrast: 0.08, loose: 0.2, long: 1.3, pointed: true, body: { rings: 2, sides: 5, size: 0.84, tone: 0.72 } },
  { count: 30, size: 0.95, sides: [4, 4], contrast: 0.06, loose: 0.12, long: 1.2, pointed: true, body: { rings: 2, sides: 4, size: 1, tone: 0.9 } },
];

/** An umbrella: a ring of flat pads on the limbs and higher ones over the middle. */
function pads(f: Form) {
  const rng = new Rng(f.seed), out: Clump[] = [];
  for (let i = 0; i < f.limbs + 4; i++) {
    const outer = i < f.limbs, a = outer ? (i / f.limbs) * 6.283 + rng.jitter(0.3) : i * 2.4, off = f.spread * (outer ? rng.range(0.6, 0.7) : i === f.limbs ? 0.06 : 0.34);
    const r = f.spread * rng.range(0.34, 0.42), h = r * rng.range(0.46, 0.56), y = f.height - h * 1.1 - (outer ? f.height * rng.range(0.085, 0.16) : i === f.limbs ? 0 : f.height * 0.035);
    out.push({ c: new Vector3(Math.cos(a) * off, y, Math.sin(a) * off), r: new Vector3(r, h, r) });
  }
  return out;
}

function grow(f: Form, lod: number) {
  const rng = new Rng(f.seed + 500), m = new Mesher(), clumps = pads(f);
  const split = f.height * 0.7, foot = f.height * 0.17, bend = rng.range(0.4, 0.7);
  const axis = (y: number) => new Vector3(Math.sin((y / split) * 2.6) * bend * 0.6, y, Math.sin((y / split) * 1.9) * bend * 0.4);
  const reach = Array.from({ length: f.roots }, () => rng.range(0.8, 1.25));

  // Buttress roots: fins that run far out over the ground and fade into the round trunk higher up.
  const fins = (y: number) => (a: number) => {
    const w = ((a / 6.2832) * f.roots) % f.roots, k = Math.round(w) % f.roots, near = 1 - Math.min(1, Math.abs(w - Math.round(w)) * 2);
    const low = Math.max(0, 1 - Math.max(0, y) / foot), r = f.trunk * lerp(1, 0.62, y / split) * (1 + 0.25 * low);
    return r + f.trunk * 3.3 * reach[k] * low ** 2.1 * near ** 2.6;
  };
  const bark = (y: number, r: (a: number) => number) => (a: number) => BARK.clone().multiplyScalar(lerp(0.62, 1, smooth(f.trunk * 0.9, f.trunk * 2.4, r(a)) * 0.6 + smooth(0, foot * 1.4, y) * 0.5) * lerp(1, 0.6, smooth(split * 0.75, split, y))).lerp(MOSS, 0.35 * smooth(foot * 1.2, 0, y));
  const heights = [[-0.8, 0, 0.35, 0.8, 1.5, 2.4, foot, split * 0.45, split * 0.72, split], [-0.8, 0.2, 1.1, 2.4, foot, split * 0.6, split], [-0.8, 0, 1.4, foot, split]][lod];
  column(m, heights.map((y) => { const r = fins(y); return { p: axis(y), r, c: bark(y, r) }; }), f.roots * [6, 4, 2][lod]);

  const top = axis(split), limbs = lod === 2 ? 0 : clumps.length;
  for (let i = 0; i < limbs; i++) {
    const to = clumps[i].c.clone().setY(clumps[i].c.y - clumps[i].r.y * 0.25), from = top.clone().setY(split - rng.range(0.2, 0.9)), mid = from.clone().lerp(to, 0.5), r = f.trunk * (i < f.limbs ? 0.42 : 0.32);
    // Limbs leave sideways and turn up into their pad.
    mid.x += (to.x - from.x) * 0.12; mid.z += (to.z - from.z) * 0.12; mid.y -= (to.y - from.y) * 0.16;
    const c = BARK.clone().multiplyScalar(0.6), d = BARK.clone().multiplyScalar(0.42);
    tube(m, lod ? [{ p: from, r, c }, { p: to, r: r * 0.4, c: d }] : [{ p: from, r, c }, { p: mid, r: r * 0.72, c }, { p: to, r: r * 0.35, c: d }], lod ? 4 : 6);
  }
  if (lod === 2) for (let i = 0; i < f.limbs; i += 2) tube(m, [{ p: top, r: f.trunk * 0.5, c: BARK }, { p: clumps[i].c, r: 0.12, c: BARK }], 3);

  crown(m, clumps, LEAVES[lod], SHADE, f.seed);
  if (lod < 2) for (let i = 0; i < f.vines; i++) vine(m, clumps[i % clumps.length], new Rng(f.seed * 9 + i), lod);
  return m;
}

/** A thin cord hanging out of the crown, set with a few leaves. */
function vine(m: Mesher, k: Clump, rng: Rng, lod: number) {
  const a = rng.next() * 6.28, off = rng.range(0.3, 0.75), len = rng.range(3, 8.5), from = new Vector3(k.c.x + Math.cos(a) * k.r.x * off, k.c.y - k.r.y * 0.5, k.c.z + Math.sin(a) * k.r.z * off);
  const at = (t: number) => from.clone().add(new Vector3(Math.sin(t * 2.4 + a) * 0.35 * t, -len * t, Math.cos(t * 2.1 + a) * 0.3 * t));
  const steps = lod ? 2 : 4, plant = { leaf: 1, sway: 0, flutter: 0.05, phase: rng.next() };
  tube(m, Array.from({ length: steps + 1 }, (_, i) => ({ p: at(i / steps), r: lod ? 0.055 : 0.042, c: VINE })), 3);
  for (let i = 0; i < (lod ? 5 : 13); i++) {
    const t = (i + rng.next()) / (lod ? 5 : 13), p = at(t), an = i * 2.4, s = rng.range(0.13, 0.24) * (lod ? 1.7 : 1), o = new Vector3(Math.cos(an), 0, Math.sin(an)), side = new Vector3(-o.z, 0, o.x), n = o.clone().setY(0.5);
    const c = VINE.clone().lerp(SHADE.lit, rng.range(0.1, 0.6)), put = (u: number, v: number, y: number) => m.vertex(p.clone().addScaledVector(o, u * s).addScaledVector(side, v * s).add(new Vector3(0, y * s, 0)), n, c, plant);
    const r = put(0, 0, 0), l = put(0.6, -0.55, -0.4), q = put(0.6, 0.55, -0.4), tip = put(0.9, 0, -1.4);
    m.tri(r, l, q); m.tri(l, tip, q);
  }
}

/** Rainforest giants: buttress roots, a bare trunk and an umbrella crown with vines. */
export function createJungle(): Model[] {
  const material = foliageMaterial({ glow: 0.9, shadowLift: 3, underside: 0.88 });
  return FORMS.map((f) => ({
    lods: [0, 1, 2].map((l) => grow(f, l).build((y) => 0.012 * f.height * (y / f.height) ** 2)),
    material, height: f.height, radius: f.spread, trunkRadius: f.trunk * 1.7,
  }));
}
