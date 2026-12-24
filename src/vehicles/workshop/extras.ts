import { hex } from '../../look/palette';
import { jerrycan } from '../../truck/cargo';
import { colors } from '../../truck/dims';
import { bend, box, lathe, onFront, onRear, panel, poly, rect, rod, tube, type Kit, type P3 } from '../../truck/geo';
import type { Mounts } from '../types';

const trim = { color: hex.trim, crease: 60 }, dark = { color: colors.dark };

/** Intake pipe up the right windscreen pillar with a ram head. */
export function snorkel(kit: Kit, { snorkel: path }: Mounts) {
  kit.add(tube(bend(path, 0.07, 4), 0.033, 10), trim);
  const [fx, fy, fz] = path[0], [x, y, z] = path[path.length - 1];
  kit.add(box(0.05, 0.11, 0.2, 0.012).move(fx + 0.035, fy, fz), trim);
  // two brackets reach back to the pillar
  for (const i of [path.length - 2, path.length - 3]) if (i > 1) { const [bx, by, bz] = path[i]; kit.add(box(0.06, 0.03, 0.09, 0.006).move(bx - 0.025, by, bz), dark); }
  kit.add(onFront(panel(rect(x - 0.05, y - 0.015, x + 0.05, y + 0.12, 0.02), { depth: 0.12, bevel: 0.014, segments: 2, back: true }), z + 0.05), trim);
  kit.add(onFront(panel(rect(x - 0.034, y, x + 0.034, y + 0.105, 0.01), { depth: 0.004 }), z - 0.069), dark);
}

/** Rolled awning in its bag, hung along the left gutter. */
export function awning(kit: Kit, { gutter: { x, y, front, rear } }: Mounts) {
  const len = Math.min(2.1, rear - front), z0 = rear - len, cx = -(x + 0.1), cy = y + 0.05;
  kit.add(lathe([[0, 0], [0.05, 0], [0.072, 0.02], [0.075, 0.06], [0.075, len - 0.06], [0.072, len - 0.02], [0.05, len], [0, len]], 16).map((a, b, c) => [a * 1.05, b * 0.92, c]).move(cx, cy, z0), { color: 0xc06b34, crease: 60 });
  kit.add(box(0.016, 0.022, len - 0.06, 0.004).move(cx - 0.078, cy - 0.01, z0 + len / 2), { color: 0x7a4322 });
  for (const k of [0.15, 0.5, 0.85]) kit.add(lathe([[0.075, -0.014], [0.082, -0.012], [0.082, 0.012], [0.075, 0.014]], 16).map((a, b, c) => [a * 1.05, b * 0.92, c]).move(cx, cy, z0 + len * k), { color: 0x3a2f35 });
  for (const k of [0.1, 0.9]) { const z = z0 + len * k; kit.add(tube(bend([[-x + 0.06, y + 0.0, z], [-x - 0.02, y - 0.035, z], [cx, cy - 0.085, z], [cx - 0.09, cy - 0.03, z]], 0.03, 3), [0.022, 0.007]), dark); }
}

/** One can in a frame at the back. */
export function canHolder(kit: Kit, { tail: [x, y, z] }: Mounts) {
  kit.add(box(0.4, 0.024, 0.2, 0.006).move(x, y + 0.012, z + 0.1), dark);
  kit.add(onRear(panel(rect(x - 0.2, y, x + 0.2, y + 0.34, 0.02), { holes: [rect(x - 0.16, y + 0.05, x + 0.16, y + 0.29, 0.02)], depth: 0.016, bevel: 0.005, back: true }), z), dark);
  for (const s of [-1, 1]) kit.add(tube(bend([[x + s * 0.195, y + 0.16, z], [x + s * 0.195, y + 0.16, z + 0.195], [x, y + 0.16, z + 0.195]], 0.03, 3), 0.01, 7), dark);
  jerrycan(kit, (s) => s.rotY(Math.PI / 2).move(x, y + 0.026, z + 0.1), 0xa84a34);
  kit.add(box(0.05, 0.3, 0.17, 0.008).move(x, y + 0.18, z + 0.105).map((a, b, c) => [a, b, c]), { color: 0x3a2f35 });
}

/** Whip antenna with a small safety flag. */
export function flagWhip(kit: Kit, { antenna: [x, y, z] }: Mounts) {
  kit.add(rod(0.016, 0.05, 8).rotX(-Math.PI / 2).move(x, y, z), dark);
  const tip: P3 = [x - 0.03, y + 1.75, z + 0.24];
  kit.add(tube([[x, y + 0.04, z], [x - 0.008, y + 0.7, z + 0.04], [x - 0.02, y + 1.3, z + 0.13], tip], 0.0065, 5), dark);
  const cloth = panel(poly([[0, -0.2], [0.3, -0.1], [0, 0]]), { depth: 0.006, back: true });
  // the pennant streams back from the tip
  kit.add(cloth.map((a, b, c) => [tip[0] + c + Math.sin(a * 12) * 0.014, tip[1] - 0.01 + b, tip[2] + a - (b * 0.24)], true), { color: hex.leafOrange });
}
