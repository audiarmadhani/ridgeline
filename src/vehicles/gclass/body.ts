import {
  box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3,
} from '../../truck/geo';
import type { Paint } from '../types';
import {
  arch, AXLE, BELT, cabinHalf, colors, EAVE, FLARE, HALF, hoodDrop, lean, NOSE, onScreen, onTailgate, rearZ, ROOF, screenZ, SILL, TAIL,
} from './dims';

const SKIN = 0.05, EDGE = 0.012, PILLAR = 0.055;
// Shut lines along the side.
const A = -0.661, B = 0.207, C = 1.004;

// Set by buildBody for the chosen paint: the body, and the roof.
let skin = { color: 0, gloss: 0.5 }, top = skin;
const dark = { color: colors.dark }, trim = { color: colors.trim }, strip = { color: colors.strip };
const chrome = { color: colors.chrome, gloss: 1 };

const glassPanes: Soup[] = [];
const frontWindow = poly([[screenZ(1.275) + 0.118, 1.275, 0.025], [B - 0.055, 1.275, 0.025], [B - 0.055, 1.79, 0.025], [screenZ(1.79) + 0.118, 1.79, 0.025]]);
const rearWindow = rect(B + 0.055, 1.275, C - 0.055, 1.79, 0.025);
const quarterWindow = rect(C + 0.055, 1.275, 1.965, 1.79, 0.025);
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

