import { box, circle, type P2, type P3, panel, rod, Soup } from '../../truck/geo';
import { tidy } from './tidy';

/**
 * The whole skin is one surface. Along the car runs z; round the section runs q, from the sill over the waist,
 * the shoulder and the roof edge to the middle of the car, roughly in metres. Panels are drawn flat in (z, q) and laid on it,
 * so shut lines, windows and stripes follow every curve. Right-hand side; beyond the middle q goes on down the left.
 */
export const NOSE = -2.2, TAIL = 2.16, AXLE = 1.31, HUB = 0.36, SCUTTLE = -0.62, ROOF_END = 0.95;
/** Feature lines: waist crease, shoulder, roof edge (or bonnet crease), middle. The sill is 0. */
export const QW = 0.42, QB = 0.66, QR = 0.92, QC = 1.5;
/** Width of the roof or bonnet in q, from its edge to the middle. */
export const TOP = QC - QR;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

/** Smooth curve through points that never swings past them. */
function curve(p: P2[]) {
  const n = p.length, m = p.slice(1).map(([x, y], i) => (y - p[i][1]) / (x - p[i][0]));
  const t = p.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i])));
  return (x: number) => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0;
    while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], u = (x - p[i][0]) / h, v = u * u, w = v * u;
    return (2 * w - 3 * v + 1) * p[i][1] + (w - 2 * v + u) * h * t[i] + (3 * v - 2 * w) * p[i + 1][1] + (w - v) * h * t[i + 1];
  };
}

const kx = curve([[-2.2, 0.74], [-1.8, 0.88], [-0.7, 0.87], [0, 0.86], [0.7, 0.87], [1.31, 0.9], [1.8, 0.9], [2.16, 0.84]]);
const ky = curve([[-2.2, 0.34], [-1.8, 0.31], [-0.7, 0.29], [0.7, 0.29], [1.8, 0.32], [2.16, 0.4]]);
const wx = curve([[-2.2, 0.8], [-2, 0.875], [-1.8, 0.905], [-1.31, 0.92], [-0.8, 0.9], [-0.2, 0.885], [0.4, 0.9], [0.9, 0.925], [1.31, 0.935], [1.8, 0.93], [2.16, 0.885]]);
const wy = curve([[-2.2, 0.5], [-1.8, 0.64], [-1.31, 0.74], [-0.6, 0.72], [0.4, 0.74], [0.9, 0.78], [1.31, 0.8], [1.8, 0.76], [2.16, 0.7]]);
const bx = curve([[-2.2, 0.66], [-2, 0.75], [-1.8, 0.8], [-1.31, 0.83], [-0.9, 0.82], [-0.6, 0.8], [0, 0.8], [0.5, 0.805], [0.9, 0.83], [1.31, 0.87], [1.8, 0.86], [2.16, 0.8]]);
const by = curve([[-2.2, 0.635], [-2, 0.7], [-1.8, 0.785], [-1.31, 0.95], [-0.95, 0.955], [-0.6, 0.945], [0, 0.95], [0.5, 0.965], [0.9, 0.985], [1.31, 1], [1.8, 0.965], [2.16, 0.915]]);
// bonnet: crease and middle
const hx = curve([[-2.2, 0.36], [-1.8, 0.44], [-1.31, 0.54], [-0.62, 0.66]]);
const hy = curve([[-2.2, 0.655], [-1.8, 0.79], [-1.31, 0.895], [-1.06, 0.925], [-0.62, 0.95]]);
const hc = curve([[-2.2, 0.665], [-1.8, 0.8], [-1.31, 0.903], [-1.06, 0.93], [-0.62, 0.96]]);
// roof and engine deck: edge and middle
const rx = curve([[-0.02, 0.535], [0.3, 0.55], [0.9, 0.575], [1.5, 0.625], [2.16, 0.66]]);
const ry = curve([[-0.25, 1.195], [-0.02, 1.213], [0.25, 1.23], [0.6, 1.214], [0.9, 1.172], [1.5, 1.075], [2.16, 0.96]]);
const rc = curve([[-0.25, 1.232], [0.1, 1.258], [0.4, 1.254], [0.9, 1.205], [1.5, 1.1], [2.16, 0.972]]);

