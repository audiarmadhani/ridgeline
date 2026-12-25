import { hex } from '../../look/palette';
import { crate, duffel, jerrycan, matRoll } from '../../truck/cargo';
import { bend, box, onSide, onTop, panel, poly, rect, rod, tube, type Kit, type P3 } from '../../truck/geo';
import type { Mounts } from '../types';

const black = { color: 0x24212a, crease: 60 };
/** The rack's platform on this roof. */
const deck = ({ roof: { y, front, rear, half } }: Mounts) => ({ x: Math.max(0.5, half - 0.09), z0: front + 0.24, z1: rear - 0.06, y: y + 0.12 });

/** Flat platform of slats on low feet, with a rail along the front and sides. */
export function rack(kit: Kit, m: Mounts) {
  const { x, z0, z1, y } = deck(m), len = z1 - z0, feet = Math.max(2, Math.round(len / 0.6));
  for (let i = 0; i < feet; i++) {
    const z = z0 + 0.1 + ((len - 0.2) * i) / (feet - 1);
    kit.both(tube(bend([[m.roof.half - 0.02, m.roof.y - 0.05, z], [m.roof.half, m.roof.y + 0.02, z], [x, y - 0.035, z]], 0.03, 2), [0.028, 0.01]), black);
    kit.add(onSide(rod(0.017, 2 * x, 8)).move(-x, y - 0.035, z), black);
  }
  const slats = Math.max(4, Math.round((2 * x) / 0.19));
  for (let i = 0; i < slats; i++) kit.add(box(0.1, 0.016, len, 0.004).move(-x + 0.07 + ((2 * x - 0.14) * i) / (slats - 1), y - 0.008, (z0 + z1) / 2), black);
  const loop = (h: number): P3[] => poly([[-x, z0, 0.09], [x, z0, 0.09], [x, z1, 0.09], [-x, z1, 0.09]], 4).map(([a, b]) => [a, h, b]);
  kit.add(tube(loop(y - 0.02), 0.019, 8, [0, 1, 0], true), black);
  // the rail stops short of the back, so things can be loaded from there
  kit.add(tube(bend([[-x, y - 0.02, z1 - 0.12], [-x, y + 0.1, z1 - 0.2], [-x, y + 0.1, z0], [x, y + 0.1, z0], [x, y + 0.1, z1 - 0.2], [x, y - 0.02, z1 - 0.12]], 0.09, 4), 0.016, 8), black);
  const posts = Math.max(2, Math.round(len / 0.5));
  for (let i = 0; i < posts; i++) kit.both(tube([[x, y - 0.02, z0 + 0.12 + ((len - 0.45) * i) / (posts - 1)], [x, y + 0.1, z0 + 0.12 + ((len - 0.45) * i) / (posts - 1)]], 0.011, 6), black);
  for (const k of [-0.4, 0, 0.4]) kit.add(tube([[k * x, y - 0.02, z0], [k * x, y + 0.1, z0]], 0.011, 6), black);
}

/** As much luggage as the rack has room for, front to back in two columns. */
export function load(kit: Kit, m: Mounts) {
  const { x, z0, z1, y } = deck(m), end = z1 - 0.05;
  const at = (px: number, h: number, pz: number, turn = 0) => (s: Parameters<Parameters<typeof crate>[1]>[0]) => s.rotY(turn).move(px, y + h, pz);
  let z = z0 + 0.08;
  crate(kit, at(x - 0.27, 0, z + 0.27, 0.04)); matRoll(kit, at(x - 0.29, 0.316, z + 0.18, 0.1), hex.leafOrange); z += 0.64;
  if (z + 0.4 < end) { jerrycan(kit, at(x - 0.26, 0, z + 0.06, Math.PI / 2 + 0.03), 0x6b7a3c); jerrycan(kit, at(x - 0.25, 0, z + 0.25, Math.PI / 2 - 0.02), 0xa84a34); z += 0.44; }
  if (z + 0.6 < end) duffel(kit, at(x - 0.24, 0, z + 0.32, 0.08), 0.6, 0.15, 0x4d7a72);
  z = z0 + 0.1;
  duffel(kit, at(-x + 0.25, 0, z + 0.32, -0.06), 0.62, 0.16, hex.paintRed); z += 0.72;
  // a tarp roll and a box down the left
  if (z + 0.75 < end) {
    kit.add(box(0.42, 0.2, 0.66, 0.03).move(-x + 0.27, y + 0.105, z + 0.36), { color: 0x4a5a63 });
    kit.add(box(0.44, 0.05, 0.68, 0.02).move(-x + 0.27, y + 0.215, z + 0.36), { color: 0x3a464e });
    for (const k of [-0.2, 0.2]) kit.add(box(0.46, 0.25, 0.03, 0.006).move(-x + 0.27, y + 0.118, z + 0.36 + k), { color: 0xd98a3a });
  } else if (z + 0.25 < end) matRoll(kit, at(-x + 0.32, 0, z + 0.1, 0), 0xc9a672);
}

/** A folded roof tent under its travel cover, with the ladder strapped on top. */
export function tent(kit: Kit, m: Mounts) {
  const { roof: { y, front, rear, half } } = m, w = Math.min(0.66, half - 0.04), z0 = front + Math.max(0.13, (rear - front - 1.4) * 0.55), len = Math.min(1.4, rear - 0.03 - z0), z1 = z0 + len; // the front is left free for lamps
  for (const k of [0.2, 0.8]) { const z = z0 + len * k; kit.add(box(2 * half - 0.02, 0.028, 0.06, 0.008).move(0, y + 0.075, z), black); kit.both(box(0.05, 0.09, 0.08, 0.012).move(half - 0.05, y + 0.035, z), black); }
  const outline = (o: number) => rect(-w - o, z0 - o, w + o, z1 + o, 0.07);
  kit.add(onTop(panel(outline(0.01), { depth: 0.05, bevel: 0.012, back: true }), y + 0.09), { color: 0x2f2d36 });
  // the cover sags a little between the straps
  const cover = onTop(panel(outline(0), { depth: 0.22, bevel: 0.055, segments: 4 }), y + 0.135);
  kit.add(cover, { color: 0xb9a077 });
  kit.add(onTop(panel(outline(0.006), { depth: 0.022, bevel: 0.006 }), y + 0.175), { color: 0x7d6a4d });
  for (const k of [0.22, 0.78]) {
    const z = z0 + len * k;
    kit.add(tube(bend([[-w - 0.012, y + 0.1, z], [-w - 0.012, y + 0.33, z], [w + 0.012, y + 0.33, z], [w + 0.012, y + 0.1, z]].map(([a, b, c]): P3 => [a, b + (b > y + 0.2 ? 0.03 : 0), c]), 0.05, 4), [0.022, 0.005]), { color: hex.paintRed });
    kit.both(box(0.03, 0.05, 0.05, 0.006).move(w + 0.016, y + 0.2, z), { color: 0x2f2d36 });
  }
  const L = Math.min(1.1, len - 0.12), zc = (z0 + z1) / 2;
  for (const x of [-0.13, 0.13]) kit.add(box(0.03, 0.045, L, 0.008).move(x + 0.2, y + 0.392, zc), { color: 0xc3c7cc, gloss: 0.5 });
  for (let i = 0; i < 5; i++) kit.add(box(0.26, 0.025, 0.035, 0.006).move(0.2, y + 0.392, zc - L / 2 + 0.1 + ((L - 0.2) * i) / 4), { color: 0xc3c7cc, gloss: 0.5 });
}
