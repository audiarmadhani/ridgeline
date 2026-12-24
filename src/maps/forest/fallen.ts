import { Color, Mesh, Vector3 } from 'three/webgpu';
import { foliageMaterial } from '../../flora/material';
import { Mesher, WOOD } from '../../flora/mesher';
import { lerp, Rng, smooth } from '../../flora/rng';

const BARK = new Color(0x8a5238), GROOVE = new Color(0x3f2620), MOSS = new Color(0x7f9a3a), DEEP = new Color(0x466b30), WOODY = new Color(0xd09a62), HEART = new Color(0x9a5c38);
const UP = new Vector3(0, 1, 0);
let material: ReturnType<typeof foliageMaterial> | undefined;

export interface Fallen {
  /** Axis at the root end and at the thin end, in the world. */
  from: Vector3; to: Vector3;
  /** Radius at both ends. */
  thick: number; thin: number;
  seed: number;
  /** 'roots' tears a plate of roots out of the ground, 'snapped' ends in splinters, 'cut' was sawn. */
  root: 'roots' | 'snapped' | 'cut'; tip: 'snapped' | 'cut';
  /** 0..1, how much of the upper side is under moss. */
  moss: number;
}

/** A giant lying on the ground, in world space: furrowed bark, a pelt of moss along the top. */
export function createFallen(f: Fallen) {
  const m = new Mesher(), rng = new Rng(f.seed), axis = f.to.clone().sub(f.from), long = axis.length(), t = axis.clone().normalize();
  const side = new Vector3().crossVectors(t, UP).normalize(), up = new Vector3().crossVectors(side, t);
  const ribs = 9, sides = 36, rows = Math.max(8, Math.round(long / 1.1)), wave = Array.from({ length: ribs }, () => rng.range(0.6, 1.3)), phase = rng.next() * 6;
  const rib = (a: number) => { const w = ((a / 6.2832) * ribs + ribs) % ribs, k = Math.round(w) % ribs; return (1 - Math.min(1, Math.abs(w - Math.round(w)) * 2)) ** 0.7 * wave[k]; };
  const flare = (u: number) => (f.root === 'cut' ? 0 : 0.42 * Math.max(0, 1 - (u * long) / (f.thick * 3.2)) ** 2);
  const radius = (u: number, a: number) => lerp(f.thick, f.thin, u) * (0.93 + 0.13 * rib(a) + flare(u) * (0.4 + rib(a)));
  const middle = (u: number) => f.from.clone().addScaledVector(axis, u).addScaledVector(side, Math.sin(u * 5 + phase) * 0.12);
  const out = (a: number) => side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
  // moss lies on the top and hangs down in tongues
  const pelt = (u: number, a: number) => smooth(1.05 - f.moss * 1.25, 1.2 - f.moss * 1.25, Math.sin(a) + 0.34 * Math.sin(u * long * 0.9 + phase) + 0.26 * Math.sin(u * long * 2.3 + a * 3) + 0.2 * rib(a));
  const at = (u: number, a: number) => { const g = pelt(u, a); return middle(u).addScaledVector(out(a), radius(u, a) + 0.05 * g); };
  const ids: number[][] = [];
  for (let k = 0; k <= rows; k++) {
    const u = k / rows, ring: number[] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 6.2832, e = 0.06, n = new Vector3().crossVectors(at(Math.min(1, u + 0.01), a).sub(at(Math.max(0, u - 0.01), a)), at(u, a + e).sub(at(u, a - e)));
      if (n.dot(out(a)) < 0) n.negate();
      const g = pelt(u, a), low = smooth(-1, 0.2, Math.sin(a));
      const c = GROOVE.clone().lerp(BARK, smooth(0.15, 0.7, rib(a))).multiplyScalar(lerp(0.6, 1, low)).lerp(DEEP.clone().lerp(MOSS, smooth(0.2, 1, Math.sin(a))), g);
      ring.push(m.vertex(at(u, a), n, c, WOOD));
    }
    ids.push(ring);
  }
  for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; m.tri(ids[k][i], ids[k + 1][j], ids[k][j]); m.tri(ids[k][i], ids[k + 1][i], ids[k + 1][j]); }

  const face = (u: number, dir: number, kind: 'roots' | 'snapped' | 'cut') => {
    const n = t.clone().multiplyScalar(dir), c = middle(u), tone = kind === 'roots' ? GROOVE : HEART;
    const mid = m.vertex(c.clone().addScaledVector(n, kind === 'cut' ? 0.02 : -0.5), n, tone, WOOD);
    const rim = Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 6.2832; return m.vertex(c.clone().addScaledVector(out(a), radius(u, a) * 0.98), n, kind === 'roots' ? BARK : WOODY, WOOD); });
    rim.forEach((v, i) => m.tri(mid, v, rim[(i + 1) % sides]));
    if (kind === 'snapped') for (let i = 0; i < sides; i++) {
      // long splinters of pale wood
      const a = (i / sides) * 6.2832, b = ((i + 1.4) / sides) * 6.2832, q = rng.range(0.45, 0.97), r = radius(u, a), len = rng.range(0.3, 1.5) * (i % 3 ? 0.6 : 1), nn = out(a).addScaledVector(n, 0.3);
      const l = m.vertex(c.clone().addScaledVector(out(a), r * q).addScaledVector(n, -0.4), nn, HEART, WOOD), p = m.vertex(c.clone().addScaledVector(out(b), r * q).addScaledVector(n, -0.4), nn, HEART, WOOD);
      m.tri(l, p, m.vertex(c.clone().addScaledVector(out((a + b) / 2), r * q * 0.96).addScaledVector(n, len), nn, WOODY, WOOD));
    }
    if (kind === 'roots') for (let i = 0; i < 17; i++) {
      // roots reach out from the plate like a frayed star
      const a = (i / 17) * 6.2832 + rng.jitter(0.2), r0 = f.thick * 0.6, reach = f.thick * rng.range(1.7, 3.0), bend = rng.range(-0.9, 0.5), steps = 5, w = f.thick * rng.range(0.16, 0.3);
      const p = (s: number) => c.clone().addScaledVector(out(a + bend * s * s * 0.5), lerp(r0, reach, s)).addScaledVector(n, 0.25 + Math.sin(s * 2.4) * f.thick * 0.35 - s * 0.5);
      const ringAt = (s: number) => {
        const q = p(s), along = p(Math.min(1, s + 0.05)).sub(p(Math.max(0, s - 0.05))).normalize(), x = new Vector3().crossVectors(along, n).normalize(), y = new Vector3().crossVectors(x, along), rr = w * (1 - s) ** 0.8 + 0.015;
        return Array.from({ length: 5 }, (_, k) => { const b = (k / 5) * 6.2832, d = x.clone().multiplyScalar(Math.cos(b)).addScaledVector(y, Math.sin(b)); return m.vertex(q.clone().addScaledVector(d, rr), d, GROOVE.clone().lerp(BARK, 0.3 + 0.6 * s), WOOD); });
      };
      let last = ringAt(0);
      for (let s = 1; s <= steps; s++) { const next = ringAt(s / steps); for (let k = 0; k < 5; k++) { const j = (k + 1) % 5; m.tri(last[k], next[j], last[j]); m.tri(last[k], next[k], next[j]); } last = next; }
    }
  };
  face(0, -1, f.root); face(1, 1, f.tip);
  material ??= foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 });
  const mesh = new Mesh(m.build(() => 0), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
