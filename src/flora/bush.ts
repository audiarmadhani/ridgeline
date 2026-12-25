import { Color, Vector3, type BufferGeometry } from 'three/webgpu';
import { crown, type Clump, type Leaves, type Shade } from './crown';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { Mesher } from './mesher';
import { lerp, Rng } from './rng';

interface Form { seed: number; height: number; radius: number; clumps: number; leaf: number }

const FORMS: Form[] = [
  { seed: 3, height: 0.85, radius: 1.05, clumps: 6, leaf: 1 },
  { seed: 9, height: 0.6, radius: 1.35, clumps: 8, leaf: 0.95 },
  { seed: 17, height: 1.25, radius: 1.2, clumps: 8, leaf: 1.1 },
];

const SHADE: Shade = { lit: new Color(0x4f9a50), dim: new Color(0x0c3024) };

const LEAVES: Leaves[] = [
  { count: 430, size: 0.087, sides: [4, 6], contrast: 0.12, loose: 0.3, long: 1.2, body: { rings: 1, sides: 6, size: 0.74, tone: 0.6 } },
  { count: 130, size: 0.142, sides: [4, 4], contrast: 0.1, loose: 0.2, long: 1.15, body: { rings: 1, sides: 5, size: 0.84, tone: 0.76 } },
  { count: 24, size: 0.2, sides: [4, 4], contrast: 0.07, loose: 0.1, long: 1.1, body: { rings: 1, sides: 4, size: 1.05, tone: 0.95 } },
];

/** Low pads of leaves, spreading outward, the tallest in the middle. */
function clumpsOf(f: Form) {
  const rng = new Rng(f.seed), clumps: Clump[] = [];
  for (let i = 0; i < f.clumps; i++) {
    const t = i / (f.clumps - 1), a = i * 2.4 + rng.jitter(0.5), off = f.radius * lerp(0.68, 0.1, t ** 1.6) * rng.range(0.88, 1.1);
    const r = f.radius * lerp(0.36, 0.42, t) * rng.range(0.85, 1.15), h = f.height * lerp(0.3, 0.36, t) * rng.range(0.9, 1.1);
    clumps.push({ c: new Vector3(Math.cos(a) * off, lerp(h * 0.75, f.height - h, t ** 1.3), Math.sin(a) * off), r: new Vector3(r, h, r) });
  }
  return clumps;
}

/** `pointed`: tropical leaves instead of small round ones. */
export function createBushes(pointed = false): Model[] {
  const material = foliageMaterial({ glow: 0.8, shadowLift: 0.9, underside: 0.85 });
  return FORMS.map((f) => {
    const clumps = clumpsOf(f), sway = (y: number) => 0.03 * y;
    const lods: BufferGeometry[] = LEAVES.map((l) => {
      const m = new Mesher();
      crown(m, clumps, { ...l, size: l.size * f.leaf, pointed }, SHADE, f.seed);
      return m.build(sway);
    });
    return { lods, material, height: f.height, radius: f.radius };
  });
}
