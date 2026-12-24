import { Matrix4, Vector3 } from 'three/webgpu';
import { map } from '../maps/current';
import type { Surface } from '../maps/types';
import { groundAt, mireAt } from '../world/ground';
import { decks, heightAt, iceAt, pools, wadeAt } from '../world/height';
import { local, type Deck } from '../world/obstacles';
import type { createScatter } from '../world/scatter';
import { press, pressedAt } from '../world/soft';

type Scatter = ReturnType<typeof createScatter>;
interface Rock { inverse: Matrix4; x: number; z: number; reach: number; top: number; radiusAt(d: Vector3): number }
interface Log { ax: number; ay: number; az: number; bx: number; by: number; bz: number; r: number; x: number; z: number }
interface Trunk { x: number; z: number; r: number; /** Height of its foot, when it stands on something that can be driven under. */ y?: number }

const BUCKET = 16, CELL = 0.12, NONE = -1e3;
const bucketKey = (x: number, z: number) => Math.floor(x / BUCKET) * 4096 + Math.floor(z / BUCKET);

export interface Contact { grip: number; drag: number; cover: Surface; /** Metres the ground gives under a tyre. */ soft: number; /** Share of its load that deep mud or water holds a rolling wheel back by. */ suck: number }
const FEEL: Record<Surface, { grip: number; drag: number }> = {
  grass: { grip: 0.80, drag: 0.035 }, dirt: { grip: 0.88, drag: 0.018 }, mud: { grip: 0.56, drag: 0.12 }, sand: { grip: 0.62, drag: 0.085 },
  cliff: { grip: 0.80, drag: 0.03 }, rock: { grip: 1.05, drag: 0.012 }, snow: { grip: 0.55, drag: 0.07 }, ice: { grip: 0.16, drag: 0.006 }, water: { grip: 0.62, drag: 0.09 },
  ...map.grip,
};
/** Soft ground gives this share of its depth as soon as a tyre stands on it; spinning digs out the rest. */
const GIVE = 0.68, DIG = 1.2;

