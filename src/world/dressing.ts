import { Color, Matrix4, Vector3, type Mesh, type Scene } from 'three/webgpu';
import { createBoulders, type RockModel } from '../flora';
import { bar, beam, dice, solid, wood } from '../landmarks/build';
import { createLog, createWinchPost } from '../landmarks/props';
import { map } from '../maps/current';
import { box, Kit, tube, type P3 } from '../truck/geo';
import { heightAt, obstacles, stakes } from './height';
import { BEAM, bridgeForm, LOG_PITCH, RISE, world, type Placed } from './obstacles';
import type { Kind, ScatterKit } from './scatter';

const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), at = new Vector3();
const ROCK = new Color(map.palette.rock).lerp(new Color(map.palette.rockWarm), 0.4);
/** What has settled on the treads of old stairs: snow, blown sand, or moss in the greenest colour the fields have. */
const SETTLED = (() => {
  const { fieldA, fieldB, fieldC } = map.palette, green = (h: number) => ((h >> 8) & 255) - (h >> 16);
  return new Color(map.field === 'snow' ? 0xf4f9ff : map.field === 'sand' ? map.worn ?? fieldA : [fieldA, fieldB, fieldC].sort((a, b) => green(b) - green(a))[0]);
})();
/** Snow and sand lie thick on them, moss only tints the stone. */
const COVERED = map.field === 'grass' ? 0.35 : 1;
/** Height of the blocks. Their tops are what wheels stand on, so they only reach down. */
const THICK = 0.15;
const FRONT = ROCK.clone().multiplyScalar(0.42), TREAD = ROCK.clone().lerp(new Color(1, 1, 1), 0.12);

