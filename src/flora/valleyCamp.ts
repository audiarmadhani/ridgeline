import { bar, beam, dice, solid, wood } from '../landmarks/build';
import { box, Kit, Soup, tube, type P2, type P3 } from '../truck/geo';

/** A canoe drawn up on the sand, keel down, 5 m long along Z. */
export function createCanoe() {
  const kit = new Kit(), L = 2.55, B = 0.46, H = 0.42, N = 24, M = 10;
  const wide = (t: number) => B * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.72), sheer = (t: number) => H + 0.16 * Math.abs(t) ** 3, keel = (t: number) => 0.1 * Math.abs(t) ** 3;
  const at = (i: number, k: number, inset: number): P3 => {
    const t = (i / N) * 2 - 1, a = (k / M) * Math.PI, c = Math.cos(a), s = Math.sin(a), w = Math.max(0.012, wide(t) - inset);
    return [w * Math.sign(c) * Math.pow(Math.abs(c), 0.62), sheer(t) - (sheer(t) - keel(t) - inset) * Math.pow(s, 0.72), t * (L - inset)];
  };
  const hull = new Soup(), lining = new Soup(), seats = new Soup();
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
    hull.quad(at(i, k, 0), at(i + 1, k, 0), at(i + 1, k + 1, 0), at(i, k + 1, 0));
    lining.quad(at(i, k, 0.02), at(i, k + 1, 0.02), at(i + 1, k + 1, 0.02), at(i + 1, k, 0.02));
  }
  kit.add(hull, { color: 0xc94a35, gloss: 0.4, crease: 60 }); kit.add(lining, { color: wood.honey, crease: 60 });
  for (const k of [0, M]) kit.add(tube(Array.from({ length: N + 1 }, (_, i) => at(i, k, 0)), [0.026, 0.026] as P2, 5), { color: wood.dark });
  for (const t of [-0.5, 0.05, 0.55]) seats.add(box(2 * wide(t) - 0.02, 0.03, t === 0.05 ? 0.07 : 0.24, 0.008).move(0, sheer(t) - 0.09, t * L));
  kit.add(seats, { color: wood.pale });
  // one paddle left leaning across it
  kit.add(bar([-0.7, 0.2, -0.3], [0.45, 0.6, 0.35], 0.022, 6), { color: wood.pale }); kit.add(box(0.17, 0.5, 0.025, 0.01).rotZ(1.2).move(-0.86, 0.13, -0.39), { color: wood.pale });
  const mesh = solid(kit); mesh.name = 'canoe'; return mesh;
}

/** A canvas ridge tent, open end toward +Z, 2.6 wide and 3.4 long. */
export function createTent() {
  const kit = new Kit(), W = 1.3, H = 1.75, L = 1.7, n = 6;
  // the ridge hangs a little and the walls draw in, as canvas does
  const at = (z: number, k: number, side: number, inset = 0): P3 => { const v = z / L, ridge = H - 0.09 * (1 - v * v); return [side * ((W - inset) * k + 0.1 * Math.sin(k * Math.PI) * -1), ridge * (1 - k) - 0.05 * Math.sin(k * Math.PI) - (k === 1 ? 0.12 : 0) - inset * 0.5, z * (1 - inset * 0.02)]; };
  const cloth = [new Soup(), new Soup()], lining = new Soup();
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const z0 = -L + (2 * L * i) / n, z1 = -L + (2 * L * (i + 1)) / n, k0 = j / 4, k1 = (j + 1) / 4, q: [P3, P3, P3, P3] = [at(z0, k0, side), at(z1, k0, side), at(z1, k1, side), at(z0, k1, side)], b: [P3, P3, P3, P3] = [at(z0, k0, side, 0.04), at(z0, k1, side, 0.04), at(z1, k1, side, 0.04), at(z1, k0, side, 0.04)];
    const c = cloth[j === 3 ? 1 : 0];
    if (side > 0) { c.quad(...q); lining.quad(...b); } else { c.quad(q[3], q[2], q[1], q[0]); lining.quad(b[3], b[2], b[1], b[0]); }
  }
  kit.add(cloth[0], { color: 0xf3dfb8, crease: 40 }); kit.add(cloth[1], { color: 0xd9743a, crease: 40 }); kit.add(lining, { color: 0xb98a62, crease: 40 });
  // closed at the back, two flaps tied open at the front
  const back = new Soup().tri([-W, -0.12, -L], [0, H, -L], [W, -0.12, -L]).tri([-W, -0.12, -L + 0.02], [W, -0.12, -L + 0.02], [0, H, -L + 0.02]);
  kit.add(back, { color: 0xe6cda0 });
  for (const s of [-1, 1]) { const flap = new Soup().tri([0, H, L], [s * W, -0.12, L], [s * W * 0.72, -0.1, L + 0.28]); kit.add(new Soup([...flap.p, ...flap.clone().flip().p]), { color: 0xf3dfb8 }); }
  for (const z of [-L - 0.05, L + 0.05]) {
    kit.add(bar([0, -0.3, z], [0, H + 0.16, z], 0.035, 7), { color: wood.dark });
    kit.add(bar([0, H + 0.08, z], [0, 0, z + Math.sign(z) * 1.5], 0.012, 4, 0.002), { color: 0xd8c096 });
    kit.add(bar([0, -0.2, z + Math.sign(z) * 1.47], [0, 0.16, z + Math.sign(z) * 1.53], 0.025, 5), { color: wood.dark });
  }
  kit.add(box(1.7, 0.09, 2.6, 0.03).move(0, 0.05, 0), { color: 0x4f7fa8 });
  const mesh = solid(kit); mesh.name = 'tent'; return mesh;
}

