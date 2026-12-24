import { clamp01, lerp } from '../../world/noise';

/** A drive line with its own height, rounded off, and quick to find the distance to. */
export type Node = [x: number, z: number, y: number];
const CELL = 24;

export class Line {
  points: Node[] = [];
  private cells = new Map<number, number[]>();
  /** Result of the last `near`: metres to the line, the line's height there, and how far along, 0..1. */
  d = 1e9; y = 0; t = 0;

  /** `reach` is how far away the line can still be felt. */
  constructor(nodes: Node[], readonly reach: number) {
    for (let i = 0; i < nodes.length - 1; i++) {
      const p = [nodes[Math.max(0, i - 1)], nodes[i], nodes[i + 1], nodes[Math.min(nodes.length - 1, i + 2)]];
      const n = Math.max(2, Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 4));
      for (let s = 0; s < n; s++) {
        const t = s / n, f = (k: 0 | 1 | 2) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t);
        this.points.push([f(0), f(1), f(2)]);
      }
    }
    this.points.push(nodes[nodes.length - 1]);
    for (let i = 0; i < this.points.length - 1; i++) {
      const [ax, az] = this.points[i], [bx, bz] = this.points[i + 1], r = reach;
      for (let cx = Math.floor((Math.min(ax, bx) - r) / CELL); cx <= Math.floor((Math.max(ax, bx) + r) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - r) / CELL); cz <= Math.floor((Math.max(az, bz) + r) / CELL); cz++) {
          const k = (cx + 512) * 1024 + cz + 512, list = this.cells.get(k);
          if (list) list.push(i); else this.cells.set(k, [i]);
        }
    }
  }

  /** Metres to the line, or a huge number out of reach. Also sets `y` and `t`. */
  near(x: number, z: number) {
    this.d = 1e9;
    if (Math.abs(x) > 640 || Math.abs(z) > 640) return this.d;
    const list = this.cells.get((Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512);
    if (!list) return this.d;
    let best = this.reach * this.reach;
    for (const i of list) {
      const a = this.points[i], b = this.points[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), ex = a[0] + dx * t - x, ez = a[1] + dz * t - z, d = ex * ex + ez * ez;
      if (d < best) { best = d; this.d = Math.sqrt(d); this.y = lerp(a[2], b[2], t); this.t = (i + t) / (this.points.length - 1); }
    }
    return this.d;
  }

  /** The place `m` metres along the line, or from its end when negative, and the direction of travel there as a heading (0 looks toward -Z, positive turns left). */
  at(m: number) {
    const all = this.every(0.5), i = Math.min(all.length - 1, Math.max(0, Math.round(m * 2) + (m < 0 ? all.length - 1 : 0))), a = all[Math.max(0, i - 4)], b = all[Math.min(all.length - 1, i + 4)];
    return { ...all[i], turn: Math.atan2(a.x - b.x, a.z - b.z) };
  }

  /** Points every `step` metres, skipping `from` and `to` metres at the ends. */
  every(step: number, from = 0, to = 0) {
    const out: { x: number; y: number; z: number }[] = []; let run = 0, next = from, total = 0;
    for (let i = 1; i < this.points.length; i++) total += Math.hypot(this.points[i][0] - this.points[i - 1][0], this.points[i][1] - this.points[i - 1][1]);
    for (let i = 1; i < this.points.length; i++) {
      const [ax, az, ay] = this.points[i - 1], [bx, bz, by] = this.points[i], l = Math.hypot(bx - ax, bz - az);
      while (next <= run + l && next <= total - to) { const t = (next - run) / l; out.push({ x: lerp(ax, bx, t), y: lerp(ay, by, t), z: lerp(az, bz, t) }); next += step; }
      run += l;
    }
    return out;
  }
}
