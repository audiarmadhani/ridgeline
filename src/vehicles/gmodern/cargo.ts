import { hex } from '../../look/palette';
import { bend, box, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { BELT, black as gloss, cabinHalf, colors, EAVE, rearZ, ROOF, TAIL } from './dims';

/** Lower middle of the free patch on the tail door, left of the spare. */
export const TAIL_PATCH: P3 = [-0.42, 0.935, TAIL];
const DECK = ROOF + 0.085; // top of the platform
const X = 0.7, Z0 = -0.4, Z1 = 2.08;
const black = { color: 0x24222a }, strap = { color: 0x3a363e }, orange = { color: 0xdd6f2a }, metal = { color: 0xb9bac2, gloss: 0.5 }, steel = { color: colors.steel };

export function buildRoof(kit: Kit, fitted: Setup) {
  platform(kit);
  if (!['roof', 'bar', 'all'].includes(fitted.lamps)) lightBar(kit); // the workshop's lamps take its place
  boards(kit);
  cases(kit);
  bags(kit);
  shovel(kit);
}
export function buildGear(kit: Kit, fitted: Setup) {
  if (!fitted.awning) awning(kit);
  if (!fitted.can) ladder(kit);
  sideBox(kit);
}

/** Low, flat platform: a rounded rim, planks across, blade feet in the gutter, and a low rail along the sides. */
function platform(kit: Kit) {
  const plan = (o: number): P2[] => rect(-X - o, Z0 - o, X + o, Z1 + o, 0.08, 4);
  kit.add(onTop(panel(plan(0), { holes: [plan(-0.05)], depth: 0.05, bevel: 0.012, segments: 2, back: true }), DECK - 0.045), black);
  const n = 12, pitch = (Z1 - Z0 - 0.1) / n;
  for (let i = 0; i < n; i++) kit.add(box(2 * X - 0.08, 0.018, pitch * 0.7, 0.005).move(0, DECK - 0.012, Z0 + 0.05 + (i + 0.5) * pitch), black);
  for (const x of [-0.38, 0.38]) kit.add(box(0.045, 0.026, Z1 - Z0 - 0.06, 0.005).move(x, DECK - 0.034, (Z0 + Z1) / 2), black);
  const hw = cabinHalf(EAVE) + 0.012;
  for (const z of [-0.2, 0.52, 1.24, 1.92]) {
    kit.both(tube(bend([[hw, EAVE + 0.02, z], [hw + 0.004, EAVE + 0.07, z], [X - 0.03, DECK - 0.034, z]], 0.02, 2), [0.045, 0.008]), black);
    kit.both(box(0.022, 0.035, 0.11, 0.005).move(hw + 0.012, EAVE + 0.03, z), black);
  }
  kit.both(tube(bend([[X - 0.02, DECK, -0.02], [X - 0.02, DECK + 0.07, 0.08], [X - 0.02, DECK + 0.07, Z1 - 0.16], [X - 0.02, DECK, Z1 - 0.06]], 0.05, 2), 0.013, 6), black);
  for (const z of [0.4, 0.9, 1.45]) kit.both(rod(0.009, 0.07, 6, 0.002).rotX(-Math.PI / 2).move(X - 0.02, DECK, z), black);
}

/** One long, slightly bowed bar of LEDs behind a sloping wind plate, with a square lamp at each end. */
function lightBar(kit: Kit) {
  const y = DECK + 0.05, z = Z0 - 0.015, w = 0.5;
  const curve = (a: number) => 0.06 * (a / w) ** 2, bow = (s: Soup) => s.map((a, b, c) => [a, b, c + curve(a)]);
  const N = 10, step = (2 * w) / N, front = new Soup(), eyes = new Soup();
  const plan = (z0: number, z1: number): P2[] => { const at = Array.from({ length: N + 1 }, (_, i) => -w + i * step); return [...at.map((a): P2 => [a, z0 + curve(a)]), ...at.reverse().map((a): P2 => [a, z1 + curve(a)])]; };
  kit.add(onTop(panel(plan(z - 0.035, z + 0.035), { depth: 0.086, bevel: 0.006, back: true }), y - 0.043), black);
  kit.add(onTop(panel(plan(z + 0.03, z + 0.047), { depth: 0.03, back: true }), y - 0.015), black);
  for (let i = 0; i < N; i++) {
    const c = -w + (i + 0.5) * step;
    front.add(onFront(panel(rect(c - step / 2, y - 0.03, c + step / 2, y + 0.03), { depth: 0.006 }), z - 0.033));
    for (const h of [-0.0145, 0.0145]) for (const e of [-0.25, 0.25]) eyes.add(onFront(lathe([[0.0125, 0], [0.009, 0.005], [0, 0.007]], 7).move(c + e * step, y + h, 0), z - 0.038));
  }
  kit.add(bow(front), { color: 0xaab6c6, gloss: 0.5, head: true });
  kit.add(bow(eyes), { color: 0xffffff, gloss: 0.5, head: true });
  kit.both(box(0.022, 0.1, 0.09, 0.006).move(w + 0.012, y, z + 0.062), gloss);
  for (const e of [-1, 1]) {
    const x = e * 0.602, zz = z + 0.075;
    kit.add(box(0.105, 0.095, 0.07, 0.014).move(x, y, zz), black);
    kit.add(onFront(panel(rect(x - 0.041, y - 0.036, x + 0.041, y + 0.036, 0.01, 2), { depth: 0.006, bevel: 0.003 }), zz - 0.033), { color: hex.leafYellow, gloss: 0.5, head: true });
    for (const a of [-0.02, 0.02]) for (const b of [-0.017, 0.017]) kit.add(onFront(lathe([[0.013, 0], [0.009, 0.005], [0, 0.007]], 8).move(x + a, y + b, 0), zz - 0.038), { color: 0xffe9b0, gloss: 0.5, head: true });
    kit.add(box(0.03, 0.05, 0.05, 0.006).move(e * 0.4, DECK - 0.005, z + 0.06), black);
  }
}

/** Two orange traction boards, nested, along the left. */
function boards(kit: Kit) {
  const L = 1.16, W = 0.33;
  const make = (studs: boolean) => {
    const out: P2[] = poly([[-W / 2, -L / 2, 0.07], [W / 2, -L / 2, 0.07], [W / 2, L / 2, 0.07], [-W / 2, L / 2, 0.07]], 3);
    const grips = [-1, 1].flatMap((e) => [rect(-0.09, e * (L / 2 - 0.065) - 0.018, 0.09, e * (L / 2 - 0.065) + 0.018, 0.017, 2), rect(e * 0.13 - 0.013, -0.1, e * 0.13 + 0.013, 0.1, 0.012, 2)]);
    const s = onTop(panel(out, { holes: grips, depth: 0.03, bevel: 0.007, back: true }));
    if (studs) for (let i = 0; i < 9; i++) for (const k of [-0.075, 0, 0.075]) { const x = k + (i % 2 ? 0.012 : -0.012), z = -0.41 + i * 0.1025; s.add(onTop(panel(rect(x - 0.023, z - 0.018, x + 0.023, z + 0.018), { depth: 0.014, bevel: 0.007 }), 0.029)); };
    return s;
  };
  kit.add(make(false).move(-0.46, DECK + 0.002, 0.55), orange);
  kit.add(make(true).rotY(0.02).move(-0.455, DECK + 0.036, 0.57), { color: 0xe88436 });
  for (const z of [0.24, 0.86]) {
    kit.add(rod(0.012, 0.09, 8).rotX(-Math.PI / 2).move(-0.46, DECK, z), black);
    kit.add(lathe([[0, 0], [0.035, 0], [0.038, 0.006], [0.034, 0.02], [0, 0.022]], 6).rotX(-Math.PI / 2).move(-0.46, DECK + 0.076, z), black);
  }
}

/** A hard case: ribbed shell, lid line, latches and corner bumpers. */
function hardCase(kit: Kit, at: (s: Soup) => Soup, [w, h, d]: P3, color: number, lid: number) {
  kit.add(at(box(w, h * 0.62, d, 0.022).move(0, h * 0.31, 0)), { color });
  kit.add(at(box(w + 0.012, h * 0.4, d + 0.012, 0.024).move(0, h * 0.8, 0)), { color: lid });
  const ribs = new Soup(), fit = new Soup();
  for (const e of [-1, 1]) {
    ribs.add(box(0.05, 0.014, d * 0.82, 0.005).move(e * 0.34 * w, h + 0.004, 0));
    for (const k of [-0.28, 0.28]) {
      fit.add(box(0.012, h * 0.34, 0.06, 0.004).move(e * (w / 2 + 0.008), h * 0.6, k * d));
      ribs.add(box(0.012, h * 0.5, 0.045, 0.004).move(e * (w / 2 + 0.002), h * 0.28, k * d * 1.45));
    }
    for (const k of [-0.25, 0.25]) fit.add(box(0.06, h * 0.34, 0.012, 0.004).move(k * w, h * 0.6, e * (d / 2 + 0.008)));
    fit.add(tube(bend([[-0.07, h * 0.42, e * (d / 2)], [-0.07, h * 0.42, e * (d / 2 + 0.028)], [0.07, h * 0.42, e * (d / 2 + 0.028)], [0.07, h * 0.42, e * (d / 2)]], 0.015, 2), 0.008, 6));
  }
  kit.add(at(ribs), { color: lid });
  kit.add(at(fit), { color: colors.dark });
}

function cases(kit: Kit) {
  hardCase(kit, (s) => s.rotY(-0.02).move(0.3, DECK, 0.36), [0.56, 0.21, 0.82], 0x35343d, 0x3d3c46);
  hardCase(kit, (s) => s.rotY(0.03).move(0.32, DECK, 1.06), [0.5, 0.17, 0.46], 0xb59a6a, 0xc3a876);
  for (const z of [0.14, 0.58]) kit.add(tube([[0.0, DECK - 0.01, z], [0.0, DECK + 0.228, z], [0.6, DECK + 0.228, z], [0.6, DECK - 0.01, z]], [0.018, 0.003], 4, [1, 0, 0]), { color: hex.leafOrange });
  kit.add(box(0.04, 0.012, 0.05, 0.003).move(0.12, DECK + 0.234, 0.14), metal);
}

/** Roll-top bags across the back. */
function bags(kit: Kit) {
  const roll = (len: number, r: number, color: number, px: number, pz: number, turn: number) => {
    const lay = (s: Soup) => onSide(s).rotY(turn).move(px, DECK + r * 0.92, pz);
    kit.add(lay(lathe([
      [0, -len / 2], [r * 0.6, -len / 2 + 0.004], [r * 0.9, -len / 2 + 0.02], [r, -len / 2 + 0.06], [r * 1.0, -len * 0.3], [r * 0.95, -len * 0.27], [r, -len * 0.24],
      [r * 1.03, 0], [r, len * 0.24], [r * 0.95, len * 0.27], [r, len * 0.3], [r, len / 2 - 0.09], [r * 0.8, len / 2 - 0.04], [r * 0.32, len / 2], [0, len / 2],
    ], 16).map((a, b, c) => [a, Math.max(b, -r * 0.9), c])), { color, crease: 70 });
    for (const k of [-0.27, 0.27]) kit.add(lay(lathe([[r * 0.94, -0.016], [r * 1.02, -0.013], [r * 1.02, 0.013], [r * 0.94, 0.016]], 16).move(0, 0, k * len)), strap);
    kit.add(lay(box(0.05, 0.02, r * 1.1, 0.006).rotX(Math.PI / 2).move(0, 0, len / 2 + 0.004)), strap);
  };
  roll(0.96, 0.125, 0xd9a53a, -0.04, 1.86, 0.03);
  roll(0.74, 0.1, 0x3f7a78, -0.24, 1.6, -0.06);
  // A folded tarp under a net between the bags and the boards.
  const bag = (q: Soup) => q.rotY(-0.05).move(-0.42, DECK, 1.32);
  kit.add(bag(box(0.36, 0.13, 0.24, 0.045).move(0, 0.064, 0)), { color: 0x7d3c33, crease: 70 });
  kit.add(bag(box(0.03, 0.137, 0.25, 0.005).move(0, 0.067, 0)), strap);
}

/** Long-handled shovel clipped to the right rail. */
function shovel(kit: Kit) {
  const x = X + 0.03, y = DECK + 0.03;
  kit.add(tube([[x, y, 0.5], [x, y, 1.62]], 0.0145, 8), { color: 0xb98a56 });
  kit.add(tube(bend([[x, y, 1.6], [x, y - 0.05, 1.68], [x, y - 0.05, 1.76], [x, y + 0.05, 1.76], [x, y + 0.05, 1.68], [x, y, 1.6]], 0.02, 2), 0.01, 6), { color: colors.dark });
  const blade: P2[] = poly([[0.52, y - 0.05], [0.52, y + 0.05], [0.42, y + 0.085, 0.03], [0.26, y + 0.075, 0.05], [0.2, y], [0.26, y - 0.075, 0.05], [0.42, y - 0.085, 0.03]], 3);
  kit.add(onSide(panel(blade, { depth: 0.012, bevel: 0.004, back: true }), x - 0.006), steel);
  for (const z of [0.72, 1.38]) kit.add(box(0.05, 0.055, 0.035, 0.008).move(x - 0.004, y, z), black);
}

/** Hard-shell awning on the left gutter: a slim box with cut-off corners. */
function awning(kit: Kit) {
  const L = 2.2, z0 = 2.06 - L, x = X + 0.045, y0 = DECK - 0.035;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(s.scale(-1, 1, 1), style); // drawn on the right
  const section: P2[] = poly([[x, y0, 0.01], [x + 0.1, y0, 0.02], [x + 0.125, y0 + 0.05, 0.02], [x + 0.1, y0 + 0.12, 0.03], [x, y0 + 0.12, 0.01]], 3);
  put(onRear(panel(section, { depth: L, back: true }), z0), black);
  for (const z of [z0 - 0.012, z0 + L - 0.012]) put(onRear(panel(section.map(([a, b]): P2 => [x + 0.06 + (a - x - 0.06) * 1.05, y0 + 0.06 + (b - y0 - 0.06) * 1.05]), { depth: 0.024, bevel: 0.006, back: true }), z), orange);
  put(box(0.004, 0.012, L - 0.1, 0.001).rotZ(-0.45).move(x + 0.1165, y0 + 0.033, z0 + L / 2), metal);
  const g = cabinHalf(EAVE) + 0.03;
  for (const z of [0.06, 0.96, 1.86]) {
    put(box(0.016, 0.05, 0.08, 0.004).move(g, EAVE + 0.025, z), black);
    put(tube(bend([[g + 0.004, EAVE + 0.03, z], [g + 0.004, y0 - 0.006, z], [x + 0.015, y0 - 0.006, z]], 0.02, 2), [0.034, 0.006]), black);
  }
}

/** Ladder up the tail door, left of the spare. */
function ladder(kit: Kit) {
  const [cx, y0] = TAIL_PATCH, w = 0.15, z = TAIL + 0.075;
  const rail = (e: number): P3[] => bend([[cx + e * w, y0 + 0.02, TAIL - 0.01], [cx + e * w, y0 + 0.02, z], [cx + e * w, 1.94, z - 0.012], [cx + e * w, EAVE + 0.075, z - 0.03], [cx + e * w, EAVE + 0.075, rearZ(EAVE) - 0.02]], 0.05, 3);
  for (const e of [-1, 1]) {
    kit.add(tube(rail(e), 0.0155, 7, [1, 0, 0]), { ...gloss, crease: 60 });
    kit.add(box(0.05, 0.05, 0.012, 0.004).move(cx + e * w, y0 + 0.02, TAIL + 0.005), gloss);
    kit.add(rod(0.012, 0.09, 8).move(cx + e * w, BELT + 0.02, TAIL - 0.015), gloss);
    kit.add(box(0.045, 0.04, 0.012, 0.004).move(cx + e * w, BELT + 0.02, TAIL + 0.002), gloss);
    kit.add(box(0.045, 0.045, 0.07, 0.004).move(cx + e * w, EAVE + 0.052, rearZ(EAVE)), gloss);
  }
  for (let i = 0; i < 5; i++) kit.add(box(2 * w, 0.018, 0.04, 0.006).move(cx, y0 + 0.1 + i * 0.215, z - 0.003 * i), metal);
}

/** Flat box on a plate over the right rear window. */
function sideBox(kit: Kit) {
  const x = cabinHalf(1.7) - 0.004, slope = (s: Soup) => s.map((a, b, c) => [a - (b - 1.7) * 0.075, b, c]);
  kit.add(slope(onSide(panel(rect(1.08, 1.485, 2.07, 1.93, 0.035, 3), { depth: 0.012, bevel: 0.004, back: true }), x)), black);
  kit.add(slope(onSide(panel(rect(1.13, 1.525, 1.62, 1.895, 0.045, 3), { depth: 0.13, bevel: 0.025, segments: 3 }), x + 0.01)), gloss);
  kit.add(slope(onSide(panel(rect(1.165, 1.56, 1.585, 1.86, 0.03, 3), { depth: 0.006, bevel: 0.004 }), x + 0.139)), black);
  for (const z of [1.27, 1.48]) kit.add(slope(box(0.014, 0.06, 0.045, 0.004).move(x + 0.147, 1.845, z)), metal);
  // First-aid pouch and a coiled strap beside it.
  kit.add(slope(onSide(panel(rect(1.68, 1.7, 2.02, 1.89, 0.03, 3), { depth: 0.075, bevel: 0.022, segments: 3 }), x + 0.01)), { color: 0x3f7a55 });
  kit.add(slope(box(0.006, 0.09, 0.028, 0.002).move(x + 0.087, 1.795, 1.85)), { color: 0xeae4d6 });
  kit.add(slope(box(0.006, 0.028, 0.09, 0.002).move(x + 0.087, 1.795, 1.85)), { color: 0xeae4d6 });
  kit.add(slope(onSide(lathe([[0.03, 0], [0.078, 0], [0.084, 0.012], [0.084, 0.035], [0.078, 0.046], [0.05, 0.046], [0.045, 0.02], [0, 0.02]], 20)).move(x + 0.01, 1.603, 1.85)), { color: 0xd9a53a });
}
