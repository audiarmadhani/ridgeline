import {
  box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3,
} from '../../truck/geo';
import type { Paint } from '../types';
import {
  arch, AXLE, BELT, black, cabinHalf, colors, EAVE, FLARE, HALF, hoodDrop, lean, NOSE, onScreen, onTailgate, rearZ, ROOF, screenZ, SILL, TAIL,
} from './dims';

const SKIN = 0.05, EDGE = 0.012, PILLAR = 0.055;
// Shut lines along the side.
const A = -0.661, B = 0.18, C = 0.97;
const W0 = 1.475, W1 = 1.94; // window sill and head

// Set by buildBody for the chosen paint: the body, and the roof.
let skin = { color: 0, gloss: 0.5 }, top = skin;
const dark = { color: colors.dark }, trim = { color: colors.trim };
const chrome = { color: colors.chrome, gloss: 1 }, silver = { color: colors.silver, gloss: 0.5 };

const glassPanes: Soup[] = [];
const frontWindow = poly([[screenZ(W0) + 0.118, W0, 0.03], [B - 0.055, W0, 0.03], [B - 0.055, W1, 0.03], [screenZ(W1) + 0.118, W1, 0.03]], 3);
const rearWindow = rect(B + 0.055, W0, C - 0.055, W1, 0.03, 3);
const quarterWindow = rect(C + 0.055, W0, 2.08, W1, 0.03, 3);
const windows = [frontWindow, rearWindow, quarterWindow];

const across = (y0: number, y1: number, inset: number, r = 0): P2[] =>
  poly([[-cabinHalf(y0) + inset, y0, r], [cabinHalf(y0) - inset, y0, r], [cabinHalf(y1) - inset, y1, r], [-cabinHalf(y1) + inset, y1, r]]);
const drop = (s: Soup) => s.map((x, y, z) => [x, y + hoodDrop(z), z]);

export function buildBody(kit: Kit, paint: Paint) {
  skin = { color: paint.main, gloss: 0.5 };
  top = { color: paint.second, gloss: 0.5 };
  glassPanes.length = 0;
  sides(kit);
  glasshouse(kit);
  tail(kit);
  roof(kit);
  bonnet(kit);
  face(kit);
  furniture(kit);
  interior(kit);
  spare(kit);
}

/** Skin through a row of arch outlines, each [growth, x]. */
function sweep(c: number, rows: [number, number][]) {
  const s = new Soup(), rings = rows.map(([o, x]) => arch(c, o).map(([z, y]): P3 => [x, y, z]));
  for (let k = 1; k < rings.length; k++) {
    const a = rings[k - 1], b = rings[k];
    for (let i = 1; i < a.length; i++) s.quad(a[i - 1], a[i], b[i], b[i - 1]);
  }
  // Close both feet.
  for (const i of [0, rings[0].length - 1]) s.add(onTop(panel(rings.map((r): P2 => [r[i][0], r[i][2]]), { depth: 0.002, back: true }), rings[0][i][1]));
  return s;
}