/** Builds everything the obstacles need above the ground: bridges, logs, treads, stones and winch posts. */
export function dress(scene: Scene, kit: ScatterKit, kinds: Kind[]) {
  const { next, jit, range, shade } = dice(77);

  // the map's own boulders where it has them, so stones on the way match the ones beside it
  const low = (m: RockModel) => m.height / m.radius < 0.62;
  let rocks = kinds.find((k) => k.solid === 'rock' && k.items.length > 3 && (k.models as RockModel[]).some(low));
  const colors = rocks ? rocks.items.map((i) => i.color) : [new Color(1, 1, 1)];
  rocks ??= kit.kind(createBoulders(), { near: 34, mid: 105, reach: 400, solid: 'rock' });
  const flat = rocks.models.flatMap((m, i) => (low(m as RockModel) ? [i] : [])), any = rocks.models.flatMap((m, i) => (m.height / m.radius < 1.4 ? [i] : []));
  /** A stone that stands `tall` metres out of the ground. */
  function stone(x: number, z: number, tall: number, smooth: boolean) {
    const from = smooth && flat.length ? flat : any, model = from[Math.floor(next() * from.length)], m = rocks!.models[model], s = (tall / m.height) * range(1.15, 1.4), y = heightAt(x, z) - (m.height * s - tall);
    const matrix = new Matrix4().makeRotationY(next() * 6.28).scale(at.set(s, s, s)).setPosition(x, y, z);
    rocks!.items.push({ model, matrix, color: colors[Math.floor(next() * colors.length)].clone(), sphere: kit.sphere(x, y + (m.height * s) / 2, z, Math.max(m.height, m.radius * 2) * s * 0.6) });
  }

  /** A stone at the side of an obstacle, left out where that side is a wall or a drop. */
  function beside(o: Placed, u: number, v: number, tall: number) {
    const p = world(o, u, v), mid = world(o, u, 0), rim = world(o, u, v * 0.8);
    if (Math.abs(heightAt(p.x, p.z) - heightAt(mid.x, mid.z)) < 1.1 && Math.abs(heightAt(p.x, p.z) - heightAt(rim.x, rim.z)) < 0.5) stone(p.x, p.z, tall, false);
  }

  let timber: Kind | undefined;
  const LENGTH = 4.4;
  /** A round log lying across the way. Its ends follow the ground. */
  function log(o: Placed, u: number, half: number, r: number) {
    timber ??= kit.kind([createLog(LENGTH), createLog(LENGTH + 0.02), createLog(LENGTH - 0.02)].map((g) => ({ lods: [(g as Mesh).geometry], material: (g as Mesh).material as never, height: 0.45, radius: LENGTH / 2 })), { near: 400, mid: 400, reach: 400 });
    const l = world(o, u + jit(0.12), -half), e = world(o, u + jit(0.12), half), lift = r * 0.35, ly = heightAt(l.x, l.z) + lift, ry = heightAt(e.x, e.z) + lift;
    X.set(e.x - l.x, ry - ly, e.z - l.z); const len = X.length(); X.normalize(); Z.crossVectors(X, Y.set(0, 1, 0)).normalize(); Y.crossVectors(Z, X);
    const k = r / 0.22, matrix = new Matrix4().makeBasis(X, Y, Z).scale(at.set(len / LENGTH, k, k)), mx = (l.x + e.x) / 2, mz = (l.z + e.z) / 2, my = (ly + ry) / 2;
    timber.items.push({ model: Math.floor(next() * 3), matrix: matrix.setPosition(mx - Y.x * 0.19 * k, my - Y.y * 0.19 * k, mz - Y.z * 0.19 * k), color: new Color().setScalar(range(0.86, 1.1)), sphere: kit.sphere(mx, my, mz, len / 2 + 0.5) });
    kit.log([l.x, lift, l.z], [e.x, lift, e.z], r);
  }

  /** Built in the obstacle's own frame: +X right of the way, -Z along it, heights as they are in the world. */
  function place(parts: Kit, o: Placed, name: string) {
    const mesh = solid(parts); mesh.name = name; mesh.position.set(o.x, 0, o.z); mesh.rotation.y = o.turn;
    scene.add(mesh);
  }

  function bridge(o: Placed & { kind: 'bridge' }) {
    const parts = new Kit(), ground = (u: number, v = 0) => { const p = world(o, u, v); return heightAt(p.x, p.z); }, f = bridgeForm(o, ground), b = o.b;
    const p = (u: number, v: number, dy = 0): P3 => [v, f.line(Math.max(-f.end, Math.min(f.end, u))) + dy, -u];
    const lengthwise = (v: number, w: number, h: number, dy: number, color: number, step = 2.4) => {
      const n = Math.max(1, Math.round((2 * f.end) / step));
      for (let i = 0; i < n; i++) parts.add(beam(p(-f.end + (2 * f.end * i) / n, v, dy), p(-f.end + (2 * f.end * (i + 1)) / n + 0.02, v, dy), w, h, 0.02), { color: shade(color, 0.07) });
    };
    if (o.deck === 'planks') {
      const n = Math.round((2 * f.end) / 0.27), w = (2 * f.end) / n;
      for (let i = 0; i < n; i++) {
        const u = -f.end + (i + 0.5) * w, wide = b + jit(0.06), tone = [wood.plank, wood.honey, wood.beam, wood.plank][Math.floor(next() * 4)];
        const slope = Math.atan2(f.line(u + 0.1) - f.line(u - 0.1), 0.2);
        parts.add(box(wide * 2, 0.07, w - 0.025, 0.012).rotX(slope).rotY(jit(0.012)).move(jit(0.03), f.line(u) - 0.035, -u), { color: shade(tone, 0.1) });
      }
      for (const v of [-b * 0.62, 0, b * 0.62]) lengthwise(v, 0.18, 0.24, -0.19, wood.dark);
    } else if (o.deck === 'logs') {
      const first = Math.ceil((-f.end - LOG_PITCH / 2) / LOG_PITCH), last = Math.floor((f.end - LOG_PITCH / 2) / LOG_PITCH);
      for (let i = first; i <= last; i++) {
        const u = (i + 0.5) * LOG_PITCH, half = b + jit(0.22), r = 0.178 + jit(0.008);
        parts.add(bar([-half, f.line(u) - r, -u + jit(0.02)], [half, f.line(u) - r, -u + jit(0.02)], r, 10, 0.02), { color: shade([0x7a5745, 0x8a6551, 0x6b4c3d][Math.floor(next() * 3)], 0.08), crease: 45 });
      }
      for (const v of [-b * 0.6, b * 0.6]) for (let k = 0, n = Math.ceil(f.end / 1.5); k < n; k++) parts.add(bar(p(-f.end + (2 * f.end * k) / n, v, -0.52), p(-f.end + (2 * f.end * (k + 1)) / n, v, -0.52), 0.19, 10), { color: wood.bark, crease: 45 });
    } else {
      for (const side of [-1, 1]) for (const half of [-0.5, 0.5]) lengthwise(side * BEAM.at + half * BEAM.half, BEAM.half - 0.02, 0.26, -0.13, half * side > 0 ? wood.beam : wood.plank, 3.4);
      for (let u = -f.end + 0.5; u < f.end; u += 1.9) parts.add(bar(p(u, -b, -0.36), p(u, b, -0.36), 0.11, 8), { color: wood.bark });
    }
    // legs wherever the ground is far below, unless it hangs from its ropes
    if (!o.sag || o.sag < 0.15) for (let u = -o.a + 1.6; u <= o.a - 1.6; u += Math.max(2.6, (2 * o.a - 3.2) / 3)) {
      const y = f.line(u) - 0.3, low = Math.min(ground(u, -b), ground(u, b));
      if (y - low < 0.7 || y - low > 9) continue;
      const foot = (s: number): P3 => [s * (b * 0.78 + (y - low) * 0.12), ground(u, s * b) - 0.4, -u], top = (s: number): P3 => [s * b * 0.78, y, -u];
      for (const s of [-1, 1]) parts.add(bar(foot(s), top(s), 0.13, 9), { color: shade(wood.bark) });
      parts.add(beam([-b, y, -u], [b, y, -u], 0.2, 0.22), { color: wood.dark });
      if (y - low > 1.6) { const k = 0.8; for (const s of [-1, 1]) { const from = foot(-s), to = top(s); parts.add(beam([from[0] * k, from[1] + 0.9, -u - s * 0.12], [to[0], to[1] - 0.2, -u - s * 0.12], 0.07, 0.16), { color: wood.beam }); } }
    }
    // sills in both banks
    for (const s of [-1, 1]) parts.add(beam([-b - 0.25, f.line(s * (o.a + 0.3)) - 0.42, -s * (o.a + 0.3)], [b + 0.25, f.line(s * (o.a + 0.3)) - 0.42, -s * (o.a + 0.3)], 0.42, 0.5, 0.04), { color: wood.dark });
    // ropes the map hangs itself: their posts still stop a truck, at the height of the deck so nobody below meets them
    if (o.rail === 'own') for (const s of [-1, 1]) for (let i = 0, n = Math.max(2, Math.round((2 * o.a + 1) / 1.9)); i <= n; i++) {
      const u = -o.a - 0.5 + ((2 * o.a + 1) * i) / n, w = world(o, u, s * (b + 0.12)); kit.post(w.x, w.z, 0.07, false, f.line(u) - 0.5);
    }
    if (o.rail === true) {
      const n = Math.max(2, Math.round((2 * o.a + 1) / 2.2));
      for (const s of [-1, 1]) {
        const heads: P3[] = [];
        for (let i = 0; i <= n; i++) {
          const u = -o.a - 0.5 + ((2 * o.a + 1) * i) / n, y = f.line(u), end = i === 0 || i === n, tall = end ? 1.35 : 1.05, V = b + (end ? 0.5 : 0.1); // the ends stand wider, to lead a truck in
          parts.add(bar([s * V, y - 0.5, -u], [s * (V + 0.02) + jit(0.03), y + tall, -u + jit(0.03)], end ? 0.095 : 0.062, 8), { color: shade(end ? wood.beam : wood.bark) });
          const w = world(o, u, s * V); kit.post(w.x, w.z, end ? 0.09 : 0.06, false, y - 0.5);
          heads.push([s * V, y + tall - 0.1, -u]);
        }
        for (const drop of [0, 0.42]) {
          const rope: P3[] = [];
          for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const t = k / 6, h = heads[i], g = heads[i + 1]; rope.push([h[0], h[1] + (g[1] - h[1]) * t - drop - 0.16 * 4 * t * (1 - t), h[2] + (g[2] - h[2]) * t]); }
          rope.push([heads[n][0], heads[n][1] - drop, heads[n][2]]);
          parts.add(tube(rope, 0.026, 6), { color: 0xd8c096, crease: 70 });
        }
      }
    }
    place(parts, o, 'bridge');
  }

  function treads(o: Placed & { kind: 'steps' }) {
    const parts = new Kit(), ground = (u: number) => { const p = world(o, u, 0); return heightAt(p.x, p.z); };
    for (let i = 0; i < o.count; i++) {
      const u = -o.a + (i + 0.5) * o.tread, h = o.tread / 2, lo = ground(u - h), hi = ground(u + h), rise = Math.max(-RISE, Math.min(RISE, hi - lo));
      const y0 = lo + Math.max(0, rise) + 0.04, y1 = hi + Math.max(0, -rise) + 0.04, T = 0.62, widths = Array.from({ length: 2 + Math.floor(next() * 3) }, () => range(0.5, 1.5)), all = widths.reduce((a, w) => a + w);
      // every tread is laid from heavy blocks of its own sizes, their edges out of line, on a dark footing that shows in the joints and under their fronts
      const from = -o.b - range(0, 0.34), wide = o.b + range(0, 0.34) - from;
      let v = from;
      for (const share of widths) {
        const w = (share / all) * wide, mid = v + w / 2, out = range(-0.05, 0.13), low = range(0, 0.028), a = -(u - h) + out, z = -(u + h) - 0.05;
        parts.add(beam([mid, y0 - THICK - T / 2 + 0.04 - low, a - 0.05], [mid, y1 - THICK - T / 2 + 0.04 - low, z], w - 0.09, T, 0.05), { color: shade(FRONT.getHex(), 0.12) });
        parts.add(beam([mid, y0 - THICK / 2 - low, a], [mid, y1 - THICK / 2 - low, z], w - 0.03, THICK, 0.045), { color: shade(TREAD.clone().lerp(SETTLED, (next() < 0.45 ? range(0.6, 0.85) : range(0.1, 0.35)) * COVERED).getHex(), 0.12) });
        v += w;
      }
    }
    place(parts, o, 'steps');
  }

  for (const o of obstacles) {
    if (o.kind === 'bridge') bridge(o);
    else if (o.kind === 'steps') treads(o);
    else if (o.kind === 'logs') for (let i = 0; i < o.count; i++) log(o, (i - (o.count - 1) / 2) * o.spacing, o.b, o.radius * range(0.9, 1.08));
    else if (o.kind === 'rocks') {
      // spread over a loose grid, so there is always a next stone to climb and never a gap to hide in
      const across = Math.max(2, Math.round(Math.sqrt((o.count * o.b) / o.a))), along = Math.ceil(o.count / across);
      for (let i = 0; i < along; i++) for (let k = 0; k < across; k++) {
        const p = world(o, -o.a + ((i + 0.5 + (k % 2) * 0.5 + jit(0.22)) / (along + 0.5)) * 2 * o.a, -o.b + ((k + 0.5 + jit(0.25)) / across) * 2 * o.b);
        stone(p.x, p.z, o.size * range(0.62, 1), true);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) beside(o, -o.a + ((i + next()) / 3) * 2 * o.a, s * (o.b + range(0.9, 1.8)), o.size * range(1.3, 2.2));
    } else if (o.kind === 'mud' || o.kind === 'pool') {
      // a few stones round the rim show where it ends
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) beside(o, -o.a * 0.8 + ((i + next()) / 3) * o.a * 1.6, s * (o.b + range(0.5, 1.1)), range(0.22, 0.5));
    }
  }
  for (const f of map.finds ?? []) kit.post(f.x, f.z, 0.55); // the crates
  for (const s of stakes) {
    const post = createWinchPost();
    post.root.scale.setScalar(1.5);
    kit.add(post.root, s.x, s.z, s.turn); kit.post(s.x, s.z, 0.2, true);
  }
}
