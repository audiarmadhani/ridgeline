import { Color, Vector3, type BufferGeometry } from 'three/webgpu';
import { hex } from '../look/palette';
import { crown, type Clump, type Leaves, type Shade } from './crown';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { Mesher, tube, WOOD } from './mesher';
import { lerp, Rng, smooth } from './rng';

interface Form { seed: number; height: number; /** Half width of the crown. */ spread: number; /** Height where the crown starts. */ bare: number; clumps: number; trunk: number; lean: number }

/** Tall and narrow, with a long white pole of a trunk: what a stand of aspens is made of. */
const FORMS: Form[] = [
  { seed: 31, height: 13.5, spread: 1.75, bare: 5.4, clumps: 10, trunk: 0.19, lean: 0.5 },
  { seed: 44, height: 11.6, spread: 1.6, bare: 4.6, clumps: 9, trunk: 0.17, lean: -0.4 },
  { seed: 57, height: 15.2, spread: 2, bare: 6.4, clumps: 11, trunk: 0.21, lean: 0.25 },
  { seed: 68, height: 8.2, spread: 1.35, bare: 2.7, clumps: 7, trunk: 0.13, lean: -0.3 },
];
const SHADE: Shade = { lit: new Color(1.18, 1.13, 1), dim: new Color(0.36, 0.3, 0.32) };
const BARK = new Color(hex.birchBark), MARK = new Color(hex.bark).multiplyScalar(0.45);

const LEAVES: Leaves[] = [
  { count: 1050, size: 0.165, sides: [5, 6], contrast: 0.1, loose: 0.3, body: { rings: 2, sides: 6, size: 0.62, tone: 0.66 } },
  { count: 300, size: 0.29, sides: [4, 4], contrast: 0.09, loose: 0.26, body: { rings: 2, sides: 4, size: 0.74, tone: 0.75 } },
  { count: 34, size: 0.54, sides: [4, 4], contrast: 0.06, loose: 0.16, body: { rings: 2, sides: 3, size: 0.9, tone: 0.92 } },
];

export function createValleyAspens(): Model[] {
  const material = foliageMaterial({ glow: 0.95, shadowLift: 2.2, underside: 0.92 });
  return FORMS.map((f) => {
    const rng = new Rng(f.seed), axis = (y: number) => new Vector3(f.lean * (y / f.height) ** 1.6, y, f.lean * 0.5 * Math.sin((y / f.height) * 3)), clumps: Clump[] = [];
    let turn = rng.next() * 6.28;
    for (let i = 0; i < f.clumps; i++) {
      const t = i / (f.clumps - 1), size = f.spread * lerp(0.6, 0.42, t) * rng.range(0.85, 1.12), off = f.spread * lerp(0.42, 0.56, Math.sin(t * Math.PI)) * Math.sqrt(1 - t * t * 0.96) * rng.range(0.8, 1.15);
      turn += 2.4 + rng.jitter(0.4);
      const c = axis(lerp(f.bare + size * 0.7, f.height - size * 0.95, t) + (i < f.clumps - 1 ? rng.jitter(0.25) : 0));
      clumps.push({ c: c.add(new Vector3(Math.cos(turn) * off, 0, Math.sin(turn) * off)), r: new Vector3(size, size * rng.range(0.95, 1.15), size) });
    }
    const head = f.height - f.spread * 0.5, sway = (y: number) => 0.024 * f.height * Math.pow(y / f.height, 1.7);
    const radius = (y: number) => f.trunk * lerp(1, 0.28, Math.max(0, y) / head) * (1 + 0.5 * Math.max(0, 1 - Math.max(0, y) / 0.6) ** 2);
    const shade = (y: number) => BARK.clone().multiplyScalar(lerp(1, 0.5, smooth(f.bare, f.bare * 1.8, y)) * lerp(0.72, 1, smooth(-0.1, 0.7, y)));
    const lods: BufferGeometry[] = LEAVES.map((l, lod) => {
      const m = new Mesher(), steps = [9, 5, 2][lod], dice = new Rng(f.seed + 500);
      tube(m, Array.from({ length: steps + 1 }, (_, i) => { const y = lerp(-0.5, head, (i / steps) ** 0.9); return { p: axis(Math.max(0, y)).setY(y), r: radius(y) * (lod === 2 ? 1.2 : 1), c: shade(y) }; }), [8, 5, 3][lod]);
      // limbs, and on the nearest ones the black scars that make it an aspen
      if (lod < 2) clumps.slice(0, lod ? 3 : 6).forEach((k) => { const from = axis(Math.max(f.bare * 0.75, k.c.y - 1.6)); tube(m, [{ p: from, r: radius(from.y) * 0.5, c: shade(from.y) }, { p: k.c, r: 0.02, c: shade(k.c.y) }], lod ? 3 : 5); });
      if (!lod) for (let i = 0; i < 24; i++) {
        const y = lerp(0.35, f.bare * 1.15, (i + dice.next()) / 24), c = axis(y), r = radius(y) * 1.03 + 0.004, a = dice.next() * 6.28, eye = dice.next() < 0.3, half = eye ? 0.5 : dice.range(0.4, 0.9), tall = eye ? dice.range(0.05, 0.08) : dice.range(0.012, 0.028);
        const put = (da: number, dy: number, out: number) => { const d = new Vector3(Math.cos(a + da), 0, Math.sin(a + da)); return m.vertex(c.clone().addScaledVector(d, r + out).setY(y + dy), d, MARK, WOOD); };
        const left = put(-half, 0, 0.004), top = put(0, tall, 0.012), low = put(0, -tall, 0.012), right = put(half, 0, 0.004);
        m.tri(left, top, low); m.tri(top, right, low);
      }
      crown(m, clumps, l, SHADE, f.seed);
      return m.build(sway);
    });
    return { lods, material, height: f.height, radius: f.spread, trunkRadius: f.trunk };
  });
}