export const sillY = ky;
export const deckHalf = rx;
/** Windscreen pillar, straight from the scuttle to the roof. */
const FOOT: P2 = [0.745, 0.953];
const pillar = (z: number): P2 => { const t = clamp((z - SCUTTLE) / 0.6); return [lerp(FOOT[0], rx(-0.02), t), lerp(FOOT[1], ry(-0.02), t)]; };
export const isBonnet = (z: number) => z < SCUTTLE + 1e-4;

/** Point of the undeformed section at z. */
function section(z: number, q: number): P3 {
  if (q > QC) { const [x, y] = section(z, 2 * QC - q); return [-x, y, z]; }
  if (q <= 0) return [kx(z), ky(z) + q, z];
  if (q <= QW) { const t = q / QW; return [lerp(kx(z), wx(z), t) + 0.024 * t * (1 - t), lerp(ky(z), wy(z), t), z]; }
  if (q <= QB) { const t = (q - QW) / (QB - QW); return [lerp(wx(z), bx(z), t) + 0.03 * t * (1 - t), lerp(wy(z), by(z), t), z]; }
  const front = isBonnet(z);
  if (q <= QR) {
    const t = (q - QB) / (QR - QB), [ex, ey] = front ? [hx(z), hy(z)] : z < -0.02 ? pillar(z) : [rx(z), ry(z)];
    const dx = ex - bx(z), dy = ey - by(z), k = (front ? 0.08 : 0.17) * t * (1 - t);
    return [bx(z) + dx * t + dy * k, by(z) + dy * t - dx * k, z];
  }
  const t = 1 - (q - QR) / TOP;
  return front ? [hx(z) * t, hc(z) - (hc(z) - hy(z)) * t * t, z] : [rx(z) * t, rc(z) - (rc(z) - ry(z)) * t * t, z];
}

/** Seen from above the nose is an arrow and the tail a shallow one; both faces lean in towards the ground. */
export function shape(x: number, y: number, z: number): P3 {
  const a = clamp((-1.8 - z) / 0.4), b = clamp((z - 1.8) / 0.36);
  if (a > 0) return [x, y, z + a ** 1.3 * (0.25 * (x / 0.8) ** 2 + 0.12 * (0.655 - y))];
  if (b > 0) return [x, y, z - b ** 1.3 * (0.1 * (x / 0.85) ** 2 + 0.1 * (0.95 - y))];
  return [x, y, z];
}

/** Point d outside the skin. */
export function at(z: number, q: number, d = 0): P3 {
  const p = section(z, q);
  if (d) {
    // a wider look across the section for thick parts, so that they turn softly over the creases
    const h = 0.004, w = h + Math.min(0.04, Math.abs(d)), front = isBonnet(z);
    // the bonnet and the glasshouse meet at the scuttle without being one surface
    const z0 = front ? z - h : Math.max(z - h, SCUTTLE + 2e-4), z1 = front ? Math.min(z + h, SCUTTLE) : z + h;
    const a = section(z, q - w), b = section(z, q + w), c = section(z0, q), e = section(z1, q);
    const ux = b[0] - a[0], uy = b[1] - a[1], vx = e[0] - c[0], vy = e[1] - c[1], vz = e[2] - c[2];
    const nx = uy * vz, ny = -ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    p[0] += (nx / l) * d; p[1] += (ny / l) * d; p[2] += (nz / l) * d;
  }
  return shape(...p);
}

/** Cut triangles along planes, so flat panels can bend. Neighbours get the very same points. */
export function slice(s: Soup, axis: 0 | 1, cuts: number[]): Soup {
  let tris: P3[][] = [];
  for (let i = 0; i < s.p.length; i += 9) tris.push([0, 3, 6].map((k): P3 => [s.p[i + k], s.p[i + k + 1], s.p[i + k + 2]]));
  for (const c of cuts) tris = tris.flatMap((t) => {
    const side = t.map((p) => (Math.abs(p[axis] - c) < 1e-6 ? 0 : Math.sign(p[axis] - c)));
    if (!side.includes(1) || !side.includes(-1)) return [t];
    return [1, -1].flatMap((keep) => {
      const ring: P3[] = [];
      t.forEach((p, i) => {
        const j = (i + 1) % 3, o = t[j];
        if (side[i] !== -keep) ring.push(p);
        if (side[i] * side[j] < 0) {
          const [lo, hi] = side[i] < 0 ? [p, o] : [o, p], u = (c - lo[axis]) / (hi[axis] - lo[axis]);
          const m: P3 = [lerp(lo[0], hi[0], u), lerp(lo[1], hi[1], u), lerp(lo[2], hi[2], u)];
          m[axis] = c;
          ring.push(m);
        }
      });
      return ring.slice(2).map((p, i) => [ring[0], ring[i + 1], p]);
    });
  });
  return new Soup(tris.flat(2));
}

