import { bar, beam, dice, solid, wood } from '../../landmarks/build';
import { box, Kit, Soup, tube, type P3 } from '../../truck/geo';

/** What the loggers left: a tripod with block and tackle over a last log, a sledge, and a patched canvas shelter. Origin at the tripod. */
export function createCampGear() {
  const kit = new Kit(), d = dice(61);
  // tripod
  for (const a of [0.4, 2.5, 4.6]) { const x = Math.cos(a) * 2.5, z = Math.sin(a) * 2.5; kit.add(bar([x, -0.4, z], [-x * 0.09, 6.1, -z * 0.09], 0.13, 9), { color: d.shade(wood.bark), crease: 45 }); }
  for (const y of [5.42, 5.52, 5.62]) kit.add(tube([[0.24, y, 0], [0, y, 0.24], [-0.24, y, 0], [0, y, -0.24], [0.24, y, 0]], 0.045, 6), { color: 0xd8c096, crease: 70 });
  kit.add(box(0.2, 0.34, 0.14, 0.03).move(0, 4.9, 0), { color: wood.red });
  for (const x of [-0.05, 0.05]) kit.add(tube([[x, 5.5, 0], [x, 4.0, 0], [x * 0.5, 2.5, 0]], 0.022, 6), { color: 0xd8c096, crease: 70 });
  kit.add(tube([[0, 2.55, 0], [0, 2.3, 0], [0.13, 2.14, 0], [0.02, 1.98, 0], [-0.13, 2.1, 0]], 0.04, 7), { color: wood.iron, gloss: 0.5 });
  kit.add(tube([[0.1, 5.4, 0], [1.3, 3.0, 1.2], [2.3, 0.9, 2.3], [2.5, 0.1, 2.5], [3.1, 0.05, 2.9], [3.2, 0.05, 2.4], [2.7, 0.05, 2.3]], 0.024, 6), { color: 0xd8c096, crease: 70 });
  // sledge with a log on it
  const sx = -4.6, sz = 0.6;
  for (const s of [-1, 1]) { kit.add(beam([sx + s * 0.8, 0.14, sz - 2], [sx + s * 0.8, 0.14, sz + 1.7], 0.18, 0.28), { color: d.shade(wood.beam) }); kit.add(beam([sx + s * 0.8, 0.14, sz + 1.65], [sx + s * 0.8, 0.62, sz + 2.5], 0.17, 0.24), { color: d.shade(wood.beam) }); }
  for (const z of [-1.5, 0, 1.4]) kit.add(beam([sx - 1.05, 0.4, sz + z], [sx + 1.05, 0.4, sz + z], 0.24, 0.24), { color: d.shade(wood.dark) });
  kit.add(bar([sx - 0.1, 0.98, sz - 3.1], [sx + 0.05, 0.98, sz + 2.2], 0.47, 14, 0.03), { color: 0x7a5745, crease: 45 });
  for (const z of [-1.1, 1.0]) kit.add(tube([[sx - 0.98, 0.5, sz + z], [sx - 0.45, 1.2, sz + z], [sx, 1.49, sz + z], [sx + 0.45, 1.2, sz + z], [sx + 0.98, 0.5, sz + z]], 0.03, 6), { color: wood.iron, gloss: 0.4 });
  // shelter: a ridge pole on two forked sticks, cream canvas with a sag and one red patch
  const cx = 5.6, cz = -2.2, L = 2.3, ridge = (z: number) => 2.25 - 0.12 * (1 - (z / L) ** 2);
  for (const s of [-1, 1]) for (const k of [-1, 1]) kit.add(bar([cx + k * 0.75, -0.3, cz + s * L], [cx - k * 0.12, 2.55, cz + s * L], 0.055, 7), { color: d.shade(wood.bark) });
  kit.add(bar([cx, 2.27, cz - L - 0.4], [cx, 2.27, cz + L + 0.4], 0.06, 7), { color: d.shade(wood.bark) });
  const canvas = new Soup(), patch = new Soup(), N = 8;
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) {
    const p = (u: number, v: number, lift = 0): P3 => { const z = -L + (2 * L * u) / N, q = v / 5; return [cx + s * (q * 1.85 + lift), ridge(z) * (1 - q) + 0.25 * q - Math.sin(q * 3.14) * 0.16 + lift, cz + z]; };
    const lift = s === 1 && i > 1 && i < 4 && k > 1 && k < 4 ? 0.02 : 0, to = lift ? patch : canvas, q = [p(i, k, lift), p(i + 1, k, lift), p(i + 1, k + 1, lift), p(i, k + 1, lift)] as const;
    to.quad(...q); to.quad(q[3], q[2], q[1], q[0]);
  }
  kit.add(canvas, { color: 0xd9c9a0, crease: 60 }); kit.add(patch, { color: 0xb5523a, crease: 60 });
  for (const [x, z, s] of [[cx - 0.5, cz + 0.4, 0.55], [cx + 0.35, cz - 0.7, 0.45]]) kit.add(box(s, s * 0.8, s, 0.02).move(x, s * 0.4, z), { color: d.shade(wood.honey) });
  // a saw left standing in the last cut, and an axe in a block
  kit.add(bar([1.9, 0.34, -3.6], [4.9, 0.34, -3.9], 0.34, 12, 0.03), { color: 0x8a6551, crease: 45 });
  const saw = new Soup(); for (let i = 0; i < 12; i++) { const z0 = -4.75 + i * 0.17, z1 = z0 + 0.17, arc = (z: number) => 0.12 * (1 - ((z + 3.73) / 1.02) ** 2); const a: P3 = [3.3, 0.62 - arc(z0), z0], b: P3 = [3.3, 0.62 - arc(z1), z1], c: P3 = [3.3, 0.84, z1], e: P3 = [3.3, 0.84, z0]; saw.quad(a, b, c, e); saw.quad(e, c, b, a); }
  kit.add(saw, { color: wood.steel, gloss: 0.7 });
  for (const z of [-4.72, -2.74]) kit.add(bar([3.3, 0.68, z], [3.3, 1.12, z], 0.028, 7), { color: wood.honey });
  const mesh = solid(kit); mesh.name = 'camp';
  return { root: mesh, solids: [{ x: 2.3, z: 1, r: 0.2 }, { x: -2, z: 1.5, r: 0.2 }, { x: -0.3, z: -2.5, r: 0.2 }, { x: sx, z: sz - 1.6, r: 0.9 }, { x: sx, z: sz + 0.2, r: 1 }, { x: sx, z: sz + 1.7, r: 0.8 }, { x: cx, z: cz - 1.4, r: 1.3 }, { x: cx, z: cz + 1.4, r: 1.3 }] };
}