function sides(kit: Kit) {
  const f = arch(-AXLE), r = arch(AXLE);
  const cut = (a: P2[], y: number, from: 'front' | 'back'): P2 => { // point on the arch leg at height y
    const [p, q] = from === 'front' ? [a[0], a[1]] : [a[a.length - 1], a[a.length - 2]];
    return [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  };
  const wing: P2[] = [
    [NOSE + 0.052, 0.64], cut(f, 0.64, 'front'), ...f.slice(1, -1), cut(f, SILL, 'back'), [A - 0.004, SILL], [A - 0.004, BELT], [NOSE + 0.052, BELT],
  ];
  const wingSolid = onSide(panel(wing, { depth: 0.24, bevel: 0.018, segments: 2, back: true }), HALF - 0.24);
  kit.both(wingSolid.map((x, y, z) => [x, y > 1.1 ? y + hoodDrop(z) : y, z]), skin);

  const legAt = (z: number) => { const [p, q] = [r[0], r[1]]; return p[1] + ((q[1] - p[1]) * (z - p[0])) / (q[0] - p[0]); };
  const frontDoor = rect(A + 0.004, SILL, B - 0.004, BELT);
  const rearDoor: P2[] = [[B + 0.004, SILL], cut(r, SILL, 'front'), [C - 0.004, legAt(C - 0.004)], [C - 0.004, BELT], [B + 0.004, BELT]];
  const quarter: P2[] = [
    [C + 0.004, BELT], [C + 0.004, legAt(C + 0.004)], ...r.slice(1, -1), cut(r, 0.6, 'back'), [TAIL - PILLAR, 0.6], [TAIL - PILLAR, BELT],
  ];
  for (const p of [frontDoor, rearDoor, quarter]) kit.both(onSide(panel(p, { depth: SKIN, bevel: EDGE, segments: 2 }), HALF - SKIN), skin);

  // Squared flares, deep enough to line the wheel wells.
  for (const c of [-AXLE, AXLE]) {
    const inner = arch(c, -0.004, 0.53), outer = arch(c, 0.06, 0.53);
    kit.both(onSide(panel([...outer, ...inner.slice().reverse()], { depth: 0.4, bevel: 0.013, segments: 2, back: true }), FLARE - 0.4), trim);
  }
  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [[-1.99, 0.6], ...arch(-AXLE, 0.012, 0.6), ...arch(AXLE, 0.012, 0.6), [2.03, 0.6], [2.03, 1.1], [-1.99, 1.1]];
  kit.add(onSide(panel(tub, { depth: 1.5, back: true }), -0.75), dark);
}

function glasshouse(kit: Kit) {
  const Y0 = 1.18, cabX = cabinHalf(BELT);
  const aPost = (y: number) => screenZ(y) + PILLAR + 0.006;
  const dPost = (y: number) => rearZ(y) - PILLAR - 0.002;
  const upper: [P2[], P2[]][] = [
    [[[aPost(Y0), Y0], [B - 0.004, Y0], [B - 0.004, EAVE], [aPost(EAVE), EAVE]], frontWindow],
    [rect(B + 0.004, Y0, C - 0.004, EAVE), rearWindow],
    [[[C + 0.004, Y0], [dPost(Y0), Y0], [dPost(EAVE), EAVE], [C + 0.004, EAVE]], quarterWindow],
  ];
  for (const [o, w] of upper) kit.both(lean(onSide(panel(o, { holes: [w], depth: 0.04, bevel: 0.01 }), cabX - 0.04)), skin);
  // Shut lines filled close to the surface: deep painted walls would glint in them.
  for (const [z, foot] of [[A, SILL + 0.01], [B, SILL + 0.01], [C, 0.88]]) kit.both(onSide(panel(rect(z - 0.007, foot, z + 0.007, BELT - 0.012), { depth: 0.03 }), HALF - 0.039), dark);
  for (const z of [B, C]) kit.both(lean(onSide(panel(rect(z - 0.007, Y0, z + 0.007, EAVE), { depth: 0.03 }), cabX - 0.0375)), dark);
  kit.both(lean(onSide(panel([[aPost(Y0) - 0.012, Y0], [aPost(Y0) + 0.004, Y0], [aPost(EAVE) + 0.004, EAVE], [aPost(EAVE) - 0.012, EAVE]], { depth: 0.03 }), cabX - 0.039)), dark);
  const liner: P2[] = [[aPost(1.1) - 0.03, 1.1], [dPost(1.1) + 0.03, 1.1], [dPost(EAVE) + 0.03, EAVE], [aPost(EAVE) - 0.03, EAVE]];
  kit.both(lean(onSide(panel(liner, { holes: windows.map((w) => grow(w, -0.02)), depth: 0.034, bevel: 0.005, back: true }), cabX - 0.05)), dark);
  // Dividing bars: a fixed pane at the back of the rear door, sliding glass in the quarter.
  for (const z of [0.8, 1.51]) kit.both(lean(onSide(panel(rect(z - 0.011, 1.28, z + 0.011, 1.785), { depth: 0.022, bevel: 0.004 }), cabX - 0.04)), dark);
  for (const w of windows) {
    const pane = lean(onSide(panel(grow(w, -0.01), { depth: 0.001 }), cabX - 0.032));
    glassPanes.push(pane, pane.mirrored());
  }

  // Flat windscreen.
  const screen = across(1.285, 1.79, 0.062, 0.03);
  kit.add(onScreen(panel(across(1.17, EAVE, 0), { holes: [screen], depth: PILLAR, bevel: 0.013, segments: 2, back: true }), -PILLAR), skin);
  kit.add(onScreen(panel(across(1.17, EAVE, 0.03), { holes: [grow(screen, -0.02)], depth: 0.034, bevel: 0.005, back: true }), -0.065), dark);
  glassPanes.push(onScreen(panel(grow(screen, -0.012), { depth: 0.001 }), -0.042));
  for (const x of [-0.5, 0.08]) {
    const arm = tube([[x, 1.262, 0.005], [x + 0.06, 1.31, 0.014], [x + 0.34, 1.325, 0.012]], 0.007, 6);
    kit.add(onScreen(new Soup().add(arm, box(0.42, 0.016, 0.012, 0.004).rotZ(0.03).move(x + 0.32, 1.327, 0)), -0.034), dark);
    kit.add(onScreen(rod(0.014, 0.03, 8).move(x, 1.262, 0), 0), dark);
  }
}

function tail(kit: Kit) {
  const G = 0.6; // half width of the side-hinged door
  const low = (x0: number, x1: number, holes?: P2[][]) => onRear(panel(rect(x0, 0.6, x1, BELT), { holes, depth: PILLAR, bevel: EDGE, segments: 2, back: true }), TAIL - PILLAR);
  kit.add(low(-G, G), skin);
  kit.both(low(G + 0.008, HALF, [rect(0.655, 0.645, 0.77, 0.925, 0.012, 2)]), skin);
  const glass = rect(-0.485, 1.29, 0.485, 1.775, 0.035);
  kit.add(onTailgate(panel(rect(-G, 1.19, G, EAVE), { holes: [glass], depth: PILLAR, bevel: 0.01, back: true }), -PILLAR - 0.01), skin);
  kit.both(onTailgate(panel([[G + 0.008, 1.19], [cabinHalf(1.19), 1.19], [cabinHalf(EAVE), EAVE], [G + 0.008, EAVE]], { depth: PILLAR, bevel: 0.01, back: true }), -PILLAR - 0.01), skin);
  kit.add(onTailgate(panel(across(1.1, EAVE, 0.03), { holes: [grow(glass, -0.02)], depth: 0.034, bevel: 0.005, back: true }), -0.075), dark);
  glassPanes.push(onTailgate(panel(grow(glass, -0.012), { depth: 0.001 }), -0.052));
  kit.both(onRear(panel(rect(G - 0.004, 0.61, G + 0.012, BELT - 0.01), { depth: 0.03 }), TAIL - 0.039), dark);
  kit.both(onTailgate(panel(rect(G - 0.004, 1.19, G + 0.012, EAVE), { depth: 0.03 }), -0.047), dark);
  kit.add(box(2 * HALF - 0.008, 0.58, 0.05, 0.002).move(0, 0.898, TAIL - PILLAR - 0.022), dark);

  // Small tall lamps, low on the corners: amber, red, clear.
  kit.both(onRear(panel(rect(0.64, 0.63, 0.785, 0.94), { depth: 0.02 }), TAIL - 0.05), dark);
  for (const [y0, y1, style] of [
    [0.838, 0.915, { color: colors.amber }], [0.732, 0.833, { color: colors.red, tail: true }], [0.655, 0.727, { color: colors.lens }],
  ] as const) kit.both(onRear(panel(rect(0.662, y0, 0.763, y1), { depth: 0.05, bevel: 0.012, segments: 2 }), TAIL - 0.028), { gloss: 0.5, ...style });

  // Three proud hinges on the right, a handle on the left.
  for (const y of [0.74, 1.13, 1.62]) {
    const z = y > BELT ? rearZ(y) - 0.012 : TAIL;
    kit.add(onRear(panel(rect(G - 0.1, y - 0.026, G + 0.055, y + 0.026, 0.01, 2), { depth: 0.014, bevel: 0.004 }), z - 0.002), trim);
    kit.add(rod(0.015, 0.075, 8).rotX(-Math.PI / 2).move(G + 0.004, y - 0.0375, z + 0.016), trim);
  }
  kit.add(onRear(panel(rect(-0.565, 1.205, -0.425, 1.262, 0.012, 2), { depth: 0.014, bevel: 0.004 }), TAIL - 0.014), dark);
  kit.add(box(0.095, 0.02, 0.022, 0.006).move(-0.51, 1.233, TAIL + 0.014), chrome);
  kit.add(onRear(rod(0.013, 0.022, 10).move(-0.443, 1.233, 0), TAIL - 0.002), chrome);
  // Blank plate, low on the left.
  kit.add(box(0.35, 0.088, 0.014, 0.004).move(-0.42, 0.677, TAIL + 0.005), dark);
  kit.add(box(0.33, 0.068, 0.012, 0.003).move(-0.42, 0.677, TAIL + 0.01), { color: 0xe6dcc6 });
  // Rear wiper.
  kit.add(onTailgate(rod(0.017, 0.035, 10).move(-0.12, 1.805, 0), -0.012), dark);
  kit.add(onTailgate(tube([[-0.12, 1.805, 0.02], [-0.16, 1.7, 0.012], [-0.3, 1.52, -0.02]], 0.006, 6)), dark);
  kit.add(onTailgate(box(0.014, 0.36, 0.012, 0.003).rotZ(-0.65).move(-0.27, 1.575, -0.034)), dark);
}

function roof(kit: Kit) {
  const zf = screenZ(EAVE) - 0.004, zr = rearZ(EAVE) - 0.002, hw = cabinHalf(EAVE) + 0.004;
  const plan = (o: number, k = 0.045) => grow(poly([[-hw, zf, k], [hw, zf, k], [hw, zr, k], [-hw, zr, k]]), o);
  // Gutter all the way round: a painted lip, a dark channel, then the roof skin.
  kit.add(onTop(panel(plan(0.028), { depth: 0.012, back: true }), EAVE - 0.008), skin);
  kit.add(onTop(panel(plan(0.028), { holes: [plan(0.016)], depth: 0.04, bevel: 0.005 }), EAVE - 0.004), skin);
  kit.add(onTop(panel(plan(0.017), { depth: 0.004 }), EAVE + 0.004), dark);
  kit.add(onTop(panel(plan(-0.018), { depth: ROOF - EAVE - 0.004, bevel: 0.045, segments: 4 }), EAVE + 0.004), top);
  for (const x of [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45]) kit.add(onTop(panel(rect(x - 0.03, zf + 0.16, x + 0.03, zr - 0.13, 0.02, 2), { depth: 0.013, bevel: 0.011 }), ROOF - 0.002), top);
  kit.add(onTop(panel(plan(-0.06), { depth: 0.01 }), EAVE - 0.02).flip(), { color: 0x77706c }); // headliner
}

function bonnet(kit: Kit) {
  const y = BELT + 0.026, back = -0.868;
  kit.add(drop(onTop(panel(poly([[-0.615, NOSE + 0.004, 0.03], [0.615, NOSE + 0.004, 0.03], [0.615, back, 0.01], [-0.615, back, 0.01]]), { depth: 0.09, bevel: 0.018, segments: 3 }), y - 0.09)), skin);
  // Raised edges, with a flat field between them.
  kit.both(drop(onTop(panel(poly([[0.455, NOSE + 0.035, 0.02], [0.594, NOSE + 0.035, 0.02], [0.594, back - 0.018, 0.02], [0.4, back - 0.018, 0.02]], 3), { depth: 0.032, bevel: 0.016, segments: 2 }), y - 0.014)), skin);
  // Cowl with two louvres.
  kit.add(onTop(panel(rect(-HALF + 0.02, back + 0.008, HALF - 0.02, -0.68), { depth: 0.05, bevel: 0.008 }), BELT - 0.05), skin);
  for (const x of [-0.36, 0.36]) {
    kit.add(onTop(panel(rect(x - 0.2, back + 0.022, x + 0.2, back + 0.092, 0.01, 2), { depth: 0.005 }), BELT - 0.002), dark);
    for (let i = 0; i < 11; i++) kit.add(box(0.012, 0.01, 0.066, 0.003).move(x - 0.175 + i * 0.035, BELT + 0.005, back + 0.057), trim);
  }
  kit.both(drop(box(0.02, 0.05, 0.08, 0.007).move(0.622, BELT + 0.008, -1.1)), trim);

  // Indicators, standing on the front corners of the wings.
  const wing = BELT + hoodDrop(-1.95), iz = NOSE + 0.115;
  kit.both(box(0.105, 0.022, 0.18, 0.006).move(0.712, wing + 0.008, iz + 0.012), dark);
  kit.both(onFront(panel(poly([[0.665, wing + 0.017], [0.759, wing + 0.017], [0.759, wing + 0.066, 0.016], [0.665, wing + 0.066, 0.016]], 3), { depth: 0.115, bevel: 0.014, segments: 2, back: true }), iz + 0.035), { color: colors.amber, gloss: 0.5 });
  kit.both(onRear(panel(poly([[0.665, wing + 0.017], [0.759, wing + 0.017], [0.759, wing + 0.066, 0.016], [0.665, wing + 0.066, 0.016]], 3), { depth: 0.06, bevel: 0.025, segments: 2 }), iz + 0.035), dark);
}

function face(kit: Kit) {
  const nt = BELT + hoodDrop(NOSE);
  const mouth = rect(-0.622, 0.795, 0.622, 1.125, 0.025);
  kit.add(onFront(panel(rect(-HALF, 0.64, HALF, nt - 0.002), { holes: [mouth], depth: 0.052, bevel: 0.016, segments: 2, back: true }), NOSE + 0.05), skin);
  kit.add(box(2 * HALF - 0.008, 0.505, 0.03, 0.002).move(0, 0.908, NOSE + 0.064), dark); // behind the seam at the corners
  // Shut lines between the wings and the grille panel.
  for (const [y0, y1] of [[1.13, nt - 0.02], [0.65, 0.79]]) kit.both(box(0.007, y1 - y0, 0.004, 0.001).move(0.63, (y0 + y1) / 2, NOSE - 0.002), dark);
  // Flat black panel: slats in the middle, a round lamp at each end.
  const lampX = 0.475, lampY = 0.96, R = 0.118;
  const open = rect(-0.315, 0.822, 0.315, 1.098, 0.012, 2);
  const lampHole = (x: number) => circle(R, 32, x, lampY);
  kit.add(onFront(panel(grow(mouth, 0.004), { holes: [open, lampHole(-lampX), lampHole(lampX)], depth: 0.03, bevel: 0.006 }), NOSE + 0.034), trim);
  kit.add(onFront(panel(grow(mouth, 0.01), { depth: 0.01 }), NOSE + 0.062), { color: 0x131117 });
  for (let i = 0; i < 6; i++) kit.add(box(0.634, 0.024, 0.036, 0.007).rotX(0.2).move(0, 0.85 + i * 0.044, NOSE + 0.018), strip);
  for (const x of [-0.105, 0.105]) kit.add(box(0.014, 0.27, 0.02, 0.004).move(x, lampY, NOSE + 0.024), trim);
  for (const x of [-lampX, lampX]) {
    const put = (p: P2[], n: number) => onFront(lathe(p, n).move(x, lampY, 0), NOSE + 0.03);
    kit.add(put([[0.117, -0.01], [0.117, 0.036], [0.112, 0.042], [0.103, 0.042], [0.099, 0.03], [0.097, 0]], 32), { ...chrome, crease: 65 });
    kit.add(put([[0.1, 0.01], [0.094, 0.024], [0.07, 0.034], [0.062, 0.032]], 28), { color: 0xa9b4bf, gloss: 0.5, head: true, crease: 60 });
    kit.add(put([[0.063, 0.028], [0.06, 0.038], [0.03, 0.045], [0, 0.047]], 24), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
    // Stone guard: three thin bars on a ring of clips.
    for (const dy of [-0.045, 0, 0.045]) {
      const w = Math.sqrt(0.112 ** 2 - dy ** 2);
      kit.add(tube([[x - w, lampY + dy, NOSE - 0.008], [x - w * 0.7, lampY + dy, NOSE - 0.03], [x + w * 0.7, lampY + dy, NOSE - 0.03], [x + w, lampY + dy, NOSE - 0.008]], 0.0042, 5), dark);
    }
  }
}

function furniture(kit: Kit) {
  // Rub strip the whole length of the car, broken only at the shut lines.
  const y0 = 1.064, y1 = 1.108;
  for (const [a, b] of [[NOSE + 0.05, A - 0.008], [A + 0.008, B - 0.008], [B + 0.008, C - 0.008], [C + 0.008, TAIL - 0.03]]) {
    kit.both(onSide(panel(rect(a, y0, b, y1, 0.006, 2), { depth: 0.022, bevel: 0.008, segments: 2 }), HALF - 0.002), trim);
    kit.both(onSide(panel(rect(a + 0.012, 1.08, b - 0.012, 1.092), { depth: 0.003 }), HALF + 0.0195), strip);
  }
  kit.both(onRear(panel(rect(G_POST, y0, HALF - 0.004, y1, 0.006, 2), { depth: 0.022, bevel: 0.008, segments: 2 }), TAIL - 0.002), trim);

  // Hinges stand proud: two leaves and a pin.
  for (const z of [A, B]) for (const y of [0.72, 1.156]) {
    kit.both(onSide(panel(rect(z - 0.04, y - 0.026, z + 0.075, y + 0.026, 0.008, 2), { depth: 0.014, bevel: 0.004 }), HALF - 0.002), trim);
    kit.both(rod(0.0165, 0.08, 8).rotX(-Math.PI / 2).move(HALF + 0.015, y - 0.04, z), trim);
  }
  // Pull handles with a push button.
  for (const z of [B - 0.13, C - 0.13]) {
    kit.both(onSide(panel(rect(z - 0.085, 1.128, z + 0.085, 1.182, 0.012, 2), { depth: 0.008, bevel: 0.003 }), HALF - 0.002), dark);
    kit.both(tube([[HALF + 0.004, 1.157, z - 0.072], [HALF + 0.032, 1.157, z - 0.055], [HALF + 0.032, 1.157, z + 0.018], [HALF + 0.004, 1.157, z + 0.03]], [0.006, 0.011]), chrome);
    kit.both(onSide(rod(0.0145, 0.024, 12, 0.004).move(z + 0.058, 1.155, 0), HALF + 0.002), chrome);
  }
  // Mirrors on two-legged brackets.
  const mz = screenZ(1.33) + 0.15;
  for (const y of [1.255, 1.33]) kit.both(tube([[cabinHalf(y) - 0.01, y, mz + 0.03], [0.9, 1.36 + (y - 1.29) * 0.7, mz + 0.01]], 0.009, 6), dark);
  kit.both(onFront(panel(rect(0.862, 1.3, 0.99, 1.49, 0.02, 3), { depth: 0.055, bevel: 0.018, segments: 2, back: true }), mz + 0.025), dark);
  kit.both(onRear(panel(rect(0.874, 1.312, 0.978, 1.478, 0.012, 2), { depth: 0.004 }), mz + 0.024), chrome);
  // Fuel flap on the right, vent louvres behind the quarter windows.
  kit.add(onSide(panel(rect(1.93, 0.8, 2.0, 0.94), { depth: 0.001 }), HALF - 0.0005), dark);
  kit.add(onSide(panel(rect(1.934, 0.804, 1.996, 0.936, 0.008, 2), { depth: 0.006, bevel: 0.003 }), HALF), skin);
  // Side repeater and jacking slots.
  kit.both(onSide(panel(rect(-0.8, 1.0, -0.73, 1.032, 0.008, 2), { depth: 0.014, bevel: 0.005 }), HALF - 0.002), { color: colors.amber, gloss: 0.5 });
}
const G_POST = 0.62;

function interior(kit: Kit) {
  const seat = { color: colors.cloth }, dash = { color: 0x2c2831 }, side = { color: 0x7a6852 };
  for (const x of [-0.36, 0.36]) {
    kit.add(box(0.48, 0.16, 0.5, 0.04).move(x, 1.1, 0.06), seat);
    kit.add(box(0.46, 0.5, 0.13, 0.04).rotX(0.14).move(x, 1.36, 0.33), seat);
    kit.add(box(0.1, 0.46, 0.14, 0.03).rotX(0.14).move(x - 0.2, 1.36, 0.325), side);
    kit.add(box(0.1, 0.46, 0.14, 0.03).rotX(0.14).move(x + 0.2, 1.36, 0.325), side);
    kit.add(box(0.27, 0.13, 0.08, 0.03).rotX(0.14).move(x, 1.68, 0.375), seat);
  }
  kit.add(box(1.3, 0.42, 0.13, 0.04).rotX(0.14).move(0, 1.32, 1.12), seat);
  kit.add(box(1.42, 0.16, 0.24, 0.02).move(0, 1.2, -0.56), dash);
  kit.add(box(0.42, 0.1, 0.14, 0.015).move(-0.36, 1.31, -0.54), dash);
  kit.add(tube([[0, 1.08, -0.2], [0, 1.3, -0.26]], 0.01, 5).add(box(0.032, 0.045, 0.032, 0.01).move(0, 1.31, -0.262)), dash); // gear lever
  const ring: P3[] = circle(0.195, 22).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.013, 6, [0, 0, 1], true).add(box(0.37, 0.035, 0.02, 0.008), box(0.035, 0.18, 0.02, 0.008).move(0, -0.095, 0), rod(0.05, 0.03, 12), rod(0.022, 0.24, 6).move(0, 0, -0.24));
  kit.add(wheel.rotX(-0.4).move(-0.36, 1.37, -0.3), { color: 0x16141a });
  kit.add(onScreen(box(0.2, 0.055, 0.02, 0.008).move(0, 1.73, -0.1).add(box(0.014, 0.014, 0.075, 0.002).move(0, 1.74, -0.068))), dash); // rear-view mirror
  // Blankets and a cool box in the boot.
  kit.add(box(0.5, 0.3, 0.44, 0.03).move(0.34, 1.24, 1.76), { color: 0xd9cdb4 });
  kit.add(box(0.51, 0.05, 0.45, 0.02).move(0.34, 1.4, 1.76), { color: 0x7d3a2c });
  kit.add(box(0.55, 0.16, 0.5, 0.05).move(-0.33, 1.17, 1.74), { color: 0x8a4a35 });
  kit.add(box(0.5, 0.1, 0.46, 0.04).move(-0.34, 1.29, 1.74), { color: 0xc09a52 });
}

/** Spare wheel in a hard cover on the rear door. */
function spare(kit: Kit) {
  const R = 0.41, cx = 0.175, cy = 1.0;
  const put = (s: Soup) => onRear(s.move(cx, cy, 0), TAIL);
  kit.add(put(rod(0.13, 0.08, 12)), trim);
  kit.add(put(box(0.7, 0.05, 0.03, 0.006).move(0.05, -0.19, 0.02)), trim);
  kit.add(put(box(0.7, 0.05, 0.03, 0.006).move(0.05, 0.16, 0.02)), trim);
  kit.add(put(lathe([[0, 0.05], [R - 0.05, 0.05], [R - 0.012, 0.062], [R, 0.09], [R, 0.27], [R - 0.012, 0.298], [R - 0.05, 0.312], [R - 0.075, 0.312]], 44)), { ...trim, crease: 40 });
  kit.add(put(lathe([[R - 0.004, 0.13], [R + 0.007, 0.134], [R + 0.007, 0.226], [R - 0.004, 0.23]], 44)), { color: colors.chrome, gloss: 1 });
  kit.add(put(lathe([[R - 0.072, 0.3], [R - 0.074, 0.316], [R - 0.09, 0.323], [0.2, 0.327], [0.188, 0.319], [0.176, 0.327], [0, 0.329]], 44)), { ...skin, crease: 40 });
  kit.add(put(rod(0.02, 0.012, 10).move(0, -0.27, 0.32)), { color: colors.chrome, gloss: 1 }); // lock
}

/** All window panes as one soup. Call after buildBody. */
export const glassSoup = () => new Soup().add(...glassPanes);
