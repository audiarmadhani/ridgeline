import { duffel } from '../../truck/cargo';
import { bend, box, circle, Kit, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { cabin, col, EAVE, slice, steps, TAIL } from './shape';

export const SPARE: P3 = [0.2, 1.16, TAIL + 0.205];
const BAY = 0.876;
const trim = { color: col.trim, crease: 60 }, strap = { color: col.strap }, steel = { color: col.steel };

/** A surfboard on two padded bars, a sleeping bag beside it. */
export function buildRoof(kit: Kit, fitted: Setup) {
  const gutter = cabin(EAVE) + 0.012, bar = EAVE + 0.135, bars = [0.08, 1.2];
  for (const z of bars) {
    kit.add(onSide(rod(0.016, 1.36, 8)).move(-0.68, bar, z), trim);
    kit.both(tube(bend([[gutter - 0.004, EAVE - 0.016, z], [gutter + 0.012, EAVE + 0.05, z], [0.67, bar, z]], 0.03, 3), [0.028, 0.011]), trim);
    kit.both(box(0.03, 0.03, 0.075, 0.007).move(gutter + 0.002, EAVE - 0.004, z), trim);
    kit.add(onSide(rod(0.03, 0.44, 10, 0.012)).move(-0.4, bar, z), { color: 0x44414b, crease: 60 }); // foam sleeve
  }
  // Outline from tail to nose, drawn as half widths.
  const Z0 = ['roof', 'bar', 'all'].includes(fitted.lamps) ? -0.45 : -0.72, // further back behind lamps on the roof
    L = 2.32, W = 0.265, X = -0.17, base = bar + 0.036;
  const half = steps(0, Math.PI, 18).map((a) => (1 - Math.cos(a)) / 2).map((t): [number, number] => [W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.92)), 0.52) * (0.86 + 0.14 * Math.sin(Math.PI * t)), Z0 + L * t]);
  const outline = (k: number, d = 0): P2[] => [...half.map(([w, z]): P2 => [Math.max(0.004, w * k - d), z]), ...half.slice(1, -1).reverse().map(([w, z]): P2 => [-Math.max(0.004, w * k - d), z])];
  // both ends lift, the nose more
  const rise = (z: number) => { const t = (z - Z0 - L * 0.55) / (L / 2); return (t < 0 ? 0.11 : 0.05) * Math.abs(t) ** 2.6; };
  const rocker = (s: Soup) => slice(s, 2, steps(Z0 + 0.15, Z0 + L - 0.15, 9)).map((x, y, z) => [x + X, base + y + rise(z), z]);
  const cream = { color: col.foam, gloss: 0.5 };
  kit.add(rocker(onTop(panel(outline(1), { depth: 0.036, bevel: 0.03, segments: 3 }), 0.018)), cream);
  kit.add(rocker(onTop(panel(outline(1), { depth: 0.019, bevel: 0.016, segments: 2 })).scale(1, -1, 1).move(0, 0.0185, 0)), cream);
  // Painted deck: a band down one side of the stringer and a dipped tail.
  const y = 0.054, on = (p: P2[]) => rocker(onTop(panel(p, { depth: 0.0025 }), y - 0.0005));
  const side = (a: number, b: number, z0: number, z1: number): P2[] => {
    const m = half.filter(([, z]) => z > z0 && z < z1), lim = (w: number, v: number) => Math.max(-w + 0.045, Math.min(w - 0.045, v));
    return [...m.map(([w, z]): P2 => [lim(w, b), z]), ...m.slice().reverse().map(([w, z]): P2 => [lim(w, a), z])];
  };
  kit.add(on(side(0.05, 0.13, Z0 + 0.2, Z0 + L - 0.3)), { color: col.teal, gloss: 0.5 });
  kit.add(on(side(0.145, 0.165, Z0 + 0.3, Z0 + L - 0.4)), { color: 0xe0a33a, gloss: 0.5 });
  kit.add(on(side(-0.005, 0.005, Z0 + 0.1, Z0 + L - 0.1)), { color: 0x9a7448 });
  for (const z of bars) {
    const h = base + Math.max(0, rise(z) - 0.011);
    kit.add(tube(bend([[X - 0.29, bar - 0.01, z], [X - 0.285, h + 0.05, z], [X - 0.2, h + 0.066, z], [X + 0.2, h + 0.066, z], [X + 0.285, h + 0.05, z], [X + 0.29, bar - 0.01, z]], 0.03, 3), [0.02, 0.004]), strap);
  }
  duffel(kit, (s) => s.rotY(0.03).move(0.4, bar + 0.012, 0.64), 1.2, 0.115, 0x55683f);
}

