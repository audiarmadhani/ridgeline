import { hex } from '../../look/palette';
import { bend, box, Kit, lathe, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { cabinHalf, colors, EAVE, lower, ROOF, TAIL, upper } from './dims';

/** Lower middle of the can holder on the tail door. */
export const CANS: P3 = [-0.465, 0.815, TAIL];
const DECK = ROOF + 0.078; // top of the platform
const X = 0.7, Z0 = -0.28, Z1 = 2.12;
const black = { color: 0x27242c }, strap = { color: 0x3a2f35 }, steel = { color: colors.steel }, wood = { color: 0xb98d55 };

export function buildRoof(kit: Kit) {
  platform(kit);
  cases(kit);
  boards(kit);
  bedroll(kit);
  spade(kit);
}
export function buildGear(kit: Kit, fitted: Setup) {
  sideBox(kit);
  ladder(kit);
  if (!fitted.can) satchel(kit);
}

/** Low rack of planks with a slanted wind plate in front. */
function platform(kit: Kit) {
  const plan = (o: number): P2[] => rect(-X - o, Z0 - o, X + o, Z1 + o, 0.06, 3);
  kit.add(onTop(panel(plan(0), { holes: [plan(-0.04)], depth: 0.05, bevel: 0.01, back: true }), DECK - 0.046), black);
  const n = 9, pitch = (2 * X - 0.08) / n; // planks run lengthwise
  for (let i = 0; i < n; i++) kit.add(box(pitch * 0.72, 0.018, Z1 - Z0 - 0.07, 0.005).move(-X + 0.04 + (i + 0.5) * pitch, DECK - 0.012, (Z0 + Z1) / 2), black);
  // Feet stand on the shoulder of the roof.
  const hw = cabinHalf(EAVE);
  for (const z of [-0.12, 0.6, 1.3, 2.05]) {
    kit.both(tube(bend([[hw - 0.004, ROOF - 0.05, z], [hw - 0.016, ROOF - 0.006, z], [X - 0.02, DECK - 0.026, z]], 0.02, 2), [0.034, 0.009]), black);
    kit.both(box(0.05, 0.02, 0.1, 0.006).rotZ(-0.85).move(hw - 0.02, ROOF - 0.034, z), black);
  }
  // Wind plate.
  const y0 = ROOF + 0.022, y1 = DECK + 0.035;
  kit.add(box(1.24, 0.012, 0.15, 0.004).rotX(-0.72).move(0, (y0 + y1) / 2, Z0 - 0.06), black);
  for (const x of [-0.45, 0.45]) kit.add(box(0.03, 0.03, 0.12, 0.005).move(x, DECK - 0.03, Z0 - 0.04), black);
}

/** Moulded case with ribs, corner blocks and latches facing the side it is loaded from. */
function hardCase(kit: Kit, at: (s: Soup) => Soup, w: number, h: number, d: number, color: number) {
  const style = { color };
  kit.add(at(box(w - 0.02, h * 0.6, d - 0.02, 0.02).move(0, h * 0.3, 0)), style);
  kit.add(at(box(w, 0.028, d, 0.01).move(0, h * 0.62, 0)), style);
  kit.add(at(box(w - 0.02, h * 0.34, d - 0.02, 0.03).move(0, h * 0.82, 0)), style);
  const ribs = new Soup(), fit = new Soup();
  for (const k of [-0.32, 0, 0.32]) {
    ribs.add(box(0.07, 0.012, d - 0.12, 0.005).move(k * w, h * 0.99 + 0.004, 0));
  }
  for (const e of [-1, 1]) {
    for (const k of [-0.17, 0.17]) fit.add(box(0.055, 0.07, 0.02, 0.006).move(k * w, h * 0.62, e * (d / 2 + 0.004)));
    fit.add(tube(bend([[-0.06, h * 0.36, e * (d / 2)], [-0.055, h * 0.36, e * (d / 2 + 0.026)], [0.055, h * 0.36, e * (d / 2 + 0.026)], [0.06, h * 0.36, e * (d / 2)]], 0.015, 2), 0.009, 6));
  }
  kit.add(at(ribs), style);
  kit.add(at(fit), black);
}

function cases(kit: Kit) {
  const x = 0.32, h = 0.23;
  hardCase(kit, (s) => s.rotY(0.02).move(x, DECK, 0.08), 0.64, h, 0.46, 0xb39c72);
  hardCase(kit, (s) => s.rotY(-0.025).move(x, DECK, 0.6), 0.64, h, 0.46, 0x4f6a68);
  for (const z of [-0.02, 0.18, 0.6]) kit.add(tube(bend([[x - 0.34, DECK - 0.01, z], [x - 0.34, DECK + h + 0.016, z], [x + 0.34, DECK + h + 0.016, z], [x + 0.34, DECK - 0.01, z]], 0.02, 1), [0.014, 0.003], 4, [1, 0, 0]), { color: hex.leafOrange });
  // Two flat fuel packs, one on the other.
  for (const [i, color] of [0xa84a34, 0xb35038].entries()) {
    const put = (s: Soup) => s.rotY(0.04 - i * 0.07).move(0.36, DECK + 0.005 + i * 0.1, 1.12);
    kit.add(put(onTop(panel(poly([[-0.24, -0.17, 0.05], [0.24, -0.17, 0.05], [0.24, 0.08, 0.04], [0.16, 0.17, 0.05], [-0.24, 0.17, 0.05]], 3), { depth: 0.092, bevel: 0.022, segments: 2, back: true }), 0)), { color });
    kit.add(put(onTop(panel(rect(-0.13, -0.09, 0.13, 0.09, 0.03, 3), { depth: 0.008, bevel: 0.004 }), 0.09)), { color });
    kit.add(put(rod(0.026, 0.04, 10).rotY(0.6).move(0.2, 0.046, 0.115)), black);
  }
  kit.add(rod(0.035, 0.25, 10).rotX(-Math.PI / 2).move(0.36, DECK, 1.12), black);
  kit.add(box(0.13, 0.02, 0.03, 0.006).move(0.36, DECK + 0.255, 1.12), black);
}

/** Two recovery boards, a coil of rope on the end of them. */
function boards(kit: Kit) {
  const L = 1.16, W = 0.31;
  const outline = poly([[-W / 2, -L / 2, 0.07], [W / 2, -L / 2, 0.07], [W / 2, L / 2, 0.07], [-W / 2, L / 2, 0.07]], 4);
  const grips: P2[][] = [];
  for (const e of [-1, 1]) for (const k of [-0.085, 0, 0.085]) grips.push(rect(k - 0.028, e * (L / 2 - 0.055) - 0.018, k + 0.028, e * (L / 2 - 0.055) + 0.018, 0.012, 2));
  const teeth = new Soup();
  for (let i = 0; i < 13; i++) for (let j = 0; j < 4; j++) teeth.add(onTop(panel(rect(-0.017, -0.018, 0.017, 0.018), { depth: 0.017, bevel: 0.006 })).move(-0.099 + j * 0.066, 0.025, -0.42 + i * 0.07));
  const board = (holes: P2[][]) => onTop(panel(outline, { holes, depth: 0.026, bevel: 0.008, back: true }));
  kit.add(board([]).rotY(0.012).move(-0.43, DECK, 0.42), { color: 0xd9632c });
  kit.add(board(grips).add(teeth).rotY(-0.03).move(-0.42, DECK + 0.04, 0.45), { color: 0xe07434 });
  for (const z of [0.12, 0.76]) kit.add(tube([[-0.62, DECK - 0.01, z], [-0.61, DECK + 0.09, z], [-0.24, DECK + 0.09, z], [-0.23, DECK - 0.01, z]], [0.018, 0.003], 4, [1, 0, 0]), strap);
  // Rope, wound a little unevenly.
  const coil: P3[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 12) * 2 * Math.PI, r = 0.135 + 0.018 * Math.sin(i * 0.8) + 0.012 * Math.cos(i * 0.17);
    coil.push([-0.42 + r * Math.cos(a), DECK + 0.02 + (i / 48) * 0.075, 1.24 + r * 1.12 * Math.sin(a)]);
  }
  kit.add(tube(coil, 0.018, 5), { color: 0xd9c49a, crease: 80 });
  for (const s of [-1, 1]) kit.add(box(0.06, 0.12, 0.03, 0.01).move(-0.42 + s * 0.14, DECK + 0.058, 1.24), { color: hex.paintRed });
}

