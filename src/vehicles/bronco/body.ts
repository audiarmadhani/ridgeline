import { box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import {
  A, arch, AXLE, B, BELT, bright, cabinHalf, col, EAVE, FLARE, HALF, HOOD, hoodDrop, lean, legZ, NOSE, onGate, onScreen, rearZ, ROOF, screenZ, SHOULDER, SILL, SPARE, TAIL, WING,
} from './dims';

const dark = { color: col.dark }, trim = { color: col.trim }, strip = { color: col.strip }, chrome = { color: col.chrome, gloss: 1 };
let skin = { color: 0, gloss: 0.5 }, top = skin;
const panes: Soup[] = [];

const Y0 = 1.292, Y1 = 1.742, D = 1.74;
const doorWindow = poly([[screenZ(Y0) + 0.152, Y0, 0.03], [B - 0.05, Y0, 0.03], [B - 0.05, Y1, 0.03], [screenZ(Y1) + 0.152, Y1, 0.03]]);
const quarterWindow = poly([[B + 0.055, Y0, 0.03], [D, Y0, 0.05], [D - 0.045, Y1, 0.05], [B + 0.055, Y1, 0.03]]);
const across = (y0: number, y1: number, o: number, r = 0): P2[] =>
  poly([[-cabinHalf(y0) + o, y0, r], [cabinHalf(y0) - o, y0, r], [cabinHalf(y1) - o, y1, r], [-cabinHalf(y1) + o, y1, r]]);
const drop = (s: Soup) => s.map((x, y, z) => [x, y > 1.12 ? y + hoodDrop(z) : y, z]);

export function buildBody(kit: Kit, paint: Paint) {
  skin = { color: paint.main, gloss: 0.5 };
  top = { color: paint.second, gloss: bright(paint.second) ? 0.5 : 0.25 };
  panes.length = 0;
  flanks(kit); bonnet(kit); face(kit, paint); glasshouse(kit); roof(kit); gate(kit); furniture(kit); interior(kit);
}
export const glassSoup = () => new Soup().add(...panes);

function flanks(kit: Kit) {
  const f = arch(-AXLE), r = arch(AXLE);
  // Front wing: one slab from the nose to the door, standing proud of it.
  const wing: P2[] = [[NOSE + 0.05, 0.72], [legZ(f, 0.72, true), 0.72], ...f.slice(1, -1), [legZ(f, SILL, false), SILL], [A - 0.005, SILL], [A - 0.005, HOOD], [NOSE + 0.05, HOOD]];
  kit.both(drop(onSide(panel(wing, { depth: 0.24, bevel: 0.032, segments: 3, back: true }), WING - 0.24)), skin);

  const door = poly([[A + 0.005, SILL + 0.012, 0.02], [B - 0.005, SILL + 0.012, 0.05], [B - 0.005, BELT], [A + 0.005, BELT]]);
  kit.both(onSide(panel(door, { depth: 0.06, bevel: 0.02, segments: 3 }), HALF - 0.06), skin);
  const quarter: P2[] = [[B + 0.005, SILL], [legZ(r, SILL, true), SILL], ...r.slice(1, -1), [legZ(r, 0.64, false), 0.64], [TAIL - 0.05, 0.64], [TAIL - 0.05, BELT], [B + 0.005, BELT]];
  kit.both(onSide(panel(quarter, { depth: 0.06, bevel: 0.02, segments: 3 }), HALF - 0.06), skin);
  // Rear blister, running back into the tail lamps.
  const blister: P2[] = [...poly([[0.545, SILL + 0.002], [0.7, SHOULDER, 0.06], [TAIL - 0.052, SHOULDER], [TAIL - 0.052, 0.64]]), [legZ(r, 0.64, false), 0.64], ...r.slice(1, -1).reverse(), [legZ(r, SILL + 0.002, true), SILL + 0.002]];
  kit.both(onSide(panel(blister, { depth: 0.1, bevel: 0.034, segments: 3 }), WING - 0.1), skin);
  // A shallow raised band under the windows keeps the flank from being blank.
  for (const [a, b] of [[A + 0.02, B - 0.02], [B + 0.02, 0.66]]) kit.both(onSide(panel(rect(a, 1.148, b, 1.236, 0.006, 2), { depth: 0.01, bevel: 0.009 }), HALF - 0.002), skin);

  // Flares, deep enough to line the wells: a flat face with a lip and bolt heads.
  for (const c of [-AXLE, AXLE]) {
    const inner = arch(c, -0.004, 0.55), outer = arch(c, 0.07, 0.55, 1.06);
    kit.both(onSide(panel([...outer, ...inner.slice().reverse()], { depth: 0.4, bevel: 0.02, segments: 3, back: true }), FLARE - 0.4), trim);
    const mid = arch(c, 0.036, 0.6), n = mid.length;
    for (const [z, y] of [mid[0], [(mid[0][0] * 2 + mid[1][0]) / 3, (mid[0][1] * 2 + mid[1][1]) / 3], [(mid[0][0] + mid[1][0] * 2) / 3, (mid[0][1] + mid[1][1] * 2) / 3], [c - 0.2, 1.096], [c, 1.096], [c + 0.2, 1.096],
      [(mid[n - 1][0] + mid[n - 2][0] * 2) / 3, (mid[n - 1][1] + mid[n - 2][1] * 2) / 3], [(mid[n - 1][0] * 2 + mid[n - 2][0]) / 3, (mid[n - 1][1] * 2 + mid[n - 2][1]) / 3], mid[n - 1]] as P2[])
      kit.both(onSide(lathe([[0.011, 0], [0.01, 0.005], [0, 0.007]], 8).move(z, y, 0), FLARE - 0.001), { color: col.steel });
  }
  // Amber markers in the front flares, red ones behind.
  kit.both(onSide(panel(poly([[-1.803, 0.86, 0.006], [-1.777, 0.86, 0.006], [-1.75, 0.96, 0.006], [-1.776, 0.96, 0.006]], 2), { depth: 0.01, bevel: 0.004 }), FLARE - 0.002), { color: col.amber, gloss: 0.5 });
  kit.both(onSide(panel(poly([[1.803, 0.86, 0.006], [1.777, 0.86, 0.006], [1.75, 0.96, 0.006], [1.776, 0.96, 0.006]], 2), { depth: 0.01, bevel: 0.004 }), FLARE - 0.002), { color: col.red, gloss: 0.5 });

  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [[NOSE + 0.07, 0.62], ...arch(-AXLE, 0.012, 0.62), ...arch(AXLE, 0.012, 0.62), [TAIL - 0.06, 0.62], [TAIL - 0.06, 1.12], [NOSE + 0.07, 1.12]];
  kit.add(onSide(panel(tub, { depth: 1.6, back: true }), -0.8), dark);
  for (const z of [A, B]) kit.both(onSide(panel(rect(z - 0.009, SILL + 0.012, z + 0.009, BELT - 0.018), { depth: 0.03 }), HALF - 0.052), dark);
  // The shelf the windows stand on.
  kit.both(onTop(panel(rect(0.7, -0.74, HALF - 0.018, TAIL - 0.05), { depth: 0.03 }), BELT - 0.031), skin);
  for (const z of [A, B]) kit.both(box(0.07, 0.003, 0.009, 0.001).move(HALF - 0.05, BELT, z), dark);
  kit.both(box(0.022, 0.03, TAIL - 0.75 + 1.4, 0.006).move(cabinHalf(BELT) + 0.004, BELT + 0.006, 0.62), dark); // weather strip
}

function bonnet(kit: Kit) {
  const H = 0.69, y = HOOD + 0.008, back = -0.815;
  kit.add(drop(onTop(panel(poly([[-H, NOSE + 0.012, 0.03], [H, NOSE + 0.012, 0.03], [H, back, 0.01], [-H, back, 0.01]]), { depth: 0.08, bevel: 0.02, segments: 3 }), y - 0.08)), skin);
  // Raised flat field with a groove either side, as on the real pressing.
  kit.add(drop(onTop(panel(poly([[-0.4, NOSE + 0.11, 0.05], [0.4, NOSE + 0.11, 0.05], [0.47, back - 0.035, 0.03], [-0.47, back - 0.035, 0.03]]), { depth: 0.03, bevel: 0.022, segments: 3 }), y - 0.008)), skin);
  kit.both(drop(onTop(panel(poly([[0.475, NOSE + 0.11, 0.02], [0.64, NOSE + 0.11, 0.02], [0.64, back - 0.035, 0.02], [0.542, back - 0.035, 0.02]], 3), { depth: 0.02, bevel: 0.014, segments: 2 }), y - 0.008)), skin);
  // Shut line between bonnet and wings.
  kit.both(drop(onTop(panel(rect(H - 0.004, NOSE + 0.05, H + 0.012, back), { depth: 0.004 }), HOOD - 0.003)), dark);
  // Wide black vents on the bonnet's back edge, and the plastic cowl.
  kit.add(onTop(panel(rect(-0.684, back + 0.006, 0.684, -0.68), { depth: 0.09, bevel: 0.008, back: true }), HOOD - 0.092), trim);
  for (let i = 0; i < 17; i++) kit.add(box(0.05, 0.01, 0.055, 0.003).move(-0.56 + i * 0.07, HOOD + 0.001, back + 0.05), strip);
  kit.both(box(0.09, 0.05, 0.13, 0.012).move(0.85, HOOD - 0.02, -0.735), skin); // closes the wing up to the pillar

  // Tie-down hooks, the "sights" on the front corners of the wings.
  const z0 = NOSE + 0.2, wy = HOOD + hoodDrop(z0) - 0.004;
  const sight = panel(poly([[z0 - 0.055, wy, 0.004], [z0 + 0.15, wy, 0.004], [z0 + 0.15, wy + 0.022, 0.01], [z0 + 0.045, wy + 0.074, 0.018], [z0 - 0.03, wy + 0.074, 0.018]], 3),
    { holes: [poly([[z0 - 0.022, wy + 0.022, 0.008], [z0 + 0.062, wy + 0.022, 0.008], [z0 + 0.03, wy + 0.053, 0.008], [z0 - 0.012, wy + 0.053, 0.008]], 2)], depth: 0.02, bevel: 0.007, segments: 2 });
  const half = onSide(sight);
  kit.both(new Soup().add(half, half.mirrored()).move(0.8, 0, 0), trim);
  kit.both(onTop(panel(rect(0.77, z0 - 0.075, 0.83, z0 + 0.17, 0.02), { depth: 0.012, bevel: 0.005 }), wy - 0.001), trim);
  // Washer jets.
  kit.both(drop(box(0.03, 0.012, 0.024, 0.004).move(0.3, y + 0.024, back - 0.1)), trim);
}

function face(kit: Kit, paint: Paint) {
  const nt = HOOD + hoodDrop(NOSE), light = bright(paint.second);
  const grille = { color: light ? paint.second : 0x2e2c34, gloss: light ? 0.5 : 0.3 }, bar = { color: light ? paint.second : col.silver, gloss: 0.5 };
  const mouth = rect(-0.815, 0.862, 0.815, 1.158, 0.05, 5);
  kit.add(onFront(panel(rect(-WING + 0.004, 0.72, WING - 0.004, nt - 0.003), { holes: [mouth], depth: 0.06, bevel: 0.026, segments: 3, back: true }), NOSE + 0.058), skin);
  kit.add(box(2 * WING - 0.05, 0.46, 0.03, 0.002).move(0, 0.945, NOSE + 0.075), dark);
  kit.both(box(0.007, 0.055, 0.004, 0.001).move(0.697, nt - 0.034, NOSE - 0.002), dark); // bonnet shut line round the nose

  // One rectangular panel: a round lamp at either end, and a bar right across.
  const LX = 0.625, Y = 1.01, R = 0.127;
  const up = rect(-0.47, Y + 0.036, 0.47, 1.128, 0.014, 2), low = rect(-0.47, 0.892, 0.47, Y - 0.036, 0.014, 2);
  kit.add(onFront(panel(grow(mouth, 0.004), { holes: [up, low, circle(R, 32, -LX, Y), circle(R, 32, LX, Y)], depth: 0.04, bevel: 0.009, segments: 2 }), NOSE + 0.042), grille);
  kit.add(onFront(panel(grow(mouth, 0.01), { depth: 0.008 }), NOSE + 0.066), { color: 0x121016 });
  // Slanted slots behind the openings.
  const mesh = new Soup();
  for (let i = -8; i <= 8; i++) for (const [y, t] of [[1.087, 0.35], [0.933, -0.35]]) mesh.add(box(0.011, 0.11, 0.016, 0.003).rotZ(t).move(i * 0.056, y, NOSE + 0.034));
  for (const y of [1.087, 0.933]) mesh.add(box(0.95, 0.009, 0.014, 0.003).move(0, y, NOSE + 0.036));
  kit.add(mesh, { color: 0x4a4750 });
  // The bar.
  kit.add(onFront(panel(rect(-0.495, Y - 0.03, 0.495, Y + 0.03, 0.008, 2), { depth: 0.022, bevel: 0.008, segments: 2, back: true }), NOSE + 0.006), bar);

  const led = { color: 0xfbf6ea, gloss: 0.5, head: true, crease: 60 };
  for (const s of [-1, 1]) {
    const x = s * LX, put = (p: P2[], n = 32) => onFront(lathe(p, n).move(x, Y, 0), NOSE + 0.01);
    kit.add(put([[R, -0.03], [R, 0.014], [R - 0.005, 0.02], [R - 0.013, 0.02], [R - 0.016, 0.008], [R - 0.018, -0.02]]), { color: light ? 0x2e2c34 : col.steel, gloss: 0.5, crease: 65 });
    kit.add(put([[R - 0.017, -0.012], [R - 0.022, 0.006], [R - 0.037, 0.006], [R - 0.04, -0.012]]), led); // the glowing ring
    kit.add(put([[R - 0.039, -0.004], [R - 0.05, -0.012], [0, -0.012]]), { color: 0x7f8894, gloss: 0.8 });
    for (const k of [-1, 1]) { // projector lens above and below the bar
      kit.add(onFront(panel(poly([[x - 0.062, Y + k * 0.021, 0.004], [x + 0.062, Y + k * 0.021, 0.004], [x + 0.036, Y + k * 0.072, 0.02], [x - 0.036, Y + k * 0.072, 0.02]], 3), { depth: 0.014, bevel: 0.006 }), NOSE + 0.022), { color: 0xdfe6ee, gloss: 0.8, head: true });
    }
    // The light bar cuts the lamp in half and runs on to the edge of the panel.
    kit.add(onFront(panel(rect(x - R + 0.004, Y - 0.0135, x + R - 0.004, Y + 0.0135, 0.005, 2), { depth: 0.032, bevel: 0.006, segments: 2 }), NOSE + 0.022), led);
    kit.add(onFront(panel(rect(s > 0 ? x + R + 0.004 : -0.8, Y - 0.0135, s > 0 ? 0.8 : x - R - 0.004, Y + 0.0135, 0.005, 2), { depth: 0.012, bevel: 0.004 }), NOSE + 0.004), led);
  }
}

function glasshouse(kit: Kit) {
  const X = cabinHalf(BELT), YB = 1.2;
  const post = (y: number, o: number) => screenZ(y) + o;
  // Painted windscreen pillars, then the dark top: frameless door glass, a pillar and the big quarter window.
  kit.both(lean(onSide(panel([[post(YB, 0.05), YB], [post(YB, 0.112), YB], [post(EAVE, 0.112), EAVE], [post(EAVE, 0.05), EAVE]], { depth: 0.045, bevel: 0.012 }), X - 0.045)), skin);
  const shell: P2[] = [[post(YB, 0.118), YB], [rearZ(YB) - 0.056, YB], [rearZ(EAVE) - 0.056, EAVE], [post(EAVE, 0.118), EAVE]];
  kit.both(lean(onSide(panel(shell, { holes: [doorWindow, quarterWindow], depth: 0.04, bevel: 0.01 }), X - 0.043)), top);
  kit.both(lean(onSide(panel(rect(B - 0.005, 1.28, B + 0.005, EAVE), { depth: 0.002 }), X - 0.004)), dark);
  const liner: P2[] = [[post(1.12, 0.03), 1.12], [rearZ(1.12) - 0.03, 1.12], [rearZ(EAVE) - 0.03, EAVE], [post(EAVE, 0.03), EAVE]];
  kit.both(lean(onSide(panel(liner, { holes: [grow(doorWindow, -0.012), grow(quarterWindow, -0.02)], depth: 0.03, bevel: 0.005, back: true }), X - 0.062)), dark);
  for (const w of [doorWindow, quarterWindow]) { const p = lean(onSide(panel(grow(w, -0.008), { depth: 0.001 }), X - 0.042)); panes.push(p, p.mirrored()); }

  // Flat windscreen.
  const screen = across(1.3, 1.735, 0.066, 0.035);
  kit.add(onScreen(panel(across(1.18, EAVE, 0), { holes: [screen], depth: 0.055, bevel: 0.014, segments: 2, back: true }), -0.055), skin);
  kit.add(onScreen(panel(across(1.18, EAVE, 0.03), { holes: [grow(screen, -0.022)], depth: 0.034, bevel: 0.005, back: true }), -0.064), dark);
  panes.push(onScreen(panel(grow(screen, -0.01), { depth: 0.001 }), -0.036));
  for (const x of [-0.56, 0.06]) {
    kit.add(onScreen(new Soup().add(tube([[x, 1.268, 0.008], [x + 0.08, 1.318, 0.016], [x + 0.4, 1.332, 0.012]], 0.0075, 6), box(0.5, 0.017, 0.013, 0.004).rotZ(0.02).move(x + 0.36, 1.335, 0)), -0.028), dark);
    kit.add(onScreen(rod(0.016, 0.03, 8).move(x, 1.268, 0), 0), dark);
  }
}

function roof(kit: Kit) {
  const zf = screenZ(EAVE) - 0.012, zr = rearZ(EAVE) + 0.004, hw = cabinHalf(EAVE) + 0.006;
  const plan = (o: number, k = 0.06): P2[] => grow(poly([[-hw, zf, k], [hw, zf, k], [hw, zr, k], [-hw, zr, k]]), o);
  kit.add(onTop(panel(plan(0.004), { depth: 0.012, back: true }), EAVE - 0.01), dark);
  kit.add(onTop(panel(plan(0.016), { depth: 0.022, bevel: 0.008, segments: 2, back: true }), EAVE), top); // drip edge
  kit.add(onTop(panel(plan(0), { depth: ROOF - 0.012 - EAVE - 0.01, bevel: 0.036, segments: 4 }), EAVE + 0.01), top);
  // Lift-out panels: two over the front seats, one behind.
  const y = ROOF - 0.014, field = (a: number, b: number, c: number, d: number, r = 0.035) => kit.add(onTop(panel(rect(a, b, c, d, r), { depth: 0.014, bevel: 0.01, segments: 2 }), y), top);
  field(-hw + 0.055, zf + 0.075, -0.012, B - 0.02); field(0.012, zf + 0.075, hw - 0.055, B - 0.02);
  for (const x of [-0.47, -0.157, 0.157, 0.47]) field(x - 0.135, B + 0.06, x + 0.135, zr - 0.1);
  kit.add(onTop(panel(rect(-hw + 0.02, B + 0.014, hw - 0.02, B + 0.026), { depth: 0.003 }), y - 0.0005), dark);
  // High brake lamp under the back lip.
  kit.add(onRear(panel(rect(-0.62, EAVE - 0.012, 0.62, EAVE + 0.018, 0.01, 2), { depth: 0.045, bevel: 0.01, back: true }), zr - 0.01), top);
  kit.add(onRear(panel(rect(-0.16, EAVE - 0.004, 0.16, EAVE + 0.01, 0.004, 2), { depth: 0.006, bevel: 0.002 }), zr + 0.034), { color: col.red, tail: true, gloss: 0.5 });
  kit.add(onTop(panel(plan(-0.05), { depth: 0.01 }), EAVE - 0.02).flip(), { color: 0x57525c }); // headliner
}

function gate(kit: Kit) {
  const G = 0.645, low = 0.64;
  // Corners with the lamps, and the side-hinged gate between them.
  const corner = poly([[G + 0.006, low], [WING, low], [WING, SHOULDER - 0.01, 0.03], [HALF, SHOULDER], [HALF, BELT], [G + 0.006, BELT]]);
  kit.both(onRear(panel(corner, { depth: 0.055, bevel: 0.022, segments: 3, back: true }), TAIL - 0.055), skin);
  kit.add(onRear(panel(rect(-G, low, G, BELT, 0.015, 2), { depth: 0.055, bevel: 0.014, segments: 2, back: true }), TAIL - 0.055), skin);
  kit.both(onRear(panel(rect(G - 0.006, low + 0.01, G + 0.014, BELT - 0.012), { depth: 0.03 }), TAIL - 0.042), dark);
  kit.add(box(2 * HALF - 0.02, 0.58, 0.05, 0.002).move(0, 0.92, TAIL - 0.075), dark);
  kit.add(onTop(panel(rect(-HALF + 0.03, TAIL - 0.08, HALF - 0.03, TAIL - 0.012), { depth: 0.02 }), BELT - 0.021), skin);

  // Upper: a big pane in the dark top.
  const w = across(1.315, 1.735, 0.12, 0.04);
  kit.add(onGate(panel(across(1.2, EAVE, 0), { holes: [w], depth: 0.055, bevel: 0.012, segments: 2, back: true }), -0.055), top);
  kit.add(onGate(panel(across(1.12, EAVE, 0.03), { holes: [grow(w, -0.02)], depth: 0.03, bevel: 0.005, back: true }), -0.066), dark);
  panes.push(onGate(panel(grow(w, -0.01), { depth: 0.001 }), -0.038));
  kit.both(onGate(box(0.05, 0.05, 0.02, 0.006).move(0.5, 1.752, 0), 0.006), dark); // hinges of the pane
  kit.add(onGate(rod(0.02, 0.035, 10).move(-0.34, 1.33, 0), -0.02), dark);
  kit.add(onGate(box(0.36, 0.014, 0.012, 0.003).rotZ(0.12).move(-0.18, 1.36, 0), -0.024), dark);

  // Upright lamps: a red L that glows, clear and amber blocks in its elbow.
  kit.both(onRear(panel(rect(0.69, 0.765, 0.872, 1.172, 0.022, 3), { depth: 0.03, bevel: 0.01, segments: 2 }), TAIL - 0.004), { color: 0x232028 });
  const L = poly([[0.71, 0.785, 0.008], [0.853, 0.785, 0.012], [0.853, 1.152, 0.012], [0.8, 1.152, 0.008], [0.8, 0.84, 0.004], [0.71, 0.84, 0.008]], 3);
  kit.both(onRear(panel(L, { depth: 0.022, bevel: 0.009, segments: 2 }), TAIL + 0.02), { color: 0xd0291f, gloss: 0.5, tail: true });
  kit.both(onRear(panel(rect(0.71, 0.852, 0.788, 0.935, 0.006, 2), { depth: 0.012, bevel: 0.005 }), TAIL + 0.022), { color: col.lens, gloss: 0.5 });
  kit.both(onRear(panel(rect(0.71, 0.947, 0.788, 1.152, 0.006, 2), { depth: 0.012, bevel: 0.005 }), TAIL + 0.022), { color: 0x3d2429, gloss: 0.5 });

  // Hinges on the right, handle on the left.
  for (const y of [0.74, 1.19]) {
    kit.add(onRear(panel(rect(G - 0.13, y - 0.032, G + 0.032, y + 0.032, 0.012, 2), { depth: 0.018, bevel: 0.006 }), TAIL - 0.002), trim);
    kit.add(rod(0.017, 0.085, 10).rotX(-Math.PI / 2).move(G + 0.005, y - 0.0425, TAIL + 0.02), trim);
  }
  kit.add(onRear(panel(rect(-0.62, 1.207, -0.44, 1.25, 0.012, 2), { depth: 0.01, bevel: 0.004 }), TAIL - 0.002), dark);
  // Plate, low on the left.
  kit.add(onRear(panel(rect(-0.625, 0.66, -0.305, 0.775, 0.012, 2), { depth: 0.012, bevel: 0.004 }), TAIL - 0.001), dark);
  kit.add(onRear(panel(rect(-0.612, 0.672, -0.318, 0.763, 0.008, 2), { depth: 0.006, bevel: 0.002 }), TAIL + 0.01), { color: 0xe6dcc6 });

  // Carrier for the spare.
  const [sx, sy, sz] = SPARE, back = sz - 0.15;
  kit.add(onRear(panel(poly([[sx - 0.2, sy - 0.24, 0.03], [sx + 0.42, sy - 0.24, 0.03], [sx + 0.42, sy - 0.12, 0.03], [sx + 0.16, sy + 0.1, 0.03], [sx - 0.16, sy + 0.1, 0.03], [sx - 0.2, sy - 0.12, 0.03]]), { depth: 0.03, bevel: 0.01, back: true }), TAIL), trim);
  kit.add(onRear(rod(0.14, back - TAIL + 0.03, 18, 0.012).move(sx, sy, 0), TAIL + 0.02), { ...trim, crease: 60 });
}

function furniture(kit: Kit) {
  // Door handles: a black grip over a dished plate.
  const hz = B - 0.14;
  kit.both(onSide(panel(rect(hz - 0.1, 1.076, hz + 0.09, 1.132, 0.02, 3), { depth: 0.008, bevel: 0.004 }), HALF - 0.002), dark);
  kit.both(tube([[HALF + 0.002, 1.105, hz - 0.09], [HALF + 0.034, 1.108, hz - 0.066], [HALF + 0.034, 1.108, hz + 0.055], [HALF + 0.002, 1.105, hz + 0.076]], [0.008, 0.015]), trim);
  // Exposed door hinges.
  for (const y of [0.76, 1.09]) {
    kit.both(onSide(panel(rect(A - 0.012, y - 0.026, A + 0.085, y + 0.026, 0.01, 2), { depth: 0.016, bevel: 0.005 }), HALF - 0.002), skin);
    kit.both(rod(0.015, 0.075, 10).rotX(-Math.PI / 2).move(HALF + 0.018, y - 0.0375, A + 0.004), trim);
  }
  // Mirrors stand on the cowl, so they stay when the doors come off.
  const mz = -0.6;
  kit.both(tube([[0.83, 1.262, mz - 0.03], [0.9, 1.3, mz - 0.02], [0.99, 1.33, mz]], [0.03, 0.017]), trim);
  kit.both(onFront(panel(rect(0.93, 1.315, 1.12, 1.47, 0.03, 4), { depth: 0.09, bevel: 0.03, segments: 3, back: true }), mz + 0.045), trim);
  kit.both(onRear(panel(rect(0.946, 1.33, 1.104, 1.456, 0.02, 3), { depth: 0.004 }), mz + 0.044), chrome);
}

function interior(kit: Kit) {
  const seat = { color: col.seat }, inlay = { color: col.seatIn }, dash = { color: 0x2c2831 };
  for (const x of [-0.39, 0.39]) {
    kit.add(box(0.5, 0.16, 0.5, 0.045).move(x, 1.12, 0.1), seat);
    kit.add(box(0.48, 0.52, 0.13, 0.045).rotX(0.2).move(x, 1.38, 0.39), seat);
    kit.add(box(0.28, 0.42, 0.14, 0.03).rotX(0.2).move(x, 1.36, 0.38), inlay);
    kit.add(box(0.26, 0.13, 0.08, 0.03).rotX(0.2).move(x, 1.665, 0.45), seat);
  }
  kit.add(box(1.3, 0.4, 0.13, 0.04).rotX(0.16).move(0, 1.33, 1.2), seat);
  kit.both(box(0.4, 0.3, 0.14, 0.03).rotX(0.16).move(0.36, 1.33, 1.192), inlay);
  // Upright dash with a big screen, and the padded cage behind the seats.
  kit.add(box(1.5, 0.2, 0.22, 0.025).move(0, 1.24, -0.52), dash);
  kit.add(box(0.36, 0.17, 0.03, 0.01).move(0.02, 1.4, -0.44), { color: 0x141218 });
  kit.add(box(0.32, 0.135, 0.004, 0.001).move(0.02, 1.4, -0.424), { color: 0x47788c });
  kit.add(box(0.32, 0.12, 0.05, 0.015).move(-0.39, 1.38, -0.47), dash);
  const ring: P3[] = circle(0.185, 22).map(([a, b]) => [a, b, 0]);
  kit.add(tube(ring, 0.0145, 6, [0, 0, 1], true).add(box(0.35, 0.045, 0.02, 0.008), box(0.045, 0.17, 0.02, 0.008).move(0, -0.09, 0), rod(0.052, 0.03, 12), rod(0.022, 0.24, 6).move(0, 0, -0.24)).rotX(-0.42).move(-0.39, 1.38, -0.27), { color: 0x16141a });
  const cage: P3[] = [[-0.7, 1.15, 0.62], [-0.655, 1.735, 0.62], [0.655, 1.735, 0.62], [0.7, 1.15, 0.62]];
  kit.add(tube(cage, 0.03, 8), dash);
  kit.both(tube([[0.655, 1.735, 0.62], [0.63, 1.72, 1.3], [0.68, 1.2, 1.75]], 0.028, 8), dash);
  kit.add(onScreen(box(0.22, 0.06, 0.02, 0.008).move(0, 1.69, -0.1).add(box(0.014, 0.014, 0.1, 0.002).move(0, 1.69, -0.055))), dash);
  // Rucksacks behind the bench.
  kit.add(box(0.44, 0.3, 0.34, 0.07).rotY(0.12).move(-0.32, 1.26, 1.62), { color: 0x4d7a72 });
  kit.add(box(0.5, 0.24, 0.36, 0.05).move(0.3, 1.23, 1.62), { color: 0xc39c68 });
}