function sides(kit: Kit) {
  const f = arch(-AXLE, 0.02), r = arch(AXLE, 0.02);
  const cut = (a: P2[], y: number, from: 'front' | 'back'): P2 => { // point on the arch leg at height y
    const [p, q] = from === 'front' ? [a[0], a[1]] : [a[a.length - 1], a[a.length - 2]];
    return [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  };
  const wing: P2[] = [
    [NOSE + 0.052, 0.74], cut(f, 0.74, 'front'), ...f.slice(1, -1), cut(f, SILL, 'back'), [A - 0.004, SILL], [A - 0.004, BELT], [NOSE + 0.052, BELT],
  ];
  const wingSolid = onSide(panel(wing, { depth: 0.22, bevel: 0.022, segments: 3, back: true }), HALF - 0.22);
  kit.both(wingSolid.map((x, y, z) => [x, y > 1.28 ? y + hoodDrop(z) : y, z]), skin);

  const legAt = (z: number) => { const [p, q] = [r[0], r[1]]; return p[1] + ((q[1] - p[1]) * (z - p[0])) / (q[0] - p[0]); };
  const frontDoor = rect(A + 0.004, SILL, B - 0.004, BELT);
  const rearDoor: P2[] = [[B + 0.004, SILL], cut(r, SILL, 'front'), [C - 0.004, legAt(C - 0.004)], [C - 0.004, BELT], [B + 0.004, BELT]];
  const quarter: P2[] = [
    [C + 0.004, BELT], [C + 0.004, legAt(C + 0.004)], ...r.slice(1, -1), cut(r, 0.72, 'back'), [TAIL - PILLAR, 0.72], [TAIL - PILLAR, BELT],
  ];
  for (const p of [frontDoor, rearDoor, quarter]) kit.both(onSide(panel(p, { depth: SKIN, bevel: EDGE, segments: 2 }), HALF - SKIN), skin);

  // Wide arches in two layers: a painted shoulder, and a glossy black extension bolted over it that also lines the wheel well.
  const X = FLARE;
  for (const c of [-AXLE, AXLE]) {
    kit.both(sweep(c, [[0.125, HALF - 0.02], [0.119, HALF + 0.012], [0.108, HALF + 0.045], [0.096, HALF + 0.062], [0.085, HALF + 0.066], [0.06, HALF + 0.05]]), { ...skin, crease: 60 });
    kit.both(sweep(c, [[0.088, HALF + 0.05], [0.087, X - 0.055], [0.079, X - 0.02], [0.066, X - 0.004], [0.052, X], [0.012, X], [0.002, X - 0.004], [-0.004, X - 0.014], [-0.004, 0.5]]), { ...black, crease: 48 });
    const bolts = arch(c, 0.034);
    const at: P2[] = [], n = bolts.length, m = n / 2;
    for (const [i, j] of [[0, 1], [m - 1, m], [n - 1, n - 2]]) for (const u of i === m - 1 ? [0.02, 0.5, 0.98] : [0.12, 0.62]) at.push([bolts[i][0] + (bolts[j][0] - bolts[i][0]) * u, bolts[i][1] + (bolts[j][1] - bolts[i][1]) * u]);
    for (const [z, y] of at) kit.both(onSide(lathe([[0.0115, 0], [0.009, 0.008], [0, 0.009]], 6)).move(X - 0.002, y, z), { color: colors.steel });
  }
  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [[NOSE + 0.07, 0.74], ...arch(-AXLE, 0.012, 0.74), ...arch(AXLE, 0.012, 0.74), [2.15, 0.74], [2.15, 1.3], [NOSE + 0.07, 1.3]];
  kit.add(onSide(panel(tub, { depth: 1.58, back: true }), -0.79), dark);
}

function glasshouse(kit: Kit) {
  const Y0 = BELT - 0.02, cabX = cabinHalf(BELT);
  const aPost = (y: number) => screenZ(y) + PILLAR + 0.006;
  const dPost = (y: number) => rearZ(y) - PILLAR - 0.002;
  const upper: [P2[], P2[]][] = [
    [[[aPost(Y0), Y0], [B - 0.004, Y0], [B - 0.004, EAVE], [aPost(EAVE), EAVE]], frontWindow],
    [rect(B + 0.004, Y0, C - 0.004, EAVE), rearWindow],
    [[[C + 0.004, Y0], [dPost(Y0), Y0], [dPost(EAVE), EAVE], [C + 0.004, EAVE]], quarterWindow],
  ];
  for (const [o, w] of upper) kit.both(lean(onSide(panel(o, { holes: [w], depth: 0.04, bevel: 0.01 }), cabX - 0.04)), skin);
  // Shut lines filled close to the surface: deep painted walls would glint in them.
  for (const z of [A, B, C]) kit.both(onSide(panel(rect(z - 0.007, z === C ? 0.965 : SILL + 0.01, z + 0.007, BELT - 0.012), { depth: 0.03 }), HALF - 0.039), dark);
  for (const z of [B, C]) kit.both(lean(onSide(panel(rect(z - 0.007, Y0, z + 0.007, EAVE), { depth: 0.03 }), cabX - 0.0375)), dark);
  kit.both(lean(onSide(panel([[aPost(Y0) - 0.012, Y0], [aPost(Y0) + 0.004, Y0], [aPost(EAVE) + 0.004, EAVE], [aPost(EAVE) - 0.012, EAVE]], { depth: 0.03 }), cabX - 0.039)), dark);
  const liner: P2[] = [[aPost(1.3) - 0.03, 1.3], [dPost(1.3) + 0.03, 1.3], [dPost(EAVE) + 0.03, EAVE], [aPost(EAVE) - 0.03, EAVE]];
  kit.both(lean(onSide(panel(liner, { holes: windows.map((w) => grow(w, -0.02)), depth: 0.034, bevel: 0.005, back: true }), cabX - 0.05)), dark);
  kit.both(lean(onSide(panel(rect(0.75 - 0.011, W0 + 0.005, 0.75 + 0.011, W1 - 0.005), { depth: 0.022, bevel: 0.004 }), cabX - 0.04)), dark);
  for (const w of windows) {
    const pane = lean(onSide(panel(grow(w, -0.01), { depth: 0.001 }), cabX - 0.032));
    glassPanes.push(pane, pane.mirrored());
    // Slim black weather strip round each window.
    kit.both(lean(onSide(panel(grow(w, 0.012), { holes: [grow(w, -0.002)], depth: 0.005 }), cabX - 0.002)), dark);
  }

  // Flat windscreen.
  const screen = across(1.48, 1.94, 0.062, 0.035);
  kit.add(onScreen(panel(across(1.37, EAVE, 0), { holes: [screen], depth: PILLAR, bevel: 0.013, segments: 2, back: true }), -PILLAR), skin);
  kit.add(onScreen(panel(across(1.37, EAVE, 0.03), { holes: [grow(screen, -0.022)], depth: 0.034, bevel: 0.005, back: true }), -0.065), dark);
  glassPanes.push(onScreen(panel(grow(screen, -0.012), { depth: 0.001 }), -0.042));
  for (const x of [-0.54, 0.08]) {
    const arm = tube([[x, 1.462, 0.005], [x + 0.06, 1.505, 0.014], [x + 0.34, 1.52, 0.012]], 0.008, 6);
    kit.add(onScreen(new Soup().add(arm, box(0.5, 0.018, 0.014, 0.004).rotZ(0.03).move(x + 0.3, 1.522, 0)), -0.034), dark);
    kit.add(onScreen(rod(0.014, 0.03, 8).move(x, 1.462, 0), 0), dark);
  }
}

function tail(kit: Kit) {
  const G = 0.63; // half width of the side-hinged door
  const lamp = rect(0.67, 0.832, 0.824, 0.968, 0.016, 2);
  const low = (x0: number, x1: number, holes?: P2[][]) => onRear(panel(rect(x0, 0.72, x1, BELT), { holes, depth: PILLAR, bevel: EDGE, segments: 2, back: true }), TAIL - PILLAR);
  kit.add(low(-G, G), skin);
  kit.both(low(G + 0.008, HALF, [lamp]), skin);
  const glass = rect(-0.515, 1.49, 0.515, 1.925, 0.04);
  kit.add(onTailgate(panel(rect(-G, 1.39, G, EAVE), { holes: [glass], depth: PILLAR, bevel: 0.01, back: true }), -PILLAR - 0.01), skin);
  kit.both(onTailgate(panel([[G + 0.008, 1.39], [cabinHalf(1.39), 1.39], [cabinHalf(EAVE), EAVE], [G + 0.008, EAVE]], { depth: PILLAR, bevel: 0.01, back: true }), -PILLAR - 0.01), skin);
  kit.add(onTailgate(panel(across(1.3, EAVE, 0.03), { holes: [grow(glass, -0.02)], depth: 0.034, bevel: 0.005, back: true }), -0.075), dark);
  kit.add(onTailgate(panel(grow(glass, 0.012), { holes: [grow(glass, -0.002)], depth: 0.006, bevel: 0.003 }), -0.012), dark);
  glassPanes.push(onTailgate(panel(grow(glass, -0.012), { depth: 0.001 }), -0.052));
  kit.both(onRear(panel(rect(G - 0.004, 0.73, G + 0.012, BELT - 0.01), { depth: 0.03 }), TAIL - 0.039), dark);
  kit.both(onTailgate(panel(rect(G - 0.004, 1.39, G + 0.012, EAVE), { depth: 0.03 }), -0.047), dark);
  kit.add(box(2 * HALF - 0.008, 0.66, 0.05, 0.002).move(0, 1.056, TAIL - PILLAR - 0.022), dark);

  // Slim LED lamps low on the corners: a glowing outline round two bars, on glossy black.
  kit.both(onRear(panel(grow(lamp, 0.004), { depth: 0.03 }), TAIL - 0.052), { color: 0x120f14 });
  kit.both(onRear(panel(grow(lamp, 0.012), { holes: [grow(lamp, -0.008)], depth: 0.018, bevel: 0.006, segments: 2 }), TAIL - 0.004), black);
  kit.both(onRear(panel(rect(0.68, 0.882, 0.814, 0.956, 0.012, 2), { holes: [rect(0.694, 0.896, 0.8, 0.942, 0.006, 2)], depth: 0.026, bevel: 0.004 }), TAIL - 0.026), { color: 0xd8281c, gloss: 0.5, tail: true });
  kit.both(onRear(panel(rect(0.704, 0.908, 0.79, 0.93, 0.004, 1), { depth: 0.02, bevel: 0.004 }), TAIL - 0.026), { color: 0xe8483a, gloss: 0.5, tail: true });
  kit.both(onRear(panel(rect(0.751, 0.844, 0.814, 0.871, 0.004, 1), { depth: 0.022, bevel: 0.004 }), TAIL - 0.026), { color: colors.amber, gloss: 0.5 });
  kit.both(onRear(panel(rect(0.68, 0.844, 0.743, 0.871, 0.004, 1), { depth: 0.022, bevel: 0.004 }), TAIL - 0.026), { color: colors.lens, gloss: 0.5 });
  // High brake light over the glass.
  kit.add(onTailgate(panel(rect(-0.17, 1.948, 0.17, 1.978, 0.01, 2), { depth: 0.012, bevel: 0.004 }), -0.014), black);
  kit.add(onTailgate(panel(rect(-0.155, 1.956, 0.155, 1.97, 0.004, 1), { depth: 0.004, bevel: 0.002 }), -0.003), { color: 0xd8281c, gloss: 0.5, tail: true });

  // Three proud hinges on the right, a handle on the left.
  for (const y of [1.04, 1.325, 1.8]) {
    const z = y > BELT ? rearZ(y) - 0.012 : TAIL;
    kit.add(onRear(panel(rect(G - 0.1, y - 0.028, G + 0.055, y + 0.028, 0.01, 2), { depth: 0.014, bevel: 0.004 }), z - 0.002), black);
    kit.add(rod(0.0165, 0.08, 8).rotX(-Math.PI / 2).move(G + 0.004, y - 0.04, z + 0.016), black);
  }
  kit.add(onRear(panel(rect(-0.6, 1.335, -0.455, 1.392, 0.012, 2), { depth: 0.01, bevel: 0.004 }), TAIL - 0.004), black);
  kit.add(box(0.1, 0.022, 0.022, 0.006).move(-0.54, 1.364, TAIL + 0.02), chrome);
  kit.add(onRear(rod(0.013, 0.02, 10).move(-0.473, 1.364, 0), TAIL + 0.002), chrome);
  // Blank plate, low on the left.
  kit.add(box(0.36, 0.09, 0.014, 0.004).move(-0.4, 0.868, TAIL + 0.005), dark);
  kit.add(box(0.34, 0.07, 0.012, 0.003).move(-0.4, 0.868, TAIL + 0.01), { color: 0xe9e4d8 });
  // Rear wiper.
  kit.add(onTailgate(rod(0.017, 0.035, 10).move(0.1, 1.46, 0), -0.012), dark);
  kit.add(onTailgate(tube([[0.1, 1.46, 0.02], [0.02, 1.5, 0.012], [-0.12, 1.53, -0.02]], 0.007, 6)), dark);
  kit.add(onTailgate(box(0.4, 0.015, 0.012, 0.003).rotZ(-0.1).move(-0.13, 1.535, -0.034)), dark);
}

function roof(kit: Kit) {
  const zf = screenZ(EAVE) - 0.004, zr = rearZ(EAVE) - 0.002, hw = cabinHalf(EAVE) + 0.004;
  const plan = (o: number, k = 0.045) => grow(poly([[-hw, zf, k], [hw, zf, k], [hw, zr, k], [-hw, zr, k]]), o);
  // Gutter all the way round: a painted lip, a dark channel, then the roof skin.
  kit.add(onTop(panel(plan(0.028), { depth: 0.012, back: true }), EAVE - 0.008), skin);
  kit.add(onTop(panel(plan(0.028), { holes: [plan(0.016)], depth: 0.04, bevel: 0.005 }), EAVE - 0.004), skin);
  kit.add(onTop(panel(plan(0.017), { depth: 0.004 }), EAVE + 0.004), dark);
  kit.add(onTop(panel(plan(-0.018), { depth: ROOF - EAVE - 0.004, bevel: 0.045, segments: 4 }), EAVE + 0.004), top);
  // A glass sunroof over the front seats, and pressed ribs behind it.
  kit.add(onTop(panel(rect(-0.4, zf + 0.17, 0.4, 0.22, 0.05, 3), { depth: 0.006, bevel: 0.003 }), ROOF - 0.002), dark);
  kit.add(onTop(panel(rect(-0.375, zf + 0.195, 0.375, 0.195, 0.035, 3), { depth: 0.006, bevel: 0.003 }), ROOF), { color: 0x2b3446, gloss: 0.5 });
  for (const x of [-0.56, 0.56]) kit.add(onTop(panel(rect(x - 0.03, zf + 0.16, x + 0.03, zr - 0.13, 0.02, 2), { depth: 0.012, bevel: 0.01 }), ROOF - 0.002), top);
  for (const x of [-0.375, -0.125, 0.125, 0.375]) kit.add(onTop(panel(rect(x - 0.03, 0.32, x + 0.03, zr - 0.13, 0.02, 2), { depth: 0.012, bevel: 0.01 }), ROOF - 0.002), top);
  kit.add(onTop(panel(plan(-0.06), { depth: 0.01 }), EAVE - 0.02).flip(), { color: 0x57525a }); // headliner
}

function bonnet(kit: Kit) {
  const y = BELT + 0.028, back = -0.868, front = NOSE + 0.004, w = 0.665;
  kit.add(drop(onTop(panel(poly([[-w, front, 0.04], [w, front, 0.04], [w, back, 0.01], [-w, back, 0.01]]), { depth: 0.09, bevel: 0.022, segments: 3 }), y - 0.09)), skin);
  // Raised edges and a broad power dome that narrows to the grille.
  kit.both(drop(onTop(panel(poly([[0.5, NOSE + 0.04, 0.02], [w - 0.022, NOSE + 0.04, 0.02], [w - 0.022, back - 0.018, 0.02], [0.52, back - 0.018, 0.02]], 3), { depth: 0.034, bevel: 0.018, segments: 2 }), y - 0.014)), skin);
  kit.add(drop(onTop(panel(poly([[-0.25, NOSE + 0.07, 0.04], [0.25, NOSE + 0.07, 0.04], [0.4, back - 0.03, 0.04], [-0.4, back - 0.03, 0.04]], 3), { depth: 0.044, bevel: 0.03, segments: 3 }), y - 0.014)), skin);
  // Two slim vents in the dome.
  for (const e of [-1, 1]) {
    const vent = (g: number): P2[] => { const p = rect(-0.075 - g, -0.13 - g, 0.075 + g, 0.13 + g, 0.018, 2); return p.map(([a, b]): P2 => [e * (0.215 + b * 0.1) + a, -1.2 + b]); };
    kit.add(drop(onTop(panel(vent(0), { depth: 0.006, bevel: 0.003 }), y + 0.028)), black);
    for (let i = 0; i < 4; i++) kit.add(drop(box(0.118, 0.012, 0.03, 0.004).rotX(0.35).move(e * (0.215 + (-0.085 + i * 0.057) * 0.1), y + 0.036, -1.285 + i * 0.057)), trim);
  }
  // Cowl with a louvred strip.
  kit.add(onTop(panel(rect(-HALF + 0.02, back + 0.008, HALF - 0.02, -0.68), { depth: 0.05, bevel: 0.008 }), BELT - 0.05), skin);
  kit.add(onTop(panel(rect(-0.62, back + 0.022, 0.62, back + 0.092, 0.01, 2), { depth: 0.005 }), BELT - 0.002), dark);
  for (let i = 0; i < 15; i++) kit.add(onTop(panel(rect(-0.581 + i * 0.082, back + 0.024, -0.567 + i * 0.082, back + 0.09), { depth: 0.008, bevel: 0.003 }), BELT + 0.002), trim);

  // Indicators, standing on the front corners of the wings: glossy pods with an amber face.
  const wing = BELT + hoodDrop(-1.98), iz = NOSE + 0.05, hump: P2[] = poly([[iz, wing - 0.006], [iz + 0.27, wing - 0.006], [iz + 0.25, wing + 0.026, 0.02], [iz + 0.12, wing + 0.062, 0.05], [iz + 0.012, wing + 0.062, 0.025]], 4);
  kit.both(onSide(panel(hump, { depth: 0.115, bevel: 0.016, segments: 3, back: true }), 0.713), black);
  const lens: P2[] = poly([[iz - 0.008, wing + 0.012], [iz + 0.1, wing + 0.012, 0.006], [iz + 0.1, wing + 0.047, 0.012], [iz - 0.008, wing + 0.047, 0.012]], 3);
  kit.both(onSide(panel(lens, { depth: 0.121, bevel: 0.01, segments: 2, back: true }), 0.71), { color: colors.amber, gloss: 0.5 });
  kit.both(onFront(panel(rect(0.725, wing + 0.026, 0.817, wing + 0.033), { depth: 0.002 }), iz - 0.007), { color: 0xffd9a0, gloss: 0.5 });
}

const LAMP_X = 0.645, LAMP_Y = 1.185, LAMP_R = 0.128;

function face(kit: Kit) {
  const nt = BELT + hoodDrop(NOSE);
  const lampHole = (x: number) => circle(LAMP_R + 0.004, 32, x, LAMP_Y);
  const mouth = poly([[-0.47, 1.045, 0.035], [0.47, 1.045, 0.035], [0.442, 1.325, 0.03], [-0.442, 1.325, 0.03]]);
  const low = rect(-0.6, 0.8, 0.6, 0.985, 0.03);
  kit.add(onFront(panel(rect(-HALF, 0.74, HALF, nt - 0.002), { holes: [mouth, lampHole(-LAMP_X), lampHole(LAMP_X), low], depth: 0.052, bevel: 0.018, segments: 3, back: true }), NOSE + 0.05), skin);
  kit.add(box(2 * HALF - 0.008, nt - 0.76, 0.03, 0.002).move(0, (nt + 0.74) / 2, NOSE + 0.07), dark); // behind the seam at the corners
  // Behind the bumper: a cooler with two bars across it.
  for (const y of [0.835, 0.875, 0.915, 0.955]) kit.add(box(1.24, 0.016, 0.03, 0.005).rotX(0.2).move(0, y, NOSE + 0.036), trim);

  // Upright grille: a frame, a black throat and bright vertical slats, shallow so the gaps stay dark from the side.
  kit.add(onFront(panel(grow(mouth, 0.005), { depth: 0.006 }), NOSE + 0.052), { color: 0x0f0d12 });
  kit.add(onFront(panel(grow(mouth, 0.004), { holes: [grow(mouth, -0.017)], depth: 0.058, bevel: 0.009, segments: 2 }), NOSE + 0.036), chrome);
  const n = 13;
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) / ((n - 1) / 2), x0 = u * 0.422, x1 = u * 0.398;
    const s = onFront(panel([[-0.0085, 1.06], [0.0085, 1.06], [0.0085, 1.312], [-0.0085, 1.312]], { depth: 0.018, bevel: 0.006 }), NOSE + 0.008);
    kit.add(s.map((x, y, z) => [x + x0 + ((x1 - x0) * (y - 1.06)) / 0.252, y, z]), chrome);
  }

  // Round LED headlights: bezel, bright ring, and three small projectors in a dark bowl.
  for (const x of [-LAMP_X, LAMP_X]) {
    const put = (p: P2[], m: number) => onFront(lathe(p, m).move(x, LAMP_Y, 0), NOSE + 0.03), R = LAMP_R;
    kit.add(put([[R + 0.006, -0.02], [R + 0.006, 0.03], [R + 0.001, 0.04], [R - 0.008, 0.04], [R - 0.013, 0.026], [R - 0.014, 0]], 32), { ...black, crease: 65 });
    kit.add(put([[R - 0.013, 0], [R - 0.015, 0.024], [R - 0.021, 0.032], [R - 0.032, 0.032], [R - 0.038, 0.022], [R - 0.039, 0]], 32), { color: colors.led, gloss: 0.5, head: true, crease: 65 });
    kit.add(put([[R - 0.036, 0.018], [R - 0.05, 0.002], [0, 0.002]], 24), { color: 0x17151c, gloss: 0.5, crease: 60 });
    // One projector in the middle, with a light blade reaching out to the ring on both sides.
    kit.add(put([[0.052, 0], [0.05, 0.026], [0.043, 0.028], [0.041, 0.016]], 20), chrome);
    kit.add(put([[0.043, 0.016], [0.034, 0.028], [0.018, 0.034], [0, 0.036]], 20), { color: 0xb4c6dc, gloss: 0.5, head: true, crease: 60 });
    for (const e of [-1, 1]) kit.add(onFront(panel(rect(x + e * 0.071 - 0.019, LAMP_Y - 0.007, x + e * 0.071 + 0.019, LAMP_Y + 0.007), { depth: 0.016, bevel: 0.003 }), NOSE + 0.03), { color: 0xeef2f6, gloss: 0.5, head: true });
  }
}

