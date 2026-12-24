import { ShapeUtils, Vector2 } from 'three/webgpu';
import { circle, type P2, type P3, Soup } from '../../truck/geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.35, TRACK = 0.82, RADIUS = 0.52, WIDTH = 0.34;
export const HALF = 0.93; // cab half width
export const NOSE = -2.06, SCREEN = -1.36, BACK = 0; // nose, foot of the windscreen, rear wall of the cab
export const SILL = 0.88, BELT = 1.5, EAVE = 2.18;
export const BED0 = 0.46, BED1 = 2.34, FLOOR = 1.39, RAIL = 1.79; // load bed: ends, deck, top of the drop sides

export const frame = { color: 0x3a3841 }, dark = { color: 0x1d1b22 }, steel = { color: 0x5b5662 }, rubber = { color: 0x26232b };
export const cream = { color: 0xf2e6cf, gloss: 0.5 }, red = { color: 0xc94a35 }, chrome = { color: 0xc9c4cc, gloss: 1 };
export const lining = { color: 0x7d6a50, crease: 60 }, rope = { color: 0xe3b65a, crease: 65 };
export const wood = { color: 0xb07d4c }, woodDark = { color: 0x86583a };
export const amber = { color: 0xf08a2c, gloss: 0.5 }, tail = { color: 0xb8261f, gloss: 0.5, tail: true };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Split every triangle that crosses `coordinate = c`, so a flat panel can be bent there. */
export function slice(s: Soup, axis: 0 | 1 | 2, at: number[]): Soup {
  const p = s.p, out: number[] = [];
  for (let i = 0; i < p.length; i += 9) {
    let parts: P3[][] = [[[p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]]]];
    const lo = Math.min(p[i + axis], p[i + 3 + axis], p[i + 6 + axis]), hi = Math.max(p[i + axis], p[i + 3 + axis], p[i + 6 + axis]);
    for (const c of at) if (c > lo + 1e-6 && c < hi - 1e-6) parts = parts.flatMap((v) => {
      const d = v.map((q) => (Math.abs(q[axis] - c) < 1e-6 ? 0 : q[axis] - c));
      if (!(d.some((k) => k > 0) && d.some((k) => k < 0))) return [v];
      return [1, -1].map((side) => {
        const ring: P3[] = [];
        v.forEach((a, k) => {
          const n = (k + 1) % v.length, b = v[n], da = d[k] * side, db = d[n] * side;
          if (da >= 0) ring.push(a);
          if (da * db < 0) {
            // always from the same end, so neighbours get the very same point
            const [q, r, e, f] = da < db ? [a, b, da, db] : [b, a, db, da], t = e / (e - f);
            ring.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t, q[2] + (r[2] - q[2]) * t]);
          }
        });
        return ring;
      });
    });
    for (const v of parts) for (let k = 2; k < v.length; k++) out.push(...v[0], ...v[k - 1], ...v[k]);
  }
  s.p = out;
  return s;
}
/** Slicing leaves slivers. Join the flat triangles inside each cell of the grid again and cut them up afresh. */
export function tidy(s: Soup, us: number[], vs: number[]): Soup {
  const p = s.p, out: number[] = [], groups = new Map<string, number[]>();
  const cell = (list: number[], v: number) => { let n = 0; for (const c of list) if (v > c) n++; return n; };
  for (let i = 0; i < p.length; i += 9) {
    if (Math.abs(p[i + 2] - p[i + 5]) > 1e-7 || Math.abs(p[i + 2] - p[i + 8]) > 1e-7) { for (let k = 0; k < 9; k++) out.push(p[i + k]); continue; }
    const area = (p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 4] - p[i + 1]) * (p[i + 6] - p[i]);
    if (Math.abs(area) < 1e-12) continue;
    const key = `${cell(us, (p[i] + p[i + 3] + p[i + 6]) / 3)},${cell(vs, (p[i + 1] + p[i + 4] + p[i + 7]) / 3)},${p[i + 2].toFixed(5)},${area > 0}`;
    const g = groups.get(key); if (g) g.push(i); else groups.set(key, [i]);
  }
  for (const [key, tris] of groups) {
    const z = p[tris[0] + 2], up = key.endsWith('true'), id = (x: number, y: number) => `${Math.round(x * 2e5)},${Math.round(y * 2e5)}`;
    const at = new Map<string, P2>(), edges = new Map<string, Set<string>>();
    let whole = 0;
    for (const i of tris) {
      const c = [0, 3, 6].map((k): P2 => [p[i + k], p[i + k + 1]]), ids = c.map(([x, y]) => id(x, y));
      whole += Math.abs(ShapeUtils.area(c.map(([x, y]) => new Vector2(x, y))));
      c.forEach((q, k) => at.set(ids[k], q));
      for (let k = 0; k < 3; k++) {
        const a = ids[k], b = ids[(k + 1) % 3];
        if (a === b) continue;
        if (edges.get(b)?.delete(a)) continue;
        (edges.get(a) ?? edges.set(a, new Set()).get(a)!).add(b);
      }
    }
    const loops: Vector2[][] = [];
    for (const [start, ends] of edges) while (ends.size) {
      const ring = [start]; let now = start;
      for (;;) { const set = edges.get(now), next = set?.values().next().value; if (!next) break; set!.delete(next); if (next === start) break; ring.push(next); now = next; }
      const q = ring.map((k) => at.get(k)!);
      const kept = q.filter(([x, y], i) => {
        const [ax, ay] = q[(i + q.length - 1) % q.length], [bx, by] = q[(i + 1) % q.length];
        return Math.abs((x - ax) * (by - y) - (y - ay) * (bx - x)) > 1e-6 * Math.max(1e-3, Math.hypot(bx - ax, by - ay));
      });
      if (kept.length > 2) loops.push(kept.map(([x, y]) => new Vector2(x, y)));
    }
    const outer = loops.filter((l) => ShapeUtils.area(l) > 0 === up), inner = loops.filter((l) => ShapeUtils.area(l) > 0 !== up);
    const fresh: number[] = [];
    let covered = 0;
    if (outer.length === 1 || !inner.length) for (const o of outer) {
      const all = [o, ...inner].flat().map((v) => v.clone());
      for (const f of ShapeUtils.triangulateShape(o, inner)) {
        const [a, b, c] = f.map((k) => all[k]), area = ShapeUtils.area([a, b, c]);
        covered += Math.abs(area);
        for (const v of area > 0 === up ? [a, b, c] : [a, c, b]) fresh.push(v.x, v.y, z);
      }
    }
    if (Math.abs(covered - whole) < 1e-5 && fresh.length < tris.length * 9) out.push(...fresh);
    else for (const i of tris) for (let k = 0; k < 9; k++) out.push(p[i + k]);
  }
  s.p = out;
  return s;
}
/** Both at once: ready to bend a panel along `us` and `vs`. */
export const grid = (s: Soup, us: number[], vs: number[]) => tidy(slice(slice(s, 0, us), 1, vs), us, vs);
export const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

