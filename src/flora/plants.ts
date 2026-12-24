import { Color, Vector3 } from 'three/webgpu';
import type { Model } from './index';
import { foliageMaterial } from './material';
import { Mesher, type Plant } from './mesher';
import { lerp, Rng } from './rng';

/** Order of the models. The tuft is white: its colour comes from the instance alone. The others carry their own. */
export const PLANT = { stalks: 0, lupin: 1, fern: 2, tuft: 3 } as const;

const UP = new Vector3(0, 1, 0);
const leaf = (phase: number, flutter = 0.015): Plant => ({ leaf: 1, sway: 0, flutter, phase });

/** A pointed blade bending outward. One triangle, or three when `bend` is set. */
function blade(m: Mesher, root: Vector3, tip: Vector3, width: number, a: Color, b: Color, bend: number, phase: number) {
  const along = tip.clone().sub(root), side = new Vector3().crossVectors(along, UP);
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
  side.normalize().multiplyScalar(width / 2);
  const n = new Vector3(along.x, 0, along.z).normalize().multiplyScalar(0.35).add(UP);
  const v = (p: Vector3, c: Color, f: number) => m.vertex(p, n, c, leaf(phase, f));
  const l = v(root.clone().sub(side), a, 0), r = v(root.clone().add(side), a, 0), t = v(tip, b, 0.02);
  if (!bend) { m.tri(l, r, t); return; }
  const mid = root.clone().lerp(tip, 0.55), c = a.clone().lerp(b, 0.6);
  mid.y += bend; side.multiplyScalar(0.72);
  const ml = v(mid.clone().sub(side), c, 0.01), mr = v(mid.clone().add(side), c, 0.01);
  m.tri(l, r, mr); m.tri(l, mr, ml); m.tri(ml, mr, t);
}

/** A flat dot of leaf or petal. */
function dot(m: Mesher, p: Vector3, out: Vector3, r: number, c: Color, sides: number, phase: number) {
  const u = new Vector3().crossVectors(out, UP).normalize(), v = new Vector3().crossVectors(u, out).normalize(), n = out.clone().multiplyScalar(0.6).add(UP);
  const ids = Array.from({ length: sides }, (_, k) => {
    const a = ((k + phase) / sides) * Math.PI * 2;
    return m.vertex(p.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r), n, c, leaf(phase));
  });
  for (let k = 1; k + 1 < sides; k++) m.tri(ids[0], ids[k], ids[k + 1]);
}

const RUST = [new Color(0xb8431c), new Color(0xd6602a), new Color(0x8c2f18)], STEM = new Color(0x7a3a1c);

/** Dock-like stalks: a thin stem set with rust-red dots, thickest above the middle. */
function stalks(lod: number) {
  const m = new Mesher(), rng = new Rng(61);
  for (let s = 0; s < 4; s++) {
    const a = s * 1.9 + rng.jitter(0.4), foot = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(s ? 0.16 : 0.02), h = [0.95, 0.78, 0.66, 0.5][s];
    const top = foot.clone().add(new Vector3(Math.cos(a) * 0.09 * h, h, Math.sin(a) * 0.09 * h));
    blade(m, foot, top, 0.022, STEM, RUST[0], 0, rng.next());
    const dots = lod ? 4 : 11;
    for (let i = 0; i < dots; i++) {
      const t = lerp(0.3, 0.98, (i + 0.5) / dots), wide = 0.085 * Math.sin(Math.PI * Math.min(1, (t - 0.18) * 1.12)), an = i * 2.4 + s, out = new Vector3(Math.cos(an), 0.2, Math.sin(an));
      dot(m, foot.clone().lerp(top, t).addScaledVector(out, wide), out.clone().add(new Vector3(rng.jitter(0.6), rng.jitter(0.4), rng.jitter(0.6))).normalize(), rng.range(0.032, 0.05) * (lod ? 1.65 : 1), RUST[Math.floor(rng.next() * 3)], lod ? 4 : 5, rng.next());
    }
  }
  return m;
}

const VIOLET = [new Color(0x4b35c8), new Color(0x7a5cf0)], GREEN = [new Color(0x2c6b35), new Color(0x5aa04a)];

