import { colors } from '../../truck/dims';
import { box, lathe, onFront, panel, rect, tube, type Kit } from '../../truck/geo';
import type { Mounts } from '../types';

const dark = { color: colors.dark, crease: 60 }, clear = { color: 0xf5efe0, gloss: 0.5, head: true, crease: 60 };

/** A round driving lamp looking forward from (x, y, z), radius r. */
function lamp(kit: Kit, x: number, y: number, z: number, r: number) {
  const at = (p: [number, number][]) => onFront(lathe(p.map(([a, b]) => [a * r, b * r]), 22).move(x, y, 0), z);
  kit.add(at([[0, -0.72], [0.55, -0.66], [0.95, -0.1], [1, 0.22], [0.92, 0.34]]), dark);
  kit.add(at([[0.94, 0.26], [0.92, 0.36], [0.84, 0.36], [0.82, 0.22]]), { color: colors.chrome, gloss: 1, crease: 60 });
  kit.add(at([[0.84, 0.24], [0.72, 0.33], [0.4, 0.41], [0, 0.43]]), clear);
  kit.add(box(0.03, r * 0.9, 0.03, 0.005).move(x, y - r * 1.05, z + r * 0.2), dark);
}

/** A pair standing on the front bumper: the vehicle's own, or one of the workshop's. */
export function spots(kit: Kit, { front: { z, y, half }, spots: foot }: Mounts, own: boolean) {
  const [fx, fy, fz] = own && foot ? foot : [Math.min(0.5, half * 0.6), y + 0.06, z - 0.18];
  for (const s of [-1, 1]) {
    lamp(kit, s * fx, fy + 0.14, fz - 0.02, 0.095);
    kit.add(box(0.05, 0.014, 0.085, 0.004).move(s * fx, fy + 0.003, fz + 0.02), dark);
  }
}

/** Four on a rail along the front edge of the roof. */
export function roofLamps(kit: Kit, { roof: { y, front, half } }: Mounts) {
  const w = half * 0.82, z = front + 0.04;
  kit.add(tube([[-w, y + 0.03, z + 0.04], [w, y + 0.03, z + 0.04]], 0.016, 8), dark);
  for (const s of [-1, 1]) kit.add(box(0.04, 0.05, 0.06, 0.008).move(s * w * 0.9, y + 0.012, z + 0.04), dark);
  for (const k of [-0.75, -0.25, 0.25, 0.75]) lamp(kit, k * w, y + 0.13, z, 0.085);
}

/** One long bar with a row of small lenses. */
export function bar(kit: Kit, { roof: { y, front, half } }: Mounts) {
  const w = half * 0.8, z = front + 0.05, h = y + 0.075;
  kit.add(box(2 * w, 0.085, 0.075, 0.018).move(0, h, z), dark);
  for (let i = 0; i < 3; i++) kit.add(box(2 * w - 0.06, 0.007, 0.012, 0.002).move(0, h - 0.022 + i * 0.022, z + 0.042), dark);
  kit.add(onFront(panel(rect(-w + 0.025, h - 0.03, w - 0.025, h + 0.03, 0.012), { depth: 0.008, bevel: 0.004 }), z - 0.034), { color: 0xb9c3d2, gloss: 0.5, head: true });
  const n = Math.round((2 * w - 0.06) / 0.062), step = (2 * w - 0.06) / n;
  for (let i = 0; i < n; i++) kit.add(onFront(lathe([[0.024, 0], [0.018, 0.006], [0, 0.008]], 10).move(-w + 0.03 + (i + 0.5) * step, h, 0), z - 0.041), clear);
  for (const s of [-1, 1]) kit.add(box(0.035, 0.07, 0.06, 0.008).move(s * w * 0.88, y + 0.02, z), dark);
}
