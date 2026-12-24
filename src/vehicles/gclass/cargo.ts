import { hex } from '../../look/palette';
import { bend, box, Kit, lathe, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { cabinHalf, colors, EAVE, ROOF, TAIL } from './dims';

/** Lower middle of the can holder on the rear door. */
export const CANS: P3 = [-0.42, 0.735, TAIL];
const DECK = ROOF + 0.075; // top of the platform
const X = 0.66, Z0 = -0.46, Z1 = 1.98;
const black = { color: 0x27242c }, strap = { color: 0x3a2f35 }, metal = { color: 0xb4aca8, gloss: 0.5 }, steel = { color: colors.steel };
const CANVAS = 0xc39c68;

export function buildRoof(kit: Kit) {
  platform(kit);
  ladders(kit);
  luggage(kit);
  jack(kit);
}
export function buildGear(kit: Kit, fitted: Setup) {
  if (!fitted.awning) awning(kit);
  if (!fitted.can) cans(kit);
}

/** Low and flat: a square-section rim, planks across, feet in the gutter. */
function platform(kit: Kit) {
  const plan = (o: number): P2[] => rect(-X - o, Z0 - o, X + o, Z1 + o, 0.05, 3);
  kit.add(onTop(panel(plan(0), { holes: [plan(-0.045)], depth: 0.045, bevel: 0.008, back: true }), DECK - 0.043), black);
  const n = 13, pitch = (Z1 - Z0 - 0.09) / n;
  for (let i = 0; i < n; i++) kit.add(box(2 * X - 0.07, 0.018, pitch * 0.68, 0.005).move(0, DECK - 0.012, Z0 + 0.045 + (i + 0.5) * pitch), black);
  for (const x of [-0.35, 0.35]) kit.add(box(0.045, 0.026, Z1 - Z0 - 0.06, 0.005).move(x, DECK - 0.034, (Z0 + Z1) / 2), black);
  const hw = cabinHalf(EAVE) + 0.012;
  for (const z of [-0.28, 0.42, 1.12, 1.8]) {
    kit.both(tube(bend([[hw, EAVE + 0.02, z], [hw + 0.004, EAVE + 0.065, z], [X - 0.02, DECK - 0.03, z]], 0.02, 2), [0.035, 0.007]), black);
    kit.both(box(0.022, 0.035, 0.09, 0.005).move(hw + 0.012, EAVE + 0.03, z), black);
  }
}

/** Rolled canvas on brackets from the left gutter. */
function awning(kit: Kit) {
  const r = 0.076, L = 2.12, x = X + 0.098, y = DECK + 0.015, z0 = (Z0 + Z1) / 2 - L / 2;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(s.scale(-1, 1, 1), style); // drawn on the right
  const k = 8, body: P2[] = [[0, 0], [r * 0.55, 0.002], [r * 0.86, 0.014], [r, 0.045]];
  for (let i = 0; i < 4; i++) { // the straps pinch it a little
    const c = 0.22 + (i * (L - 0.44)) / 3;
    body.push([r, c - 0.1], [r * 0.94, c - 0.022], [r * 0.94, c + 0.022], [r, c + 0.1]);
  }
  body.push([r, L - 0.045], [r * 0.86, L - 0.014], [r * 0.55, L - 0.002], [0, L]);
  put(lathe(body, 2 * k, 0.2).map((a, b, c) => [a * 0.96, b * 1.06, c]).move(x, y, z0), { color: CANVAS, crease: 70 });
  // The flap that closes the bag, and the seam under it.
  put(tube([[x + r * 0.72, y + r * 0.72, z0 + 0.05], [x + r * 0.72, y + r * 0.72, z0 + L - 0.05]], [0.016, 0.004], 4, [1, 1, 0]), { color: 0x9c7748 });
  for (let i = 0; i < 4; i++) {
    const c = z0 + 0.22 + (i * (L - 0.44)) / 3;
    put(lathe([[r * 0.96, -0.017], [r * 1.01, -0.015], [r * 1.01, 0.015], [r * 0.96, 0.017]], 2 * k, 0.2).map((a, b, d) => [a * 0.96, b * 1.06, d]).move(x, y, c), strap);
    put(box(0.012, 0.03, 0.024, 0.004).move(x + r * 0.97, y - 0.005, c), { color: colors.chrome, gloss: 1 });
  }
  const g = cabinHalf(EAVE) + 0.03;
  for (const z of [-0.12, 0.76, 1.64]) {
    put(box(0.014, 0.05, 0.07, 0.003).move(g, EAVE + 0.025, z), black);
    put(tube(bend([[g + 0.005, EAVE + 0.03, z], [g + 0.012, y - r - 0.012, z], [x + 0.06, y - r - 0.012, z]], 0.02, 2), [0.03, 0.005]), black);
  }
}

/** Two steel sand ladders, one lying a little askew on the other. */
function ladders(kit: Kit) {
  const make = () => {
    const s = new Soup(), L = 1.5, W = 0.36;
    for (const e of [-1, 1]) s.add(box(0.03, 0.045, L, 0.007).move(e * (W / 2 - 0.015), 0, 0));
    for (let i = 0; i < 11; i++) s.add(box(W - 0.04, 0.022, 0.05, 0.007).move(0, 0, -L / 2 + 0.06 + i * ((L - 0.12) / 10)));
    return s;
  };
  kit.add(make().move(-0.42, DECK + 0.024, 0.36), metal);
  kit.add(make().rotY(0.055).move(-0.395, DECK + 0.071, 0.41), { color: 0xc9b9a4, gloss: 0.5 });
  for (const z of [-0.1, 0.86]) kit.add(tube([[-0.63, DECK - 0.01, z], [-0.625, DECK + 0.097, z], [-0.2, DECK + 0.097, z], [-0.19, DECK - 0.01, z]], [0.018, 0.003], 4, [1, 0, 0]), { color: hex.leafOrange });
}

function luggage(kit: Kit) {
  // Ribbed aluminium box.
  const w = 0.56, h = 0.2, d = 0.78, x = 0.26, z = 0.12;
  const at = (s: Soup) => s.rotY(-0.02).move(x, DECK, z);
  kit.add(at(box(w, h - 0.05, d, 0.014).move(0, (h - 0.05) / 2, 0)), metal);
  kit.add(at(box(w + 0.014, 0.055, d + 0.014, 0.016).move(0, h - 0.02, 0)), metal);
  const ribs = new Soup();
  for (const k of [-0.26, -0.09, 0.09, 0.26]) ribs.add(box(w + 0.02, h - 0.06, 0.022, 0.006).move(0, (h - 0.06) / 2, k));
  for (const k of [-0.14, 0.14]) ribs.add(box(0.022, h - 0.06, d + 0.02, 0.006).move(k, (h - 0.06) / 2, 0));
  for (const k of [-0.17, 0, 0.17]) ribs.add(box(0.05, 0.01, d - 0.12, 0.004).move(k, h + 0.009, 0));
  kit.add(at(ribs), { color: 0x9d9698, gloss: 0.5 });
  const fit = new Soup();
  for (const e of [-1, 1]) {
    fit.add(box(0.1, 0.02, 0.03, 0.005).move(0, h * 0.5, e * (d / 2 + 0.02)));
    for (const k of [-0.2, 0.2]) fit.add(box(0.035, 0.06, 0.018, 0.004).move(k, h - 0.05, e * (d / 2 + 0.01)));
    for (const j of [-1, 1]) fit.add(box(0.05, 0.05, 0.05, 0.01).move(e * (w / 2 - 0.013), 0.02, j * (d / 2 - 0.013)), box(0.05, 0.045, 0.05, 0.01).move(e * (w / 2 - 0.008), h - 0.012, j * (d / 2 - 0.008)));
  }
  kit.add(at(fit), black);
  for (const k of [-0.2, 0.22]) kit.add(tube([[x - w / 2 - 0.016, DECK - 0.01, z + k], [x - w / 2 - 0.016, DECK + h + 0.018, z + k], [x + w / 2 + 0.016, DECK + h + 0.018, z + k], [x + w / 2 + 0.016, DECK - 0.01, z + k]], [0.018, 0.003], 4, [1, 0, 0]), { color: hex.leafOrange });

  // Bedrolls across the back, with a small sack beside the box.
  const roll = (len: number, r: number, color: number, px: number, pz: number, turn: number) => {
    const lay = (s: Soup) => onSide(s).rotY(turn).move(px, DECK + r * 0.94, pz);
    kit.add(lay(lathe([
      [0, -len / 2], [r * 0.3, -len / 2], [r * 0.33, -len / 2 + 0.01], [r * 0.6, -len / 2 + 0.01], [r * 0.63, -len / 2], [r * 0.9, -len / 2], [r, -len / 2 + 0.012],
      [r, len / 2 - 0.012], [r * 0.9, len / 2], [r * 0.63, len / 2], [r * 0.6, len / 2 - 0.01], [r * 0.33, len / 2 - 0.01], [r * 0.3, len / 2], [0, len / 2],
    ], 18)), { color });
    for (const k of [-0.28, 0.28]) kit.add(lay(lathe([[r * 0.97, -0.016], [r * 1.05, -0.013], [r * 1.05, 0.013], [r * 0.97, 0.016]], 18).move(0, 0, k * len)), strap);
  };
  roll(0.98, 0.115, hex.paintRed, 0.02, 1.72, 0.03);
  roll(0.7, 0.085, 0x4d7a72, 0.2, 1.5, -0.05);
  // A stuffed canvas holdall behind the box.
  const bag = (q: Soup) => q.rotY(0.09).move(0.3, DECK, 0.92);
  kit.add(bag(box(0.52, 0.19, 0.3, 0.06).move(0, 0.093, 0)), { color: 0xcdb78f, crease: 70 });
  for (const k of [-0.13, 0.13]) kit.add(bag(tube(bend([[k, 0, -0.155], [k, 0.194, -0.155], [k, 0.194, 0.155], [k, 0, 0.155]], 0.065, 3), [0.016, 0.004], 4, [1, 0, 0])), strap);
  kit.add(bag(tube(bend([[-0.13, 0.17, 0.155], [-0.11, 0.1, 0.18], [0.11, 0.1, 0.18], [0.13, 0.17, 0.155]], 0.04, 3), 0.009, 6)), strap);
}

/** Farm jack clipped along the right rim. */
function jack(kit: Kit) {
  const x = X + 0.032, y = DECK + 0.005;
  kit.add(box(0.016, 0.042, 1.2, 0.003).move(x, y, 0.75), steel);
  for (let i = 0; i < 19; i++) kit.add(box(0.019, 0.017, 0.017, 0.002).move(x, y, 0.24 + i * 0.056), { color: colors.dark });
  kit.add(box(0.05, 0.13, 0.018, 0.005).move(x, y, 1.355), { color: hex.paintRed });
  kit.add(box(0.05, 0.085, 0.13, 0.012).move(x, y + 0.004, 0.42), { color: hex.paintRed });
  kit.add(box(0.045, 0.05, 0.06, 0.01).move(x, y + 0.05, 0.36), { color: hex.paintRed });
  kit.add(tube([[x, y + 0.06, 0.38], [x, y + 0.05, 1.12]], 0.011, 7), steel);
  for (const z of [0.62, 1.2]) kit.add(box(0.05, 0.085, 0.03, 0.006).move(x - 0.004, y + 0.01, z), black);
}

/** Two cans, edge on, in a frame left of the spare. */
function cans(kit: Kit) {
  const y = CANS[1], z = TAIL + 0.045, d = 0.31;
  const outline = poly([[0, 0, 0.03], [d, 0, 0.03], [d, 0.35, 0.045], [d - 0.08, 0.42, 0.03], [0, 0.42, 0.03]], 3);
  const dent = poly([[0.05, 0.06], [d / 2, 0.175], [d - 0.05, 0.06], [d - 0.04, 0.07], [d / 2 + 0.013, 0.19], [d - 0.04, 0.31], [d - 0.05, 0.32], [d / 2, 0.205], [0.05, 0.32], [0.04, 0.31], [d / 2 - 0.013, 0.19], [0.04, 0.07]]);
  for (const [x, color] of [[-0.502, 0xc7983f], [-0.338, 0xb98a3a]] as const) {
    const shell = onSide(panel(outline, { depth: 0.074, bevel: 0.02, segments: 2 }));
    const press = onSide(panel(dent, { depth: 0.008, bevel: 0.003 }), 0.073);
    const s = new Soup().add(shell, shell.mirrored(), press, press.mirrored());
    for (const k of [-0.034, 0, 0.034]) s.add(tube(bend([[k, 0.41, 0.04], [k, 0.462, 0.055], [k, 0.462, 0.17], [k, 0.41, 0.19]], 0.02, 2), 0.009, 6));
    kit.add(s.move(x, y, z), { color });
    kit.add(rod(0.03, 0.045, 10).rotX(-0.72).move(x, y + 0.375, z + d - 0.05), { color: colors.dark });
    kit.add(box(0.012, 0.012, 0.09, 0.003).rotX(0.65).move(x, y + 0.425, z + d - 0.05), steel);
  }
  // Frame: a tray, two hoops and a strap.
  const w = 0.35, cx = -0.42;
  kit.add(box(w, 0.02, d + 0.05, 0.005).move(cx, y - 0.012, z + d / 2), black);
  const hoop = (h: number, t: number): P3[] => bend([[cx - w / 2, h, TAIL - 0.005], [cx - w / 2, h, z + d + 0.02], [cx + w / 2, h, z + d + 0.02], [cx + w / 2, h, TAIL - 0.005]], t, 3);
  kit.add(tube(hoop(y + 0.03, 0.03), [0.006, 0.022], 4, [0, 1, 0]), black);
  kit.add(tube(hoop(y + 0.24, 0.03), [0.006, 0.016], 4, [0, 1, 0]), strap);
  kit.add(box(0.05, 0.045, 0.014, 0.004).move(cx + 0.03, y + 0.24, z + d + 0.028), { color: colors.chrome, gloss: 1 });
  for (const e of [-1, 1]) kit.add(box(0.02, 0.46, 0.02, 0.004).move(cx + e * (w / 2 - 0.02), y + 0.21, TAIL + 0.012), black);
}
