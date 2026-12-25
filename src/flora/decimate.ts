import type { Vector3 } from 'three/webgpu';

/** Triangle mesh whose points know the true normal of the surface they lie on. */
export interface Surface { p: Vector3[]; n: Vector3[]; tris: number[] }

/**
 * Removes the least important edges until each target count is reached and returns the mesh at every
 * stop. A triangle is cheap when its corner normals agree with its own plane, so big triangles settle on
 * the flat facets and the remaining ones line up along the rounded edges.
 */
export function decimate(src: Surface, targets: number[], ignoreBelow: number): Surface[] {
  const { p, n } = src, count = p.length;
  const P = new Float64Array(count * 3), N = new Float64Array(count * 3);
  p.forEach((v, i) => v.toArray(P, i * 3)); n.forEach((v, i) => v.toArray(N, i * 3));
  // corners of every triangle, -1 once it is gone, and the triangles round each point
  const T = Int32Array.from(src.tris), around: number[][] = Array.from({ length: count }, () => []);
  for (let i = 0; i < T.length; i++) around[T[i]].push(i - (i % 3));
  let live = T.length / 3;
  const stamp = new Uint32Array(count), gone = new Uint8Array(count), drift = new Float64Array(count);

  /** How badly a flat shaded-over triangle would misrepresent the surface; Infinity if it folds over. */
  const badness = (a: number, b: number, c: number) => {
    a *= 3; b *= 3; c *= 3;
    const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b] - ax, by = P[b + 1] - ay, bz = P[b + 2] - az, cx = P[c] - ax, cy = P[c + 1] - ay, cz = P[c + 2] - az;
    let x = by * cz - bz * cy, y = bz * cx - bx * cz, z = bx * cy - by * cx;
    const area = Math.sqrt(x * x + y * y + z * z) * 0.5;
    if (area < 1e-9) return Infinity;
    const k = 1 / (area * 2); x *= k; y *= k; z *= k;
    const ka = x * N[a] + y * N[a + 1] + z * N[a + 2], kb = x * N[b] + y * N[b + 1] + z * N[b + 2], kc = x * N[c] + y * N[c + 1] + z * N[c + 2];
    if (ka < 0.05 || kb < 0.05 || kc < 0.05) return Infinity;
    const dx = P[b] - P[c], dy = P[b + 1] - P[c + 1], dz = P[b + 2] - P[c + 2];
    const long = Math.max(bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz, dx * dx + dy * dy + dz * dz);
    const hidden = Math.max(ay, P[b + 1], P[c + 1]) < ignoreBelow ? 0.05 : 1;
    return hidden * (area * (3 - ka - kb - kc) + 0.0015 * long * (long / area) * 0.05);
  };

  /** Cost of sliding u onto v. `before` is what the triangles round u cost now. */
  const cost = (u: number, v: number, before: number) => {
    let after = 0, shared = 0;
    for (const t of around[u]) {
      const a = T[t], b = T[t + 1], c = T[t + 2];
      if (a === v || b === v || c === v) { shared++; continue; }
      after += badness(a === u ? v : a, b === u ? v : b, c === u ? v : c);
      if (after === Infinity) return Infinity;
    }
    if (shared !== 2) return Infinity;
    // Volume lost: distance from the old point to its new faces is what the eye sees in the outline.
    const i = u * 3, j = v * 3, step = (P[i] - P[j]) * N[j] + (P[i + 1] - P[j + 1]) * N[j + 1] + (P[i + 2] - P[j + 2]) * N[j + 2];
    return after - before * 0.9 + step * step * 2 + drift[u];
  };
  const neighbours = (u: number) => {
    const s: number[] = [];
    for (const t of around[u]) for (let k = t; k < t + 3; k++) if (T[k] !== u && !s.includes(T[k])) s.push(T[k]);
    return s;
  };

  const heap: { c: number; u: number; v: number; s: number }[] = [];
  const push = (u: number) => {
    let c = Infinity, best = -1, before = 0;
    for (const t of around[u]) before += badness(T[t], T[t + 1], T[t + 2]);
    if (before === Infinity) before = 0;
    for (const v of neighbours(u)) { const k = cost(u, v, before); if (k < c) { c = k; best = v; } }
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
  for (let u = 0; u < count; u++) push(u);

  const out: Surface[] = [];
  for (const target of targets) {
    for (let retries = 0; live > target;) {
      if (!heap.length) {
        // Vertices blocked earlier may be free again now that their surroundings changed.
        if (retries++ > 8) break;
        for (let u = 0; u < count; u++) if (!gone[u]) push(u);
        if (!heap.length) break;
      }
      const e = pop();
      if (gone[e.u] || e.s !== stamp[e.u]) continue;
      if (gone[e.v]) { push(e.u); continue; }
      // Two neighbours may only share the two triangles on the edge, or the skin pinches.
      const nu = neighbours(e.u), nv = neighbours(e.v);
      let common = 0;
      for (const v of nu) if (nv.includes(v)) common++;
      if (common !== 2) continue;
      for (const t of around[e.u].slice()) {
        if (T[t] === e.v || T[t + 1] === e.v || T[t + 2] === e.v) {
          for (let k = t; k < t + 3; k++) { const list = around[T[k]]; list.splice(list.indexOf(t), 1); }
          T[t] = -1; live--; continue;
        }
        T[T[t] === e.u ? t : T[t + 1] === e.u ? t + 1 : t + 2] = e.v;
        around[e.v].push(t);
      }
      gone[e.u] = 1;
      drift[e.v] += Math.max(0, e.c) * 0.3;
      push(e.v);
      for (const v of nu) if (!gone[v] && v !== e.v) push(v);
    }
    out.push(compact(p, n, T));
  }
  return out;
}

function compact(p: Vector3[], n: Vector3[], T: Int32Array): Surface {
  const map = new Map<number, number>(), out: Surface = { p: [], n: [], tris: [] };
  for (let t = 0; t < T.length; t += 3) if (T[t] >= 0) for (let i = t; i < t + 3; i++) {
    const v = T[i];
    let k = map.get(v);
    if (k === undefined) { k = out.p.push(p[v]) - 1; out.n.push(n[v]); map.set(v, k); }
    out.tris.push(k);
  }
  return out;
}