/** Canvas swag across the back. */
function bedroll(kit: Kit) {
  const len = 1.2, r = 0.135, e = len / 2;
  const lay = (s: Soup) => onSide(s).map((x, y, z) => [x, y * 0.92, z * 1.08]).rotY(0.02).move(0, DECK + r * 0.9, 1.74);
  kit.add(lay(lathe([
    [0, -e], [r * 0.25, -e], [r * 0.28, -e + 0.012], [r * 0.5, -e + 0.012], [r * 0.53, -e], [r * 0.74, -e], [r * 0.77, -e + 0.012], [r * 0.88, -e + 0.006], [r, -e + 0.03],
    [r, -0.36], [r * 0.95, -0.32], [r, -0.27], [r, 0.27], [r * 0.95, 0.32], [r, 0.36],
    [r, e - 0.03], [r * 0.88, e - 0.006], [r * 0.77, e - 0.012], [r * 0.74, e], [r * 0.53, e], [r * 0.5, e - 0.012], [r * 0.28, e - 0.012], [r * 0.25, e], [0, e],
  ], 15)), { color: 0x7c7a50, crease: 60 });
  for (const k of [-0.32, 0.32]) kit.add(lay(lathe([[r * 0.94, -0.02], [r * 1.0, -0.017], [r * 1.0, 0.017], [r * 0.94, 0.02]], 20).move(0, 0, k)), { color: 0x4a3a30 });
  kit.add(lay(tube([[r * 0.72, r * 0.72, -e + 0.04], [r * 0.72, r * 0.72, e - 0.04]], [0.014, 0.004], 4, [1, 1, 0])), { color: 0x5e5c3a });
}

