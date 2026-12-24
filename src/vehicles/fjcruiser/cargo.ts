import { hex } from '../../look/palette';
import { bend, box, circle, Kit, lathe, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { col, slice, steps, TAIL } from './shape';
import spec from './spec';

export const SPARE: P3 = [-0.225, 1.15, TAIL + 0.215];
/** Lower middle of the can holder on the tailgate. */
export const CAN: P3 = [0.425, 0.885, TAIL + 0.004];
const black = { color: 0x26232b, crease: 60 }, strap = { color: 0x3a2f35 };
const DECK = 1.905, X = 0.6, Z0 = -0.2, Z1 = 1.72;

/** Low black tube rack, a longboard, sand boards and a hard case. */
export function buildRoof(kit: Kit) {
  // Two side rails that dive to the roof at both ends, crossbars, and a bar bowed round the front.
  kit.both(tube(bend([[X, 1.815, Z0 - 0.14], [X, DECK + 0.075, Z0 + 0.06], [X, DECK + 0.075, Z1 - 0.1], [X, 1.815, Z1 + 0.06]], 0.1, 4), 0.019, 7), black);
  kit.both(tube([[X, DECK, Z0 + 0.0], [X, DECK, Z1 - 0.03]], 0.013, 6), black);
  kit.add(tube(bend([[-X, DECK, Z0 + 0.12], [-X + 0.06, DECK - 0.004, Z0 - 0.05], [X - 0.06, DECK - 0.004, Z0 - 0.05], [X, DECK, Z0 + 0.12]], 0.12, 6), 0.017, 7), black);
  const bars = steps(Z0 + 0.08, Z1 - 0.1, 7);
  for (const z of bars) kit.add(box(2 * X, 0.016, 0.055, 0.005).move(0, DECK - 0.002, z), black);
  for (const z of [Z0 + 0.08, 0.5, 1.0, Z1 - 0.1]) {
    kit.both(tube([[X, DECK - 0.01, z], [X, DECK + 0.075, z]], 0.011, 6), black);
    kit.both(box(0.06, 0.085, 0.07, 0.012).move(X + 0.005, DECK - 0.05, z), black);
  }
  longboard(kit);
  boards(kit);
  hardCase(kit);
}

/** Lying deck down with its fins up, tail over the spare. */
function longboard(kit: Kit) {
  const L = 2.3, W = 0.27, zc = 0.86, x = -0.29, y = DECK + 0.01;
  const half = (t: number) => W * Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.6), t < 0 ? 0.55 : 0.5) * (t > 0 ? 1 - 0.1 * t : 1);
  const ts = steps(-1, 1, 18), edge: P2[] = [...ts.map((t): P2 => [half(t), (t * L) / 2]), ...ts.slice(1, -1).reverse().map((t): P2 => [-half(t), (t * L) / 2])];
  const lay = (s: Soup) => slice(s, 2, steps(-1, 1, 6)).map((a, b, c) => [a + x, y + b + 0.052 * Math.max(0, -c / 1.15 - 0.25) ** 2 * (1 / 0.56) + 0.02 * Math.max(0, c / 1.15 - 0.5) ** 2, c + zc]);
  kit.add(lay(onTop(panel(edge, { depth: 0.03, bevel: 0.026, segments: 2 }), 0.03)), { color: 0xf0e4c8, gloss: 0.5 });
  kit.add(lay(onTop(panel(edge, { depth: 0.03, bevel: 0.026, segments: 2 })).scale(1, -1, 1).move(0, 0.03, 0)), { color: 0xf0e4c8, gloss: 0.5 });
  // Bands across the nose and a stringer.
  const band = (z0: number, z1: number, color: number) => {
    const n = 5, zs = steps(z0, z1, n), at = (z: number) => half((2 * z) / L) - 0.03;
    kit.add(lay(onTop(panel([...zs.map((z): P2 => [at(z), z]), ...zs.slice().reverse().map((z): P2 => [-at(z), z])], { depth: 0.002 }), 0.0605)), { color, gloss: 0.5 });
  };
  band(-0.98, -0.72, 0x2f7f86); band(-0.69, -0.6, hex.leafOrange); band(-0.57, -0.52, hex.paintRed);
  kit.add(lay(onTop(panel(rect(-0.006, -0.5, 0.006, 1.05), { depth: 0.002 }), 0.0595)), { color: 0x8a5a3a });
  // Fin near the tail.
  const fin = onSide(panel(poly([[0.72, 0], [0.9, 0], [0.985, 0.17, 0.02], [0.93, 0.175, 0.03]], 3), { depth: 0.008, bevel: 0.003 }));
  kit.add(lay(new Soup().add(fin, fin.mirrored()).move(0, 0.055, 0)), { color: 0x2f7f86, gloss: 0.5 });
  for (const z of [0.4, 1.3]) kit.add(tube(bend([[x - 0.3, DECK, z], [x - 0.285, y + 0.066, z], [x + 0.285, y + 0.066, z], [x + 0.3, DECK, z]], 0.03, 3), [0.02, 0.0035], 4, [1, 0, 0]), { color: hex.paintRed });
}

