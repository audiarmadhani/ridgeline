import { ShapeUtils, Vector2 } from 'three/webgpu';
import { onFront, onRear, type P2, type P3, Soup } from '../../truck/geo';

/** Metres. +Y up, forward is -Z, origin on the ground midway between the axles. */
export const AXLE = 1.68, TRACK = 0.835, RADIUS = 0.43, WIDTH = 0.28;
export const HALF = 0.985;
export const SKIRT = 0.52, SILL = 0.7, BELT = 1.28; // foot of the black cladding, foot of the paint, shoulder
export const CHIN = 0.8; // foot of the paint across nose and tail
export const NOSE = -2.5, TAIL = 2.72, COWL = -1.24;
export const BED0 = 1.06, BED1 = 2.6, FLOOR = 0.9, WALL = 0.76; // load bed
export const ARCH_Y = 0.5, ARCH_R = 0.56; // wheel openings

export const dark = { color: 0x1b1a20 }, clad = { color: 0x2f2d35 }, trim = { color: 0x3b3943 }, steel = { color: 0x5b5862 }, alu = { color: 0xc6c8ce, gloss: 0.5 };
export const ink = { color: 0x15151a, gloss: 0.5 }, yellow = { color: 0xe2ab2e }, glow = { color: 0xf8f5ec, gloss: 0.5, head: true }, red = { color: 0xc02a22, gloss: 0.5, tail: true };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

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

// ---- the body seen from above: a long rectangle with generous front corners. Panels are drawn flat along its edge and wrapped round it.
const RF = 0.3, RB = 0.16;
/** Distance along the edge from the middle of the nose, for a point on the flank. */
export const along = (z: number) => HALF - RF + (RF * Math.PI) / 2 + z - NOSE - RF;
/** ... and for the middle of the tail. */
export const MID = along(TAIL - RB) + (RB * Math.PI) / 2 + HALF - RB;

/** Point on the edge, moved inwards by `inset`, and the outward direction there. */
export function edge(v: number, inset = 0): { x: number; z: number; nx: number; nz: number } {
  const m = Math.abs(v), s = Math.sign(v) || 1, a = HALF - RF, arc = (RF * Math.PI) / 2, z = NOSE + RF + m - a - arc;
  const on = (x: number, zz: number, nx: number, nz: number) => ({ x: x * s, z: zz, nx: nx * s, nz });
  if (m <= a) return on(m, NOSE + inset, 0, -1);
  if (m < a + arc) { const t = (m - a) / RF, r = RF - inset; return on(a + r * Math.sin(t), NOSE + RF - r * Math.cos(t), Math.sin(t), -Math.cos(t)); }
  if (z <= TAIL - RB) return on(HALF - inset, z, 1, 0);
  const t = (z - TAIL + RB) / RB, r = RB - inset;
  if (t < Math.PI / 2) return on(HALF - RB + r * Math.cos(t), TAIL - RB + r * Math.sin(t), Math.cos(t), Math.sin(t));
  return on(HALF - RB - (t - Math.PI / 2) * RB, TAIL - inset, 0, 1);
}

/** The flat box becomes a soft one: flanks tuck under and lean in, the bonnet falls away forwards, the nose bows and its chin runs back. */
export function shape(x: number, y: number, z: number): P3 {
  const f = clamp((COWL - z) / 1.4), low = Math.max(0, 0.98 - y), high = clamp((y - 1.02) / 0.26), u = Math.min(1, (x / HALF) ** 2);
  const nose = clamp((-2.05 - z) / 0.33), tail = clamp((z - 2.35) / 0.3);
  return [
    x * (1 - 0.05 * f * f - 0.16 * low * low - 0.028 * high * high - 0.012 * tail),
    y - 0.125 * f ** 1.6 * clamp((y - 0.86) / 0.35),
    z - nose * (0.085 * (1 - u) - 0.55 * low * low - 0.03 * high * high) + tail * (0.03 * (1 - u) - 0.4 * low * low - 0.025 * high * high),
  ];
}
/** Height of the bonnet's middle over its edges, and of the black cowl behind it. */
export const crown = (x: number, z: number) => 0.055 * Math.max(0, 1 - (x / 0.86) ** 2) * Math.sin((Math.PI / 2) * clamp((z + 2.4) / 0.7));