/** Long spade clipped to the left edge of the rack. */
function spade(kit: Kit) {
  const x = -X - 0.022, y = DECK + 0.012;
  kit.add(rod(0.015, 1.02, 10).move(x, y, 0.35), wood);
  kit.add(tube(bend([[x, y, 0.36], [x, y - 0.045, 0.31], [x, y - 0.045, 0.25], [x, y + 0.045, 0.25], [x, y + 0.045, 0.31], [x, y, 0.36]], 0.02, 2), 0.011, 6), wood);
  const blade = poly([[1.36, -0.02, 0.01], [1.42, -0.085, 0.03], [1.6, -0.08, 0.05], [1.68, 0, 0.03], [1.6, 0.08, 0.05], [1.42, 0.085, 0.03], [1.36, 0.02, 0.01]], 3);
  kit.add(onSide(panel(blade, { depth: 0.012, bevel: 0.004, back: true }), x - 0.006).move(0, y, 0), steel);
  for (const z of [0.62, 1.16]) kit.add(box(0.05, 0.06, 0.035, 0.008).move(x + 0.008, y - 0.004, z), black);
}

/** Locker over the right rear side window. */
function sideBox(kit: Kit) {
  const o = (d: number) => rect(1.488 - d, 1.243 - d, 2.066 + d, 1.737 + d, 0.05, 4);
  kit.add(upper.side3(panel(o(0), { depth: 0.13, bevel: 0.012, back: true }), 0.016), { color: 0x2d2b33, gloss: 0.5 });
  kit.add(upper.side3(panel(o(-0.004), { depth: 0.03, bevel: 0.02, segments: 3 }), 0.15), { color: 0x34323b, gloss: 0.5 });
  kit.add(upper.side3(panel(o(-0.012), { depth: 0.01 }), 0.141), { color: 0x121116 });
  kit.add(upper.side3(panel(rect(1.56, 1.32, 1.994, 1.66, 0.035, 3), { depth: 0.006, bevel: 0.004 }), 0.179), { color: 0x3f3c47, gloss: 0.5 });
  // Latch and two feet on the window sill.
  kit.add(upper.side3(panel(rect(1.72, 1.268, 1.834, 1.3, 0.01, 2), { depth: 0.014, bevel: 0.004 }), 0.178), { color: colors.silver, gloss: 0.5 });
  for (const z of [1.58, 1.97]) kit.add(upper.side3(panel(rect(z - 0.03, 1.212, z + 0.03, 1.26, 0.006, 2), { depth: 0.08, bevel: 0.004, back: true }), -0.01), black);
}

