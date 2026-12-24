import { ShapeUtils, Vector2 } from 'three/webgpu';
import type { P2, Soup } from '../../truck/geo';

/** Copied from the unimog, where it proved itself. */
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
