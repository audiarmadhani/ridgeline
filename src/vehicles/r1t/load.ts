import { crate, duffel, jerrycan } from '../../truck/cargo';
import { bend, box, circle, type Kit, onSide, onTop, panel, rect, rod, tube, type P3 } from '../../truck/geo';
import { alu, BELT, clad, dark, EAVE, FLOOR, roofline, side, steel, trim, yellow } from './dims';
import type { Setup } from '../types';

const black = { color: 0x26242b, crease: 60 };

/** Two slim bars over the cab with a flat solar panel on them. */
export function roof(kit: Kit) {
  const y = 1.945, bars = [-0.14, 0.66];
  for (const z of bars) {
    const x = side(EAVE, z);
    kit.both(tube(bend([[x - 0.012, roofline(z) + 0.004, z], [x - 0.02, y - 0.035, z], [x - 0.07, y, z]], 0.035, 3), [0.035, 0.012]), black);
    kit.add(box(2 * (x - 0.06), 0.026, 0.06, 0.01).move(0, y, z), black);
  }
  const z0 = -0.28, z1 = 0.8, top = y + 0.014;
  kit.add(onTop(panel(rect(-0.53, z0, 0.53, z1, 0.025, 3), { depth: 0.032, bevel: 0.006, back: true }), top), alu);
  kit.add(onTop(panel(rect(-0.505, z0 + 0.025, 0.505, z1 - 0.025, 0.01, 1), { depth: 0.003 }), top + 0.031), { color: 0x1f2b45, gloss: 0.5 });
  for (const x of [-0.25, 0, 0.25]) kit.add(box(0.007, 0.002, z1 - z0 - 0.06, 0.0005).move(x, top + 0.0345, (z0 + z1) / 2), { color: 0x8f97ab });
  for (let i = 1; i < 6; i++) kit.add(box(1.0, 0.002, 0.004, 0.0005).move(0, top + 0.0345, z0 + 0.025 + ((z1 - z0 - 0.05) * i) / 6), { color: 0x5c667f });
}

/** Crossbars over the bed with a hard-shell tent on them, camp boxes underneath. */
export function gear(kit: Kit, _fitted: Setup) {
  // ---- bars on posts, clamped into the rails -------------------------------------------------------
  const y = 1.575, X = 0.795;
  for (const z of [1.3, 2.36]) {
    kit.both(box(0.1, 0.03, 0.16, 0.008).move(X, BELT + 0.024, z), black);
    kit.both(tube(bend([[X, BELT + 0.03, z], [X - 0.01, y - 0.02, z], [X - 0.1, y, z]], 0.06, 4), [0.034, 0.014]), black);
    kit.add(box(2 * X - 0.18, 0.034, 0.075, 0.012).move(0, y, z), black);
    kit.both(tube([[X - 0.008, BELT + 0.05, z + (z < 2 ? 0.05 : -0.05)], [X - 0.03, y - 0.06, z + (z < 2 ? 0.24 : -0.24)]], 0.011, 6), black);
  }
  kit.both(box(0.03, 0.045, 1.2, 0.01).move(X - 0.075, y - 0.002, 1.83), black);

  // ---- tent: a base tray and a lid that slopes down to the front --------------------------------------
  const z0 = 1.13, z1 = 2.56, W = 0.65, t0 = y + 0.022;
  kit.add(onTop(panel(rect(-W - 0.012, z0 - 0.012, W + 0.012, z1 + 0.012, 0.07, 4), { depth: 0.065, bevel: 0.014, segments: 2, back: true }), t0), { color: 0x2f2d35 });
  const slope = (z: number) => 0.62 + (0.38 * (z - z0)) / (z1 - z0);
  const lid = onTop(panel(rect(-W, z0, W, z1, 0.065, 4), { depth: 0.2, bevel: 0.05, segments: 4 })).map((x, h, z): P3 => [x, t0 + 0.066 + h * slope(z), z]);
  kit.add(lid, { color: 0xcfc9ba, gloss: 0.5 });
  kit.add(onTop(panel(rect(-W + 0.12, z0 + 0.14, W - 0.12, z1 - 0.14, 0.05, 3), { depth: 0.022, bevel: 0.012 })).map((x, h, z): P3 => [x, t0 + 0.066 + (0.193 + h) * slope(z), z]), { color: 0x4f6a5c });
  kit.add(onTop(panel(rect(-W - 0.004, z0 - 0.004, W + 0.004, z1 + 0.004, 0.066, 4), { depth: 0.014, bevel: 0.004 }), t0 + 0.06), yellow);
  for (const z of [1.42, 2.26]) kit.both(box(0.02, 0.06, 0.05, 0.007).move(W + 0.01, t0 + 0.075, z), trim);
  for (const x of [-0.4, 0.4]) kit.add(box(0.05, 0.06, 0.02, 0.007).move(x, t0 + 0.075, z1 + 0.01), trim);

  // ---- in the bed ------------------------------------------------------------------------------------
  const chest = (x: number, z: number, w: number, d: number, h: number, color: number, lidColor: number) => {
    kit.add(box(w, h, d, 0.025).move(x, FLOOR + 0.01 + h / 2, z), { color });
    kit.add(box(w + 0.02, 0.055, d + 0.02, 0.018).move(x, FLOOR + 0.02 + h, z), { color: lidColor });
    for (const s of [-0.3, 0.3]) kit.add(box(0.05, 0.075, 0.018, 0.006).move(x + s * w, FLOOR + h - 0.005, z + d / 2 + 0.008), dark);
  };
  chest(-0.23, 2.28, 0.42, 0.4, 0.3, 0x4f6a5c, 0xdbd5c6);
  chest(0.24, 2.28, 0.44, 0.4, 0.24, 0xc8912f, 0x35333c);
  kit.add(tube(circle(0.105, 14).map(([a, b]): P3 => [0.24 + a, FLOOR + 0.305, 2.28 + b]), 0.013, 5, [0, 1, 0], true), { color: 0xdcc79a, crease: 65 });
  crate(kit, (s) => s.rotY(0.05).move(-0.22, FLOOR + 0.01, 1.72));
  duffel(kit, (s) => s.rotY(-0.1).move(0.24, FLOOR + 0.01, 1.62), 0.7, 0.15, 0x3f6f86);
  chest(0, 1.24, 0.92, 0.24, 0.26, 0x55525d, 0x3a3842);
  // A can on the right front post, outside the tent's shadow.
  jerrycan(kit, (s) => s.move(0.63, 1.1, 1.24), 0xc8912f);
  // Folding ladder hung along the left side of the rack.
  for (const h of [1.42, 1.5]) kit.add(box(0.022, 0.03, 0.98, 0.007).move(-X - 0.012, h, 1.83), alu);
  for (let i = 0; i < 6; i++) kit.add(box(0.018, 0.07, 0.022, 0.005).move(-X - 0.012, 1.46, 1.4 + i * 0.17), alu);
  for (const z of [1.34, 2.3]) kit.add(box(0.05, 0.13, 0.03, 0.006).move(-X + 0.005, 1.46, z), clad);
  kit.add(onSide(rod(0.01, 0.06, 6, 0.002)).move(-X - 0.03, 1.46, 1.83), steel);
}