/** The cab from above: a rectangle with round corners. Panels are drawn flat, along its edge, and wrapped around it. */
export interface Plan { front: number; rf: number; rb: number }
export const nosePlan: Plan = { front: NOSE, rf: 0.17, rb: 0.13 };
export const cabPlan: Plan = { front: SCREEN, rf: 0.17, rb: 0.13 };
/** Distance along the edge from the middle of the front, for a point on the flank. */
export const along = ({ front, rf }: Plan, z: number) => HALF - rf + (rf * Math.PI) / 2 + z - front - rf;
/** ... and for the middle of the rear wall. */
export const rearMiddle = (p: Plan) => along(p, BACK - p.rb) + (p.rb * Math.PI) / 2 + HALF - p.rb;

/** Point on the edge, moved inwards by `inset`, and the outward direction there. */
export function edge({ front, rf, rb }: Plan, v: number, inset = 0): { x: number; z: number; nx: number; nz: number } {
  const m = Math.abs(v), s = Math.sign(v) || 1, a = HALF - rf, arc = (rf * Math.PI) / 2, z = front + rf + m - a - arc;
  const on = (x: number, zz: number, nx: number, nz: number) => ({ x: x * s, z: zz, nx: nx * s, nz });
  if (m <= a) return on(m, front + inset, 0, -1);
  if (m < a + arc) { const t = (m - a) / rf, r = rf - inset; return on(a + r * Math.sin(t), front + rf - r * Math.cos(t), Math.sin(t), -Math.cos(t)); }
  if (z <= BACK - rb) return on(HALF - inset, z, 1, 0);
  const t = (z - BACK + rb) / rb, r = rb - inset;
  if (t < Math.PI / 2) return on(HALF - rb + r * Math.cos(t), BACK - rb + r * Math.sin(t), Math.cos(t), Math.sin(t));
  return on(HALF - rb - (t - Math.PI / 2) * rb, BACK - inset, 0, 1);
}
const arcs = (p: Plan) => { const a = HALF - p.rf, b = along(p, BACK - p.rb); return [...steps(a, a + (p.rf * Math.PI) / 2, 6), ...steps(b, b + (p.rb * Math.PI) / 2, 5)]; };
const across = steps(-0.75, 0.75, 6), LEVELS = [1.1, BELT, 1.85];