/** Lupins: candles of violet petals over a star of leaves. */
function lupin(lod: number) {
  const m = new Mesher(), rng = new Rng(67);
  for (let s = 0; s < 3; s++) {
    const a = s * 2.2 + 0.5, foot = new Vector3(Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13), h = [0.82, 0.66, 0.54][s], top = foot.clone().add(new Vector3(Math.cos(a) * 0.05, h, Math.sin(a) * 0.05));
    blade(m, foot, top, 0.024, GREEN[0], GREEN[1], 0, rng.next());
    const rows = lod ? 3 : 6, round = lod ? 2 : 3;
    for (let i = 0; i < rows; i++) for (let k = 0; k < round; k++) {
      const t = lerp(0.42, 1, i / rows), an = (k / round) * 6.283 + i * 1.05, w = lerp(0.055, 0.016, i / rows), out = new Vector3(Math.cos(an), 0.35, Math.sin(an)).normalize();
      dot(m, foot.clone().lerp(top, t).addScaledVector(out, w), out, lerp(0.05, 0.026, i / rows) * (lod ? 1.5 : 1), VIOLET[0].clone().lerp(VIOLET[1], i / rows * 0.8 + rng.next() * 0.2), 4, 0.5);
    }
  }
  const leaves = lod ? 5 : 11;
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.4, r = rng.range(0.2, 0.33);
    blade(m, new Vector3(0, 0.02, 0), new Vector3(Math.cos(a) * r, rng.range(0.1, 0.3), Math.sin(a) * r), 0.075, GREEN[0], GREEN[1], 0, rng.next());
  }
  return m;
}

const FERN = [new Color(0x1c5a2c), new Color(0x6db04a)];

/** Fern: arching fronds, each a leaf with saw teeth. */
function fern(lod: number) {
  const m = new Mesher(), rng = new Rng(71), fronds = lod ? 6 : 10, teeth = lod ? 2 : 5;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * 6.283 + rng.jitter(0.25), len = rng.range(0.5, 0.72), out = new Vector3(Math.cos(a), 0, Math.sin(a)), side = new Vector3(-out.z, 0, out.x), phase = rng.next(), rise = rng.range(0.5, 0.8);
    const put = (s: number, w: number, k: number) => m.vertex(
      out.clone().multiplyScalar(s * len).addScaledVector(side, w).add(new Vector3(0, len * (rise * 1.9 * s - rise * 1.7 * s * s) - Math.abs(w) * 0.4, 0)),
      out.clone().multiplyScalar(0.5).add(UP), FERN[0].clone().lerp(FERN[1], k), leaf(phase, 0.02 * s));
    for (let k = 0; k < teeth; k++) {
      const s0 = lerp(0.12, 1, k / teeth), s1 = lerp(0.12, 1, (k + 1) / teeth), w = 0.17 * Math.sin(Math.PI * lerp(0.3, 0.92, k / teeth)) * (lod ? 1.1 : 1);
      const l = put(s1 + 0.02, -w, 0.9), c = put(s0, 0, s0 * 0.5), r = put(s1 + 0.02, w, 0.9), e = put(s1, 0, s1 * 0.8);
      m.tri(c, e, l); m.tri(c, r, e);
    }
  }
  return m;
}

/** Dry grass: a fountain of blades, pale at the tips, in no colour of its own. */
function tuft(lod: number) {
  const m = new Mesher(), rng = new Rng(79), n = lod ? 22 : 46, a0 = new Color(0.62, 0.58, 0.56), a1 = new Color(1.06, 1.05, 1);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n), h = lerp(0.92, 0.5, r) * rng.range(0.82, 1.05), out = lerp(0.04, 0.5, r) * rng.range(0.85, 1.1);
    const foot = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(r * 0.2), tip = new Vector3(Math.cos(a) * out, h, Math.sin(a) * out);
    blade(m, foot, tip, (lod ? 0.13 : 0.082) * rng.range(0.8, 1.2), a0, a1, 0.1 * r, rng.next());
  }
  return m;
}

/** Small filler between the big things. Order as in PLANT; two lods. */
export function createPlants(): Model[] {
  const material = foliageMaterial({ glow: 0.8, shadowLift: 0.4, underside: 0.9 });
  const size: [(lod: number) => Mesher, number, number][] = [[stalks, 0.98, 0.3], [lupin, 0.85, 0.32], [fern, 0.42, 0.7], [tuft, 0.92, 0.5]];
  return size.map(([make, height, radius]) => ({ lods: [0, 1].map((l) => make(l).build((y) => 0.09 * y * y + 0.02 * y)), material, height, radius }));
}
