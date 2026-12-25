/**
 * Small modelling kit. Shapes are triangle soups, so they can be bent and mirrored freely before shading.
 * `Kit` then gives every part face-weighted normals: big faces stay perfectly flat and the bevels between
 * them carry the whole gradient, which is what makes an edge catch the light.
 */
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three/webgpu';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type P2 = [number, number];
/** x, y and an optional corner radius. */
export type Corner = [number, number, number?];
export type P3 = [number, number, number];

export class Soup {
  constructor(public p: number[] = []) {}
  clone() { return new Soup(this.p.slice()); }
  get triangles() { return this.p.length / 9; }

  tri(a: P3, b: P3, c: P3) {
    this.p.push(...a, ...b, ...c);
    return this;
  }
  quad(a: P3, b: P3, c: P3, d: P3) { return this.tri(a, b, c).tri(a, c, d); }
  add(...others: Soup[]) {
    for (const o of others) for (const v of o.p) this.p.push(v);
    return this;
  }
  flip() {
    const p = this.p;
    for (let i = 0; i < p.length; i += 9) for (let k = 3; k < 6; k++) [p[i + k], p[i + k + 3]] = [p[i + k + 3], p[i + k]];
    return this;
  }
  /** Move every point. Set `mirrored` when the map swaps handedness. */
  map(fn: (x: number, y: number, z: number) => P3, mirrored = false) {
    const p = this.p;
    for (let i = 0; i < p.length; i += 3) [p[i], p[i + 1], p[i + 2]] = fn(p[i], p[i + 1], p[i + 2]);
    return mirrored ? this.flip() : this;
  }
  move(dx: number, dy: number, dz: number) { return this.map((x, y, z) => [x + dx, y + dy, z + dz]); }
  matrix(m: Matrix4) {
    const v = new Vector3();
    return this.map((x, y, z) => v.set(x, y, z).applyMatrix4(m).toArray() as P3, m.determinant() < 0);
  }
  rotX(a: number) { return this.matrix(new Matrix4().makeRotationX(a)); }
  rotY(a: number) { return this.matrix(new Matrix4().makeRotationY(a)); }
  rotZ(a: number) { return this.matrix(new Matrix4().makeRotationZ(a)); }
  scale(x: number, y: number, z: number) { return this.matrix(new Matrix4().makeScale(x, y, z)); }
  mirrored() { return this.clone().scale(-1, 1, 1); }
}

/** Round the corners of a polygon. */
export function poly(corners: Corner[], perQuarter = 4): P2[] {
  const out: P2[] = [];
  const n = corners.length;
  corners.forEach(([x, y, r = 0], i) => {
    if (r <= 0) { out.push([x, y]); return; }
    const c = new Vector2(x, y);
    const [px, py] = corners[(i + n - 1) % n], [qx, qy] = corners[(i + 1) % n];
    const a = new Vector2(px - x, py - y).normalize(), b = new Vector2(qx - x, qy - y).normalize();
    const half = Math.acos(Math.min(1, Math.max(-1, a.dot(b)))) / 2;
    if (half > 1.55) { out.push([x, y]); return; }
    const t = r / Math.tan(half);
    const mid = a.clone().add(b).normalize().multiplyScalar(r / Math.sin(half)).add(c);
    const from = a.clone().multiplyScalar(t).add(c).sub(mid), to = b.clone().multiplyScalar(t).add(c).sub(mid);
    const a0 = Math.atan2(from.y, from.x);
    let da = Math.atan2(to.y, to.x) - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    const steps = Math.max(1, Math.round((Math.abs(da) / (Math.PI / 2)) * perQuarter));
    for (let k = 0; k <= steps; k++) out.push([mid.x + r * Math.cos(a0 + (da * k) / steps), mid.y + r * Math.sin(a0 + (da * k) / steps)]);
  });
  return out;
}
export const rect = (x0: number, y0: number, x1: number, y1: number, r = 0, perQuarter = 4) =>
  poly([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]], perQuarter);
export const circle = (r: number, n: number, cx = 0, cy = 0, phase = 0): P2[] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos(phase + (i * 2 * Math.PI) / n), cy + r * Math.sin(phase + (i * 2 * Math.PI) / n)]);

const area = (p: P2[]) => ShapeUtils.area(p.map(([x, y]) => new Vector2(x, y)));
const wind = (p: P2[], ccw: boolean) => (area(p) > 0 === ccw ? p : p.slice().reverse());