/** Everything the truck can touch: the land, the rocks lying on it, and tree trunks. */
export function createSolid(scatter: Scatter) {
  const rocks = new Map<number, Rock[]>(), trunks = new Map<number, Trunk[]>(), logs = new Map<number, Log[]>(), floors = new Map<number, Deck[]>();
  const file = <T extends { x: number; z: number }>(map: Map<number, T[]>, item: T, reach: number) => {
    const seen = new Set<number>();
    // every bucket it reaches into, however large it is
    const n = Math.ceil((2 * reach) / BUCKET);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) seen.add(bucketKey(item.x - reach + (2 * reach * i) / n, item.z - reach + (2 * reach * j) / n));
    for (const k of seen) { const list = map.get(k); if (list) list.push(item); else map.set(k, [item]); }
  };
  const at = new Vector3();
  for (const { models, items } of scatter.rocks) for (const it of items) {
    const model = models[it.model], scale = it.matrix.getMaxScaleOnAxis();
    if (scale * model.radius < 0.12) continue;
    at.setFromMatrixPosition(it.matrix);
    const reach = Math.max(model.radius, model.height) * scale * 1.1;
    file(rocks, { inverse: it.matrix.clone().invert(), x: at.x, z: at.z, reach, top: at.y + reach * 1.2, radiusAt: model.radiusAt }, reach);
  }
  for (const t of scatter.trunks) file(trunks, t, t.r + 3.4); // room for the longest vehicle
  for (const l of scatter.logs) {
    const x = (l.ax + l.bx) / 2, z = (l.az + l.bz) / 2;
    // a long log crosses many buckets: file it once per bucket along its length
    const n = Math.ceil(Math.hypot(l.ax - l.bx, l.az - l.bz) / 6), item = { ...l, x, z }, seen = new Set<number>();
    for (let i = 0; i <= n; i++) for (const e of [-1, 1]) for (const f of [-1, 1]) seen.add(bucketKey(l.ax + ((l.bx - l.ax) * i) / n + e * l.r, l.az + ((l.bz - l.az) * i) / n + f * l.r));
    for (const k of seen) { const list = logs.get(k); if (list) list.push(item); else logs.set(k, [item]); }
  }
  for (const d of decks) file(floors, d, d.reach);
  const logTop = (l: Log, x: number, z: number) => {
    const dx = l.bx - l.ax, dz = l.bz - l.az, t = Math.min(1, Math.max(0, ((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz)));
    const d2 = (l.ax + dx * t - x) ** 2 + (l.az + dz * t - z) ** 2;
    return d2 >= l.r * l.r ? NONE : l.ay + (l.by - l.ay) * t + Math.sqrt(l.r * l.r - d2);
  };

  // Rock tops are found by marching a vertical ray into each star-shaped stone, once per 12 cm cell, then remembered.
  const cells = new Map<number, number>();
  const o = new Vector3(), d = new Vector3(), p = new Vector3();
  function rockTop(x: number, z: number, near: Rock[]) {
    let best = NONE;
    for (const r of near) {
      if ((x - r.x) ** 2 + (z - r.z) ** 2 > r.reach ** 2) continue;
      const bottom = heightAt(x, z) - 0.3;
      o.set(x, r.top, z).applyMatrix4(r.inverse); d.set(x, bottom, z).applyMatrix4(r.inverse).sub(o);
      const depth = (t: number) => { p.copy(o).addScaledVector(d, t); const l = p.length(); return l < 1e-5 ? -1 : l - r.radiusAt(p.divideScalar(l)); };
      const steps = Math.min(48, Math.max(10, Math.ceil((r.top - bottom) / 0.12)));
      for (let i = 1; i <= steps; i++) if (depth(i / steps) < 0) {
        let a = (i - 1) / steps, b = i / steps;
        for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (depth(m) < 0) b = m; else a = m; }
        best = Math.max(best, r.top + (bottom - r.top) * b);
        break;
      }
    }
    return best;
  }
  const cell = (i: number, j: number, near: Rock[]) => {
    const key = (i + 32768) * 65536 + (j + 32768);
    let v = cells.get(key);
    if (v === undefined) { if (cells.size > 200000) cells.clear(); v = rockTop(i * CELL, j * CELL, near); cells.set(key, v); }
    return v;
  };

  let onRock = false, onIce = false, ceiling = Infinity;
  /** Height of whatever is solid at (x, z), with the ground lowered by `sink`. `onRock` says whether the last answer was a stone or a log. */
  function solidAt(x: number, z: number, sink: number) {
    const ice = iceAt(x, z), bare = heightAt(x, z) - sink, land = Math.max(bare, ice), k = bucketKey(x, z), near = rocks.get(k), down = logs.get(k), over = floors.get(k);
    onRock = false; onIce = ice > bare;
    let y = land;
    if (near) {
      const fx = x / CELL, fz = z / CELL, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
      const h = (a: number, b: number) => Math.max(land, cell(a, b, near));
      y = (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
    }
    if (down) for (const l of down) { const t = logTop(l, x, z); if (t < ceiling) y = Math.max(y, t); }
    if (over) for (const d of over) { const p = local(d, x, z), t = d.top(p.u, p.v); if (t < ceiling) y = Math.max(y, t); }
    onRock = y > land + 0.01;
    return y;
  }
  const height = (x: number, z: number) => solidAt(x, z, pressedAt(x, z));

  return {
    /** Bridges and logs above this height are overhead, not underfoot. Reset it to Infinity when done. */
    limit(y: number) { ceiling = y; },
    /** What the body hits: ruts are only as deep as they have been pressed. */
    height,
    /** What a tyre rests on. `soft` comes from the last contact, so the ground is only looked up once per step. */
    tyreHeight: (x: number, z: number, soft: number) => solidAt(x, z, soft > 0.01 ? Math.max(pressedAt(x, z), soft * GIVE) : pressedAt(x, z)),
    normal(x: number, z: number, out: Vector3, e = 0.12) {
      return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
    },
    /** Slope of the land itself, without ruts, rocks or logs. */
    landNormal(x: number, z: number, out: Vector3, e = 0.35) {
      return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
    },
    surface(x: number, z: number, out: Contact) {
      const y = height(x, z);
      if (onRock) { out.cover = 'rock'; out.soft = 0; }
      else if (onIce) { out.cover = 'ice'; out.soft = 0; }
      else { const g = groundAt(x, z, y); out.cover = g.surface; out.soft = g.soft; }
      out.suck = 0; out.grip = FEEL[out.cover].grip; out.drag = FEEL[out.cover].drag;
      if (out.soft > 0.17) { const deep = mireAt(x, z); if (deep > 0.2) out.suck = (deep - 0.2) * 3; }
      else if (out.cover === 'water' && pools.length) for (const p of pools) if (wadeAt(x, z) === p.water) out.suck = Math.min(0.3, (p.water - y) * 0.36);
      return onRock || onIce;
    },
    /** A rolling tyre leaves its mark; `slip` in m/s digs deeper. */
    mark(x: number, z: number, soft: number, load: number, slip: number) {
      if (soft < 0.01) return;
      const depth = soft * Math.min(DIG, GIVE * (0.75 + 0.25 * load) + slip * 0.06);
      press(x, z, 0.19, depth, slip > 0.5 ? 0.14 : 0.5);
    },
    trunksNear: (x: number, z: number) => trunks.get(bucketKey(x, z)) ?? [],
    /** Trees and posts the winch can hold on to. */
    anchors: scatter.anchors,
    /** The winch posts among them, planted for the purpose. */
    stakes: scatter.stakes,
  };
}
export type Solid = ReturnType<typeof createSolid>;