function furniture(kit: Kit) {
  // Thick protective strip the whole length of the car, broken only at the shut lines, with a bright inlay.
  const y0 = 1.268, y1 = 1.322;
  for (const [a, b] of [[NOSE + 0.05, A - 0.008], [A + 0.008, B - 0.008], [B + 0.008, C - 0.008], [C + 0.008, TAIL - 0.03]]) {
    kit.both(onSide(panel(rect(a, y0, b, y1, 0.008, 1), { depth: 0.032, bevel: 0.01, segments: 2 }), HALF - 0.002), black);
    kit.both(onSide(panel(rect(a + 0.014, 1.288, b - 0.014, 1.302), { depth: 0.003, bevel: 0.001 }), HALF + 0.0295), silver);
  }

  // Hinges stand proud: two leaves and a pin.
  for (const z of [A, B]) for (const y of [0.84, 1.362]) {
    kit.both(onSide(panel(rect(z - 0.042, y - 0.027, z + 0.078, y + 0.027, 0.008, 1), { depth: 0.014, bevel: 0.004 }), HALF - 0.002), black);
    kit.both(rod(0.0175, 0.084, 8).rotX(-Math.PI / 2).move(HALF + 0.016, y - 0.042, z), black);
  }
  // Pull handles with a push button.
  for (const z of [B - 0.14, C - 0.14]) {
    kit.both(onSide(panel(rect(z - 0.088, 1.335, z + 0.088, 1.389, 0.012, 2), { depth: 0.008, bevel: 0.003 }), HALF - 0.002), dark);
    kit.both(tube([[HALF + 0.004, 1.363, z - 0.075], [HALF + 0.034, 1.363, z - 0.057], [HALF + 0.034, 1.363, z + 0.018], [HALF + 0.004, 1.363, z + 0.03]], [0.007, 0.013]), black);
    kit.both(onSide(rod(0.0145, 0.026, 8, 0.004).move(z + 0.06, 1.361, 0), HALF + 0.002), chrome);
  }
  // Big mirrors, painted, with a black foot and an amber line.
  const mz = screenZ(1.55) + 0.16;
  kit.both(tube([[cabinHalf(1.47) - 0.01, 1.46, mz + 0.02], [0.875, 1.5, mz], [0.925, 1.53, mz]], [0.03, 0.022], 4, [0, 0, 1]), black);
  kit.both(onFront(panel(poly([[0.888, 1.5, 0.03], [1.062, 1.52, 0.04], [1.062, 1.69, 0.04], [0.888, 1.69, 0.03]], 3), { depth: 0.1, bevel: 0.03, segments: 3, back: true }), mz + 0.04), skin);
  kit.both(onRear(panel(poly([[0.888, 1.5, 0.03], [1.062, 1.52, 0.04], [1.062, 1.69, 0.04], [0.888, 1.69, 0.03]], 3), { depth: 0.022, bevel: 0.008 }), mz + 0.038), black);
  kit.both(onRear(panel(rect(0.904, 1.534, 1.046, 1.674, 0.018, 2), { depth: 0.004 }), mz + 0.059), chrome);
  kit.both(box(0.12, 0.01, 0.02, 0.004).move(0.985, 1.6, mz - 0.058), { color: colors.amber, gloss: 0.5 });
  // Slotted vents on the wings.
  kit.both(onSide(panel(rect(-0.86, 1.145, -0.7, 1.215, 0.012, 2), { depth: 0.012, bevel: 0.005 }), HALF - 0.002), black);
  for (const y of [1.166, 1.194]) kit.both(onSide(panel(rect(-0.85, y - 0.006, -0.71, y + 0.006, 0.003, 1), { depth: 0.006, bevel: 0.002 }), HALF + 0.008), silver);
}

