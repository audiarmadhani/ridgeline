import { bend, box, Kit, lathe, onSide, panel, rod, Soup, tube, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { col, EAVE, PATCH, ROOF, wide } from './shape';

const DECK = ROOF + 0.115;
const chrome = { color: col.chrome, gloss: 1, crease: 60 }, strap = { color: col.leather };

/** Skin over a row of closed rings, each a list of points going round counterclockwise seen from +z. */
function loft(rings: P3[][]): Soup {
  const s = new Soup(), n = rings[0].length;
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; s.quad(rings[i - 1][k], rings[i - 1][j], rings[i][j], rings[i][k]); }
  const a = rings[0], b = rings[rings.length - 1];
  for (let k = 2; k < n; k++) { s.tri(a[0], a[k], a[k - 1]); s.tri(b[0], b[k - 1], b[k]); }
  return s;
}

/** Varnished slats between two bright rails, a longboard, a cool box and a rolled towel. */
export function buildRack(kit: Kit, fitted: Setup) {
  const X = 0.62, g = wide(EAVE) + 0.018;
  for (const z of [-0.12, 0.42, 0.96, 1.5]) {
    kit.both(tube(bend([[g, EAVE + 0.012, z], [g + 0.004, EAVE + 0.075, z], [X, DECK - 0.03, z]], 0.04, 3), [0.017, 0.008]), chrome);
    kit.both(box(0.026, 0.034, 0.07, 0.007).move(g + 0.002, EAVE + 0.016, z), chrome);
    kit.add(box(2 * X + 0.06, 0.026, 0.085, 0.009).move(0, DECK - 0.015, z), { color: col.wood });
  }
  kit.both(tube(bend([[X, DECK + 0.01, -0.24], [X, DECK + 0.06, -0.2], [X, DECK + 0.06, 1.58], [X, DECK + 0.01, 1.62]], 0.04, 3), 0.012, 8), chrome);
  for (const z of [-0.12, 0.42, 0.96, 1.5]) kit.both(rod(0.009, 0.06, 8).rotX(-Math.PI / 2).move(X, DECK, z), chrome);

  // Longboard, fin up, nose forward. It lies further back behind lamps on the roof.
  const back = ['roof', 'bar', 'all'].includes(fitted.lamps) ? 0.24 : 0, L = 2.3, N = 18, cx = -0.27, z0 = -0.5 + back, put = (s: Soup) => s.rotY(0.02).move(cx, DECK + 0.03, 0);
  const at = (t: number) => ({ z: z0 + L * t, w: 0.262 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, 0.01 + t * 0.962))), 0.55), y: 0.12 * Math.pow(Math.max(0, 0.42 - t) / 0.42, 2.4) + 0.035 * Math.pow(Math.max(0, t - 0.75) / 0.25, 2) });
  const ring = (t: number, k = 1, lift = 0): P3[] => { const { z, w, y } = at(t); return Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 6, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.7) * w * k, y + s * 0.032 * Math.min(1, 0.4 + (w / 0.262) * 0.9) + lift, z]; }); };
  const ts = Array.from({ length: N + 1 }, (_, i) => (1 - Math.cos((i / N) * Math.PI)) / 2);
  kit.add(put(loft(ts.map((t) => ring(t)))), { color: 0x7fb0a6, gloss: 0.5, crease: 75 });
  // Cream stripe down the middle, a pair of red ones across the tail.
  const band = (a: number, b: number, h: number, t0: number, t1: number) => loft(ts.filter((t) => t >= t0 && t <= t1).map((t): P3[] => { const { z, y } = at(t); return [[a, y + 0.012, z], [b, y + 0.012, z], [b, y + h, z], [a, y + h, z]]; }));
  kit.add(put(band(-0.045, 0.045, 0.0335, 0.06, 0.95)), { color: col.cream, gloss: 0.5 });
  kit.add(put(band(-0.008, 0.008, 0.0345, 0.06, 0.95)), { color: 0xa8683c });
  kit.add(put(onSide(panel([[1.42, 0.028], [1.6, 0.032], [1.68, 0.17], [1.6, 0.165], [1.5, 0.11]], { depth: 0.014, bevel: 0.005, back: true }), -0.007).move(0, 0, back)), { color: 0xc65a3a, gloss: 0.5 });
  // Straps hug it where it lies on the slats.
  for (const z of [-0.12, 0.96]) {
    const b = at((z - z0) / L), w = b.w + 0.005, h = b.y + 0.067;
    const x = cx - 0.02 * -z;
    kit.add(tube([[x - w - 0.012, DECK - 0.01, z], [x - w - 0.006, DECK + h - 0.032, z], [x - w * 0.72, DECK + h, z], [x + w * 0.72, DECK + h, z], [x + w + 0.006, DECK + h - 0.032, z], [x + w + 0.012, DECK - 0.01, z]], [0.02, 0.004], 4, [1, 0, 0]), strap);
  }

  // Cool box: red shell, cream lid, bright corners and a bail handle.
  const w = 0.38, d = 0.54, bx = 0.33, bz = 0.42, q = (s: Soup) => s.rotY(-0.03).move(bx, DECK, bz);
  kit.add(q(box(w, 0.24, d, 0.025).move(0, 0.12, 0)), { color: 0xb5432e, gloss: 0.5 });
  kit.add(q(box(w + 0.012, 0.075, d + 0.012, 0.022).move(0, 0.27, 0)), { color: col.cream, gloss: 0.5 });
  kit.add(q(box(w + 0.008, 0.012, d + 0.008, 0.003).move(0, 0.234, 0)), chrome);
  for (const e of [-1, 1]) kit.add(q(tube(bend([[-0.09, 0.19, e * (d / 2)], [-0.09, 0.15, e * (d / 2 + 0.022)], [0.09, 0.15, e * (d / 2 + 0.022)], [0.09, 0.19, e * (d / 2)]], 0.02, 2), 0.008, 6)), chrome);
  kit.add(q(box(0.02, 0.07, 0.05, 0.006).move(w / 2 + 0.008, 0.225, 0)), chrome);
  kit.add(tube([[bx - w / 2 - 0.02, DECK - 0.01, bz], [bx - w / 2 - 0.012, DECK + 0.316, bz], [bx + w / 2 + 0.012, DECK + 0.316, bz], [bx + w / 2 + 0.02, DECK - 0.01, bz]], [0.018, 0.004], 4, [1, 0, 0]), strap);

  // Striped towel rolled round a mat.
  const r = 0.09, len = 0.42, lay = (s: Soup) => onSide(s).rotY(0.08).move(0.33, DECK + r * 0.96, 0.96), edge = (k: number): [number, number][] => [[0, k * len / 2], [r * 0.4, k * len / 2], [r * 0.45, k * (len / 2 - 0.012)], [r * 0.72, k * (len / 2 - 0.012)], [r * 0.77, k * len / 2], [r * 0.93, k * len / 2]];
  kit.add(lay(lathe([...edge(-1), [r, -len / 2 + 0.012], [r, len / 2 - 0.012], ...edge(1).reverse()], 18)), { color: 0xe6d8b8 });
  for (const [k, c] of [[-0.13, 0xd39a35], [-0.075, 0xc65a3a], [0.075, 0xc65a3a], [0.13, 0xd39a35]]) kit.add(lay(lathe([[r * 0.99, -0.016], [r * 1.02, -0.014], [r * 1.02, 0.014], [r * 0.99, 0.016]], 18).move(0, 0, k)), { color: c });
}