/** Folding ladder on the left, from the roof to the shoulder. */
function ladder(kit: Kit) {
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(s.mirrored(), style); // drawn on the right
  const x0 = 0.985, x1 = 1.034, y0 = 1.76, y1 = 1.0, at = (y: number) => x0 + ((y0 - y) / (y0 - y1)) * (x1 - x0);
  for (const z of [1.6, 1.94]) {
    put(tube(bend([[cabinHalf(1.8) + 0.006, 1.8, z], [x0 - 0.02, 1.8, z], [x0, y0, z], [x1, y1, z]], 0.03, 3), [0.012, 0.017], 4, [0, 0, 1]), { color: 0x2f2d36, gloss: 0.5 });
    put(tube([[lower.half - lower.side(1.18) - 0.01, 1.18, z], [at(1.18), 1.18, z]], [0.016, 0.012], 4, [0, 0, 1]), black);
    put(box(0.03, 0.03, 0.045, 0.006).move(x1, y1 - 0.01, z), { color: 0x121116 });
  }
  for (let i = 0; i < 5; i++) {
    const y = 1.08 + i * 0.152;
    put(box(0.05, 0.022, 0.34, 0.006).move(at(y), y, 1.77), { color: 0x47444f, gloss: 0.5 });
  }
}

/** Canvas bag strapped to a frame left of the spare wheel. */
function satchel(kit: Kit) {
  const [x, y, z] = CANS, w = 0.31, h = 0.35;
  const holes: P2[][] = [];
  for (let i = 0; i < 4; i++) holes.push(rect(x - 0.13, y + 0.055 + i * 0.09, x + 0.13, y + 0.095 + i * 0.09, 0.008, 2));
  kit.add(lower.back(panel(rect(x - w / 2 - 0.01, y, x + w / 2 + 0.01, y + 0.42, 0.02, 2), { holes, depth: 0.014, bevel: 0.004, back: true }), 0.008), black);
  const cloth = { color: 0xb08d58, crease: 70 }, bag = (s: Soup) => s.move(x, y + 0.025, z + 0.02);
  kit.add(bag(box(w - 0.02, h - 0.03, 0.17, 0.035).move(0, h / 2 - 0.01, 0.088)), cloth);
  kit.add(bag(box(w - 0.09, h * 0.42, 0.05, 0.02).move(0, h * 0.28, 0.19)), { color: 0xa17f4d, crease: 70 }); // pocket
  kit.add(bag(box(w, 0.1, 0.19, 0.03).move(0, h - 0.03, 0.092)), { color: 0xa17f4d, crease: 70 }); // lid
  for (const k of [-0.085, 0.085]) {
    kit.add(bag(tube(bend([[k, -0.02, 0], [k, -0.02, 0.18], [k, h * 0.5, 0.224], [k, h - 0.05, 0.196], [k, h + 0.028, 0.17], [k, h + 0.028, 0]], 0.03, 1), [0.013, 0.003], 4, [1, 0, 0])), strap);
    kit.add(bag(box(0.036, 0.034, 0.012, 0.004).move(k, h * 0.62, 0.222)), { color: colors.silver, gloss: 0.5 });
  }
}