const cut = (s: Soup, us: number[], vs: number[]) => tidy(slice(slice(s, 0, us), 1, vs), us, vs);

const ZS = [...steps(-2.2, -1.8, 8), ...steps(-1.7, SCUTTLE, 12), ...steps(-0.52, 1.8, 22), ...steps(1.86, 2.16, 5)];
/** Cuts for what is hidden or nearly flat. */
const ZC = steps(-2, 2, 10);
/** Section cuts, shared by every panel so that their edges meet. */
export const QS = [0, 0.1, 0.2, 0.31, QW, 0.48, 0.54, 0.6, QB, 0.72, 0.79, 0.86, QR];
const ES = [0, 0.09, 0.18, 0.28, 0.38, 0.48, TOP];
const TOPS = [...ES.slice(1).map((e) => -e), ...ES, TOP + 0.06, -TOP - 0.06, TOP + 0.13, -TOP - 0.13];

/** Lay a soup drawn in (z, q, d) on the right flank. */
export const skin = (s: Soup, d0 = 0, coarse = false) => cut(s, coarse ? ZC : ZS, coarse ? [QW, QB] : QS).map((z, q, d) => at(z, q, d + d0), true);
/** Lay a soup drawn in (e, z, d) on bonnet, roof or deck. e is the q distance from the middle, right positive. */
export const skinTop = (s: Soup, d0 = 0, coarse = false) => cut(s, coarse ? [-0.28, 0, 0.28] : TOPS, coarse ? ZC : ZS).map((e, z, d) => at(z, QC - e, d + d0), true);

const XS = steps(-0.84, 0.84, 14), YS = steps(0.4, 0.9, 4);
const XC = steps(-0.75, 0.75, 6);
const grid = (s: Soup, coarse: boolean) => (coarse ? cut(s, XC, []) : cut(s, XS, YS));
/** Lay a soup drawn in (x, y, d) on the nose or on the tail. */
export const face = (s: Soup, d0 = 0, coarse = false) => grid(s, coarse).map((x, y, d) => shape(x, y, NOSE - d - d0), true);
export const back = (s: Soup, d0 = 0, coarse = false) => grid(s, coarse).map((x, y, d) => shape(x, y, TAIL + d + d0));
/** Outline of the closing face at either end. */
export const endOutline = (z: number): P2[] => {
  const right = [...QS, ...ES.slice(0, -1).reverse().map((e) => QC - e)].map((q): P2 => { const [x, y] = section(z, q); return [x, y]; });
  return [...right, ...right.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y])];
};

/** q of a height on the flank, sill to shoulder. */
export function toQ(z: number, y: number) {
  const w = wy(z);
  return y < w ? Math.max(0, (QW * (y - ky(z))) / (w - ky(z))) : Math.min(QB, QW + ((QB - QW) * (y - w)) / (by(z) - w));
}
export const flankX = (z: number, y: number) => section(z, toQ(z, y))[0];
/** Wheel arch as (z, y), from its front foot on the sill to the rear one. */
export function arch(c: number, r: number, n = 22): P2[] {
  const dip = (z: number) => Math.asin((ky(z) - HUB) / r), a = Math.PI - dip(c - r), b = dip(c + r);
  return steps(a, b, n).map((t) => [c + r * Math.cos(t), HUB + r * Math.sin(t)]);
}
/** ... and in (z, q). */
export const onFlank = (p: P2[]): P2[] => p.map(([z, y]) => [z, toQ(z, y)]);

/** Lower edge of the painted rail over the side windows; as wide as the pillar allows. */
export const railQ = (z: number) => {
  const a = section(z, QB), b = section(z, QR);
  return QR - (QR - QB) * Math.min(0.8, 0.042 / Math.hypot(a[0] - b[0], a[1] - b[1]));
};

