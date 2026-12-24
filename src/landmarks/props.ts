import { type Object3D } from 'three/webgpu';
import { box, circle, Kit, lathe, offset, Soup, tube, type P2, type P3 } from '../truck/geo';
import type { Prop } from './cabin';
import { bar, beam, dice, solid, spin, wood } from './build';

type Dice = ReturnType<typeof dice>;

/** Flat stone: an uneven outline with two chamfers, resting on y = 0. */
function slab(d: Dice, rx: number, rz: number, h: number): Soup {
  const n = 7 + Math.floor(d.next() * 3), phase = d.next() * 6;
  const outline: P2[] = Array.from({ length: n }, (_, i) => {
    const a = phase + ((i + d.jit(0.26)) / n) * 2 * Math.PI, r = 1 + d.jit(0.1);
    return [Math.cos(a) * rx * r, Math.sin(a) * rz * r];
  });
  const e = Math.min(h * 0.3, 0.045), tilt = d.jit(0.12), lean = d.jit(0.12);
  const ring = (inset: number, y: number): P3[] => (inset ? offset(outline, inset) : outline).map(([x, z]) => [x, y + (y > h / 2 ? (x * tilt + z * lean) * 0.5 : 0), z]);
  const rings = [ring(e * 0.9, 0), ring(0, e * 1.1), ring(e * 0.15, h - e), ring(e * 1.1, h)];
  const s = new Soup();
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.quad(rings[k - 1][i], rings[k][i], rings[k][j], rings[k - 1][j]); }
  for (let i = 2; i < n; i++) { s.tri(rings[3][0], rings[3][i], rings[3][i - 1]); s.tri(rings[0][0], rings[0][i - 1], rings[0][i]); }
  return s;
}

export function createCairn(): Object3D {
  const kit = new Kit(), d = dice(5);
  const greys = [0x9a8f9e, 0xb59a94, 0x857b8c, 0xa79aa6];
  // Base stones, sunk so the cairn also sits on a slope.
  kit.add(slab(d, 0.4, 0.36, 0.55).move(0, -0.42, 0), { color: greys[2], crease: 60 });
  const stones: [number, number, number][] = [[0.36, 0.3, 0.16], [0.27, 0.3, 0.11], [0.29, 0.22, 0.15], [0.19, 0.22, 0.1], [0.21, 0.16, 0.12], [0.14, 0.13, 0.07]];
  let y = 0.1;
  stones.forEach(([rx, rz, h], i) => {
    const s = slab(d, rx, rz, h).rotZ(d.jit(0.05)).rotX(d.jit(0.05)).rotY(d.next() * 6).move(d.jit(0.045), y, d.jit(0.045));
    kit.add(s, { color: d.shade(greys[(i * 3 + 1) % 4], 0.06), crease: 60 });
    y += h - 0.008;
  });
  kit.add(slab(d, 0.13, 0.11, 0.12).rotZ(0.08).move(0.015, y - 0.004, 0), { color: 0xf6ece2, crease: 60 });
  // Small stones leaning against the foot.
  for (const [a, r, k] of [[0.6, 0.47, 0.13], [2.3, 0.5, 0.1], [4.4, 0.46, 0.12]])
    kit.add(slab(d, k * 1.2, k, k).rotZ(d.jit(0.3)).move(Math.cos(a) * r, -0.035, Math.sin(a) * r), { color: d.shade(greys[Math.floor(d.next() * 4)], 0.06), crease: 60 });
  const mesh = solid(kit);
  mesh.name = 'cairn';
  return mesh;
}

export function createWinchPost(): Prop {
  const kit = new Kit(), r = 0.105;
  // Eight-sided concrete foot that runs into the ground.
  kit.add(spin([[0.44, -1], [0.44, 0.07], [0.4, 0.13], [0.22, 0.17], [0, 0.17]], 8, Math.PI / 8), { color: wood.concrete, crease: 40 });
  kit.add(box(0.36, 0.035, 0.36, 0.01).move(0, 0.18, 0), { color: wood.iron });
  for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) kit.add(spin([[0.026, 0.19], [0.026, 0.215], [0.012, 0.235], [0, 0.235]], 6).move(x, 0, z), { color: wood.steel, gloss: 1 });
  // Gussets.
  for (let i = 0; i < 4; i++) kit.add(beam([0.15, 0.2, 0], [0.085, 0.4, 0], 0.025, 0.05, 0.006).rotY((i * Math.PI) / 2), { color: wood.steel, gloss: 0.6 });
  kit.add(spin([[r, 0.19], [r, 1.05]], 18), { color: 0xd6d2dc, gloss: 0.75, crease: 60 });
  // Red band edged in cream, thick enough to stand out against grass at 25 m, and a domed red cap.
  const band = (y0: number, y1: number, o: number, color: number) => kit.add(spin([[r, y0], [r + o, y0 + 0.006], [r + o, y1 - 0.006], [r, y1]], 18), { color, crease: 60 });
  band(0.76, 1.0, 0.012, wood.red);
  band(0.7, 0.76, 0.009, wood.cream);
  band(1.0, 1.05, 0.009, wood.cream);
  kit.add(spin([[r - 0.01, 1.045], [r + 0.02, 1.05], [r + 0.02, 1.075], [r * 0.75, 1.115], [0, 1.13]], 18), { color: wood.red, crease: 60 });
  // Eye bolt through the post: ring towards +Z, nut behind.
  const y = 0.56;
  kit.add(bar([0, y, -0.17], [0, y, 0.18], 0.028, 10), { color: wood.steel, gloss: 1 });
  kit.add(lathe([[0, 0], [0.06, 0], [0.06, 0.02], [0.05, 0.028], [0, 0.028]], 14).move(0, y, r - 0.004), { color: wood.steel, gloss: 1 });
  kit.add(lathe([[0, 0], [0.05, 0], [0.05, 0.035], [0.042, 0.042], [0, 0.042]], 6).rotY(Math.PI).move(0, y, -r + 0.004), { color: wood.steel, gloss: 1 });
  const ring = circle(0.088, 20).map(([a, b]): P3 => [0, y + a, 0.25 + b]);
  kit.add(tube(ring, 0.026, 8, [1, 0, 0], true), { color: 0xf08a2c, crease: 70 });
  const mesh = solid(kit);
  mesh.name = 'winch-post';
  return { root: mesh, solids: [{ x: 0, z: 0, r: 0.2 }] };
}