/** Shift a closed polygon to its left by d, keeping mitred corners. */
export function offset(p: P2[], d: number): P2[] {
  const n = p.length;
  return p.map(([x, y], i) => {
    const [ax, ay] = p[(i + n - 1) % n], [bx, by] = p[(i + 1) % n];
    const l0 = Math.hypot(x - ax, y - ay) || 1, l1 = Math.hypot(bx - x, by - y) || 1;
    const n0x = -(y - ay) / l0, n0y = (x - ax) / l0, n1x = -(by - y) / l1, n1y = (bx - x) / l1;
    let mx = n0x + n1x, my = n0y + n1y;
    const ml = Math.hypot(mx, my) || 1;
    mx /= ml; my /= ml;
    const k = d / Math.max(0.35, mx * n0x + my * n0y);
    return [x + mx * k, y + my * k];
  });
}
/** Grow (or shrink, if negative) a polygon whatever its winding. */
export const grow = (p: P2[], d: number) => offset(wind(p, true), -d);

export interface PanelOptions { holes?: P2[][]; depth: number; bevel?: number; segments?: number; back?: boolean; cap?: boolean }

/** Extrude an outline from z = 0 to z = depth, bevelling the front edge and the rims of all holes. */
export function panel(outline: P2[], { holes = [], depth, bevel = 0, segments = 1, back = false, cap = true }: PanelOptions): Soup {
  const s = new Soup();
  const rings = [wind(outline, true), ...holes.map((h) => wind(h, false))];
  const layers: [number, number][] = [[0, 0]];
  if (bevel > 0) {
    if (depth - bevel > 1e-6) layers.push([depth - bevel, 0]);
    for (let k = 1; k <= segments; k++) {
      const a = (k / segments) * (Math.PI / 2);
      layers.push([depth - bevel + bevel * Math.sin(a), bevel * (1 - Math.cos(a))]);
    }
  } else layers.push([depth, 0]);
  const at = (ring: P2[], [z, inset]: [number, number]) => (inset ? offset(ring, inset) : ring).map(([x, y]): P3 => [x, y, z]);
  for (const ring of rings) {
    for (let k = 1; k < layers.length; k++) {
      const a = at(ring, layers[k - 1]), b = at(ring, layers[k]);
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        s.quad(a[i], a[j], b[j], b[i]);
      }
    }
  }
  const fill = (z: number, inset: number, up: boolean) => {
    const [o, ...h] = rings.map((r) => (inset ? offset(r, inset) : r).map(([x, y]) => new Vector2(x, y)));
    const all = [o, ...h].flat();
    for (const [a, b, c] of ShapeUtils.triangulateShape(o, h)) {
      const A = all[a], B = all[b], C = all[c];
      const ccw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
      const v = (q: Vector2): P3 => [q.x, q.y, z];
      if (ccw === up) s.tri(v(A), v(B), v(C)); else s.tri(v(A), v(C), v(B));
    }
  };
  const last = layers[layers.length - 1];
  if (cap) fill(last[0], last[1], true);
  if (back) fill(0, 0, false);
  return s;
}

/** Box centred on the origin with every edge chamfered. */
export function box(w: number, h: number, d: number, b = 0.01): Soup {
  const s = new Soup();
  const X = w / 2, Y = h / 2, Z = d / 2;
  b = Math.min(b, X * 0.9, Y * 0.9, Z * 0.9);
  // Three points per corner, one on each of the faces that meet there.
  const v = (sx: number, sy: number, sz: number, axis: number): P3 =>
    [sx * (axis === 0 ? X : X - b), sy * (axis === 1 ? Y : Y - b), sz * (axis === 2 ? Z : Z - b)];
  const poly3 = (pts: P3[]) => {
    const [a, q, c] = pts;
    const ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const out = (uy * vz - uz * vy) * (a[0] + c[0]) + (uz * vx - ux * vz) * (a[1] + c[1]) + (ux * vy - uy * vx) * (a[2] + c[2]) > 0;
    const o = out ? pts : pts.slice().reverse();
    for (let i = 2; i < o.length; i++) s.tri(o[0], o[i - 1], o[i]);
  };
  const S = [-1, 1];
  for (const t of S) {
    poly3([v(t, -1, -1, 0), v(t, 1, -1, 0), v(t, 1, 1, 0), v(t, -1, 1, 0)]);
    poly3([v(-1, t, -1, 1), v(1, t, -1, 1), v(1, t, 1, 1), v(-1, t, 1, 1)]);
    poly3([v(-1, -1, t, 2), v(1, -1, t, 2), v(1, 1, t, 2), v(-1, 1, t, 2)]);
    for (const u of S) {
      poly3([v(t, u, -1, 0), v(t, u, 1, 0), v(t, u, 1, 1), v(t, u, -1, 1)]);
      poly3([v(t, -1, u, 0), v(t, 1, u, 0), v(t, 1, u, 2), v(t, -1, u, 2)]);
      poly3([v(-1, t, u, 1), v(1, t, u, 1), v(1, t, u, 2), v(-1, t, u, 2)]);
      for (const w2 of S) poly3([v(t, u, w2, 0), v(t, u, w2, 1), v(t, u, w2, 2)]);
    }
  }
  return s;
}