/** Sheet with its outside at d = 0: only the face, with edges `depth` deep where they can be seen, and a face on the inside. */
export function sheet(outline: P2[], holes: P2[][] = [], depth = 0, inside = false) {
  if (depth) return panel(outline, { holes, depth, back: inside }).move(0, 0, -depth);
  const s = panel(outline, { holes, depth: 1 }), p: number[] = [];
  for (let i = 0; i < s.p.length; i += 9) if (s.p[i + 2] + s.p[i + 5] + s.p[i + 8] > 2.999) p.push(...s.p.slice(i, i + 9));
  return new Soup(p).move(0, 0, -1);
}
/** Straight strip from a to b. */
export const strip = ([ax, ay]: P2, [ex, ey]: P2, w: number): P2[] => {
  const l = Math.hypot(ex - ax, ey - ay), nx = (-(ey - ay) / l) * (w / 2), ny = ((ex - ax) / l) * (w / 2);
  return [[ax + nx, ay + ny], [ax - nx, ay - ny], [ex - nx, ey - ny], [ex + nx, ey + ny]];
};
/** A screw head on the flank. */
export const screw = (z: number, y: number, d: number, r = 0.0125) => rod(r, 0.009, 6, 0.003).map((a, b, c) => at(z + a, toQ(z, y) + b, d + c), true);
export const block = (w: number, h: number, d: number, x: number, y: number, z: number, b = 0.01) => box(w, h, d, b).move(x, y, z);

/** e on the bonnet for a real x. */
const bonnetE = (z: number, x: number) => (x < hx(z) ? (TOP * x) / hx(z) : TOP + ((QR - QB) * (x - hx(z))) / (bx(z) - hx(z)));
/** Foot of the windscreen as (e, z) on the bonnet, a from -1 (left) to 1. */
export const scuttle = (a: number): P2 => { const z = -1.06 + 0.44 * a * a; return [Math.sign(a) * bonnetE(z, FOOT[0] * Math.abs(a)), z]; };
/** Front edge of the roof as (e, z). */
export const header = (a: number): P2 => [TOP * a, -0.2 + 0.18 * a * a];

/** Windscreen: a across from -1 to 1, b up from 0 to 1. */
function screenAt(a: number, b: number): P3 {
  const [e0, z0] = scuttle(a), [e1, z1] = header(a), lo = section(z0, QC - e0), hi = section(z1, QC - e1), k = 0.13 * b * (1 - b) * (1 - a ** 4);
  return [lerp(lo[0], hi[0], b), lerp(lo[1] + 0.004, hi[1], b) + k * 0.94, lerp(lo[2], hi[2], b) - k * 0.34];
}
export const SW = 0.65, SH = 0.9;
/** Lay a soup drawn in (x, y, d) within ±SW by SH on the windscreen. */
export const screen = (s: Soup, d0 = 0) => cut(s, steps(-SW, SW, 12), steps(0, SH, 6)).map((x, y, dd) => {
  const a = clamp(x / SW, -1, 1), b = clamp(y / SH), d = dd + d0, h = 0.01, p = screenAt(a, b);
  const l = screenAt(Math.max(-1, a - h), b), r = screenAt(Math.min(1, a + h), b), u = screenAt(a, Math.max(0, b - h)), v = screenAt(a, Math.min(1, b + h));
  const X = r.map((n, i) => n - l[i]), Y = v.map((n, i) => n - u[i]);
  const n = [Y[1] * X[2] - Y[2] * X[1], Y[2] * X[0] - Y[0] * X[2], Y[0] * X[1] - Y[1] * X[0]], m = Math.hypot(...n) || 1;
  return [p[0] + (n[0] / m) * d, p[1] + (n[1] / m) * d, p[2] + (n[2] / m) * d];
}, true);

/** Hexagonal holes in rows, for the grilles. */
export const honeycomb = (half: number, rows: number[], r = 0.019, pitch = 0.05): P2[][] =>
  rows.flatMap((y, j) => { const n = Math.floor(half / pitch), o = j % 2 ? pitch / 2 : 0; return steps(-n, n - (o ? 1 : 0), 2 * n - (o ? 1 : 0)).map((i) => circle(r, 6, i * pitch + o, y, Math.PI / 6)); });

export const col = {
  black: { color: 0x2b2930, gloss: 0.5 }, plastic: { color: 0x2f2d35 }, dark: { color: 0x17151b }, void: { color: 0x0e0d11 },
  steel: { color: 0x55505c }, bare: { color: 0xa9a3a8, gloss: 0.5 }, chrome: { color: 0xc9c4cc, gloss: 1 }, orange: { color: 0xe07b2c },
};
