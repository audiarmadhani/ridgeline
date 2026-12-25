import { bend, circle, type Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, type Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { buildWheel } from './running';
import { at, block, col, face, NOSE, QC, shape, steps, strip, TAIL } from './shape';

const black = { ...col.plastic, crease: 40 };
/** Edge of nose or tail seen from above, moved out by `out`. */
const rim = (z: number, y: number, half: number, out: number): P2[] => steps(-half, half, 14).map((x) => [x, shape(x, y, z)[2] + out]);

/** Splitter with a steel skid plate, blades beside the mouth, a fairlead, and two lamp pods standing on the nose. */
export function bumperFront(kit: Kit) {
  const lip = (y: number, h: number, half: number, out: number, end: number, b: number) =>
    onTop(panel([...rim(NOSE, 0.34, half, -out), [half + 0.055, end], [-half - 0.055, end]], { depth: h, bevel: b, segments: 2, back: true }), y);
  kit.add(lip(0.278, 0.05, 0.79, 0.055, -1.86, 0.014), black);
  kit.add(face(panel([[-0.7, 0.33], [0.7, 0.33], [0.72, 0.385], [0.6, 0.372], [0.43, 0.372], [-0.43, 0.372], [-0.6, 0.372], [-0.72, 0.385]], { depth: 0.022, bevel: 0.006 }), -0.002), black);
  // Blades that make a Y of the mouth and the side intake.
  for (const s of [-1, 1]) {
    const y = (p: P2[]): P2[] => p.map(([a, b]) => [a * s, b]);
    kit.add(face(panel(y([[0.36, 0.565], [0.4, 0.565], [0.505, 0.465], [0.45, 0.37], [0.41, 0.37], [0.455, 0.462]]), { depth: 0.026, bevel: 0.007 }), -0.002), black);
    kit.add(face(panel(strip([0.2 * s, 0.548], [0.3 * s, 0.38], 0.016), { depth: 0.03, bevel: 0.004 }), -0.03), black);
  }
  // Skid plate sweeping back under the nose.
  kit.add(onSide(panel([[-2.12, 0.292], [-2.11, 0.28], [-1.92, 0.262], [-1.8, 0.262], [-1.8, 0.276], [-1.92, 0.276]], { depth: 0.84, back: true }), -0.42), { ...col.bare, crease: 30 });
  for (const x of [-0.28, -0.14, 0, 0.14, 0.28]) kit.add(onSide(panel([[-2.09, 0.288], [-2.08, 0.274], [-1.94, 0.256], [-1.94, 0.268]], { depth: 0.02, back: true }), x - 0.01), col.steel);
  // Fairlead and hook in the mouth.
  const z = NOSE - 0.012;
  kit.both(block(0.022, 0.05, 0.15, 0.1, 0.466, z + 0.08, 0.004), col.steel);
  kit.add(onFront(panel(rect(-0.13, 0.42, 0.13, 0.51, 0.018), { holes: [rect(-0.085, 0.45, 0.085, 0.482, 0.014)], depth: 0.024, bevel: 0.006, back: true }), z), { color: col.chrome.color, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.1, 0.44, 0.1, 0.492), { depth: 0.03 }), z + 0.028), col.void);
  kit.add(tube(bend([[0, 0.466, z], [0, 0.462, z - 0.045], [0, 0.425, z - 0.05], [0.024, 0.4, z - 0.05], [0.018, 0.37, z - 0.05], [-0.014, 0.362, z - 0.05], [-0.036, 0.385, z - 0.05]], 0.018, 2), 0.011, 6, [1, 0, 0]), { ...col.orange, crease: 65 });
  for (const s of [-1, 1]) pod(kit, s * 0.215);
}

