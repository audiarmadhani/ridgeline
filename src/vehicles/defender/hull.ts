import { Soup, type P3 } from '../../truck/geo';

/**
 * A rounded box seen from above, whose walls may lean and swell with height. Panels are drawn flat, then wrapped around it:
 * u runs along the walls from the middle of the nose (0) down the right side (positive) to the tail, v is height, depth points outwards.
 */
export interface Hull {
  half: number; front: number; rear: number;
  /** Corner radii in plan. */
  rf: number; rr: number;
  /** How far each wall stands back from the box at a height. */
  side(y: number): number; nose(y: number): number; tail(y: number): number;
  /** How far the middle of the nose stands out. */
  bow?: number;
  /** Heights at which the walls bend. */
  ys: number[];
}

/** Cut triangles along planes, so a flat panel can be bent there. */
export function slice(s: Soup, axis: 0 | 1 | 2, at: number[]): Soup {
  let tris: P3[][] = [];
  for (let i = 0; i < s.p.length; i += 9) tris.push([0, 3, 6].map((k): P3 => [s.p[i + k], s.p[i + k + 1], s.p[i + k + 2]]));
  for (const v of at) {
    const next: P3[][] = [];
    for (const t of tris) {
      const d = t.map((p) => p[axis] - v);
      if (Math.min(...d) > -1e-5 || Math.max(...d) < 1e-5) { next.push(t); continue; }
      const lo: P3[] = [], hi: P3[] = [];
      t.forEach((p, i) => {
        const q = t[(i + 1) % 3], a = d[i], b = d[(i + 1) % 3];
        if (a <= 1e-5) lo.push(p);
        if (a >= -1e-5) hi.push(p);
        if ((a < -1e-5 && b > 1e-5) || (a > 1e-5 && b < -1e-5)) {
          const k = a / (a - b), c = p.map((n, j) => n + (q[j] - n) * k) as P3;
          c[axis] = v;
          lo.push(c); hi.push(c);
        }
      });
      for (const poly of [lo, hi]) for (let i = 2; i < poly.length; i++) next.push([poly[0], poly[i - 1], poly[i]]);
    }
    tris = next;
  }
  return new Soup(tris.flat(2));
}

export function hull(h: Hull) {
  const { half, front, rear, rf, rr, bow = 0 } = h;
  const L1 = half - rf, A1 = (rf * Math.PI) / 2, ZF = front + rf, ZR = rear - rr, T1 = L1 + A1, T2 = T1 + ZR - ZF, A2 = (rr * Math.PI) / 2, T3 = T2 + A2;
  const at = (u: number, y: number, d: number): P3 => {
    const m = u < 0 ? -1 : 1, t = Math.abs(u);
    let cx: number, cz: number, nx: number, nz: number, r: number;
    if (t < L1) [cx, cz, nx, nz, r] = [t, ZF, 0, -1, rf];
    else if (t < T1) { const a = (t - L1) / rf; [cx, cz, nx, nz, r] = [L1, ZF, Math.sin(a), -Math.cos(a), rf]; }
    else if (t < T2) [cx, cz, nx, nz, r] = [L1, ZF + t - T1, 1, 0, rf];
    else if (t < T3) { const a = (t - T2) / rr; [cx, cz, nx, nz, r] = [half - rr, ZR, Math.cos(a), Math.sin(a), rr]; }
    else [cx, cz, nx, nz, r] = [half - rr - (t - T3), ZR, 0, 1, rr];
    const x = cx + nx * (r + d - h.side(y));
    let z = cz + nz * (r + d - (nz > 0 ? h.tail(y) : h.nose(y)));
    if (z < ZF) z -= bow * (1 - (x / half) ** 2) * Math.min(1, (ZF - z) / 0.12);
    return [m * x, y, z];
  };
  const qf = [0, 0.2, 0.4, 0.6, 0.8, 1], qr = [0, 0.25, 0.5, 0.75, 1];
  const right = [0, ...(bow ? [0.36] : []), ...qf.map((k) => L1 + A1 * k), ...qr.map((k) => T2 + A2 * k)];
  const us = [...right.map((u) => -u), ...right];
  return {
    ...h, at,
    /** u where the nose should be bent, from its middle to the start of the straight side. */
    noseU: right.filter((u) => u <= T1 + 1e-9),
    /** u of a point on the straight side at z. Values past the straight part run on around the corners. */
    s: (z: number) => T1 + z - ZF,
    /** z-like coordinate along the side of a point x on the nose or the tail. */
    noseZ: (x: number) => ZF - A1 - (L1 - x),
    tailZ: (x: number) => ZR + A2 + (half - rr - x),
    /** Outline (u, y), depth outwards. */
    wrap: (s: Soup, d0 = 0) => slice(slice(s, 0, us), 1, h.ys).map((u, y, d) => at(u, y, d + d0), true),
    /** Outline (z, y) as with onSide, on the right-hand side and around its corners. */
    side3: (s: Soup, d0 = 0) => slice(slice(s, 0, [...qf.map((k) => ZF - A1 * k), ...qr.map((k) => ZR + A2 * k)]), 1, h.ys).map((z, y, d) => at(T1 + z - ZF, y, d + d0), true),
    /** Outline (x, y) as with onRear, on the flat of the tail. */
    back: (s: Soup, d0 = 0) => slice(s, 1, h.ys).map((x, y, d) => [x, y, rear - h.tail(y) + d + d0]),
  };
}
export type Hugger = ReturnType<typeof hull>;
