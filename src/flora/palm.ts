import { Color, Vector3 } from 'three/webgpu';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { column, Mesher } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface Form { seed: number; height: number; lean: number; fronds: number; reach: number; trunk: number }
const FORMS: Form[] = [
  { seed: 7, height: 8.0, lean: 1.5, fronds: 30, reach: 3.1, trunk: 0.21 },
  { seed: 19, height: 9.4, lean: 0.7, fronds: 32, reach: 3.2, trunk: 0.22 },
  { seed: 29, height: 6.0, lean: 2.1, fronds: 26, reach: 2.8, trunk: 0.2 },
];

const LEAF = { dark: new Color(0x274a1f), light: new Color(0x7d9c3c), dry: new Color(0xa8813f) };
const BARK = [new Color(0x8a6a50), new Color(0x5a4032)];

/** One feather leaf: a rib that rises and falls over, with long leaflets hanging off both sides. */
function feather(m: Mesher, root: Vector3, angle: number, rise: number, len: number, pairs: number, dry: number, rng: Rng) {
  const out = new Vector3(Math.cos(angle), 0, Math.sin(angle)), side = new Vector3(-out.z, 0, out.x), phase = rng.next(), twist = rng.jitter(0.3), hang = rng.range(0.85, 1.15);
  const rib = (s: number) => {
    // Turns from its starting slope toward the ground at an even rate.
    const a = rise - s * 1.5 * hang, a0 = rise, k = (a0 - a) || 1e-4;
    return root.clone().addScaledVector(out, (len * s * (Math.sin(a0) - Math.sin(a))) / k).add(new Vector3(0, (len * s * (Math.cos(a) - Math.cos(a0))) / k, 0));
  };
  const n = (s: number, w: number) => out.clone().multiplyScalar(0.55 * s).addScaledVector(side, w * 0.4).add(new Vector3(0, 0.75, 0));
  const tone = (s: number, edge: number) => LEAF.dark.clone().lerp(LEAF.light, smooth(-0.1, 1.1, s * 0.45 + edge * 0.55)).lerp(LEAF.dry, dry);
  const put = (p: Vector3, s: number, w: number, edge: number) => m.vertex(p, n(s, w), tone(s, edge), { leaf: 1, sway: 0, flutter: 0.05 * s * s, phase });
  const step = 0.94 / pairs;
  for (const d of [-1, 1]) for (let k = 0; k < pairs; k++) {
    const s = 0.08 + k * step, size = len * 0.27 * Math.sin(Math.PI * lerp(0.2, 0.9, k / pairs)) ** 0.7;
    const a = rib(s), b = rib(s + step * 1.15), tip = rib(Math.min(1, s + size * 0.55 / len));
    tip.addScaledVector(side, d * size * 0.92).add(new Vector3(0, -size * (0.42 + d * twist * 0.5), 0));
    const e = put(a, s, 0, 0), f = put(b, s, 0, 0.1), t = put(tip, s, d, 1);
    if (d > 0) m.tri(e, t, f); else m.tri(e, f, t);
  }
  const l = rib(0.9), t = rib(1.04), w = side.clone().multiplyScalar(len * 0.03);
  m.tri(put(l.clone().sub(w), 0.9, 0, 0.6), put(t, 1, 0, 1), put(l.clone().add(w), 0.9, 0, 0.6));
}

function grow(f: Form, lod: number) {
  const rng = new Rng(f.seed), m = new Mesher(), turn = rng.next() * 6.28, dir = new Vector3(Math.cos(turn), 0, Math.sin(turn));
  const axis = (t: number) => dir.clone().multiplyScalar(f.lean * Math.sin(Math.max(0, t) * Math.PI * 0.5) ** 1.5 * 0.5 + f.lean * 0.5 * Math.max(0, t) ** 1.4).setY(f.height * t);
  const rings = [17, 6, 2][lod], sides = [9, 6, 4][lod];
  const thick = (t: number) => f.trunk * (lerp(1, 0.68, smooth(0, 0.5, t)) + 0.75 * Math.max(0, 1 - Math.max(0, t) / 0.09) ** 2 + 0.22 * smooth(0.93, 1, t));
  // Every ring is a leaf scar: the trunk steps out, then in again.
  const steps = lod === 0 ? Array.from({ length: rings * 2 }, (_, i) => ({ t: lerp(-0.06, 1, (Math.floor(i / 2) + (i % 2 ? 0.92 : 0)) / rings), band: i % 2 })) : Array.from({ length: rings + 1 }, (_, i) => ({ t: lerp(-0.06, 1, i / rings), band: 0.5 }));
  column(m, steps.map(({ t, band }) => {
    const r = thick(t) * (lod ? 1.03 : lerp(0.95, 1.13, band)), c = BARK[1].clone().lerp(BARK[0], lod ? 0.62 : lerp(1, 0.3, band)).multiplyScalar(lerp(1, 0.75, smooth(0.85, 1, t)));
    return { p: axis(t), r: () => r, c: () => c };
  }), sides);

  const heart = axis(1), count = f.fronds, share = [1, 0.62, 0.58][lod], pairs = [16, 7, 4][lod];
  for (let i = 0; i < Math.round(count * share); i++) {
    // From a few upright young leaves down to old ones hanging along the trunk.
    const t = (i + 0.5) / (count * share), angle = i * 2.39996 + rng.jitter(0.2), rise = lerp(1.3, -0.45, t ** 0.85) + rng.jitter(0.1);
    const root = heart.clone().add(new Vector3(Math.cos(angle) * 0.12, 0.16 - t * 0.22, Math.sin(angle) * 0.12));
    feather(m, root, angle, rise, f.reach * lerp(0.86, 1.05, Math.sin(t * Math.PI)) * rng.range(0.93, 1.07), pairs, t > 0.88 ? 0.75 : 0, rng);
  }
  return m;
}

/** Tall desert palms: curved ringed trunk, dense head of drooping feather leaves. */
export function createPalms(): Model[] {
  const material = foliageMaterial({ glow: 0.8, shadowLift: 0.8, underside: 0.75 });
  return FORMS.map((f) => ({
    lods: [0, 1, 2].map((l) => grow(f, l).build((y) => 0.02 * f.height * (y / f.height) ** 1.8)),
    material, height: f.height + f.reach * 0.35, radius: f.reach * 0.9, trunkRadius: f.trunk * 1.1,
  }));
}
