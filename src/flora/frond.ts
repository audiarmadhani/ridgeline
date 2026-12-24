import { Color, Vector3 } from 'three/webgpu';
import { Mesher, WOOD } from './mesher';
import { clamp01, lerp, smooth } from './rng';

/** Needle colours from the trunk outward. */
export interface Ramp { dark: Color; mid: Color; light: Color }

export interface Frond {
  root: Vector3;
  angle: number;
  len: number;
  /** Half width at the broadest point. */
  width: number;
  /** How steeply it hangs: 0 level, 1 at 45 degrees. */
  droop: number;
  /** Pairs of side teeth. */
  teeth: number;
  /** 0 at the lowest branches, 1 at the top of the tree. */
  high: number;
  shade: number;
  phase: number;
  roll: number;
}

const c = new Color();
/** s runs from trunk to tip, high from the lowest tier to the top. */
export function needle(ramp: Ramp, s: number, high: number, shade: number) {
  const k = clamp01(s);
  if (k < 0.55) c.copy(ramp.dark).lerp(ramp.mid, smooth(0.12, 0.55, k)); else c.copy(ramp.mid).lerp(ramp.light, smooth(0.55, 1, k));
  return c.multiplyScalar(shade * lerp(0.74, 1.04, high));
}

/** A broad drooping spray: a folded blade with forward pointing teeth on both sides, like one big serrated leaf. */
export function frond(m: Mesher, ramp: Ramp, f: Frond) {
  const { root, len, width, teeth } = f;
  const out = new Vector3(Math.cos(f.angle), 0, Math.sin(f.angle)), side = new Vector3(-out.z, 0, out.x);
  const put = (s: number, w: number, light = s) => {
    // Droops from the trunk, then levels a little toward the tip.
    const y = -len * f.droop * (0.75 * s + 0.55 * s * s - 0.3 * s * s * s) - Math.abs(w) * width * 0.34 + w * f.roll * width;
    const p = new Vector3().copy(root).addScaledVector(out, len * s).addScaledVector(side, w * width);
    p.y += y;
    // The whole tree is lit as one cone; a frond only hints at its own fold.
    const n = new Vector3(p.x - root.x, 0, p.z - root.z).normalize().multiplyScalar(0.8).addScaledVector(out, 0.3).addScaledVector(side, w * 0.28);
    n.y = lerp(0.75, 0.3, s);
    return m.vertex(p, n, needle(ramp, light, f.high, f.shade), { leaf: 1, sway: 0, flutter: 0.035 * s * s * Math.min(1, len / 2), phase: f.phase });
  };
  const half = (s: number) => (s < 0.42 ? lerp(0.45, 1, s / 0.42) : lerp(1, 0.3, (s - 0.42) / 0.58));
  const spine: number[] = [], notch: number[][] = [[], []], tooth: number[][] = [[], []];
  for (let k = 0; k <= teeth; k++) {
    const s = lerp(0.03, 0.72, k / teeth);
    spine.push(put(s, 0));
    [-1, 1].forEach((d, e) => notch[e].push(put(s, d * half(s) * (k === 0 ? 0.75 : 0.34), s * 0.85)));
    if (k) [-1, 1].forEach((d, e) => tooth[e].push(put(s + 0.32 / teeth ** 0.7 - 0.05, d * half(s - 0.12) * 1.1, s + 0.28)));
  }
  const tip = put(1, 0, 1.05);
  const tri = (e: number, a: number, b: number, d: number) => (e ? m.tri(a, d, b) : m.tri(a, b, d));
  for (const e of [0, 1]) {
    for (let k = 0; k < teeth; k++) {
      tri(e, spine[k], spine[k + 1], notch[e][k]);
      tri(e, notch[e][k], spine[k + 1], notch[e][k + 1]);
      tri(e, notch[e][k], notch[e][k + 1], tooth[e][k]);
    }
    tri(e, spine[teeth], tip, notch[e][teeth]);
  }
}

/** A dark star shaped cone under a tier, so no daylight or bare trunk shows between the fronds. */
export function lining(m: Mesher, ramp: Ramp, top: Vector3, rim: Vector3, r: number, drop: number, turn: number, sides: number) {
  const plant = { ...WOOD, leaf: 1 };
  const apex = m.vertex(top, new Vector3(0, 1, 0), ramp.dark, plant);
  const edge = Array.from({ length: sides }, (_, k) => {
    const a = turn + (k / sides) * Math.PI * 2, n = new Vector3(Math.cos(a), 0.3, Math.sin(a)), far = k % 2 ? 1 : 0.72;
    return m.vertex(new Vector3(n.x * r * far, -drop * far, n.z * r * far).add(rim), n, ramp.dark, plant);
  });
  edge.forEach((v, k) => m.tri(apex, edge[(k + 1) % sides], v));
}

/** The short tuft at the very top. */
export function leader(m: Mesher, ramp: Ramp, base: Vector3, tip: Vector3, r: number) {
  const plant = { ...WOOD, leaf: 1 }, t = m.vertex(tip, new Vector3(0, 1, 0), needle(ramp, 1, 1, 1), plant);
  const ring = [0, 1, 2, 3].map((k) => {
    const n = new Vector3(Math.cos((k * Math.PI) / 2), 0.4, Math.sin((k * Math.PI) / 2));
    return m.vertex(new Vector3(n.x * r, 0, n.z * r).add(base), n, needle(ramp, 0.7, 1, 1), plant);
  });
  ring.forEach((v, k) => m.tri(v, t, ring[(k + 1) % 4]));
}
