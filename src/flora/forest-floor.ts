import { Color, Vector3 } from 'three/webgpu';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { Mesher, tube, WOOD } from './mesher';
import { lerp, Rng, smooth } from './rng';

/** Which of the mushrooms is which. */
export const SHROOM = { red: 0, honey: 1 } as const;

const STEM = new Color(0xeadfc2), STEM_LOW = new Color(0x9c8a66), GILL = new Color(0xc9ab80);
interface Clump { seed: number; count: number; tall: [number, number]; cap: number; dome: number; dark: Color; light: Color; dots: boolean }
const CLUMPS: Clump[] = [
  { seed: 5, count: 4, tall: [0.16, 0.42], cap: 0.2, dome: 0.62, dark: new Color(0xa82a18), light: new Color(0xf0562c), dots: true },
  { seed: 11, count: 8, tall: [0.12, 0.3], cap: 0.115, dome: 0.8, dark: new Color(0xa8642a), light: new Color(0xf2b45a), dots: false },
];

function clump(f: Clump, lod: number) {
  const m = new Mesher(), rng = new Rng(f.seed), sides = lod ? 6 : 11;
  for (let i = 0; i < f.count; i++) {
    const k = i / Math.max(1, f.count - 1), a = i * 2.4 + rng.jitter(0.4), off = i ? lerp(0.13, 0.3, rng.next()) * (f.count > 5 ? 0.8 : 1) : 0, h = lerp(f.tall[1], f.tall[0], k) * rng.range(0.9, 1.1), r = f.cap * lerp(1, 0.5, k) * rng.range(0.9, 1.1);
    const foot = new Vector3(Math.cos(a) * off, -0.04, Math.sin(a) * off), top = foot.clone().add(new Vector3(Math.cos(a) * off * 0.35, h, Math.sin(a) * off * 0.35)), lean = new Vector3(Math.cos(a) * off, 1.4, Math.sin(a) * off).normalize();
    tube(m, [{ p: foot, r: r * 0.26, c: STEM_LOW }, { p: foot.clone().lerp(top, 0.4), r: r * 0.19, c: STEM }, { p: top, r: r * 0.17, c: STEM }], lod ? 4 : 6);
    // the cap: rings from the rim up to the crown, and a flat of gills below
    const x = new Vector3(1, 0, 0).addScaledVector(lean, -lean.x).normalize(), z = new Vector3().crossVectors(x, lean), rows = lod ? 2 : 4, ids: number[][] = [];
    const at = (b: number, q: number, up: number) => top.clone().addScaledVector(x, Math.cos(b) * q).addScaledVector(z, Math.sin(b) * q).addScaledVector(lean, up);
    for (let j = 0; j <= rows; j++) {
      const t = (j / rows) * 1.5, q = Math.cos(t) * r, up = Math.sin(t) * r * f.dome - r * 0.12;
      ids.push(Array.from({ length: sides }, (_, s) => { const b = (s / sides) * 6.2832, n = x.clone().multiplyScalar(Math.cos(b) * Math.cos(t)).addScaledVector(z, Math.sin(b) * Math.cos(t)).addScaledVector(lean, Math.sin(t) + 0.25); return m.vertex(at(b, q, up), n, f.dark.clone().lerp(f.light, smooth(0, 1.1, t)), WOOD); }));
    }
    for (let j = 0; j < rows; j++) for (let s = 0; s < sides; s++) { const l = (s + 1) % sides; m.tri(ids[j][s], ids[j + 1][l], ids[j][l]); m.tri(ids[j][s], ids[j + 1][s], ids[j + 1][l]); }
    const mid = m.vertex(top.clone().addScaledVector(lean, -r * 0.02), lean.clone().negate(), GILL, WOOD), rim = ids[0].map((_, s) => m.vertex(at((s / sides) * 6.2832, r, -r * 0.12), lean.clone().negate(), GILL, WOOD));
    rim.forEach((v, s) => m.tri(mid, v, rim[(s + 1) % sides]));
    if (f.dots && !lod) for (let d = 0; d < 7; d++) {
      const b = d * 2.4 + i, t = lerp(0.35, 1.25, (d % 4) / 3), n = x.clone().multiplyScalar(Math.cos(b) * Math.cos(t)).addScaledVector(z, Math.sin(b) * Math.cos(t)).addScaledVector(lean, Math.sin(t)).normalize();
      const c = at(b, Math.cos(t) * r * 1.02, Math.sin(t) * r * f.dome * 1.02 - r * 0.10), u = new Vector3().crossVectors(n, lean).normalize(), v = new Vector3().crossVectors(u, n), size = r * 0.11;
      const q = [0, 1, 2, 3, 4].map((e) => m.vertex(c.clone().addScaledVector(u, Math.cos(e * 1.2566) * size).addScaledVector(v, Math.sin(e * 1.2566) * size).addScaledVector(n, 0.004), n, STEM, WOOD));
      for (let e = 1; e < 4; e++) m.tri(q[0], q[e], q[e + 1]);
    }
  }
  return m;
}

/** Mushrooms in small clumps: red ones with white spots, and a crowd of honey coloured ones. Two lods. */
export function createMushrooms(): Model[] {
  const material = foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 });
  return CLUMPS.map((f) => ({ lods: [0, 1].map((l) => clump(f, l).build(() => 0)), material, height: f.tall[1] + f.cap * f.dome, radius: 0.5 }));
}

const BARK = new Color(0x7c4d36), GROOVE = new Color(0x3f2620), MOSS = new Color(0x6f8f38);

/** Roots of a giant running out over the ground: seven thick arms that rise, dive and fork. Origin at the trunk, about 7 m across. */
export function createRoots(): Model[] {
  const material = foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 });
  const grow = (lod: number) => {
    const m = new Mesher(), rng = new Rng(41), arms = 7;
    const arm = (from: Vector3, a: number, len: number, r: number, bend: number) => {
      const steps = lod ? 4 : 8, phase = rng.next() * 6, wave = rng.range(0.10, 0.2);
      const at = (s: number) => { const b = a + bend * s * s, q = len * s; return new Vector3(from.x + Math.cos(b) * q, lerp(from.y, -r * 1.1, smooth(0.25, 1, s)) + wave * Math.sin(phase + s * 9) * (1 - s) * smooth(0, 0.3, s), from.z + Math.sin(b) * q); };
      tube(m, Array.from({ length: steps + 1 }, (_, i) => { const s = i / steps, p = at(s); return { p, r: r * (1 - s) ** 0.7 + 0.03, c: GROOVE.clone().lerp(BARK, 0.35 + 0.5 * rng.next()).lerp(MOSS, smooth(0.5, 0.9, Math.sin(phase * 3 + s * 7)) * 0.75) }; }), lod ? 5 : 8);
      return at;
    };
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * 6.2832 + rng.jitter(0.3), len = rng.range(3.2, 5.0), r = rng.range(0.24, 0.42), bend = rng.jitter(0.7), at = arm(new Vector3(Math.cos(a) * 1.5, 0.35, Math.sin(a) * 1.5), a, len, r, bend);
      if (i % 2 === 0) { const f = at(0.4); arm(f, a + bend * 0.16 + (rng.next() < 0.5 ? 0.7 : -0.7), len * 0.55, r * 0.6, rng.jitter(0.6)); }
    }
    return m.build(() => 0);
  };
  return [{ lods: [grow(0), grow(1)], material, height: 0.7, radius: 5 }];
}