export function createLog(length: number): Object3D {
  const kit = new Kit(), d = dice(Math.round(length * 100) + 3);
  const R = 0.22, sides = 14, rows = Math.max(4, Math.round(length / 0.28));
  const ridge = Array.from({ length: sides }, (_, i) => 1 + (i % 2 ? 0.06 : -0.06) + d.jit(0.03));
  const bow = d.jit(0.05), phase = d.next() * 6;
  /** Centre line and girth along the trunk, u from 0 to 1. Thicker at the root end. */
  const middle = (u: number): P3 => [(u - 0.5) * length, R * 0.86, Math.sin(u * 3.1 + phase) * 0.06 + bow * u];
  const girth = (u: number) => R * (1.09 - 0.2 * u);
  const point = (u: number, i: number, k = 1): P3 => {
    const a = ((i % sides) / sides) * 2 * Math.PI, [x, y, z] = middle(u), r = girth(u) * ridge[i % sides] * k;
    return [x, y + Math.sin(a) * r, z + Math.cos(a) * r];
  };
  // Bark in long strips of slightly different brown, moss on parts of the upper side.
  const bark = Array.from({ length: 3 }, () => new Soup()), moss = new Soup();
  const mossy = (k: number, i: number) => {
    const top = Math.sin(((i + 0.5) / sides) * 2 * Math.PI);
    return k >= 0 && k < rows && top > 0.45 && Math.sin(k * 0.9 + phase) + Math.sin(i * 2.3 + k * 0.4) * 0.7 > 0.55;
  };
  for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) {
    const u0 = k / rows, u1 = (k + 1) / rows, plain = bark[(i * 2 + (i >> 2)) % 3];
    const a = point(u0, i), b = point(u1, i), c = point(u1, i + 1), e = point(u0, i + 1);
    if (!mossy(k, i)) { plain.quad(a, b, c, e); continue; }
    // Patches end in points, not in square steps.
    if (!mossy(k - 1, i)) { moss.tri(a, b, c); plain.tri(a, c, e); }
    else if (!mossy(k + 1, i)) { moss.tri(a, b, e); plain.tri(b, c, e); }
    else moss.quad(a, b, c, e);
  }
  bark.forEach((s, i) => kit.add(s, { color: [0x7a5745, 0x8a6551, 0x6b4c3d][i], crease: 45 }));
  if (moss.p.length) kit.add(moss, { color: 0x7d8a42, crease: 45 });
  // Sawn ends: a bark rim, pale wood and a darker heart.
  for (const [u, sign] of [[0, -1], [1, 1]] as const) {
    const discs: [number, number, number, number][] = [[1, 0, 0.93, 0.02], [0.93, 0.02, 0.5, 0.024], [0.5, 0.024, 0, 0.026]];
    discs.forEach(([k0, o0, k1, o1], n) => {
      const s = new Soup();
      const at = (i: number, k: number, o: number): P3 => { const p = point(u, i, k); return [p[0] + sign * o, p[1], p[2]]; };
      for (let i = 0; i < sides; i++) s.quad(at(i, k0, o0), at(i + 1, k0, o0), at(i + 1, k1, o1), at(i, k1, o1));
      kit.add(sign > 0 ? s.flip() : s, { color: [0x7a5847, 0xe8c596, 0xd9a874][n], crease: 60 });
    });
  }
  // Broken branch stubs: snapped at an angle, pale inside.
  const stubs = Math.max(2, Math.round(length / 1.3));
  for (let n = 0; n < stubs; n++) {
    const u = (n + 0.5 + d.jit(0.25)) / stubs, a = d.range(0.25, 2.9), r = d.range(0.045, 0.07), len = girth(u) + d.range(0.12, 0.34);
    const [x, y, z] = middle(u);
    const place = (s: Soup) => s.map((p, q, t) => [p, q, t]).rotY(d0).rotX(-a).move(x, y, z);
    const d0 = d.range(0.15, 0.5);
    const cut = (t: number) => (px: number, py: number, pz: number): P3 => [px, py, pz > len - 0.001 ? pz + px * t : pz];
    kit.add(place(lathe([[r * 1.25, girth(u) * 0.7], [r, girth(u) + 0.05], [r * 0.85, len]], 7).map(cut(0.65))), { color: 0x6b4c3d, crease: 35 });
    kit.add(place(lathe([[r * 0.85, len], [0, len]], 7).map(cut(0.65))), { color: 0xe8c596 });
  }
  const mesh = solid(kit);
  mesh.name = 'log';
  return mesh;
}