/** Spin a [radius, z] profile around Z. Walking the profile, the surface faces to the right of the path. */
export function lathe(profile: P2[], segments: number, phase = 0): Soup {
  const s = new Soup();
  const at = ([r, z]: P2, i: number): P3 => {
    const a = phase + ((i % segments) * 2 * Math.PI) / segments;
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  for (let k = 1; k < profile.length; k++) {
    const a = profile[k - 1], b = profile[k];
    for (let i = 0; i < segments; i++) {
      if (a[0] > 1e-6) s.tri(at(a, i), at(a, i + 1), at(b, i + 1));
      if (b[0] > 1e-6) s.tri(at(a, i), at(b, i + 1), at(b, i));
    }
  }
  return s;
}
/** Capped cylinder along Z from 0 to `length`, both rims bevelled. */
export const rod = (r: number, length: number, segments = 12, bevel = 0.004) =>
  lathe([[0, 0], [r - bevel, 0], [r, bevel], [r, length - bevel], [r - bevel, length], [0, length]], segments);

/** Round the inner corners of a 3D path. */
export function bend(path: P3[], r: number, steps = 3): P3[] {
  const out: P3[] = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const c = new Vector3(...path[i]);
    const a = new Vector3(...path[i - 1]).sub(c), b = new Vector3(...path[i + 1]).sub(c);
    const t = Math.min(r, a.length() * 0.49, b.length() * 0.49);
    a.setLength(t).add(c); b.setLength(t).add(c);
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      out.push(a.clone().multiplyScalar((1 - u) ** 2).addScaledVector(c, 2 * u * (1 - u)).addScaledVector(b, u * u).toArray() as P3);
    }
  }
  out.push(path[path.length - 1]);
  return out;
}

/** Sweep a section along a path. `radius` may be a number for a round tube or a [half width, half height] band. */
export function tube(path: P3[], radius: number | P2, sides = 8, up: P3 = [0, 1, 0], closed = false): Soup {
  const s = new Soup();
  const pts = path.map((p) => new Vector3(...p));
  const n = pts.length;
  const round = typeof radius === 'number';
  const section: P2[] = round
    ? circle(radius, sides, 0, 0, Math.PI / sides)
    : [[-radius[0], -radius[1]], [radius[0], -radius[1]], [radius[0], radius[1]], [-radius[0], radius[1]]];
  let side = new Vector3();
  const rings: P3[][] = pts.map((p, i) => {
    const prev = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)], next = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    const din = p.clone().sub(prev), dout = next.clone().sub(p);
    if (din.lengthSq() === 0) din.copy(dout);
    if (dout.lengthSq() === 0) dout.copy(din);
    const t = din.normalize().add(dout.normalize());
    const mitre = 1 / Math.max(0.5, t.length() / 2);
    t.normalize();
    if (i === 0) {
      const u = new Vector3(...up);
      if (Math.abs(u.dot(t)) > 0.95) u.set(t.y, t.z, t.x);
      side = u.cross(t).normalize();
    } else side.addScaledVector(t, -side.dot(t)).normalize();
    const v = t.clone().cross(side);
    const k = i === 0 || i === n - 1 ? 1 : (1 + mitre) / 2;
    return section.map(([a, b]) => p.clone().addScaledVector(side, a * k).addScaledVector(v, b * k).toArray() as P3);
  });
  const m = section.length;
  for (let i = closed ? 0 : 1; i < n; i++) {
    const a = rings[(i + n - 1) % n], b = rings[i];
    for (let k = 0; k < m; k++) { const j = (k + 1) % m; s.quad(a[k], a[j], b[j], b[k]); }
  }
  if (!closed) {
    for (let k = 2; k < m; k++) {
      s.tri(rings[0][0], rings[0][k], rings[0][k - 1]);
      s.tri(rings[n - 1][0], rings[n - 1][k - 1], rings[n - 1][k]);
    }
  }
  return s;
}

// Put a panel (outline u, v; depth d) onto one face of the vehicle.
/** Outline is (z, y); depth goes towards +X. */
export const onSide = (s: Soup, x = 0) => s.map((u, v, d) => [x + d, v, u], true);
/** Outline is (x, y); depth goes towards -Z. */
export const onFront = (s: Soup, z = 0) => s.map((u, v, d) => [u, v, z - d], true);
/** Outline is (x, y); depth goes towards +Z. */
export const onRear = (s: Soup, z = 0) => s.map((u, v, d) => [u, v, z + d]);
/** Outline is (x, z); depth goes up. */
export const onTop = (s: Soup, y = 0) => s.map((u, v, d) => [u, y + d, v], true);

