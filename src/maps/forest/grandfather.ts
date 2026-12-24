import { Color, Mesh, Vector3 } from 'three/webgpu';
import { foliageMaterial } from '../../flora/material';
import { Mesher, tube, WOOD } from '../../flora/mesher';
import { lerp, Rng, smooth } from '../../flora/rng';
import { noise } from '../../world/noise';

const BARK = new Color(0x8a5238), GROOVE = new Color(0x3f2620), MOSS = new Color(0x86a23e), DEEP = new Color(0x466b30), PALE = new Color(0xc48a58), CHAR = new Color(0x4a2c24), HEART = new Color(0x8c5238);
export const GIRTH = { outer: 4.25, inner: 3.6, axis: 1.8 };

/**
 * The oldest giant of all, fallen and hollow: a tunnel to drive through. `from` and `to` are points of the floor at both ends.
 * The heart has rotted away and the roof has fallen in here and there, so sun comes in and the camera can look in too.
 */
export function createGrandfather(from: Vector3, to: Vector3) {
  const m = new Mesher(), rng = new Rng(404), axis = to.clone().sub(from), long = axis.length(), t = axis.clone().normalize();
  const side = new Vector3().crossVectors(t, new Vector3(0, 1, 0)).normalize(), up = new Vector3().crossVectors(side, t), a0 = -0.62, a1 = Math.PI + 0.62;
  const rows = 44, sides = 46, ribs = 17, wave = Array.from({ length: ribs + 1 }, () => rng.range(0.55, 1.35));
  const rib = (a: number) => { const w = ((a - a0) / (a1 - a0)) * ribs, k = Math.round(w); return (1 - Math.min(1, Math.abs(w - k) * 2)) ** 0.7 * (wave[k] ?? 1); };
  const angle = (i: number) => lerp(a0, a1, i / sides);
  const out = (a: number) => side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
  const flare = (u: number) => 0.8 * Math.max(0, 1 - (u * long) / 4) ** 2;
  /** Metres along the axis: both ends are torn, not sawn. */
  const along = (u: number, a: number) => u * long + (u > 0.9 ? 1.5 * noise(a * 2.6, 7.3) * smooth(0.9, 1, u) : -0.8 * noise(a * 2.1, 3.1) * smooth(0.12, 0, u));
  const at = (u: number, a: number, r: number) => from.clone().addScaledVector(t, along(u, a)).addScaledVector(up, GIRTH.axis).addScaledVector(out(a), r);
  const outer = (u: number, a: number) => GIRTH.outer * lerp(1.02, 0.96, u) - 0.22 + 0.4 * rib(a) + flare(u) * (0.4 + rib(a));
  const inner = (u: number, a: number) => GIRTH.inner + 0.16 * noise(a * 3, u * 9) + flare(u) * 0.3;
  // three windows in the roof with ragged edges, and the arches of trunk left standing between them
  const WINDOWS = [[0.27, 1.95, 0.105, 0.72], [0.55, 1.28, 0.115, 0.86], [0.82, 1.85, 0.08, 0.62]];
  const gone = (u: number, a: number) => u < 0 || u > 1 || a < a0 || a > a1 || WINDOWS.some(([wu, wa, ru, ra]) => Math.hypot((u - wu) / ru, (a - wa) / ra) + 0.28 * noise(u * 26, a * 5) < 1);
  const open = (k: number, i: number) => k < 0 || k >= rows || i < 0 || i >= sides || gone((k + 0.5) / rows, angle(i + 0.5));
  const pelt = (u: number, a: number) => smooth(0.36, 0.52, Math.sin(a) - 0.12 + 0.34 * Math.sin(u * long * 0.9) + 0.26 * Math.sin(u * long * 2.3 + a * 3) + 0.2 * rib(a));

  const skin = (radius: (u: number, a: number) => number, dir: number, tone: (u: number, a: number) => Color) => Array.from({ length: rows + 1 }, (_, k) => Array.from({ length: sides + 1 }, (_, i) => {
    const u = k / rows, a = angle(i), e = 0.04, n = new Vector3().crossVectors(at(Math.min(1, u + 0.01), a, radius(u, a)).sub(at(Math.max(0, u - 0.01), a, radius(u, a))), at(u, a + e, radius(u, a + e)).sub(at(u, a - e, radius(u, a - e))));
    if (n.dot(out(a)) * dir < 0) n.negate();
    return m.vertex(at(u, a, radius(u, a)), n, tone(u, a), WOOD);
  }));
  const bark = skin((u, a) => outer(u, a) + 0.07 * pelt(u, a), 1, (u, a) => GROOVE.clone().lerp(BARK, smooth(0.15, 0.7, rib(a))).multiplyScalar(lerp(0.65, 1, smooth(-0.4, 0.3, Math.sin(a)))).lerp(DEEP.clone().lerp(MOSS, smooth(0.3, 1, Math.sin(a))), pelt(u, a)));
  const heart = skin(inner, -1, (u, a) => CHAR.clone().lerp(HEART, smooth(-0.3, 0.45, noise(a * 5, u * 3) + 0.25 * Math.sin(a * 23))).lerp(PALE, 0.55 * smooth(0.12, 0, Math.min(u, 1 - u)) + 0.35 * smooth(0.6, 1, Math.sin(a))));
  const quad = (a: number, b: number, c: number, d: number) => { m.tri(a, b, c); m.tri(a, c, d); };
  /** Torn wood between bark and heart, along one edge of a hole. */
  const lip = (k0: number, i0: number, k1: number, i1: number, n: Vector3) => {
    const p = (k: number, i: number, deep: boolean) => { const u = k / rows, a = angle(i); return m.vertex(at(u, a, deep ? inner(u, a) : outer(u, a)), n, deep ? HEART : PALE, WOOD); };
    quad(p(k0, i0, false), p(k1, i1, false), p(k1, i1, true), p(k0, i0, true));
  };
  for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) {
    if (open(k, i)) continue;
    quad(bark[k][i], bark[k + 1][i], bark[k + 1][i + 1], bark[k][i + 1]); quad(heart[k][i], heart[k][i + 1], heart[k + 1][i + 1], heart[k + 1][i]);
    const a = angle(i + 0.5), tangent = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, -Math.sin(a));
    if (open(k - 1, i)) lip(k, i, k, i + 1, t.clone().negate());
    if (open(k + 1, i)) lip(k + 1, i, k + 1, i + 1, t.clone());
    if (open(k, i - 1)) lip(k, i, k + 1, i, tangent.clone().negate());
    if (open(k, i + 1)) lip(k, i + 1, k + 1, i + 1, tangent);
  }

  // the roots he tore out of the ground stand round the way in like a frayed star
  for (let i = 0; i < 23; i++) {
    const a = lerp(-0.5, Math.PI + 0.5, i / 22) + rng.jitter(0.06), bend = rng.jitter(0.5), reach = rng.range(6.2, 9.4), w = rng.range(0.24, 0.52), back = rng.range(-0.6, 0.9);
    const p = (s: number) => from.clone().addScaledVector(up, GIRTH.axis).addScaledVector(out(a + bend * s * s * 0.6), lerp(3.95, reach, s)).addScaledVector(t, 0.9 - Math.sin(s * 2.6) * 1.1 - back * s);
    tube(m, Array.from({ length: 8 }, (_, k) => { const s = k / 7; return { p: p(s), r: w * (1 - s) ** 0.75 + 0.025, c: GROOVE.clone().lerp(BARK, 0.25 + 0.6 * s).lerp(DEEP, i % 4 === 1 ? 0.6 * (1 - s) : 0) }; }), 7);
    if (i % 2) { const q = p(0.45), d = out(a + bend * 0.12 + (i % 4 === 1 ? 0.6 : -0.6)); tube(m, [0, 1, 2, 3].map((k) => ({ p: q.clone().addScaledVector(d, k * 0.6).addScaledVector(t, -Math.sin(k) * 0.3), r: w * 0.5 * (1 - k / 3) + 0.02, c: GROOVE.clone().lerp(BARK, 0.6) })), 5); }
  }
  const mesh = new Mesh(m.build(() => 0), foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'grandfather';
  return mesh;
}