function interior(kit: Kit) {
  const seat = { color: colors.hide }, dash = { color: 0x25222a }, side = { color: 0x4a3429 }, u = 0.2;
  for (const x of [-0.38, 0.38]) {
    kit.add(box(0.5, 0.16, 0.5, 0.05).move(x, 1.1 + u, 0.06), seat);
    kit.add(box(0.36, 0.52, 0.13, 0.04).rotX(0.14).move(x, 1.36 + u, 0.33), seat);
    for (const e of [-1, 1]) kit.add(box(0.1, 0.48, 0.17, 0.04).rotX(0.14).move(x + e * 0.21, 1.35 + u, 0.31), side);
    kit.add(box(0.28, 0.14, 0.1, 0.035).rotX(0.14).move(x, 1.67 + u, 0.375), seat);
  }
  kit.add(box(1.36, 0.42, 0.13, 0.04).rotX(0.14).move(0, 1.32 + u, 1.08), seat);
  for (const x of [-0.46, 0, 0.46]) kit.add(box(0.26, 0.11, 0.08, 0.03).rotX(0.14).move(x, 1.6 + u, 1.12), seat);
  kit.add(box(1.5, 0.16, 0.24, 0.03).move(0, 1.2 + u, -0.55), dash);
  kit.add(box(0.72, 0.13, 0.03, 0.01).rotX(-0.15).move(-0.16, 1.335 + u, -0.47), dash);
  kit.add(box(0.68, 0.105, 0.004, 0.001).rotX(-0.15).move(-0.16, 1.336 + u, -0.453), { color: 0x4e86b8, head: true }); // one wide screen
  kit.add(box(0.26, 0.2, 0.7, 0.03).move(0, 1.12 + u, -0.1), dash);
  const ring: P3[] = circle(0.185, 22).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.015, 6, [0, 0, 1], true).add(box(0.35, 0.04, 0.02, 0.008), box(0.04, 0.17, 0.02, 0.008).move(0, -0.09, 0), rod(0.055, 0.03, 12), rod(0.022, 0.24, 6).move(0, 0, -0.24));
  kit.add(wheel.rotX(-0.4).move(-0.38, 1.36 + u, -0.3), { color: 0x16141a });
  kit.add(onScreen(box(0.2, 0.055, 0.02, 0.008).move(0, 1.89, -0.1).add(box(0.014, 0.014, 0.1, 0.002).move(0, 1.89, -0.055))), dash); // rear-view mirror
  // Camera cases and a folded blanket in the boot.
  kit.add(box(0.52, 0.26, 0.46, 0.03).move(0.36, 1.43, 1.84), { color: 0x34414a });
  kit.add(box(0.48, 0.12, 0.42, 0.04).move(0.36, 1.61, 1.84), { color: 0xd1a452 });
  kit.add(box(0.56, 0.18, 0.5, 0.05).move(-0.36, 1.39, 1.82), { color: 0x8c4b36 });
}