/** Rope along both sides of a hanging bridge. `line(u)` is the height of the deck, u from -half to half along -Z. Not solid: a truck must be able to pass below. */
export function createRopes(half: number, b: number, line: (u: number) => number) {
  const kit = new Kit(), d = dice(19), n = Math.round((2 * half) / 2.1);
  for (const s of [-1, 1]) {
    const heads: P3[] = [];
    for (let i = 0; i <= n; i++) {
      const u = -half + (2 * half * i) / n, y = line(u), end = i === 0 || i === n, x = s * (b + 0.12), tall = end ? 1.6 : 1.08;
      kit.add(bar([x, y - (end ? 1.2 : 0.42), -u], [x + d.jit(0.05), y + tall, -u + d.jit(0.05)], end ? 0.12 : 0.055, 8), { color: d.shade(end ? wood.beam : wood.bark) });
      heads.push([x, y + tall - 0.1, -u]);
    }
    for (const drop of [0, 0.45]) {
      const rope: P3[] = [];
      for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const t = k / 6, h = heads[i], g = heads[i + 1]; rope.push([h[0], h[1] + (g[1] - h[1]) * t - drop - 0.56 * t * (1 - t), h[2] + (g[2] - h[2]) * t]); }
      rope.push([heads[n][0], heads[n][1] - drop, heads[n][2]]);
      kit.add(tube(rope, 0.028, 6), { color: 0xd8c096, crease: 70 });
    }
  }
  const mesh = solid(kit); mesh.name = 'ropes';
  return mesh;
}