/** A folded deck chair hung on the tailgate. */
export function buildGear(kit: Kit, fitted: Setup) {
  if (fitted.can) return;
  const [x, y, z] = PATCH, at = (s: Soup) => s.rotX(-0.03).move(x, y, z + 0.022), wood = { color: col.wood };
  for (const [k, w] of [[0, 0.19], [1, 0.158]]) {
    const dz = 0.014 + k * 0.03;
    for (const e of [-1, 1]) kit.add(at(box(0.026, 0.52 - k * 0.05, 0.026, 0.006).move(e * w, 0.26, dz)), wood);
    for (const h of [0.02, 0.5 - k * 0.04]) kit.add(at(box(2 * w, 0.026, 0.026, 0.006).move(0, h, dz)), wood);
  }
  // Canvas in broad stripes.
  const n = 5, W = 0.27;
  for (let i = 0; i < n; i++) kit.add(at(box(W / n + 0.0005, 0.42, 0.014, 0.003).move(-W / 2 + (W * (i + 0.5)) / n, 0.25, 0.058)), { color: i % 2 ? col.cream : 0x5f97a0 });
  for (const e of [-1, 1]) {
    kit.add(tube(bend([[x + e * 0.1, y - 0.02, z - 0.004], [x + e * 0.1, y - 0.02, z + 0.095], [x + e * 0.1, y + 0.05, z + 0.095]], 0.03, 3), [0.012, 0.004], 4, [1, 0, 0]), chrome);
  }
  kit.add(tube([[x - 0.215, y + 0.32, z - 0.002], [x - 0.205, y + 0.32, z + 0.094], [x + 0.205, y + 0.32, z + 0.094], [x + 0.215, y + 0.32, z - 0.002]], [0.004, 0.016], 4, [0, 1, 0]), strap);
}