/** Spare wheel in a hard round cover on the rear door: black shell, steel band, painted face. */
function spare(kit: Kit) {
  const R = 0.43, cx = 0.22, cy = 1.155;
  const put = (s: Soup) => onRear(s.move(cx, cy, 0), TAIL);
  kit.add(put(rod(0.14, 0.06, 14)), trim);
  for (const y of [-0.17, 0.15]) kit.add(put(box(0.72, 0.055, 0.03, 0.006).move(0.02, y, 0.018)), trim);
  kit.add(put(lathe([[0, 0.035], [R - 0.05, 0.035], [R - 0.012, 0.046], [R, 0.07], [R, 0.265], [R - 0.012, 0.293], [R - 0.05, 0.31], [R - 0.08, 0.31]], 40)), { ...black, crease: 40 });
  kit.add(put(lathe([[R - 0.004, 0.1], [R + 0.008, 0.105], [R + 0.008, 0.215], [R - 0.004, 0.22]], 40)), chrome);
  kit.add(put(lathe([[R - 0.06, 0.3], [R - 0.063, 0.317], [R - 0.074, 0.321], [R - 0.08, 0.312]], 40)), { ...chrome, crease: 60 });
  kit.add(put(lathe([[R - 0.078, 0.3], [R - 0.084, 0.318], [R - 0.11, 0.327], [0.225, 0.331], [0.214, 0.322], [0.2, 0.322], [0.189, 0.331], [0, 0.334]], 40)), { ...skin, crease: 40 });
  kit.add(put(rod(0.018, 0.01, 10).move(0, -0.29, 0.324)), chrome); // lock
}

/** All window panes as one soup. Call after buildBody. */
export const glassSoup = () => new Soup().add(...glassPanes);