/** Two sand boards, stacked. */
function boards(kit: Kit) {
  const L = 1.06, W = 0.3, make = (studs: boolean) => {
    const holes: P2[][] = [];
    if (studs) for (const z of [-0.43, 0.43]) holes.push(rect(-0.07, z - 0.022, 0.07, z + 0.022, 0.018, 2));
    const s = onTop(panel(poly([[-W / 2, -L / 2, 0.07], [W / 2, -L / 2, 0.07], [W / 2, L / 2, 0.07], [-W / 2, L / 2, 0.07]], 3), { holes, depth: 0.022, bevel: 0.006, back: !studs }));
    if (studs) for (let i = 0; i < 7; i++) for (const k of [-0.07, 0.07]) s.add(box(0.06, 0.018, 0.06, 0.008).rotY(0.78).move(k + (i % 2 ? 0.02 : -0.02), 0.027, -0.33 + i * 0.11));
    return s;
  };
  kit.add(make(false).move(0.32, DECK + 0.008, 0.45), { color: 0xc9622c });
  kit.add(make(true).rotY(0.03).move(0.32, DECK + 0.034, 0.46), { color: hex.leafOrange });
  for (const z of [0.14, 0.78]) kit.add(tube([[0.15, DECK, z], [0.156, DECK + 0.09, z], [0.484, DECK + 0.09, z], [0.49, DECK, z]], [0.017, 0.003], 4, [1, 0, 0]), strap);
}

function hardCase(kit: Kit) {
  const at = (s: Soup) => s.rotY(-0.03).move(0.3, DECK + 0.008, 1.33), shell = { color: 0x6d7360 };
  kit.add(at(box(0.46, 0.13, 0.46, 0.025).move(0, 0.065, 0)), shell);
  kit.add(at(box(0.48, 0.075, 0.48, 0.028).move(0, 0.165, 0)), shell);
  for (const k of [-0.14, 0, 0.14]) kit.add(at(box(0.05, 0.012, 0.38, 0.005).move(k, 0.205, 0)), { color: 0x7d8370 });
  for (const e of [-1, 1]) {
    for (const k of [-0.14, 0.14]) { kit.add(at(box(0.045, 0.07, 0.016, 0.005).move(k, 0.13, e * 0.243)), black); kit.add(at(box(0.016, 0.07, 0.045, 0.005).move(e * 0.243, 0.13, k)), black); }
    kit.add(at(box(0.12, 0.02, 0.03, 0.007).move(0, 0.1, e * 0.243)), black);
  }
}

/** Two flat fuel packs on the tailgate. */
export function buildGear(kit: Kit, fitted: Setup) {
  if (fitted.can) return;
  const [x, y, z] = CAN;
  const plan = (o: number): P2[] => rect(x - 0.155 - o, y + 0.03 - o, x + 0.155 + o, y + 0.4 + o, 0.035);
  kit.add(onRear(panel(rect(x - 0.1, y + 0.05, x + 0.1, y + 0.38, 0.015, 2), { depth: 0.035, bevel: 0.006 }), z - 0.02), black);
  for (const [d, color] of [[0.01, 0x4d7a72], [0.075, 0xa83a2a]] as const) {
    kit.add(onRear(panel(plan(0), { depth: 0.062, bevel: 0.016, segments: 3, back: true }), z + d), { color });
    if (d > 0.05) kit.add(onRear(panel(plan(-0.045), { depth: 0.006, bevel: 0.004 }), z + d + 0.06), { color: 0x93301f });
    kit.add(rod(0.026, 0.035, 12).rotX(-Math.PI / 2).move(x + 0.09, y + 0.392, z + d + 0.031), black);
  }
  // Clamp knob in the middle.
  kit.add(onRear(lathe([[0.05, 0], [0.05, 0.018], [0.04, 0.026], [0.018, 0.028], [0.016, 0.04], [0, 0.042]], 16).move(x, y + 0.215, 0), z + 0.14), { ...black, crease: 45 });
  kit.add(onRear(box(0.12, 0.022, 0.016, 0.005).move(x, y + 0.215, 0.044), z + 0.14), { color: 0xd9c9a4 });
}

/** Bracket that carries the spare on the tailgate. */
export function buildCarrier(kit: Kit) {
  const [x, y, z] = SPARE, back = z - 0.12 * (spec.width / 0.27);
  kit.add(onRear(panel(circle(0.14, 24, x, y), { depth: back - TAIL + 0.03, bevel: 0.008 }), TAIL - 0.01), black);
  for (const s of [-1, 1]) kit.add(box(0.05, 0.3, 0.05, 0.01).move(x + s * 0.12, y, TAIL + 0.02), black);
  kit.add(onRear(rod(0.04, 0.13, 12).move(x, y, 0), back), { color: col.steel });
}