export interface Style {
  color: number;
  /** 0 matte, 0.5 paint, 1 chrome. */
  gloss?: number;
  /** Takes the side stripe decal. */
  stripe?: boolean;
  head?: boolean;
  tail?: boolean;
  /** Edges sharper than this stay hard, in degrees. */
  crease?: number;
}

function weightedNormals(p: number[], crease: number): number[] {
  const count = p.length / 9;
  const limit = Math.cos((crease * Math.PI) / 180);
  const face = new Float64Array(count * 3);
  const plane: number[] = [];
  const planeId = new Map<string, number>();
  const planeArea: number[] = [];
  // triangles round each corner; corners at the same spot share one list
  const at: number[][] = [], spots = new Map<string, number>(), spot = new Int32Array(count * 3);
  const key = (i: number) => `${Math.round(p[i] * 1e4)},${Math.round(p[i + 1] * 1e4)},${Math.round(p[i + 2] * 1e4)}`;
  for (let t = 0; t < count; t++) {
    const i = t * 9;
    const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
    const vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l > 0) { nx /= l; ny /= l; nz /= l; }
    face[t * 3] = nx; face[t * 3 + 1] = ny; face[t * 3 + 2] = nz;
    const d = nx * p[i] + ny * p[i + 1] + nz * p[i + 2];
    const k = `${Math.round(nx * 200)},${Math.round(ny * 200)},${Math.round(nz * 200)},${Math.round(d * 500)}`;
    let id = planeId.get(k);
    if (id === undefined) { id = planeArea.length; planeId.set(k, id); planeArea.push(0); }
    planeArea[id] += l / 2;
    plane.push(id);
    for (let c = 0; c < 3; c++) {
      const q = key(i + c * 3);
      let s = spots.get(q);
      if (s === undefined) { s = at.push([]) - 1; spots.set(q, s); }
      spot[t * 3 + c] = s; at[s].push(t);
    }
  }
  const out: number[] = [];
  for (let t = 0; t < count; t++) {
    const fx = face[t * 3], fy = face[t * 3 + 1], fz = face[t * 3 + 2];
    for (let c = 0; c < 3; c++) {
      let x = 0, y = 0, z = 0;
      const seen: number[] = [];
      for (const o of at[spot[t * 3 + c]]) {
        if (seen.includes(plane[o])) continue;
        const ox = face[o * 3], oy = face[o * 3 + 1], oz = face[o * 3 + 2];
        if (ox * fx + oy * fy + oz * fz < limit) continue;
        seen.push(plane[o]);
        const w = planeArea[plane[o]];
        x += ox * w; y += oy * w; z += oz * w;
      }
      const l = Math.hypot(x, y, z);
      if (l > 0) out.push(x / l, y / l, z / l); else out.push(fx, fy, fz);
    }
  }
  return out;
}

/** Collects styled parts into one geometry: position, normal, color, and fx = (gloss, stripe, head, tail). */
export class Kit {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private fx: number[] = [];

  add(s: Soup, { color, gloss = 0, stripe, head, tail, crease = 50 }: Style) {
    const c = new Color(color);
    // Zero-area triangles would only add noise to the normals.
    const clean: number[] = [];
    for (let i = 0; i < s.p.length; i += 9) {
      const q = s.p, ux = q[i + 3] - q[i], uy = q[i + 4] - q[i + 1], uz = q[i + 5] - q[i + 2], vx = q[i + 6] - q[i], vy = q[i + 7] - q[i + 1], vz = q[i + 8] - q[i + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      if (x * x + y * y + z * z > 1e-16) for (let k = i; k < i + 9; k++) clean.push(q[k]);
    }
    for (const n of weightedNormals(clean, crease)) this.nor.push(n);
    for (const n of clean) this.pos.push(n);
    for (let i = 0; i < clean.length; i += 3) {
      this.col.push(c.r, c.g, c.b);
      this.fx.push(gloss, stripe ? 1 : 0, head ? 1 : 0, tail ? 1 : 0);
    }
    return this;
  }
  /** Add the part and its mirror image on the other side of the truck. */
  both(s: Soup, style: Style) { return this.add(s, style).add(s.mirrored(), style); }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setAttribute('fx', new Float32BufferAttribute(this.fx, 4));
    return mergeVertices(g, 1e-5);
  }
}
