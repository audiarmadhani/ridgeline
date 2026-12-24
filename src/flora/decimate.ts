import { Vector3 } from 'three/webgpu';

/** Triangle mesh whose points know the true normal of the surface they lie on. */
export interface Surface { p: Vector3[]; n: Vector3[]; tris: number[] }

/**
 * Removes the least important edges until each target count is reached and returns the mesh at every
 * stop. A triangle is cheap when its corner normals agree with its own plane, so big triangles settle on
 * the flat facets and the remaining ones line up along the rounded edges.
 */
export function decimate(src: Surface, targets: number[], ignoreBelow: number): Surface[] {
  const { p, n } = src;
  const tri: ([number, number, number] | null)[] = [];
  const around: Set<number>[] = p.map(() => new Set());
  for (let i = 0; i < src.tris.length; i += 3) {
    const t: [number, number, number] = [src.tris[i], src.tris[i + 1], src.tris[i + 2]];
    t.forEach((v) => around[v].add(tri.length));
    tri.push(t);
  }
  let live = tri.length;
  const stamp = new Uint32Array(p.length), gone = new Uint8Array(p.length), drift = new Float64Array(p.length);
  const ab = new Vector3(), ac = new Vector3(), f = new Vector3();

  /** How badly a flat shaded-over triangle would misrepresent the surface; Infinity if it folds over. */
  const badness = (a: number, b: number, c: number) => {
    ab.subVectors(p[b], p[a]); ac.subVectors(p[c], p[a]); f.crossVectors(ab, ac);
    const area = f.length() * 0.5;
    if (area < 1e-9) return Infinity;
    f.divideScalar(area * 2);
    const ka = f.dot(n[a]), kb = f.dot(n[b]), kc = f.dot(n[c]);
    if (Math.min(ka, kb, kc) < 0.05) return Infinity;
    const long = Math.max(ab.lengthSq(), ac.lengthSq(), p[b].distanceToSquared(p[c]));
    const hidden = Math.max(p[a].y, p[b].y, p[c].y) < ignoreBelow ? 0.05 : 1;
    return hidden * (area * (3 - ka - kb - kc) + 0.0015 * long * (long / area) * 0.05);
  };

  /** Cost of sliding u onto v. */
  const cost = (u: number, v: number) => {
    let after = 0, before = 0, shared = 0;
    for (const ti of around[u]) {
      const t = tri[ti]!;
      before += badness(t[0], t[1], t[2]);
      if (t.includes(v)) { shared++; continue; }
      after += badness(t[0] === u ? v : t[0], t[1] === u ? v : t[1], t[2] === u ? v : t[2]);
      if (after === Infinity) return Infinity;
    }
    if (shared !== 2) return Infinity;
    // Volume lost: distance from the old point to its new faces is what the eye sees in the outline.
    const step = ab.subVectors(p[u], p[v]).dot(n[v]);
    return after - (Number.isFinite(before) ? before : 0) * 0.9 + step * step * 2 + drift[u];
  };
  const neighbours = (u: number) => {
    const s = new Set<number>();
    for (const ti of around[u]) for (const v of tri[ti]!) if (v !== u) s.add(v);
    return s;
  };

  const heap: { c: number; u: number; v: number; s: number }[] = [];
  const push = (u: number) => {
    let c = Infinity, best = -1;
    for (const v of neighbours(u)) { const k = cost(u, v); if (k < c) { c = k; best = v; } }
    stamp[u]++;
    if (best < 0) return;
    let i = heap.push({ c, u, v: best, s: stamp[u] }) - 1;
    while (i > 0) { const q = (i - 1) >> 1; if (heap[q].c <= heap[i].c) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = i * 2 + 1, r = l + 1;
        let k = i;
        if (l < heap.length && heap[l].c < heap[k].c) k = l;
        if (r < heap.length && heap[r].c < heap[k].c) k = r;
        if (k === i) break;
        [heap[k], heap[i]] = [heap[i], heap[k]]; i = k;
      }
    }
    return top;
  };
  for (let u = 0; u < p.length; u++) push(u);

  const out: Surface[] = [];
  for (const target of targets) {
    for (let retries = 0; live > target;) {
      if (!heap.length) {
        // Vertices blocked earlier may be free again now that their surroundings changed.
        if (retries++ > 8) break;
        for (let u = 0; u < p.length; u++) if (!gone[u]) push(u);
        if (!heap.length) break;
      }
      const e = pop();
      if (gone[e.u] || e.s !== stamp[e.u]) continue;
      if (gone[e.v]) { push(e.u); continue; }
      // Two neighbours may only share the two triangles on the edge, or the skin pinches.
      const nu = neighbours(e.u), nv = neighbours(e.v);
      let common = 0;
      for (const v of nu) if (nv.has(v)) common++;
      if (common !== 2) continue;
      for (const ti of [...around[e.u]]) {
        const t = tri[ti]!;
        if (t.includes(e.v)) { t.forEach((v) => around[v].delete(ti)); tri[ti] = null; live--; continue; }
        t[t.indexOf(e.u)] = e.v;
        around[e.v].add(ti);
      }
      gone[e.u] = 1;
      drift[e.v] += Math.max(0, e.c) * 0.3;
      push(e.v);
      for (const v of nu) if (!gone[v] && v !== e.v) push(v);
    }
    out.push(compact(p, n, tri));
  }
  return out;
}

function compact(p: Vector3[], n: Vector3[], tri: ([number, number, number] | null)[]): Surface {
  const map = new Map<number, number>(), out: Surface = { p: [], n: [], tris: [] };
  for (const t of tri) if (t) for (const v of t) {
    let k = map.get(v);
    if (k === undefined) { k = out.p.push(p[v]) - 1; out.n.push(n[v]); map.set(v, k); }
    out.tris.push(k);
  }
  return out;
}