/** Heights above this roll over the shoulder and run on inwards along its top. */
const ROLL = 0.07, START = BELT - ROLL, LEDGE = 0.045;
/** The flat height at which the shoulder ends, and how far in from the edge that is. */
export const TOP = START + (ROLL * Math.PI) / 2 + LEDGE, INSET = ROLL + LEDGE;
const LEVELS = [0.6, SILL, 0.8, 0.92, 1.03, 1.12, ...steps(START, START + (ROLL * Math.PI) / 2, 4)];
const arcF = steps(HALF - RF, HALF - RF + (RF * Math.PI) / 2, 6), arcB = steps(along(TAIL - RB), along(TAIL - RB) + (RB * Math.PI) / 2, 4);
const FRONT = [...steps(0, HALF - RF, 3).slice(0, -1), ...arcF, ...steps(along(-2.2), along(-1.24), 4).slice(1)], BACK = [along(2.45), ...arcB, MID - 0.45, MID];

const laid = (v: number, h: number, d: number): P3 => {
  const t = clamp((h - START) / ROLL, 0, Math.PI / 2), extra = Math.max(0, h - START - (ROLL * Math.PI) / 2);
  const e = edge(v, ROLL * (1 - Math.cos(t)) + extra), o = d * Math.cos(t);
  return shape(e.x + e.nx * o, Math.min(h, START) + ROLL * Math.sin(t) + d * Math.sin(t), e.z + e.nz * o);
};
/** Wrap a flat (distance along the edge from the middle of the nose, height, thickness) panel round the body. `d0` moves it out. */
export const wrap = (s: Soup, d0 = 0) => grid(s, [...FRONT, ...FRONT.map((v) => -v), ...BACK], LEVELS).map((v, h, d) => laid(v, h, d + d0), true);
/** The same, drawn from the middle of the tail outwards. */
export const wrapBack = (s: Soup, d0 = 0) => grid(s, BACK.flatMap((v) => [MID - v, v - MID]), LEVELS)
  .map((v, h, d) => { const [x, y, z] = laid(MID - Math.abs(v), h, d + d0); return [Math.sign(v) * x, y, z]; });

/** Wheel opening round z = c from its front foot at height y0 over the top to its rear foot at y1, in side view. */
export function arch(c: number, r = ARCH_R, y0 = SILL, y1 = y0, n = 16): P2[] {
  const a = Math.PI - Math.asin((y0 - ARCH_Y) / r), b = Math.asin((y1 - ARCH_Y) / r);
  return steps(a, b, n).map((t) => [c + r * Math.cos(t), ARCH_Y + r * Math.sin(t)]);
}
export const flat = (p: P2[]): P2[] => p.map(([z, y]) => [along(z), y]);

// ---- greenhouse --------------------------------------------------------------------------------------
export const EAVE = 1.795;
const FOOT = -1.16, RAKE = 1.4, BOW = 0.1, LEAN = 0.16;
/** Half width of the glasshouse at a height and place; it leans in towards the roof and narrows to both ends. */
export const side = (y: number, z = 0) => {
  const t = Math.max(0, y - BELT);
  return (0.872 - 0.26 * t - 0.22 * t * t) * (1 - 0.055 * clamp((-0.4 - z) / 0.8) ** 2 - 0.045 * clamp((z - 0.35) / 0.65) ** 2);
};
export const screenZ = (y: number) => FOOT + (y - BELT) * RAKE;
export const rearZ = (y: number) => 1.06 - (y - BELT) * LEAN;
/** The roof line seen from the side. */
export const roofline = (z: number) => 1.835 - 0.036 * ((z - 0.27) / 0.69) ** 2;
export const onFlank = (s: Soup, d0 = 0) => grid(s, steps(-0.9, 0.9, 8), [1.42, 1.56, 1.7]).map((z, y, d) => [side(y, z) + d + d0, y, z], true);
const facets = [-0.72, -0.5, -0.25, 0, 0.25, 0.5, 0.72];
const bow = (x: number) => 1 - Math.min(1, (x / 0.84) ** 2);
export const onScreen = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, RAKE);
  return onFront(slice(s, 0, facets)).map((x, y, z) => { const d = -z + d0; return [x, y + (d * RAKE) / l, screenZ(y) - d / l - BOW * bow(x)]; });
};
export const onBack = (s: Soup, d0 = 0) => {
  const l = Math.hypot(1, LEAN);
  return onRear(slice(s, 0, facets)).map((x, y, z) => { const d = z + d0; return [x, y + (d * LEAN) / l, rearZ(y) + d / l + 0.035 * bow(x)]; });
};
/** Front and rear edge of the roof across the car. */
export const roofFront = (x: number) => screenZ(EAVE) - BOW * bow(x), roofRear = (x: number) => rearZ(EAVE) + 0.035 * bow(x);