/** Hexagonal housing round a round lamp. */
function pod(kit: Kit, x: number) {
  const o = Math.sign(x), y = 0.682, z = -2.12, shell: P2[] = [[-0.125, 0.004], [-0.08, -0.068], [0.085, -0.068], [0.122, -0.012], [0.082, 0.066], [-0.078, 0.066]].map(([a, b]) => [x + a * o, y + b]);
  const mid: P2 = [x + 0.002 * o, y];
  kit.add(onFront(panel(shell, { depth: 0.135, bevel: 0.016, segments: 2, back: true }), z), black);
  const face0 = z - 0.135, turn = (p: P2[], n = 24) => onFront(lathe(p, n).move(mid[0], mid[1], 0), face0);
  kit.add(turn([[0.06, -0.004], [0.06, 0.012], [0.054, 0.017], [0.049, 0.012], [0.047, 0]]), { ...col.chrome, crease: 60 });
  kit.add(turn([[0.049, 0.004], [0.042, 0.012], [0.024, 0.018], [0, 0.02]]), { color: 0xf7edcf, gloss: 0.5, head: true, crease: 60 });
  for (const s of [-1, 1]) for (const k of [0, 1]) kit.add(onFront(panel(strip([mid[0] + s * (0.072 + k * 0.014), y - 0.022 + k * 0.008], [mid[0] + s * (0.072 + k * 0.014), y + 0.022 - k * 0.008], 0.006), { depth: 0.003 }), face0), col.steel);
}

/** Black diffuser in a wide flat hexagon, five fins and a skid plate. */
export function bumperRear(kit: Kit) {
  const y0 = 0.335, y1 = 0.462;
  const plan = (half: number, out: number, end: number): P2[] => [...rim(TAIL, 0.4, half, out), [half + 0.05, end], [-half - 0.05, end]];
  kit.add(onTop(panel(plan(0.82, 0.03, 1.87), { depth: y1 - y0, bevel: 0.02, segments: 2, back: true }), y0), black);
  // raised hexagon standing proud of it
  const zc = 2.105;
  kit.add(onRear(panel([[-0.6, 0.468], [0.6, 0.468], [0.68, 0.39], [0.56, 0.3], [-0.56, 0.3], [-0.68, 0.39]], { holes: [[[-0.53, 0.448], [0.53, 0.448], [0.6, 0.39], [0.51, 0.318], [-0.51, 0.318], [-0.6, 0.39]]], depth: 0.09, bevel: 0.012, segments: 2, back: true }).map((x, y, d) => [x, y, d - 0.09 * (x / 0.68) ** 2]), zc - 0.005), black);
  for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) kit.add(onSide(panel([[1.82, 0.275], [2.12, 0.3], [2.17 - 0.09 * (x / 0.68) ** 2, 0.36], [2.17 - 0.09 * (x / 0.68) ** 2, 0.455], [1.95, 0.42], [1.82, 0.31]], { depth: 0.018, bevel: 0.004, back: true }), x - 0.009), col.black);
  kit.add(onSide(panel([[1.8, 0.27], [1.92, 0.27], [2.13, 0.318], [2.13, 0.332], [1.92, 0.284], [1.8, 0.284]], { depth: 0.7, back: true }), -0.35), { ...col.bare, crease: 30 });
  // tow eye
  kit.add(onSide(panel(circle(0.036, 14, 2.2, 0.39), { holes: [circle(0.019, 10, 2.2, 0.39)], depth: 0.018, bevel: 0.004, back: true }), 0.29), col.orange);
  kit.add(block(0.018, 0.026, 0.09, 0.299, 0.39, 2.13, 0.003), col.orange);
}

/** Deck height of the car's own rack, and its size. */
const DECK = 1.342, X = 0.53, Z0 = -0.02, Z1 = 0.95;

/** Rack and load start this much further back behind lamps on the roof. */
const behind = (fitted: Setup) => (['roof', 'bar', 'all'].includes(fitted.lamps) ? 0.045 : 0);

/** Slim rack clamped to the roof rails, with a spare wheel lying on it. */
export function roof(kit: Kit, pinstripe: number, fitted: Setup) {
  const d = behind(fitted), z0 = Z0 + d;
  const loop: P3[] = poly([[-X, z0, 0.12], [X, z0, 0.12], [X, Z1, 0.12], [-X, Z1, 0.12]], 5).map(([a, b]) => [a, DECK, b]);
  kit.add(tube(loop, 0.017, 8, [0, 1, 0], true), { ...col.plastic, crease: 60 });
  for (const z of [0.17, 0.76]) {
    kit.add(block(2 * X, 0.02, 0.055, 0, DECK - 0.016, z, 0.006), col.plastic);
    kit.both(onFront(panel([[0.515, 1.225], [0.582, 1.225], [0.578, 1.29], [0.555, DECK + 0.004], [0.5, DECK + 0.004]], { depth: 0.06, bevel: 0.007, back: true }), z + 0.03), col.black);
  }
  for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) kit.add(block(0.045, 0.014, Z1 - z0, x, DECK - 0.002, (z0 + Z1) / 2, 0.004), col.plastic);
  const cz = 0.555 + d, cy = DECK + 0.137;
  const flat = { add(s: Soup, style: Parameters<Kit['add']>[1]) { kit.add(s.rotZ(Math.PI / 2).rotY(0.3).move(0, cy, cz), style); return this; } } as unknown as Kit;
  buildWheel(flat, pinstripe);
  // Two straps over the tyre, meeting at a buckle on the hub.
  for (const a of [Math.PI / 4, -Math.PI / 4]) {
    const c = Math.cos(a), s = Math.sin(a), p = (r: number, y: number): P3 => [r * c, y, cz + r * s];
    for (const e of [-1, 1]) kit.add(tube(bend([p(e * 0.02, cy + 0.108), p(e * 0.23, cy + 0.129), p(e * 0.366, cy + 0.118), p(e * 0.374, DECK + 0.004)], 0.03, 3), [0.017, 0.004], 4, [s, 0, -c]), col.orange);
  }
  kit.add(rod(0.04, 0.02, 12).rotX(-Math.PI / 2).move(0, cy + 0.098, cz), col.steel);
}

