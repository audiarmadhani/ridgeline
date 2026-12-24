import { hex } from '../../look/palette';
import { jerrycan } from '../../truck/cargo';
import { bend, box, Kit, lathe, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { cabinHalf, colors, EAVE, rearZ, ROOF, TAIL } from './dims';

/** Lower middle of the can holder on the tailgate. */
export const CANS: P3 = [-0.36, 0.64, TAIL];
const DECK = ROOF + 0.105;
const X = 0.6, Z0 = -0.2, Z1 = 1.88;
const black = { color: 0x27242c }, metal = { color: 0xb7b1b3, gloss: 0.5, crease: 60 }, wood = { color: 0xb07f48 }, leather = { color: 0x4a3028 }, brass = { color: 0xc9a25a, gloss: 1 };

export function buildRoof(kit: Kit) {
  rack(kit);
  suitcases(kit);
  hamper(kit);
  rolls(kit);
  planks(kit);
}
export function buildGear(kit: Kit, fitted: Setup) {
  ladder(kit);
  if (!fitted.can) can(kit);
}

/** Period rack: silver tube around varnished slats, on gutter clamps. */
function rack(kit: Kit) {
  const loop = (h: number, r: number): P3[] => poly([[-X, Z0, r], [X, Z0, r], [X, Z1, r], [-X, Z1, r]], 4).map(([a, b]) => [a, h, b]);
  kit.add(tube(loop(DECK - 0.02, 0.1), 0.016, 8, [0, 1, 0], true), metal);
  kit.add(tube(loop(DECK + 0.085, 0.1), 0.013, 8, [0, 1, 0], true), metal);
  for (const z of [Z0 + 0.14, 0.42, 0.94, 1.42, Z1 - 0.14]) kit.both(tube([[X, DECK - 0.02, z], [X, DECK + 0.085, z]], 0.009, 6), metal);
  for (const x of [-0.36, 0, 0.36]) for (const z of [Z0, Z1]) kit.add(tube([[x, DECK - 0.02, z], [x, DECK + 0.085, z]], 0.009, 6), metal);
  for (let i = 0; i < 9; i++) kit.add(box(0.075, 0.016, Z1 - Z0 - 0.02, 0.004).move(-0.5 + i * 0.125, DECK - 0.008, (Z0 + Z1) / 2), wood);
  const g = cabinHalf(EAVE) + 0.012;
  for (const z of [0.02, 0.84, 1.66]) {
    kit.add(onSide(rod(0.012, 2 * X, 8)).move(-X, DECK - 0.03, z), metal);
    kit.both(tube(bend([[g + 0.004, EAVE + 0.008, z], [g + 0.012, EAVE + 0.075, z], [X, DECK - 0.03, z]], 0.03, 2), [0.02, 0.007]), metal);
    kit.both(box(0.024, 0.03, 0.07, 0.006).move(g + 0.008, EAVE + 0.012, z), black);
  }
}

/** A stitched leather case: lid line, corners, straps, handle towards the side. */
function suitcase(kit: Kit, at: (s: Soup) => Soup, w: number, h: number, d: number, color: number, band: number) {
  kit.add(at(onTop(panel(rect(-w / 2, -d / 2, w / 2, d / 2, 0.035, 3), { depth: h, bevel: 0.018, segments: 2, back: true }))), { color });
  kit.add(at(onTop(panel(rect(-w / 2 - 0.003, -d / 2 - 0.003, w / 2 + 0.003, d / 2 + 0.003, 0.036, 3), { depth: 0.012, bevel: 0.003, back: true }), h * 0.6)), { color: band });
  const s = new Soup(), caps = new Soup();
  for (const k of [-0.27, 0.27]) s.add(tube(bend([[k * w, 0, -d / 2 - 0.004], [k * w, h + 0.004, -d / 2 - 0.004], [k * w, h + 0.004, d / 2 + 0.004], [k * w, 0, d / 2 + 0.004]], 0.018, 2), [0.017, 0.003], 4, [1, 0, 0]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [0.026, h - 0.024]) caps.add(box(0.07, 0.054, 0.07, 0.016).move(a * (w / 2 - 0.03), y, b * (d / 2 - 0.03)));
  s.add(tube(bend([[-0.06, h * 0.5, d / 2], [-0.055, h * 0.5, d / 2 + 0.03], [0.055, h * 0.5, d / 2 + 0.03], [0.06, h * 0.5, d / 2]], 0.02, 2), 0.009, 6));
  kit.add(at(s.add(caps)), { color: band });
  for (const k of [-0.27, 0.27]) kit.add(at(box(0.03, 0.03, 0.01, 0.003).move(k * w, h * 0.72, d / 2 + 0.008)), brass);
}

function suitcases(kit: Kit) {
  suitcase(kit, (s) => s.rotY(Math.PI / 2 + 0.03).move(0.26, DECK, 0.24), 0.74, 0.2, 0.5, 0x9a5b34, 0x4a3028);
  suitcase(kit, (s) => s.rotY(Math.PI / 2 - 0.08).move(0.25, DECK + 0.204, 0.22), 0.6, 0.15, 0.4, 0xc79a5c, 0x6b4028);
  suitcase(kit, (s) => s.rotY(-0.05).move(-0.3, DECK, 0.02), 0.46, 0.22, 0.3, 0x3f5648, 0x2c2a28);
}

/** Wicker picnic basket with a lid in two halves. */
function hamper(kit: Kit) {
  const w = 0.5, d = 0.36, h = 0.23, at = (s: Soup) => s.rotY(0.06).move(0.3, DECK, 0.94), cane = { color: 0xc99a55 }, shade = { color: 0xa87a3e };
  kit.add(at(box(w - 0.02, h, d - 0.02, 0.02).move(0, h / 2, 0)), shade);
  for (let i = 0; i < 5; i++) kit.add(at(onTop(panel(rect(-w / 2, -d / 2, w / 2, d / 2, 0.03, 2), { depth: 0.03, bevel: 0.01, back: true }), 0.012 + i * 0.041)), i % 2 ? shade : cane);
  for (const e of [-1, 1]) kit.add(at(box(w / 2 - 0.004, 0.026, d + 0.016, 0.01).move((e * w) / 4, h + 0.008, 0)), cane);
  kit.add(at(tube(bend([[-0.1, h, 0], [-0.1, h + 0.075, 0], [0.1, h + 0.075, 0], [0.1, h, 0]], 0.05, 4), 0.011, 7)), shade);
  for (const x of [-0.13, 0.13]) kit.add(at(box(0.022, 0.1, 0.012, 0.003).move(x, h - 0.04, d / 2 + 0.008)), leather);
}

/** Rolled rugs across the back and a tarpaulin down the left. */
function rolls(kit: Kit) {
  const roll = (len: number, r: number, color: number, band: number, put: (s: Soup) => Soup, ks: number[]) => {
    const e = len / 2;
    kit.add(put(lathe([[0, -e], [r * 0.3, -e], [r * 0.33, -e + 0.01], [r * 0.62, -e + 0.01], [r * 0.65, -e], [r * 0.9, -e], [r, -e + 0.015], [r, e - 0.015], [r * 0.9, e], [r * 0.65, e], [r * 0.62, e - 0.01], [r * 0.33, e - 0.01], [r * 0.3, e], [0, e]], 16)), { color });
    for (const k of ks) kit.add(put(lathe([[r * 0.97, -0.016], [r * 1.05, -0.013], [r * 1.05, 0.013], [r * 0.97, 0.016]], 16).move(0, 0, k * len)), { color: band });
  };
  roll(1.02, 0.1, 0x8e3b34, 0x4a3028, (s) => onSide(s).rotY(0.03).move(0, DECK + 0.096, 1.68), [-0.3, 0.3]);
  // two woven stripes near each end of the rug
  for (const k of [-0.43, -0.4, 0.4, 0.43]) kit.add(onSide(lathe([[0.1, -0.007], [0.1015, -0.006], [0.1015, 0.006], [0.1, 0.007]], 16)).move(k * 1.02, 0, 0).rotY(0.03).move(0, DECK + 0.096, 1.68), { color: 0xe0c58a });
  roll(0.84, 0.085, 0x74734c, 0x3a2f35, (s) => s.rotY(0.03).move(-0.2, DECK + 0.08, 0.86), [-0.3, 0.3]);
}

/** Two bridging planks lashed to the left rail, with a spade on them. */
function planks(kit: Kit) {
  for (const [i, c] of [0xa9793f, 0xb98a4c].entries()) kit.add(box(0.2, 0.034, 1.5, 0.006).rotY(i * 0.015).move(-0.44, DECK + 0.018 + i * 0.036, 0.98 - i * 0.04), { color: c });
  const y = DECK + 0.09;
  kit.add(rod(0.014, 0.78, 10).move(-0.45, y, 0.36), wood);
  kit.add(tube([[-0.51, y, 0.36], [-0.39, y, 0.36]], 0.014, 8), wood);
  const blade = poly([[-0.02, 1.12, 0.01], [-0.085, 1.17, 0.03], [-0.08, 1.35, 0.05], [0, 1.41, 0.03], [0.08, 1.35, 0.05], [0.085, 1.17, 0.03], [0.02, 1.12, 0.01]], 3);
  kit.add(onTop(panel(blade, { depth: 0.01, bevel: 0.004, back: true }), y - 0.006).move(-0.45, 0, 0), { color: colors.steel });
  for (const z of [0.52, 1.5]) kit.add(tube(bend([[-0.585, DECK - 0.01, z], [-0.56, DECK + 0.108, z], [-0.34, DECK + 0.108, z], [-0.325, DECK - 0.01, z]], 0.02, 1), [0.016, 0.003], 4, [1, 0, 0]), { color: hex.leafOrange });
}

/** Narrow ladder up the right of the hatch. */
function ladder(kit: Kit) {
  const at = (y: number) => rearZ(y) + 0.075, y0 = 0.72, y1 = EAVE - 0.02;
  for (const x of [0.4, 0.62]) {
    kit.add(tube(bend([[x, y0, TAIL + 0.004], [x, y0, TAIL + 0.078], [x, 1.13, at(1.13)], [x, y1, at(y1)], [x, EAVE + 0.055, at(y1) - 0.02], [x, EAVE + 0.075, rearZ(EAVE) - 0.06]], 0.035, 3), 0.0125, 8), metal);
    kit.add(onRear(panel(rect(x - 0.025, y0 - 0.03, x + 0.025, y0 + 0.03, 0.008, 2), { depth: 0.012, bevel: 0.003 }), TAIL - 0.001), black);
    kit.add(box(0.03, 0.02, 0.08, 0.005).move(x, 1.115, TAIL + 0.04), black);
  }
  for (let i = 0; i < 5; i++) { const y = 0.82 + i * 0.185; kit.add(onSide(rod(0.011, 0.22, 8)).move(0.4, y, at(y)), metal); }
}

/** One can in a tray left of the plate. */
function can(kit: Kit) {
  const [x, y, z] = CANS;
  kit.add(box(0.38, 0.02, 0.2, 0.006).move(x, y + 0.012, z + 0.1), black);
  for (const h of [0.06, 0.2]) kit.add(tube(bend([[x - 0.185, y + h, z], [x - 0.185, y + h, z + 0.195], [x + 0.185, y + h, z + 0.195], [x + 0.185, y + h, z]], 0.025, 2), [0.005, 0.014], 4, [0, 1, 0]), black);
  jerrycan(kit, (s) => s.rotY(Math.PI / 2).move(x, y + 0.024, z + 0.1), 0x5f6b45);
  const outline: P2[] = rect(-0.02, 0, 0.02, 0.36, 0);
  kit.add(onRear(panel(outline, { depth: 0.01, bevel: 0.003 })).move(x - 0.17, y + 0.01, z), black);
  kit.add(onRear(panel(outline, { depth: 0.01, bevel: 0.003 })).move(x + 0.17, y + 0.01, z), black);
}
