import { Color } from 'three/webgpu';
import { bend, box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import {
  arch, BAND, BED, BELT, between, bowed, c, CAB, cabHalf, CH0, CH1, cornerZ, crowned, DOOR0, DOOR1, EAVE, F, flank, FLOOR, HALF, hoodDrop,
  lean, legAt, NOSE, onBack, onScreen, parted, pinch, R, rearZ, screenZ, SILL, split, TAIL, tuck,
} from './dims';
import type { Paint } from '../types';

const dark = { color: c.dark }, trim = { color: c.trim }, chrome = { color: c.chrome, gloss: 1 };
/** Set by `buildBody`: the body colour, the second colour, and a shade of the first for the channel and the inside of the bed. */
let skin = { color: 0, gloss: 0.5 }, second = skin, inner = skin;
const SKIN = 0.05, EDGE = 0.012;

const panes: Soup[] = [];
/** All window panes as one soup. Call after `buildBody`. */
export const glass = () => new Soup().add(...panes);

/** Two-tone: the second colour above the bright moulding, the first below. For parts that end at the channel. */
function twoTone(kit: Kit, s: Soup) {
  const { above, below } = parted(s, BAND);
  kit.both(above, second).both(below, skin);
}

/** A flank panel from its (z, y) outline: lower skin, sunken channel, and the strip above it. */
function side(kit: Kit, outline: P2[], top = SKIN) {
  twoTone(kit, flank(onSide(panel(between(outline, 0, CH0), { depth: SKIN, bevel: EDGE, back: true }), HALF - SKIN)));
  kit.both(flank(onSide(panel(between(outline, CH0 - 0.02, CH1 + 0.02), { depth: 0.02 }), HALF - 0.046)), inner);
  const upper = onSide(panel(between(outline, CH1, BELT), { depth: top, bevel: top > SKIN ? 0.022 : EDGE, segments: top > SKIN ? 3 : 1, back: true }), HALF - top);
  kit.both(flank(upper.map((x, y, z) => [x, y > 1.32 ? y + hoodDrop(z) : y, z])), skin);
}

export function buildBody(kit: Kit, paint: Paint) {
  panes.length = 0;
  skin = { color: paint.main, gloss: 0.5 }; second = { color: paint.second, gloss: 0.5 };
  inner = { color: new Color(paint.main).multiplyScalar(0.62).getHex(), gloss: 0.5 };
  flanks(kit);
  cab(kit);
  bonnet(kit);
  nose(kit);
  bed(kit);
  tail(kit);
  furniture(kit);
  interior(kit);
}

function flanks(kit: Kit) {
  const f = arch(F, 0, 0.84, SILL), r = arch(R, 0, SILL, 0.76);
  side(kit, [[NOSE + 0.05, 0.84], ...f, [DOOR0 - 0.004, SILL], [DOOR0 - 0.004, BELT], [NOSE + 0.05, BELT]], 0.15);
  side(kit, rect(DOOR0 + 0.004, SILL, DOOR1 - 0.004, BELT));
  side(kit, rect(DOOR1 + 0.004, SILL, cornerZ(BELT), BELT));
  side(kit, [[BED, SILL], ...r, [TAIL - 0.055, 0.76], [TAIL - 0.055, BELT], [BED, BELT]], 0.08);

  // Rolled lips round the wheel openings, and dark liners reaching in behind them.
  for (const [at, a, b] of [[F, 0.84, SILL], [R, SILL, 0.76]]) {
    const ring = (o0: number, o1: number, y0: number, y1: number) => [...arch(at, o1, y0, y1), ...arch(at, o0, y0, y1).reverse()];
    kit.both(flank(onSide(panel(ring(-0.012, 0.03, a, b), { depth: 0.05, bevel: 0.012 }), HALF - 0.037)), skin);
    kit.both(onSide(panel(ring(-0.008, 0.012, 0.8, 0.8), { depth: at < 0 ? 0.46 : 0.3, back: true }), at < 0 ? 0.43 : 0.6), dark);
  }
  // Bright moulding along the foot of the cream band.
  const gap = legAt(BAND, 0.032), runs = [[NOSE + 0.07, F - gap], [F + gap, DOOR0 - 0.008], [DOOR0 + 0.008, DOOR1 - 0.008], [DOOR1 + 0.008, CAB - 0.11], [BED + 0.006, R - gap], [R + gap, TAIL - 0.065]];
  for (const [z0, z1] of runs) kit.both(flank(onSide(panel(rect(z0, BAND - 0.012, z1, BAND + 0.012), { depth: 0.02, bevel: 0.006 }), HALF - 0.008)), chrome);

  // Dark block that fills nose and cab behind the panels.
  const hollow = arch(F, 0.012, 0.86, SILL + 0.02);
  kit.add(onSide(panel([[NOSE + 0.09, 0.86], ...hollow, [CAB - 0.08, SILL + 0.02], [CAB - 0.08, 1.3], [NOSE + 0.09, 1.3]], { depth: 1.76, back: true }), -0.88), dark);
}

/** Outline across the car between two heights, following the lean of the sides. */
const span = (y0: number, y1: number, inset: number, r = 0): P2[] =>
  poly([[-cabHalf(y0) + inset, y0, r], [cabHalf(y0) - inset, y0, r], [cabHalf(y1) - inset, y1, r], [-cabHalf(y1) + inset, y1, r]]);

function cab(kit: Kit) {
  const Y0 = BELT - 0.012, post = (y: number) => screenZ(y) + 0.06;
  const win = poly([[post(1.43) + 0.05, 1.43, 0.03], [DOOR1 - 0.06, 1.43, 0.045], [DOOR1 - 0.06, 1.855, 0.05], [post(1.855) + 0.05, 1.855, 0.04]]);
  kit.both(lean(onSide(panel([[post(Y0), Y0], [DOOR1 - 0.004, Y0], [DOOR1 - 0.004, EAVE], [post(EAVE), EAVE]], { holes: [win], depth: 0.045, bevel: 0.012, segments: 2 }), HALF - 0.045)), skin);
  kit.both(lean(onSide(panel([[DOOR1 + 0.004, Y0], [cornerZ(Y0), Y0], [cornerZ(EAVE), EAVE], [DOOR1 + 0.004, EAVE]], { depth: 0.045, bevel: EDGE }), HALF - 0.045)), skin);
  // Rubber seal behind the skin, with the vent window's upright.
  const seal: P2[] = [[post(Y0) - 0.03, Y0], [cornerZ(Y0) + 0.03, Y0], [cornerZ(EAVE) + 0.03, EAVE], [post(EAVE) - 0.03, EAVE]];
  kit.both(lean(onSide(panel(seal, { holes: [grow(win, -0.014)], depth: 0.03, back: true }), HALF - 0.062)), dark);
  const vent: P2[] = [[-0.475, 1.42], [-0.45, 1.42], [-0.395, 1.87], [-0.42, 1.87]];
  kit.both(lean(onSide(panel(vent, { depth: 0.024, bevel: 0.006 }), HALF - 0.036)), chrome);
  const pane = lean(onSide(panel(grow(win, -0.008), { depth: 0.001 }), HALF - 0.042));
  panes.push(pane, pane.mirrored());
  // Bright strip along the sill of the side glass.
  kit.both(lean(onSide(panel(rect(post(Y0) + 0.02, 1.4, DOOR1 - 0.012, 1.413), { depth: 0.012, bevel: 0.004 }), HALF - 0.004)), chrome);

  // Windscreen, bowed forward in the middle.
  const screen = span(1.43, 1.85, 0.075, 0.06);
  kit.add(onScreen(panel(span(1.33, EAVE, 0), { holes: [screen], depth: 0.055, bevel: 0.014, back: true }), -0.055), skin);
  kit.add(onScreen(panel(grow(screen, 0.012), { holes: [grow(screen, -0.012)], depth: 0.012, bevel: 0.004 }), -0.004), chrome);
  kit.add(onScreen(panel(span(1.33, EAVE, 0.03), { holes: [grow(screen, -0.022)], depth: 0.03, back: true }), -0.068), dark);
  panes.push(onScreen(panel(grow(screen, -0.01), { depth: 0.001 }), -0.044));
  for (const x of [-0.5, 0.12]) {
    const arm = tube([[x, 1.4, 0.012], [x + 0.06, 1.45, 0.018], [x + 0.34, 1.468, 0.016]], 0.007, 6);
    kit.add(onScreen(new Soup().add(arm, box(0.42, 0.016, 0.012, 0.004).rotZ(0.03).move(x + 0.32, 1.47, 0.004)), -0.034), dark);
  }

  // Back wall with its wide, gently curved window.
  const back = poly([[-0.68, 1.455, 0.07], [0.68, 1.455, 0.07], [0.635, 1.835, 0.08], [-0.635, 1.835, 0.08]]);
  kit.add(onBack(panel(span(Y0, EAVE, 0), { holes: [back], depth: 0.045, bevel: 0.014, back: true }), -0.045), skin);
  kit.add(onBack(panel(grow(back, 0.014), { holes: [grow(back, -0.012)], depth: 0.012, bevel: 0.004 }), -0.004), dark);
  kit.add(onBack(panel(span(Y0, EAVE, 0.03), { holes: [grow(back, -0.018)], depth: 0.03, back: true }), -0.062), dark);
  panes.push(onBack(panel(grow(back, -0.01), { depth: 0.001 }), -0.04));
  const low = split(onRear(panel(rect(-HALF, SILL, HALF, BELT + 0.004), { depth: 0.045, bevel: EDGE, segments: 2, back: true }), CAB - 0.045), 0, [-0.7, -0.4, 0, 0.4, 0.7]);
  kit.add(split(low, 1, [0.83, BAND, 1.02, CH1]).map((x, y, z) => [x * (1 - tuck(y) / HALF), y, z - 0.06 * Math.min(1, (x / 0.86) ** 2)]), skin);

  // Closes the daylight between cab and bed.
  kit.add(box(1.7, 0.62, BED - CAB + 0.1, 0.004).move(0, 1.04, (BED + CAB) / 2 - 0.03), dark);

  // Roof: a soft cream shell wrapping over a bright drip rail.
  const z0 = screenZ(EAVE) - 0.018, z1 = rearZ(EAVE) + 0.012, hw = cabHalf(EAVE) + 0.012;
  const plan = (o: number, r = 0.09) => grow(poly([[-hw, z0, r], [hw, z0, r], [hw, z1, r], [-hw, z1, r]], 5), o);
  kit.add(crowned(onTop(panel(plan(0.012), { depth: 0.022, bevel: 0.008, back: true }), EAVE - 0.012), z0, z1, 0), chrome);
  kit.add(crowned(onTop(panel(plan(0), { depth: 0.095, bevel: 0.07, segments: 3 }), EAVE + 0.008), z0, z1), second);
  for (const x of [-0.42, -0.14, 0.14, 0.42]) kit.add(crowned(onTop(panel(rect(x - 0.045, z0 + 0.17, x + 0.045, z1 - 0.13, 0.03, 2), { depth: 0.011, bevel: 0.01 }), EAVE + 0.1), z0, z1), second);
  kit.add(crowned(onTop(panel(plan(-0.07), { depth: 0.01 }), EAVE - 0.022).flip(), z0, z1, 0), { color: 0x6b6068 });
  // Five amber marker lamps along the brow.
  for (const x of [-0.6, -0.17, 0, 0.17, 0.6]) {
    const lift = Math.max(0, 1 - (x / 0.86) ** 2), at = (s: Soup) => s.move(x, EAVE + (Math.abs(x) > 0.5 ? 0.085 : 0.095) + 0.028 * lift, z0 + 0.1 - 0.068 * lift);
    kit.add(at(box(0.078, 0.02, 0.08, 0.008)), dark);
    kit.add(at(onTop(panel(poly([[-0.036, 0.034, 0.012], [0.036, 0.034, 0.012], [0.024, -0.042, 0.02], [-0.024, -0.042, 0.02]], 2), { depth: 0.036, bevel: 0.016, segments: 2 }), 0.008)), { color: c.amber, gloss: 0.5, head: true });
  }
}

const drop = (s: Soup) => s.map((x, y, z) => [x, y + hoodDrop(z) + 0.022 * Math.max(0, 1 - (x / 0.8) ** 2), z]);
const crown = [-0.6, -0.35, -0.12, 0.12, 0.35, 0.6];

function bonnet(kit: Kit) {
  const w = 0.782;
  const hood = poly([[-w, NOSE - 0.012, 0.03], [w, NOSE - 0.012, 0.03], [w, -0.985, 0.02], [-w, -0.985, 0.02]]);
  kit.add(drop(split(onTop(panel(hood, { depth: 0.1, bevel: 0.026, segments: 3, back: true }), BELT - 0.09), 0, crown)), skin);
  const plateau = poly([[-0.56, NOSE + 0.1, 0.06], [0.56, NOSE + 0.1, 0.06], [0.64, -1.06, 0.06], [-0.64, -1.06, 0.06]]);
  kit.add(drop(split(onTop(panel(plateau, { depth: 0.02, bevel: 0.019 }), BELT + 0.008), 0, crown)), skin);
  // Cowl with its grille, tucked under the bowed screen.
  kit.add(onTop(panel(rect(-0.9, -0.975, 0.9, -0.76), { depth: 0.04, bevel: 0.006 }), BELT - 0.045), skin);
  for (let i = 0; i < 11; i++) if (Math.abs(i - 5) > 0) kit.add(box(0.095, 0.01, 0.022, 0.003).move(-0.6 + i * 0.12, BELT - 0.004, -0.955), dark);
  for (const x of [-0.42, 0.42]) kit.add(box(0.05, 0.014, 0.03, 0.005).move(x, BELT + 0.012, -0.985), dark);
}

function nose(kit: Kit) {
  const w = HALF - pinch(NOSE), top = BELT + hoodDrop(NOSE) - 0.004;
  const mouth = rect(-0.862, 0.93, 0.862, 1.2, 0.035);
  const face = (s: Soup) => split(s, 1, [0.92, 1.1, CH1]).map((x, y, z) => [x * (1 - tuck(y) / HALF), y, z]);
  kit.add(face(onFront(panel(poly([[-w, 0.84, 0.02], [w, 0.84, 0.02], [w, top, 0.03], [-w, top, 0.03]]), { holes: [mouth], depth: 0.07, bevel: 0.02, segments: 2, back: true }), NOSE + 0.065)), skin);
  kit.add(onFront(panel(rect(-w + 0.06, 0.86, w - 0.06, 1.3), { depth: 0.02 }), NOSE + 0.085), dark);
  kit.add(onFront(panel(grow(mouth, 0.012), { holes: [grow(mouth, -0.014)], depth: 0.06, bevel: 0.008, segments: 2 }), NOSE + 0.052), chrome);
  // A bright strip under the lip of the bonnet.
  kit.add(box(1.5, 0.014, 0.014, 0.004).move(0, 1.288, NOSE - 0.008), chrome);

  // Egg-crate grille between the lamps, split by one heavier bar.
  const silver = { color: 0xb9b4bd, gloss: 0.5 }, gx = 0.572;
  for (let i = 1; i < 16; i++) kit.add(box(0.009, 0.24, 0.036, 0.002).move(-gx + (i * 2 * gx) / 16, 1.065, NOSE + 0.034), silver);
  for (const y of [0.978, 1.012, 1.118, 1.152]) kit.add(box(2 * gx, 0.01, 0.036, 0.002).move(0, y, NOSE + 0.03), silver);
  kit.add(box(2 * gx, 0.03, 0.05, 0.007).move(0, 1.065, NOSE + 0.022), chrome);
  kit.both(box(0.02, 0.246, 0.05, 0.006).move(gx + 0.002, 1.065, NOSE + 0.022), chrome);

  for (const x of [-0.716, 0.716]) {
    const y = 1.065;
    kit.add(onFront(panel(rect(x - 0.124, y - 0.121, x + 0.124, y + 0.121, 0.012, 2), { holes: [circle(0.099, 28, x, y)], depth: 0.032, bevel: 0.01, segments: 2 }), NOSE + 0.034), { ...silver, crease: 40 });
    kit.add(onFront(lathe([[0.1, -0.02], [0.1, 0.03], [0.096, 0.036], [0.088, 0.034], [0.085, 0.01]], 28).move(x, y, 0), NOSE + 0.03), { ...chrome, crease: 65 });
    kit.add(onFront(lathe([[0.09, 0.0], [0.084, 0.016], [0.06, 0.027], [0.055, 0.02]], 28).move(x, y, 0), NOSE + 0.034), { color: 0x9aa5b8, gloss: 0.5, head: true, crease: 60 });
    kit.add(onFront(lathe([[0.056, 0.018], [0.05, 0.03], [0.026, 0.037], [0, 0.039]], 24).move(x, y, 0), NOSE + 0.034), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
    // Slim turn signal above.
    kit.add(onFront(panel(rect(x - 0.125, 1.218, x + 0.125, 1.274, 0.01, 2), { depth: 0.012, bevel: 0.004 }), NOSE), chrome);
    kit.add(onFront(panel(rect(x - 0.114, 1.227, x + 0.114, 1.265, 0.006, 2), { depth: 0.02, bevel: 0.009, segments: 2 }), NOSE - 0.004), { color: c.amber, gloss: 0.5 });
  }
}

function bed(kit: Kit) {
  const X = 0.862, z0 = BED + 0.045, z1 = TAIL - 0.06, n = 0.52, tx = 0.6;
  // Floor, notched for the wheels, with pressed ribs running lengthways.
  const floor: P2[] = [[-0.9, BED + 0.01], [0.9, BED + 0.01], [0.9, R - n], [tx, R - n], [tx, R + n], [0.9, R + n], [0.9, TAIL - 0.03], [-0.9, TAIL - 0.03], [-0.9, R + n], [-tx, R + n], [-tx, R - n], [-0.9, R - n]];
  kit.add(onTop(panel(floor, { depth: 0.045, back: true }), FLOOR - 0.045), inner);
  for (let i = 0; i < 9; i++) kit.add(onTop(panel(rect(-0.54 + i * 0.135 - 0.03, z0 + 0.02, -0.54 + i * 0.135 + 0.03, z1 - 0.02), { depth: 0.012, bevel: 0.01 }), FLOOR), inner);
  for (const [a, b] of [[z0, R - n - 0.03], [R + n + 0.03, z1]]) kit.both(onTop(panel(rect(0.66, a, 0.72, b), { depth: 0.012, bevel: 0.01 }), FLOOR), inner);
  for (const z of [0.55, 0.95, 2.25, 2.62]) kit.add(box(1.76, 0.06, 0.07, 0.01).move(0, FLOOR - 0.07, z), dark);
  // Inner walls, headboard and rail caps with stake pockets.
  const wall: P2[] = [[z0 - 0.02, FLOOR - 0.03], ...arch(R, 0.02, FLOOR - 0.03), [z1 + 0.03, FLOOR - 0.03], [z1 + 0.03, BELT - 0.012], [z0 - 0.02, BELT - 0.012]]; // open over the wheels
  kit.both(onSide(panel(wall, { depth: 0.03 }).flip().map((u, v, d) => [u, v, -d]).flip(), X + 0.03).flip(), inner);
  kit.both(box(0.03, 0.035, z1 - z0, 0.008).move(X - 0.004, 1.17, (z0 + z1) / 2), inner);
  for (const z of [0.52, 1.02, 2.2, 2.6]) kit.both(box(0.022, 0.4, 0.05, 0.007).move(X - 0.002, 1.15, z), inner);
  kit.both(box(0.085, 0.03, TAIL - 0.055 - BED, 0.01).move(0.875, BELT - 0.012, (TAIL - 0.055 + BED) / 2), skin);
  for (const z of [1.0, 2.2]) kit.both(box(0.045, 0.006, 0.075, 0.002).move(0.874, BELT + 0.003, z), dark);
  kit.add(onRear(panel(rect(-HALF + 0.055, SILL + 0.02, HALF - 0.055, BELT - 0.004), { depth: 0.045, bevel: 0.008, back: true }), BED), inner);
  // Clamp over the spare wheel, which lies flat behind the cab.
  kit.add(box(0.2, 0.02, 0.05, 0.006).move(-0.12, FLOOR + 0.225, 1.46), dark).add(rod(0.012, 0.28, 8).rotX(-Math.PI / 2).move(-0.12, FLOOR, 1.46), dark);
  kit.add(lathe([[0.034, 0], [0.034, 0.018], [0.02, 0.026], [0, 0.026]], 8).rotX(-Math.PI / 2).move(-0.12, FLOOR + 0.234, 1.46), chrome);
  // Wheel arches standing in the bed.
  const hump = (o0: number, o1: number) => [...arch(R, o1, FLOOR - 0.06), ...arch(R, o0, FLOOR - 0.06).reverse()];
  kit.both(onSide(panel(hump(0.01, 0.034), { depth: 0.34, back: true, bevel: 0 }), 0.575), inner);
  kit.both(onSide(panel(arch(R, 0.034, FLOOR - 0.06), { depth: 0.028, bevel: 0.012, segments: 2, back: true })).scale(-1, 1, 1).move(0.605, 0, 0), inner);
  kit.both(onSide(panel(arch(R, 0.02, FLOOR - 0.08), { depth: 0.004 }), 0.605), dark);
}

function tail(kit: Kit) {
  const G = 0.735, lamp = rect(0.795, 0.955, 0.908, 1.262, 0.012);
  // Corner posts, tall lamps, and the sill under the gate.
  const post: P2[] = [[G + 0.006, 0.76], [HALF, 0.76], [HALF, BELT], [G + 0.006, BELT]];
  const bent = (s: Soup) => split(s, 1, [0.83, BAND, 1.02, CH1]).map((x, y, z) => [x - tuck(y) * Math.max(0, (x - G) / (HALF - G)), y, z]);
  kit.both(bent(onRear(panel(post, { holes: [lamp], depth: 0.055, bevel: 0.016, segments: 2, back: true }), TAIL - 0.055)), skin);
  kit.both(onRear(panel(rect(G - 0.02, 0.78, 0.9, BELT - 0.02), { depth: 0.02 }), TAIL - 0.06), dark);
  kit.both(onRear(panel(rect(G - 0.02, FLOOR - 0.03, 0.9, BELT - 0.004), { depth: 0.01, back: true }), TAIL - 0.07), inner);
  kit.both(onRear(panel(grow(lamp, 0.008), { holes: [grow(lamp, -0.01)], depth: 0.016, bevel: 0.005, segments: 2 }), TAIL - 0.004), chrome);
  const [x0, x1] = [0.803, 0.9];
  for (const [y0, y1, style] of [[1.137, 1.254, { color: c.red, tail: true }], [1.067, 1.133, { color: c.lens }], [0.963, 1.063, { color: c.red, tail: true }]] as const) {
    kit.both(onRear(panel(rect(x0, y0, x1, y1), { depth: 0.062, bevel: 0.014, segments: 2 }), TAIL - 0.04), { gloss: 0.5, ...style });
  }
  kit.add(onRear(panel(rect(-G, 0.76, G, 0.868), { depth: 0.045, bevel: 0.01, back: true }), TAIL - 0.055), skin);

  // Tailgate: a wide flat pressing with a sunken cream panel in a bright frame.
  const dish = rect(-0.645, 0.955, 0.645, 1.215, 0.02), gate = rect(-G, 0.876, G, BELT);
  kit.add(onRear(panel(gate, { holes: [dish], depth: 0.055, bevel: 0.014, segments: 2 }), TAIL - 0.055), skin);
  kit.add(onRear(panel(grow(dish, 0.01), { depth: 0.036 }), TAIL - 0.055), second);
  kit.add(onRear(panel(grow(dish, 0.004), { holes: [grow(dish, -0.014)], depth: 0.018, bevel: 0.006 }), TAIL - 0.014), chrome);
  kit.add(onRear(panel(rect(-G + 0.004, 0.88, G - 0.004, BELT - 0.004), { depth: 0.01, back: true }), TAIL - 0.062), inner);
  kit.add(onRear(panel(rect(-0.6, 0.98, 0.6, 1.3, 0.03), { depth: 0.012, bevel: 0.01 })).scale(1, 1, -1).move(0, 0, TAIL - 0.061), inner);
  // Number plate, without a number.
  kit.add(onRear(panel(rect(-0.165, 1.005, 0.165, 1.145, 0.012, 2), { depth: 0.01, bevel: 0.003 }), TAIL - 0.018), dark);
  kit.add(onRear(panel(rect(-0.152, 1.018, 0.152, 1.132, 0.01, 2), { depth: 0.006, bevel: 0.002 }), TAIL - 0.01), { color: 0xe9b949 });
  for (const [x, w] of [[-0.105, 0.045], [-0.045, 0.045], [0.04, 0.05], [0.1, 0.03]]) kit.add(box(w, 0.055, 0.004, 0.001).move(x, 1.075, TAIL - 0.003), dark);
  // Handle in its recess, hinge straps.
  kit.add(onRear(panel(rect(-0.13, 1.262, 0.13, 1.342, 0.014, 2), { depth: 0.006, bevel: 0.003 }), TAIL - 0.002), dark);
  kit.add(onRear(panel(rect(-0.105, 1.288, 0.105, 1.324, 0.012, 2), { depth: 0.03, bevel: 0.01, segments: 2 }), TAIL), chrome);
  kit.both(box(0.09, 0.05, 0.02, 0.006).move(0.6, 0.876, TAIL + 0.002), trim);
}

function furniture(kit: Kit) {
  // Door handles, hinges, side markers.
  const hz = DOOR1 - 0.13;
  kit.both(onSide(panel(rect(hz - 0.085, 1.308, hz + 0.085, 1.354, 0.012, 2), { depth: 0.007, bevel: 0.003 }), HALF - 0.012), dark);
  kit.both(onSide(panel(rect(hz - 0.075, 1.322, hz + 0.07, 1.344, 0.008, 2), { depth: 0.022, bevel: 0.007 }), HALF - 0.006), chrome);
  const px = HALF - pinch(-2.28);
  kit.both(onSide(panel(rect(-2.335, 1.02, -2.215, 1.062, 0.008, 2), { depth: 0.016, bevel: 0.006 }), px - 0.004), { color: c.amber, gloss: 0.5 });
  kit.both(onSide(panel(rect(2.485, 1.02, 2.605, 1.062, 0.008, 2), { depth: 0.016, bevel: 0.006 }), HALF - 0.003), { color: c.red, gloss: 0.5, tail: true });
  // Fuel cap on the left cab corner.
  kit.add(onSide(lathe([[0.056, 0], [0.056, 0.014], [0.046, 0.024], [0, 0.026]], 18).move(0.185, 1.33, 0), HALF - 0.02).scale(-1, 1, 1), { ...chrome, crease: 40 });

  // West-coast mirrors: tall heads held by tubular arms from door to pillar.
  const mz = -0.6, mx = 1.115;
  const arm = (s: P3[]) => tube(bend(s, 0.035, 3), 0.0105, 7);
  kit.both(arm([[0.925, 1.345, mz - 0.03], [mx, 1.345, mz - 0.03], [mx, 1.86, mz - 0.03], [0.85, 1.855, mz + 0.25]]), { ...chrome, crease: 65 });
  kit.both(arm([[0.925, 1.345, mz + 0.22], [mx - 0.02, 1.352, mz - 0.03]]), { ...chrome, crease: 65 });
  for (const z of [mz - 0.03, mz + 0.22]) kit.both(box(0.02, 0.05, 0.05, 0.006).move(0.925, 1.342, z), trim);
  kit.both(onFront(panel(rect(mx - 0.082, 1.41, mx + 0.082, 1.79, 0.03), { depth: 0.045, bevel: 0.018, segments: 2, back: true }), mz), chrome);
  kit.both(onRear(panel(rect(mx - 0.072, 1.42, mx + 0.072, 1.78, 0.022), { depth: 0.004 }), mz), { color: 0x8e9bb4, gloss: 0.5 });

  // Whip on the right wing.
  kit.add(rod(0.016, 0.04, 8).rotX(-Math.PI / 2).move(0.855, BELT - 0.012, -1.06), dark);
  kit.add(tube([[0.855, 1.4, -1.06], [0.858, 1.85, -1.02], [0.866, 2.3, -0.95]], 0.005, 5), dark);
}

function interior(kit: Kit) {
  const seat = { color: c.tan }, insert = { color: 0xd9c19a }, dash = { color: 0x2f5553 };
  kit.add(box(1.5, 0.18, 0.5, 0.05).move(0, 1.28, -0.12), seat);
  kit.add(box(1.5, 0.5, 0.14, 0.05).rotX(0.14).move(0, 1.52, 0.13), seat);
  for (const x of [-0.38, 0.38]) kit.add(box(0.5, 0.44, 0.02, 0.008).rotX(0.14).move(x, 1.53, 0.055), insert);
  kit.add(bowed(box(1.62, 0.16, 0.26, 0.04).move(0, 1.37, -0.6)), dash);
  kit.add(box(0.44, 0.09, 0.16, 0.03).move(-0.38, 1.46, -0.56), dash);
  const ring: P3[] = circle(0.2, 18).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.012, 6, [0, 0, 1], true).add(box(0.38, 0.03, 0.02, 0.008), rod(0.05, 0.03, 12));
  kit.add(wheel.rotX(-0.6).move(-0.38, 1.52, -0.36), { color: 0x16141a });
}