/** A soft roof bag, and a tow strap coiled on the engine cover. */
export function gear(kit: Kit, fitted: Setup) {
  const own = fitted.roof === 'stock';
  if (own || fitted.roof === 'none') {
    const r = 0.092, y = (own ? DECK + 0.004 : 1.252) + r * 0.92, z = own ? 0.095 + behind(fitted) : 0.3, half = 0.37;
    const lay = (s: Soup) => onSide(s).map((a, b, c) => [a, Math.max(b, -r * 0.9) * 0.97, c * 1.05]).move(-0.02, y, z);
    kit.add(lay(lathe([[0, -half], [r * 0.72, -half], [r * 0.96, -half + 0.03], [r * 1.02, -0.18], [r, 0], [r * 1.02, 0.18], [r * 0.96, half - 0.03], [r * 0.72, half], [0, half]], 20)), { color: 0xb9a077, crease: 60 });
    for (const x of [-0.2, 0.2]) kit.add(lay(lathe([[r, -0.016], [r * 1.07, -0.014], [r * 1.07, 0.014], [r, 0.016]], 20).move(0, 0, x)), { color: 0x4a3a34 });
    kit.add(lay(tube([[r * 0.9, r * 0.5, -half + 0.05], [r * 0.9, r * 0.5, half - 0.05]].map(([a, b, c]): P3 => [a * Math.cos(0.9) - b * 0.2, a * 1.02, c]), 0.006, 5)), { color: 0x4a3a34 });
    if (!own) for (const x of [-0.2, 0.2]) kit.add(tube([[x - 0.02, 1.25, z - 0.3], [x - 0.02, y + 0.01, z - r], [x - 0.02, y + 0.01, z + r], [x - 0.02, 1.25, z + 0.3]], [0.014, 0.003], 4, [1, 0, 0]), { color: 0x4a3a34 });
  }
  // The coil follows the slope of the deck.
  const on = (e: number, z: number, d: number): P3 => at(z, QC - e, d), cz = 1.79;
  const strap = { ...col.orange, crease: 60 };
  [0.125, 0.112, 0.128].forEach((r, i) => kit.add(tube(circle(r, 18).map(([a, b]) => on(a - 0.2, cz + b, 0.024 + i * 0.021)), [0.011, 0.0095], 4, [0, 1, 0], true), i === 1 ? { color: 0xc7651f, crease: 60 } : strap));
  kit.add(tube(bend([on(-0.08, cz, 0.05), on(0, cz + 0.03, 0.03), on(0.08, cz + 0.02, 0.022), on(0.17, cz + 0.05, 0.022)], 0.04, 3), [0.02, 0.005], 4, [0, 0, 1]), strap);
  kit.add(tube(circle(0.026, 10).map(([a, b]) => on(0.205 + a, cz + 0.055 + b, 0.022)), 0.007, 6, [0, 1, 0], true), { ...col.chrome, crease: 60 });
  for (const s of [-1, 1]) kit.add(tube([on(-0.2 + s * 0.09, cz, 0.0), on(-0.2 + s * 0.09, cz, 0.082), on(-0.2 + s * 0.155, cz, 0.08), on(-0.2 + s * 0.155, cz, 0)], [0.016, 0.003], 4, [0, 0, 1]), { color: 0x2f2d35 });
}
