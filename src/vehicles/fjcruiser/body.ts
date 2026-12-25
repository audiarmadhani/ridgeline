import { bend, box, circle, grow, Kit, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import { arch, AXLE, bar, BELT, cabin, col, EAVE, FLARE, follow, HALF, legAt, onScreen, pane, screenZ, sheet, SILL, skin, slice, TAIL, tail, uAt } from './shape';

// Shut lines: door front, front door to half door, half door to quarter.
const A = -0.7, B = 0.3, C = 0.8, C_TOP = 0.752;
const CLAD = 0.9; // black plastic up to here at the back
const GATE = 0.62;

const doorWindow = poly([[screenZ(1.29) + 0.125, 1.29, 0.03], [B - 0.052, 1.29, 0.03], [B - 0.052, 1.652, 0.03], [screenZ(1.652) + 0.118, 1.652, 0.035]], 3);
const halfWindow = poly([[B + 0.05, 1.29, 0.03], [0.712, 1.29, 0.05], [0.668, 1.652, 0.07], [B + 0.05, 1.652, 0.03]], 3);
const quarterWindow = poly([[1.38, 1.312, 0.045], [1.93, 1.312, 0.05], [1.93, 1.64, 0.05], [1.34, 1.64, 0.045]], 3);
const gateWindow = poly([[-0.572, 1.275, 0.05], [0.572, 1.275, 0.05], [0.572, 1.645, 0.05], [-0.572, 1.645, 0.05]], 3);
const screen = poly([[-0.74, 1.245, 0.04], [0.74, 1.245, 0.04], [0.668, 1.652, 0.05], [-0.668, 1.652, 0.05]], 3);

/** Everything from the windscreen back. Returns the window panes. */
export function buildBody(kit: Kit, paint: Paint): Soup {
  const main = { color: paint.main, gloss: 0.5 }, white = { color: paint.second, gloss: 0.5 };
  const dark = { color: col.dark }, trim = { color: col.trim }, silver = { color: col.silver, gloss: 0.5 };
  const glass = new Soup();
  const pair = (s: Soup) => glass.add(s, s.mirrored());

  // ---- doors -------------------------------------------------------------------------------------
  const front = (y: number) => screenZ(y) + 0.062;
  const door = poly([[A + 0.004, SILL, 0.02], [B - 0.004, SILL, 0.02], [B - 0.004, EAVE], [front(EAVE), EAVE], [front(1.215), 1.215], [A + 0.004, 1.192, 0.01]]);
  const half = poly([[B + 0.004, SILL, 0.02], [C - 0.004, SILL, 0.02], [C - 0.004, BELT], [C_TOP - 0.004, EAVE], [B + 0.004, EAVE]]);
  const end = uAt(GATE + 0.005);
  const over = arch(AXLE, 0, SILL).slice(1, -1);
  const quarter: P2[] = [[C + 0.004, SILL], [AXLE - legAt(SILL), SILL], ...over, [AXLE + legAt(CLAD), CLAD], [end, CLAD], [end, EAVE], [C_TOP + 0.004, EAVE], [C + 0.004, BELT]];
  for (const [o, w] of [[door, doorWindow], [half, halfWindow], [quarter, quarterWindow]] as const) {
    kit.both(skin(panel(o, { holes: [w], depth: 0.045, bevel: 0.011 }), -0.045), main);
    kit.both(skin(sheet(grow(w, 0.05), [grow(w, -0.016)]), -0.042), dark);
    pair(skin(pane(w), -0.038));
  }
  // Shut lines filled close to the surface.
  const seam = (z0: number, z1: number) => kit.both(skin(panel([[z0 - 0.008, SILL + 0.012], [z0 + 0.008, SILL + 0.012], [z0 + 0.008, BELT], [z1 + 0.008, EAVE - 0.004], [z1 - 0.008, EAVE - 0.004], [z0 - 0.008, BELT]], { depth: 0.03 }), -0.039), dark);
  seam(B, B); seam(C, C_TOP);
  kit.both(skin(panel(rect(A - 0.008, SILL + 0.012, A + 0.008, 1.18), { depth: 0.03 }), -0.039), dark);
  // Inner walls between the windows, so no panel shows its hollow back.
  const wall: P2[] = [[front(1.1) + 0.02, 1.06], [end, 1.06], [end, EAVE], [front(EAVE) + 0.01, EAVE]];
  kit.both(skin(sheet(wall, [doorWindow, halfWindow, quarterWindow].map((w) => grow(w, -0.016))), -0.066).flip(), dark);

  // Front door handles; the half doors open only from inside.
  kit.both(skin(panel(rect(0.075, 1.075, 0.255, 1.145, 0.03, 4), { depth: 0.004, bevel: 0.002 }), -0.001), dark);
  kit.both(tube(bend([[HALF - 0.01, 1.115, 0.09], [HALF + 0.035, 1.115, 0.1], [HALF + 0.035, 1.115, 0.23], [HALF - 0.01, 1.115, 0.24]], 0.025, 3), [0.008, 0.017]), silver);

  // ---- black plastic round the bottom ------------------------------------------------------------
  for (const c of [-AXLE, AXLE]) {
    const o = arch(c, 0.068, 0.53), i = arch(c, -0.004, 0.53);
    kit.both(follow(onSide(panel([...o, ...i.slice().reverse()], { depth: 0.45, bevel: 0.022, segments: 2 }), FLARE - 0.45)), trim);
    // pressed step round the flare
    kit.both(follow(onSide(panel([...arch(c, 0.09, 0.56), ...arch(c, 0.05, 0.56).slice().reverse()], { depth: 0.06, bevel: 0.012 }), HALF - 0.045)), trim);
  }
  const back: P2[] = [[AXLE + legAt(0.56), 0.56], [AXLE + legAt(CLAD), CLAD - 0.006], [end, CLAD - 0.006], [end, 0.56]];
  kit.both(skin(panel(back, { depth: 0.05, bevel: 0.01, segments: 2 }), -0.044), trim);
  kit.add(tail(panel(rect(-GATE - 0.002, 0.56, GATE + 0.002, CLAD - 0.006), { depth: 0.05, bevel: 0.01, segments: 2 }), -0.044), trim);
  kit.both(onSide(panel(rect(A - 0.12, 0.525, C + 0.05, SILL - 0.006, 0.012, 2), { depth: 0.24, bevel: 0.014, segments: 2, back: true }), HALF - 0.245), trim);

  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [[-1.93, 0.6], ...arch(-AXLE, 0.012, 0.6), ...arch(AXLE, 0.012, 0.6), [1.93, 0.6], [1.93, 1.09], [-1.93, 1.09]];
  kit.add(onSide(panel(tub, { depth: 1.5, back: true }), -0.75), dark);

  // ---- tail --------------------------------------------------------------------------------------
  kit.add(tail(panel(rect(-GATE, CLAD, GATE, EAVE, 0.012, 2), { holes: [gateWindow], depth: 0.045, bevel: 0.011 }), -0.045), main);
  kit.add(tail(sheet(grow(gateWindow, 0.04), [grow(gateWindow, -0.016)]), -0.042), dark);
  kit.add(tail(sheet(rect(-GATE - 0.04, 1.06, GATE + 0.04, EAVE), [grow(gateWindow, -0.016)]), -0.066).flip(), dark);
  glass.add(tail(pane(gateWindow), -0.038));
  kit.both(tail(panel(rect(GATE - 0.006, CLAD + 0.01, GATE + 0.012, EAVE - 0.004), { depth: 0.03 }), -0.039), dark);
  // Squared lamps that wrap the corners.
  const u0 = 1.825, u1 = uAt(GATE + 0.022), lampAt = (a: number, b: number, y0: number, y1: number, r: number) => rect(a, y0, b, y1, r, 3);
  kit.both(skin(panel(lampAt(u0 - 0.012, u1 + 0.006, 1.018, 1.212, 0.035), { depth: 0.012, bevel: 0.004 }), -0.002), dark);
  kit.both(skin(panel(lampAt(u0, u1 - 0.006, 1.03, 1.2, 0.028), { depth: 0.024, bevel: 0.012, segments: 2 }), 0.002), { color: col.lamp, gloss: 0.5, tail: true });
  kit.both(skin(panel(lampAt(u1 - 0.115, u1 - 0.024, 1.052, 1.108, 0.02), { depth: 0.008, bevel: 0.004 }), 0.024), { color: col.lens, gloss: 0.5 });
  kit.both(skin(panel(lampAt(u1 - 0.115, u1 - 0.024, 1.12, 1.178, 0.02), { depth: 0.008, bevel: 0.004 }), 0.024), { color: 0xd8483a, gloss: 0.5, tail: true });
  // Hinges on the left, latch on the right, wiper, high brake lamp, plate.
  for (const y of [0.965, 1.2]) {
    kit.add(tail(panel(rect(-GATE - 0.045, y - 0.024, -GATE + 0.075, y + 0.024, 0.01, 2), { depth: 0.014, bevel: 0.005 }), -0.002), dark);
    kit.add(rod(0.013, 0.06, 10).rotX(-Math.PI / 2).move(-GATE + 0.003, y - 0.03, TAIL + 0.014), dark);
  }
  kit.add(tail(panel(rect(0.345, 1.165, 0.505, 1.222, 0.018, 3), { depth: 0.012, bevel: 0.005 }), -0.002), dark);
  kit.add(box(0.12, 0.022, 0.018, 0.006).move(0.425, 1.198, TAIL - 0.004), silver);
  kit.add(tail(rod(0.02, 0.03, 12).move(0.3, 1.262, 0), -0.01), dark);
  kit.add(tail(tube([[0.3, 1.262, 0.018], [0.16, 1.3, 0.014], [0.02, 1.318, -0.004]], 0.007, 6)), dark);
  kit.add(tail(box(0.44, 0.014, 0.014, 0.004).rotZ(-0.05).move(0.06, 1.314, 0), -0.018), dark);
  kit.add(tail(panel(rect(-0.13, 1.658, 0.13, 1.684, 0.008, 2), { depth: 0.014, bevel: 0.005 }), -0.002), { color: col.lamp, gloss: 0.5, tail: true });
  kit.add(tail(panel(rect(0.235, 0.772, 0.565, 0.868, 0.01, 2), { depth: 0.012, bevel: 0.004 }), 0.004), dark);
  kit.add(tail(panel(rect(0.245, 0.782, 0.555, 0.858, 0.008, 2), { depth: 0.006, bevel: 0.002 }), 0.015), { color: 0xe6dcc6 });

  // ---- windscreen --------------------------------------------------------------------------------
  const across = (y0: number, y1: number, o: number, r = 0) => poly([[-cabin(y0) + o, y0, r], [cabin(y0) - o, y0, r], [cabin(y1) - o, y1, r], [-cabin(y1) + o, y1, r]]);
  kit.add(onScreen(panel(across(1.175, EAVE, 0.003), { holes: [screen], depth: 0.055, bevel: 0.016, segments: 3, back: true }), -0.055), main);
  kit.add(onScreen(panel(across(1.18, EAVE - 0.01, 0.03), { holes: [grow(screen, -0.018)], depth: 0.02, bevel: 0.004, back: true }), -0.06), dark);
  glass.add(onScreen(pane(screen), -0.034));
  // Black cowl with a grille, and the three wipers.
  kit.add(onTop(panel(rect(-0.842, -0.73, 0.842, -0.575), { depth: 0.09, bevel: 0.006 }), 1.108), trim);
  for (let i = 0; i < 18; i++) kit.add(bar(0.016, 0.008, 0.05).move(-0.748 + i * 0.088, 1.2, -0.665), { color: col.grain });
  for (const x of [-0.7, -0.25, 0.2]) {
    kit.add(rod(0.018, 0.035, 10).rotX(-Math.PI / 2).move(x, 1.192, -0.632), dark);
    kit.add(onScreen(tube([[x, 1.228, 0.03], [x + 0.08, 1.268, 0.026], [x + 0.25, 1.318, 0.0]], 0.0075, 6)), dark);
    kit.add(onScreen(box(0.46, 0.017, 0.014, 0.004).rotZ(0.13).move(x + 0.25, 1.318, 0), -0.016), dark);
  }

  // ---- roof: a thick white lid that floats on a black gap ----------------------------------------
  const hw = cabin(EAVE), z0 = screenZ(EAVE), z1 = TAIL - 0.112;
  const plan = (o: number, r0 = 0.12, r1 = 0.15) => grow(poly([[-hw, z0 - 0.03, r0], [hw, z0 - 0.03, r0], [hw, z1, r1], [-hw, z1, r1]], 6), o);
  kit.add(onTop(panel(plan(-0.012), { depth: 0.036, back: true }), EAVE - 0.012), dark);
  const crown = (x: number, z: number) => 0.032 * (1 - ((z - 0.74) / 1.25) ** 2) + 0.022 * (1 - (x / 0.75) ** 2);
  const lid = (s: Soup) => slice(slice(s, 0, [-0.56, -0.5, 0, 0.5, 0.56]), 2, [z0 + 0.13, z0 + 0.2, 0.3, 1.1, z1 - 0.2, z1 - 0.13]).map((x, y, z) => {
    const k = Math.min(1, Math.max(0, (y - EAVE - 0.05) / 0.06));
    const inside = Math.min(1, Math.max(0, (0.56 - Math.abs(x)) / 0.06)) * Math.min(1, Math.max(0, (z - z0 - 0.13) / 0.07)) * Math.min(1, Math.max(0, (z1 - 0.13 - z) / 0.07));
    return [x, y + k * (crown(x, z) - 0.03 * inside), z];
  });
  kit.add(lid(onTop(panel(plan(0.03), { depth: 0.095, bevel: 0.062, segments: 4 }), EAVE + 0.02)), { ...white, crease: 40 });
  kit.add(onTop(sheet(plan(0.03)), EAVE + 0.02).flip(), white);
  // Low ribs in the dip.
  for (const x of [-0.375, -0.125, 0.125, 0.375]) {
    const rib = slice(onTop(panel(rect(x - 0.045, z0 + 0.27, x + 0.045, z1 - 0.27, 0.03, 2), { depth: 0.016, bevel: 0.012 })), 2, [0.3, 0.7, 1.1]);
    kit.add(rib.map((a, y, z) => [a, y + EAVE + 0.082 + crown(x, z), z]), white);
  }

  // ---- mirrors: big squared shells on a stalk ----------------------------------------------------
  const mz = -0.36;
  kit.both(tube(bend([[HALF - 0.03, 1.2, mz], [HALF + 0.09, 1.2, mz - 0.01], [HALF + 0.105, 1.31, mz - 0.01]], 0.05, 4), [0.018, 0.026], 4, [0, 0, 1]), dark);
  kit.both(onFront(panel(rect(HALF + 0.022, 1.27, HALF + 0.19, 1.485, 0.045, 3), { depth: 0.085, bevel: 0.035, segments: 3, back: true }), mz + 0.03), silver);
  kit.both(onRear(panel(rect(HALF + 0.034, 1.283, HALF + 0.178, 1.473, 0.034, 4), { depth: 0.005, bevel: 0.002 }), mz + 0.028), dark);
  kit.both(onRear(panel(rect(HALF + 0.044, 1.293, HALF + 0.168, 1.463, 0.028, 4), { depth: 0.003 }), mz + 0.032), { color: 0x9fb0c4, gloss: 0.5 });
  // Fuel flap on the right.
  kit.add(skin(panel(rect(1.5, 1.125, 1.67, 1.255, 0.025, 3), { depth: 0.003 }), -0.0005), dark);
  kit.add(skin(panel(rect(1.505, 1.13, 1.665, 1.25, 0.022, 3), { depth: 0.006, bevel: 0.003 }), 0), main);

  buildInterior(kit, paint);
  return glass;
}

function buildInterior(kit: Kit, paint: Paint) {
  const seat = { color: col.cloth }, pad = { color: col.insert }, dash = { color: 0x2a2730 }, main = { color: paint.main, gloss: 0.5 };
  for (const x of [-0.38, 0.38]) {
    kit.add(box(0.5, 0.15, 0.5, 0.05).move(x, 1.1, 0.02), seat);
    kit.add(box(0.3, 0.02, 0.4, 0.008).move(x, 1.177, 0.02), pad);
    kit.add(box(0.48, 0.44, 0.12, 0.05).rotX(0.16).move(x, 1.32, 0.3), seat);
    kit.add(box(0.28, 0.32, 0.02, 0.008).rotX(0.16).move(x, 1.33, 0.237), pad);
    kit.add(box(0.26, 0.12, 0.08, 0.03).rotX(0.16).move(x, 1.58, 0.345), seat);
  }
  kit.add(box(1.32, 0.36, 0.13, 0.05).rotX(0.16).move(0, 1.28, 1.08), seat);
  kit.add(box(1.32, 0.13, 0.42, 0.04).move(0, 1.1, 0.85), seat);
  // The dash carries a slab of body colour.
  kit.add(box(1.54, 0.14, 0.24, 0.03).move(0, 1.17, -0.42), dash);
  kit.add(box(1.5, 0.1, 0.03, 0.01).move(0, 1.17, -0.29), main);
  kit.add(box(0.34, 0.16, 0.05, 0.015).move(0, 1.18, -0.28), dash);
  kit.add(box(0.32, 0.07, 0.14, 0.02).move(-0.38, 1.26, -0.4), dash);
  for (const x of [-0.09, 0, 0.09]) kit.add(rod(0.026, 0.02, 12).move(x, 1.265, -0.36), { color: col.silver, gloss: 0.5 });
  const ring: P3[] = circle(0.185, 20).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.014, 6, [0, 0, 1], true).add(box(0.35, 0.035, 0.02, 0.008), box(0.035, 0.17, 0.02, 0.008).move(0, -0.09, 0), rod(0.055, 0.03, 12));
  kit.add(wheel.rotX(-0.42).move(-0.38, 1.31, -0.17), dash);
  kit.add(onScreen(box(0.22, 0.055, 0.02, 0.008).move(0, 1.6, -0.1).add(box(0.014, 0.014, 0.1, 0.002).move(0, 1.6, -0.055))), dash);
  // A duffel, a folded blanket and a box in the boot.
  kit.add(box(0.5, 0.26, 0.42, 0.03).move(-0.36, 1.2, 1.56), { color: 0x4d7a72 });
  kit.add(box(0.51, 0.045, 0.43, 0.015).move(-0.36, 1.35, 1.56), { color: 0x355852 });
  kit.add(box(0.56, 0.17, 0.42, 0.06).move(0.32, 1.17, 1.55), { color: 0xb9854f });
  kit.add(box(0.5, 0.08, 0.38, 0.035).move(0.32, 1.29, 1.55), { color: 0x9c4a3a });
}