/** Recovery boards on the left of the cage, a high-lift jack on the right, a cool box and a bag in the back. */
export function buildGear(kit: Kit, _fitted: Setup) {
  // ---- boards --------------------------------------------------------------------------------------
  const board = (x: number, dy: number) => {
    const z0 = 0.56, z1 = 1.6, y0 = 1.3 + dy, y1 = 1.6 + dy, out: [number, number, number?][] = [];
    out.push([z0, y0 + 0.03, 0.02], [z0 + 0.05, y0, 0.02], [z1 - 0.05, y0, 0.02], [z1, y0 + 0.03, 0.02], [z1, y1 - 0.03, 0.02], [z1 - 0.05, y1, 0.02], [z0 + 0.05, y1, 0.02], [z0, y1 - 0.03, 0.02]);
    const holes = [0.62, 0.8, 1.18, 1.48].map((z) => rect(z, y0 + 0.12, z + 0.075, y1 - 0.12, 0.028, 3));
    const s = onSide(panel(poly(out, 2), { holes, depth: 0.022, bevel: 0.007, back: true }), x);
    if (dy) for (let i = 0; i < 7; i++) for (const y of [y0 + 0.06, y1 - 0.06]) s.add(box(0.012, 0.05, 0.05, 0.005).move(x + 0.024, y, z0 + 0.14 + i * 0.127));
    return s.mirrored();
  };
  kit.add(board(0.715, 0), { color: 0xc98a2c }).add(board(0.752, 0.012), { color: 0xe6a63c });
  for (const z of [0.92, 1.34]) {
    kit.add(onSide(rod(0.012, 0.18, 8)).move(-0.8, 1.455, z), { color: col.steel });
    kit.add(onSide(rod(0.036, 0.018, 12, 0.005)).move(-0.808, 1.455, z), trim);
    kit.add(box(0.022, 0.5, 0.03, 0.004).move(-0.66, 1.5, z), trim); // upright between tub rail and cage
  }
  // ---- jack along the right rail -------------------------------------------------------------------
  const jx = 0.735, jy = 1.32;
  kit.add(box(0.016, 0.042, 1.08, 0.003).move(jx, jy, 1.13), { color: col.hook });
  for (let i = 0; i < 9; i++) kit.add(onSide(rod(0.01, 0.019, 6, 0.001)).move(jx - 0.0095, jy, 1.08 + i * 0.062), { color: 0x131217 });
  kit.add(box(0.06, 0.11, 0.13, 0.012).move(jx, jy + 0.012, 0.78), { color: col.hook });
  kit.add(box(0.05, 0.05, 0.1, 0.01).move(jx, jy - 0.005, 1.0), { color: col.hook });
  kit.add(rod(0.013, 0.72, 8).move(jx, jy + 0.075, 0.8), steel);
  kit.add(box(0.075, 0.11, 0.018, 0.006).move(jx, jy, 1.67), steel);
  for (const z of [0.6, 1.5]) kit.add(box(0.045, 0.11, 0.035, 0.007).move(jx, jy - 0.02, z), trim);

  // ---- cool box ------------------------------------------------------------------------------------
  const cx = 0.19, cz = 1.42;
  kit.add(box(0.5, 0.27, 0.36, 0.03).move(cx, BAY + 0.145, cz), { color: col.teal });
  kit.add(box(0.52, 0.075, 0.38, 0.026).move(cx, BAY + 0.318, cz), { color: col.foam });
  for (const x of [-0.14, 0.14]) kit.add(box(0.045, 0.085, 0.02, 0.006).move(cx + x, BAY + 0.275, cz + 0.19), trim);
  kit.add(tube(bend([[cx - 0.262, BAY + 0.2, cz - 0.1], [cx - 0.285, BAY + 0.36, cz - 0.1], [cx - 0.285, BAY + 0.36, cz + 0.1], [cx - 0.262, BAY + 0.2, cz + 0.1]], 0.03, 3), 0.009, 6), trim);
  // ---- bag, water bottle and a coil of rope --------------------------------------------------------
  duffel(kit, (s) => s.rotY(0.12).move(-0.26, BAY, 1.32), 0.68, 0.155, 0xb5633a);

  for (const [r, h] of [[0.1, 0.395], [0.094, 0.415]]) kit.add(tube(circle(r, 14).map(([a, b]): P3 => [cx + a, BAY + h - 0.022, cz + b]), 0.0125, 5, [0, 1, 0], true), { color: col.rope, crease: 65 });
}

/** The spare's bracket on the swing gate, with the high brake light on a stalk above it. */
export function buildCarrier(kit: Kit) {
  const [sx, sy, sz] = SPARE, back = sz - 0.125;
  kit.add(onRear(panel(poly([[sx - 0.2, sy - 0.33, 0.03], [sx + 0.2, sy - 0.33, 0.03], [sx + 0.13, sy + 0.07, 0.04], [sx - 0.13, sy + 0.07, 0.04]], 3), { depth: back - TAIL + 0.03, bevel: 0.014, segments: 2, back: true }), TAIL - 0.022), { color: col.trim });
  kit.add(onRear(panel(circle(0.13, 20, sx, sy), { depth: 0.03, bevel: 0.006, back: true }), back - 0.01), { color: col.trim });
  kit.add(onRear(rod(0.03, 0.12, 12).move(sx, sy, 0), back), trim);
  // stalk up behind the tyre
  kit.add(tube(bend([[sx, sy, TAIL + 0.03], [sx, sy + 0.42, TAIL + 0.03], [sx, sy + 0.475, TAIL + 0.12]], 0.05, 4), [0.03, 0.012]), trim);
  kit.add(onRear(panel(rect(sx - 0.09, sy + 0.45, sx + 0.09, sy + 0.5, 0.015, 3), { depth: 0.09, bevel: 0.01, back: true }), TAIL + 0.07), { color: col.trim });
  kit.add(onRear(panel(rect(sx - 0.075, sy + 0.46, sx + 0.075, sy + 0.49, 0.008, 2), { depth: 0.008, bevel: 0.003 }), TAIL + 0.157), { color: col.lamp, gloss: 0.5, tail: true });
}
