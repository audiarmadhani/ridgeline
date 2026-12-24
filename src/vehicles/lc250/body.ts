import { box, circle, grow, Kit, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import {
  arch, AXLE, BELT, bonnetShape, cabinHalf, CLAD, colors, EAVE, FLARE, HALF, KICK, lean, NOSE, onScreen, onTailgate, rearZ, ROOF, screenZ, shell, SILL, tab, TAIL, without,
} from './dims';
import { buildFace } from './face';

const SKIN = 0.05, EDGE = 0.012, PILLAR = 0.065;
// Shut lines along the side.
const A = -0.735, B = 0.225, C = 1.03;

// Set by buildBody for the chosen paint: the body, and the roof.
let skin = { color: 0, gloss: 0.5 }, top = skin;
const dark = { color: colors.dark }, trim = { color: colors.trim }, strip = { color: colors.strip };
const piano = { color: 0x1b1a20, gloss: 0.5 }, chrome = { color: colors.chrome, gloss: 1 };

const glassPanes: Soup[] = [];
const W0 = 1.236, W1 = 1.762; // lower and upper edge of the side glass
const frontWindow = poly([[screenZ(W0) + 0.135, W0, 0.02], [B - 0.05, W0, 0.025], [B - 0.05, W1, 0.025], [screenZ(W1) + 0.135, W1, 0.03]]);
const rearWindow = poly([[B + 0.05, W0, 0.025], [0.72, W0, 0.05], [0.83, W0 + KICK, 0.05], [C - 0.03, W0 + KICK, 0.02], [C - 0.03, W1, 0.02], [B + 0.05, W1, 0.025]]);
const quarterWindow = poly([[C + 0.04, W0 + KICK, 0.02], [1.9, W0 + KICK, 0.11], [1.83, W1, 0.06], [C + 0.04, W1, 0.02]]);
const windows = [frontWindow, rearWindow, quarterWindow];

const across = (y0: number, y1: number, inset: number, r = 0): P2[] =>
  poly([[-cabinHalf(y0) + inset, y0, r], [cabinHalf(y0) - inset, y0, r], [cabinHalf(y1) - inset, y1, r], [-cabinHalf(y1) + inset, y1, r]]);

export function buildBody(kit: Kit, paint: Paint) {
  skin = { color: paint.main, gloss: 0.5 };
  top = { color: paint.second, gloss: 0.5 };
  glassPanes.length = 0;
  sides(kit);
  glasshouse(kit);
  tail(kit);
  roof(kit);
  bonnet(kit);
  buildFace(kit, skin);
  furniture(kit);
  interior(kit);
}

function sides(kit: Kit) {
  const f = arch(-AXLE, 0, CLAD), r = arch(AXLE, 0, CLAD);
  const front = NOSE + 0.1;
  const wing: P2[] = [[front, CLAD], ...f, [A - 0.004, CLAD], [A - 0.004, BELT], [front, BELT]];
  kit.both(shell(onSide(panel(wing, { depth: 0.24, bevel: 0.016, segments: 2, back: true }), HALF - 0.24)), skin);

  const i = r.findIndex(([z]) => z > C), split = (z: number): P2 => { const [p, q] = [r[i - 1], r[i]]; return [z, p[1] + ((q[1] - p[1]) * (z - p[0])) / (q[0] - p[0])]; };
  const frontDoor = rect(A + 0.004, CLAD, B - 0.004, BELT);
  const rearDoor: P2[] = [[B + 0.004, CLAD], ...r.slice(0, i), split(C - 0.004), [C - 0.004, BELT], [B + 0.004, BELT]];
  const quarter: P2[] = [[C + 0.004, BELT], split(C + 0.004), ...r.slice(i), [TAIL - PILLAR, CLAD], [TAIL - PILLAR, BELT]];
  for (const p of [frontDoor, rearDoor, quarter]) kit.both(shell(onSide(panel(p, { depth: SKIN, bevel: EDGE, segments: 2 }), HALF - SKIN)), skin);

  // Squared shoulders over the wheels: one broad chamfer around each arch, running into the panels.
  const blister = (c: number, a: number, b: number) => {
    const out = arch(c, 0.15, CLAD).map(([z, y]): P2 => [Math.min(b, Math.max(a, z)), y]);
    return shell(onSide(panel([...out, ...arch(c, 0.02, CLAD).reverse()], { depth: 0.04, bevel: 0.04 }).scale(1, 1, 0.75), HALF - 0.004));
  };
  kit.both(blister(-AXLE, front + 0.004, A - 0.006), skin);
  kit.both(without(blister(AXLE, 0, TAIL - 0.08), C - 0.004, C + 0.004), skin); // the rear one runs across the door's edge

  // Black flares, deep enough to line the wheel wells.
  for (const c of [-AXLE, AXLE]) {
    const inner = arch(c, -0.004), outer = arch(c, 0.066);
    kit.both(onSide(panel([...outer, ...inner.slice().reverse()], { depth: 0.44, bevel: 0.015, segments: 2, back: true }), FLARE - 0.44), trim);
  }
  // Cladding along the foot of the doors, and a dark filling behind every shut line.
  for (const [a, b] of [[-AXLE + 0.58, A - 0.003], [A + 0.003, B - 0.003], [B + 0.003, AXLE - 0.58]]) {
    kit.both(onSide(panel(rect(a, SILL + 0.02, b, CLAD - 0.004), { depth: SKIN, bevel: 0.008 }), HALF - SKIN - 0.004), trim);
    kit.both(onSide(panel(rect(a + 0.004, CLAD - 0.034, b - 0.004, CLAD - 0.008), { depth: 0.012, bevel: 0.006 }), HALF - 0.008), strip);
  }
  for (const [z, y1] of [[A, BELT - 0.01], [B, BELT - 0.01], [C, BELT - 0.01]]) kit.both(shell(onSide(panel(rect(z - 0.007, z === C ? 0.93 : SILL + 0.03, z + 0.007, y1), { depth: 0.03 }), HALF - 0.039)), dark);

  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [[-2.08, 0.6], ...arch(-AXLE, 0.012, 0.6), ...arch(AXLE, 0.012, 0.6), [2.31, 0.6], [2.31, 1.12], [-2.08, 1.08]];
  kit.add(onSide(panel(tub, { depth: 1.72, back: true }), -0.86), dark);
}

function glasshouse(kit: Kit) {
  const Y0 = 1.17, cabX = cabinHalf(BELT);
  const aPost = (y: number) => screenZ(y) + PILLAR + 0.012;
  const dPost = (y: number) => rearZ(y) - PILLAR;
  // Door frames are black, so the glass reads as one band; the panel behind the rear door is painted.
  const upper: [P2[], P2[], typeof skin][] = [
    [[[aPost(Y0), Y0], [B - 0.003, Y0], [B - 0.003, EAVE], [aPost(EAVE), EAVE]], frontWindow, piano],
    [rect(B + 0.003, Y0, C - 0.004, EAVE), rearWindow, piano],
    [[[C + 0.004, Y0], [dPost(Y0), Y0], [dPost(EAVE), EAVE], [C + 0.004, EAVE]], quarterWindow, skin],
  ];
  for (const [o, w, style] of upper) kit.both(lean(onSide(panel(o, { holes: [w], depth: 0.04, bevel: 0.009 }), cabX - 0.04)), style);
  kit.both(lean(onSide(panel(grow(quarterWindow, 0.016), { holes: [grow(quarterWindow, -0.003)], depth: 0.012, bevel: 0.003 }), cabX - 0.0095)), piano);
  for (const z of [B, C]) kit.both(lean(onSide(panel(rect(z - 0.007, Y0, z + 0.007, EAVE), { depth: 0.03 }), cabX - 0.0375)), dark);
  kit.both(lean(onSide(panel([[aPost(Y0) - 0.014, Y0], [aPost(Y0) + 0.004, Y0], [aPost(EAVE) + 0.004, EAVE], [aPost(EAVE) - 0.014, EAVE]], { depth: 0.03 }), cabX - 0.039)), dark);
  const liner: P2[] = [[aPost(1.1) - 0.03, 1.1], [dPost(1.1) + 0.03, 1.1], [dPost(EAVE) + 0.03, EAVE], [aPost(EAVE) - 0.03, EAVE]];
  kit.both(lean(onSide(panel(liner, { holes: windows.map((w) => grow(w, -0.02)), depth: 0.034, bevel: 0.005, back: true }), cabX - 0.05)), dark);
  kit.both(lean(onSide(panel(rect(0.815, W0 + 0.06, 0.85, W1 + 0.005), { depth: 0.024, bevel: 0.005 }), cabX - 0.034)), piano); // fixed pane in the rear door
  for (const w of windows) {
    const pane = lean(onSide(panel(grow(w, -0.01), { depth: 0.001 }), cabX - 0.03));
    glassPanes.push(pane, pane.mirrored());
  }

  // Upright windscreen, blacked out along its edges.
  const screen = across(1.262, 1.765, 0.075, 0.035);
  kit.add(onScreen(panel(across(1.15, EAVE + 0.004, 0), { holes: [grow(screen, 0.012)], depth: PILLAR, bevel: 0.016, segments: 2, back: true }), -PILLAR), skin);
  kit.add(onScreen(panel(across(1.15, EAVE, 0.03), { holes: [grow(screen, -0.022)], depth: 0.034, bevel: 0.005, back: true }), -0.055), dark);
  glassPanes.push(onScreen(panel(grow(screen, 0.0), { depth: 0.001 }), -0.02));
  for (const x of [-0.56, 0.1]) {
    const arm = tube([[x, 1.245, 0.0], [x + 0.06, 1.29, 0.012], [x + 0.36, 1.305, 0.01]], 0.0075, 6);
    kit.add(onScreen(new Soup().add(arm, box(0.5, 0.017, 0.012, 0.004).rotZ(0.03).move(x + 0.34, 1.307, 0)), -0.012), dark);
  }
}

function tail(kit: Kit) {
  const G = 0.655, yt = BELT + KICK, w = HALF - 0.035, z = TAIL - PILLAR;
  const low = (o: P2[], holes?: P2[][]) => onRear(panel(o, { holes, depth: PILLAR, bevel: 0.016, segments: 2, back: true }), z);
  // Tailgate with a recess for the plate, corners with the lamps let in.
  const recess = poly([[-0.3, 0.855, 0.02], [0.3, 0.855, 0.02], [0.34, 1.12, 0.02], [-0.34, 1.12, 0.02]]);
  kit.add(low(rect(-G, CLAD, G, yt), [recess]), skin);
  kit.add(onRear(panel(grow(recess, 0.006), { depth: 0.008 }), TAIL - 0.032), { ...skin, gloss: 0.5 });
  const LX = 0.715, L0 = 0.8, L1 = 1.135;
  kit.both(low([[G + 0.008, CLAD], [w, CLAD], [w, L0], [LX, L0], [LX, L1], [w, L1], [w, yt], [G + 0.008, yt]]), skin);
  // Vertical lamps, wrapped around the corner: black housing, red glass, two pale bars. `o` shrinks the plan.
  const lampPlan = (o: number): P2[] => poly([
    [LX + 0.006 + o, z - 0.05], [LX + 0.006 + o, TAIL + 0.02 - o, 0.012], [0.876 - o, TAIL + 0.006 - o, 0.03], [0.925 - o, TAIL - 0.09, 0.02], [0.925 - o, TAIL - 0.17 + o], [0.83, TAIL - 0.17 + o],
  ], 3);
  const slab = (o: number, y0: number, y1: number, b: number) => onTop(panel(lampPlan(o), { depth: y1 - y0, bevel: b, segments: 2, back: true }), y0);
  kit.both(slab(0, L0 + 0.004, L1 - 0.004, 0.012), piano);
  for (const [y0, y1] of [[0.822, 0.915], [1.022, 1.115]]) kit.both(slab(-0.007, y0, y1, 0.01), { color: colors.red, gloss: 0.5, tail: true });
  kit.both(slab(-0.004, 0.923, 1.014, 0.006), { color: 0x6e1a1a, gloss: 0.5, tail: true });
  for (const y of [0.946, 0.98]) kit.both(slab(-0.009, y, y + 0.014, 0.004), { color: 0xf0c9b8, gloss: 0.5, tail: true });

  // Hatch glass: one black sheet from post to post.
  const glass = across(1.365, 1.712, 0.1, 0.045), sheet = across(yt + 0.045, EAVE - 0.04, 0.052, 0.02);
  kit.add(onTailgate(panel(across(yt + 0.006, EAVE, 0), { holes: [grow(sheet, 0.006)], depth: PILLAR, bevel: 0.012, segments: 2, back: true }), -PILLAR), skin);
  kit.add(onTailgate(panel(sheet, { holes: [glass], depth: 0.03, bevel: 0.006, back: true }), -0.032), piano);
  kit.add(onTailgate(panel(across(1.12, EAVE, 0.03), { holes: [grow(glass, -0.02)], depth: 0.03, bevel: 0.005, back: true }), -0.066), dark);
  glassPanes.push(onTailgate(panel(grow(glass, -0.004), { depth: 0.001 }), -0.008));
  kit.both(box(0.062, 0.053, 0.09, 0.004).move(0.831, yt - 0.034, z - 0.005), skin); // backs the corner where side, tail and post meet
  // Shut lines.
  kit.both(onRear(panel(rect(G - 0.004, CLAD + 0.01, G + 0.012, yt - 0.01), { depth: 0.03 }), TAIL - 0.039), dark);
  kit.add(box(2 * cabinHalf(yt) - 0.03, 0.03, 0.03, 0.003).move(0, yt + 0.003, TAIL - 0.036), dark);
  kit.add(box(2 * w - 0.03, 0.56, 0.05, 0.002).move(0, 0.97, z - 0.03), dark);

  // Black grip bar over a blank plate, wiper, high lamp.
  kit.add(box(0.74, 0.042, 0.03, 0.008).move(0, 1.128, TAIL + 0.004), piano);
  kit.add(box(0.36, 0.122, 0.012, 0.004).move(0, 0.985, TAIL - 0.016), dark);
  kit.add(box(0.335, 0.1, 0.01, 0.003).move(0, 0.985, TAIL - 0.01), { color: 0xe6dcc6 });
  kit.add(onTailgate(rod(0.022, 0.03, 12).move(0.06, 1.345, 0), -0.004), dark);
  kit.add(onTailgate(tube([[0.06, 1.345, 0.02], [0.0, 1.365, 0.018], [-0.2, 1.39, 0.014]], 0.009, 6)), dark);
  kit.add(onTailgate(box(0.42, 0.016, 0.014, 0.004).rotZ(-0.06).move(-0.2, 1.395, 0.006)), dark);
}

function roof(kit: Kit) {
  const zf = screenZ(EAVE) - 0.006, zr = rearZ(EAVE) - 0.002, hw = cabinHalf(EAVE) + 0.006;
  const plan = (o: number, k = 0.06) => grow(poly([[-hw + 0.02, zf, k], [hw - 0.02, zf, k], [hw, zf + 0.2, 0.1], [hw, zr, k], [-hw, zr, k], [-hw, zf + 0.2, 0.1]]), o);
  kit.add(onTop(panel(plan(-0.004), { depth: 0.012, back: true }), EAVE - 0.006), dark);
  // The light skin wraps down to the glass and rolls over at the edge.
  kit.add(onTop(panel(plan(0.008), { depth: ROOF - EAVE - 0.004, bevel: 0.058, segments: 5 }), EAVE + 0.004), top);
  // Two long flat lands with a shallow channel between them.
  for (const x of [-0.31, 0.31]) kit.add(onTop(panel(rect(x - 0.235, zf + 0.2, x + 0.235, zr - 0.14, 0.05, 3), { depth: 0.012, bevel: 0.01 }), ROOF - 0.002), top);
  // Lip over the hatch, with the high lamp in it.
  const lip = poly([[-0.765, zr - 0.09, 0.02], [0.765, zr - 0.09, 0.02], [0.75, zr + 0.1, 0.07], [-0.75, zr + 0.1, 0.07]]);
  kit.add(onTop(panel(lip, { depth: 0.046, bevel: 0.016, segments: 2, back: true }), ROOF - 0.062).map((x, y, z) => [x, y - (z - zr) * 0.05, z]), top);
  kit.add(box(0.3, 0.014, 0.012, 0.003).move(0, ROOF - 0.046, zr + 0.098), { color: colors.red, gloss: 0.5, tail: true });
  kit.add(onTop(panel(plan(-0.06), { depth: 0.01 }), EAVE - 0.02).flip(), { color: 0x77706c }); // headliner
  // Fin aerial.
  kit.add(onSide(panel(poly([[1.93, 0], [2.1, 0], [2.085, 0.05, 0.012], [2.05, 0.055, 0.012]], 2), { depth: 0.026, bevel: 0.011, segments: 2, back: true }), -0.013).move(0, ROOF - 0.004, 0), top);
}

function bonnet(kit: Kit) {
  const y = BELT + 0.012, back = -0.9, W = 0.79, front = NOSE - 0.012;
  // The middle lies low between two broad flat shoulders.
  kit.add(bonnetShape(onTop(panel(poly([[-W, front, 0.02], [W, front, 0.02], [W, back, 0.02], [-W, back, 0.02]]), { depth: 0.035, bevel: 0.018, segments: 3 }), y - 0.035)), skin);
  kit.both(bonnetShape(onTop(panel(poly([[0.35, front + 0.075, 0.03], [W - 0.035, front + 0.075, 0.03], [W - 0.03, back - 0.02, 0.02], [0.46, back - 0.02, 0.02]], 3), { depth: 0.05, bevel: 0.05, segments: 1 }).map((u, v, d) => [u, v, d * 0.6]), y - 0.002)), skin);
  // Dark gap to the wings, whose tops lie outside it.
  kit.both(bonnetShape(onTop(panel(rect(W - 0.01, front + 0.03, W + 0.016, back + 0.01), { depth: 0.02 }), BELT - 0.018)), dark);
  // Cowl.
  kit.add(onTop(panel(rect(-W, back + 0.006, W, -0.77), { depth: 0.05, bevel: 0.006 }), BELT - 0.045), trim);
  for (let i = 0; i < 17; i++) kit.add(tab(0.05, 0.05, 0.004).rotX(Math.PI / 2).move(-0.64 + i * 0.08, BELT + 0.005, back + 0.05), dark);
}

function furniture(kit: Kit) {
  // Handles: a black bar over a dished cup.
  for (const z of [B - 0.15, C - 0.26]) { // the rear one just ahead of the arch
    kit.both(shell(onSide(panel(rect(z - 0.045, 1.015, z + 0.045, 1.083, 0.03, 4), { depth: 0.003 }), HALF - 0.001)), dark);
    kit.both(onSide(panel(rect(z - 0.1, 1.036, z + 0.1, 1.064, 0.013, 3), { depth: 0.03, bevel: 0.01, segments: 2, back: true }), HALF), piano);
  }
  // Tall mirrors on a foot at the corner of the door glass.
  const mz = screenZ(1.3) + 0.17;
  kit.both(box(0.16, 0.05, 0.07, 0.012).move(0.905, 1.262, mz + 0.01), trim);
  kit.both(onFront(panel(poly([[0.93, 1.245, 0.03], [1.105, 1.255, 0.045], [1.1, 1.455, 0.045], [0.94, 1.455, 0.03]], 3), { depth: 0.1, bevel: 0.03, segments: 2, back: true }), mz + 0.05), piano);
  kit.both(onRear(panel(rect(0.95, 1.275, 1.085, 1.435, 0.02, 3), { depth: 0.004 }), mz + 0.049), chrome);
  // Fuel flap on the left.
  kit.add(shell(onSide(panel(rect(2.045, 0.95, 2.175, 1.09, 0.02, 3), { depth: 0.002 }), HALF)).mirrored(), dark);
  kit.add(shell(onSide(panel(rect(2.05, 0.955, 2.17, 1.085, 0.016, 3), { depth: 0.007, bevel: 0.003 }), HALF)).mirrored(), skin);
  // Side repeaters behind the front wheels.
  kit.both(shell(onSide(panel(poly([[-0.83, 1.1, 0.006], [-0.765, 1.1, 0.006], [-0.765, 1.14, 0.006], [-0.845, 1.14, 0.006]], 2), { depth: 0.014, bevel: 0.004 }), HALF - 0.002)), { color: colors.amber, gloss: 0.5 });
}

function interior(kit: Kit) {
  const seat = { color: colors.cloth }, dash = { color: 0x2c2831 }, side = { color: 0x5f5247 };
  for (const x of [-0.4, 0.4]) {
    kit.add(box(0.52, 0.16, 0.5, 0.04).move(x, 1.08, 0.02), seat);
    kit.add(box(0.5, 0.52, 0.13, 0.04).rotX(0.16).move(x, 1.34, 0.3), seat);
    for (const e of [-0.22, 0.22]) kit.add(box(0.1, 0.48, 0.14, 0.03).rotX(0.16).move(x + e, 1.34, 0.295), side);
    kit.add(box(0.28, 0.13, 0.08, 0.03).rotX(0.16).move(x, 1.655, 0.35), seat);
  }
  kit.add(box(1.4, 0.44, 0.13, 0.04).rotX(0.16).move(0, 1.3, 1.12), seat);
  for (const x of [-0.45, 0.45]) kit.add(box(0.26, 0.12, 0.08, 0.03).rotX(0.16).move(x, 1.58, 1.17), side);
  // Flat dash with a screen standing on it.
  kit.add(box(1.56, 0.13, 0.26, 0.02).move(0, 1.19, -0.58), dash);
  kit.add(box(0.36, 0.17, 0.025, 0.01).move(0, 1.32, -0.5), { color: 0x16141a, gloss: 0.5 });
  kit.add(box(0.38, 0.1, 0.1, 0.02).move(-0.4, 1.29, -0.53), dash);
  kit.add(box(0.26, 0.2, 0.8, 0.03).move(0, 1.1, -0.1), dash);
  const ring: P3[] = circle(0.19, 22).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.015, 6, [0, 0, 1], true).add(box(0.36, 0.04, 0.02, 0.008), box(0.04, 0.17, 0.02, 0.008).move(0, -0.09, 0), rod(0.055, 0.03, 12));
  kit.add(wheel.rotX(-0.4).move(-0.4, 1.34, -0.3), { color: 0x16141a });
  kit.add(onScreen(box(0.24, 0.06, 0.02, 0.008).move(0, 1.7, -0.1)), dash);
  // Two boxes and a rug in the boot.
  kit.add(box(0.6, 0.26, 0.5, 0.03).move(0.32, 1.22, 1.72), { color: 0x4a5a63 });
  kit.add(box(0.62, 0.05, 0.52, 0.02).move(0.32, 1.36, 1.72), { color: 0x39454c });
  kit.add(box(0.6, 0.16, 0.5, 0.05).move(-0.36, 1.17, 1.7), { color: 0xa85a40 });
  kit.add(box(0.54, 0.1, 0.46, 0.04).move(-0.36, 1.3, 1.7), { color: 0xd8c39a });
}

/** All window panes as one soup. Call after buildBody. */
export const glassSoup = () => new Soup().add(...glassPanes);