/** Greenhouse shape: raked and bowed windscreen, sides leaning in, rear wall leaning a touch forward. */
export function shapeCab(x: number, y: number, z: number): P3 {
  const t = Math.max(0, y - BELT), low = Math.max(0, 1.2 - y);
  const bow = 0.075 * (1 - (x / HALF) ** 2) * clamp((-1.1 - z) / 0.2);
  return [x * (1 - 0.06 * t - 0.07 * t * t - 0.12 * low * low), y, z + 0.4 * t * clamp((-0.25 - z) / 1.11) - 0.05 * t * clamp((z + 0.25) / 0.25) - bow];
}
/** Nose shape: everything above the lamps falls away forwards, the front bows out and narrows a little. */
export function shapeNose(x: number, y: number, z: number): P3 {
  const f = clamp((-1.2 - z) / 0.86), low = Math.max(0, 1.2 - y);
  const bow = 0.07 * (1 - (x / HALF) ** 2) * clamp((-1.75 - z) / 0.2);
  return [x * (1 - 0.05 * f - 0.12 * low * low), y - 0.15 * f * clamp((y - 1) / 0.4), z - bow];
}
/** Surface of the nose at x, before lamps and slats are stood on it. */
export const noseAt = (x: number) => shapeNose(x, 1, NOSE)[2];

/** Wrap a flat (distance along the edge, height, thickness) panel around the cab. `d0` moves it out. */
export const wrapCab = (s: Soup, d0 = 0) => grid(s, [...arcs(cabPlan).flatMap((v) => [v, -v]), ...across], LEVELS)
  .map((v, y, d) => { const e = edge(cabPlan, v); return [e.x + e.nx * (d + d0), y, e.z + e.nz * (d + d0)]; }, true).map(shapeCab);
/** The same, drawn from the middle of the rear wall outwards. */
export const wrapBack = (s: Soup, d0 = 0) => {
  const M = rearMiddle(cabPlan);
  return grid(s, arcs(cabPlan).flatMap((v) => [M - v, v - M]).filter((v) => Math.abs(v) < M - along(cabPlan, -0.5)), LEVELS)
    .map((v, y, d) => { const e = edge(cabPlan, M - Math.abs(v)), x = Math.sign(v) * (e.x + e.nx * (d + d0)); return [x, y, e.z + e.nz * (d + d0)]; }).map(shapeCab);
};
/** Heights above this roll over the shoulder and carry on inwards along the top of the wing. */
const ROLL = 0.1;
export const wingTop = BELT - ROLL + (ROLL * Math.PI) / 2 + 0.05;
export const wrapNose = (s: Soup, d0 = 0) => {
  const start = BELT - ROLL;
  grid(s, [...arcs(nosePlan).flatMap((v) => [v, -v]), ...across, ...steps(along(nosePlan, -1.8), along(nosePlan, -1.2), 4)], [1, 1.2, ...steps(start, start + (ROLL * Math.PI) / 2, 5)]);
  return s.map((v, h, dd) => {
    const d = dd + d0, t = clamp((h - start) / ROLL, 0, Math.PI / 2), extra = Math.max(0, h - start - (ROLL * Math.PI) / 2);
    const e = edge(nosePlan, v, ROLL * (1 - Math.cos(t)) + extra), o = d * Math.cos(t);
    return [e.x + e.nx * o, Math.min(h, start) + ROLL * Math.sin(t) + d * Math.sin(t), e.z + e.nz * o];
  }, true).map(shapeNose);
};

/** Round front wheel arch, open at the bottom, from front to back. */
export function arch(r = 0.585, bottom = SILL, n = 14): P2[] {
  const cy = 0.76, out: P2[] = [[-AXLE - r, bottom]];
  for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n; out.push([-AXLE + r * Math.cos(a), Math.max(bottom, cy + r * Math.sin(a))]); }
  out.push([-AXLE + r, bottom]);
  return out.filter((p, i) => i === 0 || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-4);
}
export const archY = (z: number, r = 0.585) => 0.76 + Math.sqrt(Math.max(0, r * r - (z + AXLE) ** 2));
export const oval = (cx: number, cy: number, rx: number, ry: number, n = 12, turn = 0): P2[] =>
  circle(1, n).map(([a, b]) => [cx + a * rx * Math.cos(turn) - b * ry * Math.sin(turn), cy + a * rx * Math.sin(turn) + b * ry * Math.cos(turn)]);