/** A ring of stones with charred wood, and two logs to sit on. */
export function createFirePlace() {
  const kit = new Kit(), d = dice(12);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, s = d.range(0.2, 0.3); kit.add(box(s * 1.2, s, s, 0.07).rotY(d.next() * 6).rotX(d.jit(0.2)).move(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62), { color: d.shade(0x9a95a0, 0.12), crease: 60 }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + d.jit(0.2); kit.add(bar([Math.cos(a) * 0.42, 0.04, Math.sin(a) * 0.42], [Math.cos(a) * -0.05, 0.42, Math.sin(a) * -0.05], 0.05, 6), { color: i % 2 ? 0x3a2c2a : wood.dark }); }
  for (const [x, z, t] of [[-1.7, 0.1, 1.4], [0.5, 1.75, 0.2]]) { const c = Math.cos(t), s = Math.sin(t); kit.add(bar([x - c * 0.9, 0.17, z + s * 0.9], [x + c * 0.9, 0.19, z - s * 0.9], 0.2, 9, 0.03), { color: wood.bark }); }
  const mesh = solid(kit); mesh.name = 'fireplace'; return mesh;
}

/** Posts and rope beside a bridge deck, to look at only: `line` gives the deck's height along it. Built like the engine's own bridges, -Z along the way. */
export function createRopeRail(half: number, side: number, line: (u: number) => number) {
  const kit = new Kit(), d = dice(9), n = Math.round((2 * half) / 2.2);
  for (const s of [-1, 1]) {
    const heads: P3[] = [];
    for (let i = 0; i <= n; i++) {
      const u = -half + (2 * half * i) / n, y = line(u), end = i === 0 || i === n;
      kit.add(bar([s * side, y - 0.5, -u], [s * (side + 0.03) + d.jit(0.03), y + (end ? 1.35 : 1.05), -u + d.jit(0.03)], end ? 0.1 : 0.065, 8), { color: d.shade(end ? wood.beam : wood.bark) });
      heads.push([s * (side + 0.02), y + 0.95, -u]);
    }
    for (const drop of [0, 0.42]) {
      const rope: P3[] = [];
      for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const t = k / 6, a = heads[i], b = heads[i + 1]; rope.push([a[0], a[1] + (b[1] - a[1]) * t - drop - 0.5 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
      rope.push([heads[n][0], heads[n][1] - drop, heads[n][2]]);
      kit.add(tube(rope, 0.028, 6), { color: 0xd8c096, crease: 70 });
    }
  }
  // struts under the deck, down into both walls of the gorge
  for (const s of [-1, 1]) for (const v of [-1, 1]) kit.add(beam([v * side * 0.8, line(s * half * 0.35) - 0.35, -s * half * 0.35], [v * side * 0.8, line(s * half) - 4.6, -s * (half * 0.86)], 0.22, 0.22), { color: wood.dark });
  const mesh = solid(kit); mesh.name = 'rail'; return mesh;
}
