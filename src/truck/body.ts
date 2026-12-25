import { hex } from '../look/palette';
import {
  arch, AXLE, BELT, cabinHalf, colors, COWL, EAVE, HALF, hoodDrop, lean, NOSE, onScreen, onTailgate, rearZ, screenZ, SILL, TAIL, taper,
} from './dims';
import {
  bend, box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type Corner, type P2, type P3,
} from './geo';

export interface Paint { paint: number; roof: number }

const SKIN = 0.05; // sheet thickness of door panels
const EDGE = 0.013;
const PILLAR = 0.055;

const glassPanes: Soup[] = [];

/** Side windows, shared by the outer skin, the rubber liner and the glass. */
const frontWindow = poly([[screenZ(1.3) + 0.125, 1.3, 0.03], [0.112, 1.3, 0.035], [0.112, 1.83, 0.035], [screenZ(1.83) + 0.125, 1.83, 0.03]]);
const rearWindow = rect(0.232, 1.3, 0.925, 1.83, 0.035);
const quarterWindow = poly([[1.05, 1.3, 0.035], [2.06, 1.3, 0.06], [2.02, 1.83, 0.06], [1.05, 1.83, 0.035]]);
const windows = [frontWindow, rearWindow, quarterWindow];

const across = (y0: number, y1: number, inset: number, r = 0): P2[] =>
  poly([[-cabinHalf(y0) + inset, y0, r], [cabinHalf(y0) - inset, y0, r], [cabinHalf(y1) - inset, y1, r], [-cabinHalf(y1) + inset, y1, r]]);

export function buildBody(kit: Kit, { paint, roof }: Paint) {
  glassPanes.length = 0;
  const skin = { color: paint, gloss: 0.5 };
  const decal = { ...skin, stripe: true };
  const cream = { color: roof, gloss: 0.5 };
  const dark = { color: colors.dark };
  const trim = { color: colors.trim };
  const chrome = { color: colors.chrome, gloss: 1 };

  // ---- lower sides -------------------------------------------------------------------------------
  const f = arch(-AXLE), r = arch(AXLE);
  const cut = (a: P2[], y: number, from: 'front' | 'back'): P2 => { // point on the arch leg at height y
    const [p, q] = from === 'front' ? [a[0], a[1]] : [a[a.length - 1], a[a.length - 2]];
    return [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  };
  const wing: P2[] = [
    [NOSE + 0.052, 0.66], cut(f, 0.66, 'front'), ...f.slice(1, -1), cut(f, SILL, 'back'), [-0.797, SILL], [-0.797, BELT], [NOSE + 0.052, BELT],
  ];
  const wingSolid = onSide(panel(wing, { depth: 0.27, bevel: 0.022, segments: 2, back: true }), HALF - 0.27);
  wingSolid.map((x, y, z) => [x, y > 1.12 ? y + hoodDrop(z) : y, z]);
  kit.both(taper(wingSolid), decal);

  const frontDoor = poly([[-0.79, SILL], [0.168, SILL], [0.168, BELT], [-0.79, BELT]]);
  const rearDoor: P2[] = [[0.176, SILL], cut(r, SILL, 'front'), cut(r, 0.936, 'front'), [0.99, BELT], [0.176, BELT]];
  const quarter: P2[] = [
    [0.998, BELT], [0.998, 0.958], ...r.filter(([z]) => z > 1.0).slice(0, -1), cut(r, 0.62, 'back'), [TAIL - PILLAR, 0.62], [TAIL - PILLAR, BELT],
  ];
  for (const p of [frontDoor, rearDoor, quarter]) kit.both(onSide(panel(p, { depth: SKIN, bevel: EDGE }), HALF - SKIN), decal);

  // Flared arches run deep into the body and double as wheel tubs.
  for (const c of [-AXLE, AXLE]) {
    const inner = arch(c, -0.006, 0.535), outer = arch(c, 0.055, 0.535, 0.09, 1);
    const flare = onSide(panel([...outer, ...inner.slice().reverse()], { depth: 0.45, bevel: 0.014, segments: 2, back: true }), 0.487);
    kit.both(taper(flare), trim);
  }

  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [
    [-1.93, 0.6], ...arch(-AXLE, 0.012, 0.6), ...arch(AXLE, 0.012, 0.6), [2.2, 0.6], [2.2, 1.1], [-1.93, 1.1],
  ];
  kit.add(taper(onSide(panel(tub, { depth: 1.58, back: true }), -0.79)), dark);

  // ---- glasshouse --------------------------------------------------------------------------------
  const Y0 = 1.225;
  const aPost = (y: number) => screenZ(y) + PILLAR + 0.007;
  const dPost = (y: number) => rearZ(y) - PILLAR - 0.002;
  const upper: [P2[], P2[]][] = [
    [[[aPost(Y0), Y0], [0.168, Y0], [0.168, EAVE], [aPost(EAVE), EAVE]], frontWindow],
    [rect(0.176, Y0, 0.99, EAVE), rearWindow],
    [[[0.998, Y0], [dPost(Y0), Y0], [dPost(EAVE), EAVE], [0.998, EAVE]], quarterWindow],
  ];
  const cabX = HALF - 0.014;
  for (const [o, w] of upper) kit.both(lean(onSide(panel(o, { holes: [w], depth: 0.04, bevel: 0.011 }), cabX - 0.04)), skin);

  const linerSide: P2[] = [[aPost(1.1) - 0.03, 1.1], [dPost(1.1) + 0.03, 1.1], [dPost(EAVE) + 0.03, EAVE], [aPost(EAVE) - 0.03, EAVE]];
  const seals = windows.map((w) => grow(w, -0.016));
  kit.both(lean(onSide(panel(linerSide, { holes: seals, depth: 0.03, bevel: 0.005, back: true }), cabX - 0.052)), dark);
  // Sliding rear pane: one upright bar.
  kit.both(lean(onSide(panel(rect(1.545, 1.305, 1.572, 1.825), { depth: 0.02, bevel: 0.004 }), cabX - 0.04)), dark);
  for (const w of windows) {
    const pane = lean(onSide(panel(grow(w, -0.01), { depth: 0.001 }), cabX - 0.034));
    glassPanes.push(pane, pane.mirrored());
  }

  // Windscreen frame.
  const screen = across(1.3, 1.835, 0.058, 0.045);
  kit.add(onScreen(panel(across(1.2, EAVE, 0), { holes: [screen], depth: PILLAR, bevel: 0.014, segments: 2 }), -PILLAR), skin);
  kit.add(onScreen(panel(across(1.2, EAVE, 0.03), { holes: [grow(screen, -0.018)], depth: 0.03, bevel: 0.005, back: true }), -0.065), dark);
  glassPanes.push(onScreen(panel(grow(screen, -0.012), { depth: 0.001 }), -0.044));

  // Wipers, parked.
  for (const x of [-0.52, 0.1]) {
    const arm = tube([[x, 1.285, 0.005], [x + 0.06, 1.33, 0.014], [x + 0.36, 1.345, 0.012]], 0.007, 6);
    const blade = box(0.44, 0.016, 0.012, 0.004).rotZ(0.03).move(x + 0.33, 1.347, 0.0);
    kit.add(onScreen(new Soup().add(arm, blade), -0.034), dark);
    kit.add(onScreen(rod(0.014, 0.03, 8).move(x, 1.285, 0), 0), dark);
  }

  // ---- tail --------------------------------------------------------------------------------------
  const G = 0.665; // half width of the tailgate
  const backLow = (x0: number, x1: number, holes?: P2[][]) => onRear(panel(rect(x0, 0.62, x1, BELT), { holes, depth: PILLAR, bevel: EDGE }), TAIL - PILLAR);
  kit.add(backLow(-G, G), decal);
  const lampHole = rect(G + 0.034, 0.74, HALF - 0.034, 1.04, 0.012);
  kit.both(backLow(G + 0.008, HALF, [lampHole]), decal);
  const rearGlass = poly([[-0.57, 1.31, 0.05], [0.57, 1.31, 0.05], [0.53, 1.82, 0.05], [-0.53, 1.82, 0.05]]);
  kit.add(onTailgate(panel([[-G, Y0], [G, Y0], [G - 0.045, EAVE], [-G + 0.045, EAVE]], { holes: [rearGlass], depth: PILLAR, bevel: 0.011 }), -PILLAR - 0.012), skin);
  kit.both(onTailgate(panel([[G + 0.008, Y0], [cabinHalf(Y0), Y0], [cabinHalf(EAVE), EAVE], [G - 0.037, EAVE]], { depth: PILLAR, bevel: 0.011 }), -PILLAR - 0.012), skin);
  kit.add(onTailgate(panel(across(1.1, EAVE, 0.03), { holes: [grow(rearGlass, -0.018)], depth: 0.03, bevel: 0.005, back: true }), -0.077), dark);
  glassPanes.push(onTailgate(panel(grow(rearGlass, -0.012), { depth: 0.001 }), -0.056));

  // Tail lamp clusters: amber over red over clear.
  const lamps: [number, number, object][] = [
    [0.955, 1.035, { color: colors.amber }],
    [0.83, 0.95, { color: colors.red, tail: true }],
    [0.745, 0.825, { color: colors.lens }],
  ];
  const lx0 = G + 0.04, lx1 = HALF - 0.04;
  kit.both(onRear(panel(rect(G + 0.02, 0.73, HALF - 0.02, 1.05), { depth: 0.02 }), TAIL - 0.05), dark);
  for (const [y0, y1, style] of lamps) {
    kit.both(onRear(panel(rect(lx0, y0, lx1, y1, 0), { depth: 0.045, bevel: 0.012, segments: 2 }), TAIL - 0.03), { color: 0, gloss: 0.5, ...style });
  }
  // Backing for the seams at the corners.
  kit.add(box(2 * HALF - 0.03, 0.56, 0.05, 0.004).move(0, 0.925, TAIL - PILLAR - 0.022), dark);
  // Hinges, tailgate handle, number plate.
  for (const y of [0.78, 1.12]) kit.add(box(0.085, 0.042, 0.03, 0.008).move(G - 0.022, y, TAIL + 0.008), trim);
  kit.add(box(0.17, 0.055, 0.02, 0.006).move(-0.5, 1.13, TAIL + 0.004), dark);
  kit.add(box(0.12, 0.02, 0.022, 0.006).move(-0.5, 1.135, TAIL + 0.018), chrome);
  kit.add(box(0.4, 0.135, 0.016, 0.005).move(-0.42, 0.8, TAIL + 0.006), dark);
  kit.add(box(0.375, 0.11, 0.012, 0.003).move(-0.42, 0.8, TAIL + 0.012), { color: colors.cream });
  for (const [x, w] of [[-0.55, 0.045], [-0.485, 0.045], [-0.4, 0.05], [-0.335, 0.03], [-0.285, 0.045]]) {
    kit.add(box(w, 0.055, 0.006, 0.001).move(x, 0.8, TAIL + 0.018), { color: hex.paintRed });
  }

  // ---- roof --------------------------------------------------------------------------------------
  const zf = screenZ(EAVE) - 0.01, zr = rearZ(EAVE) + 0.0, hw = cabinHalf(EAVE) + 0.008;
  // Small overhang on purpose: anything in the 2 to 4 cm range casts a shadow thinner than a shadow map texel.
  const plan = (o: number, k = 0.06) => grow(poly([[-hw, zf, k], [hw, zf, k], [hw, zr, k], [-hw, zr, k]]), o);
  kit.add(onTop(panel(plan(0.009), { depth: 0.022, bevel: 0.007, back: true }), EAVE - 0.012), trim);
  kit.add(onTop(panel(plan(0), { depth: 0.078, bevel: 0.05, segments: 4 }), EAVE + 0.008), cream);
  for (const x of [-0.48, -0.24, 0, 0.24, 0.48]) {
    kit.add(onTop(panel(rect(x - 0.035, zf + 0.2, x + 0.035, zr - 0.14, 0.02, 2), { depth: 0.014, bevel: 0.012 }), EAVE + 0.082), cream);
  }
  kit.add(onTop(panel(plan(-0.06), { depth: 0.01 }), EAVE - 0.02).flip(), { color: 0x6b6068 }); // headliner

  // ---- bonnet ------------------------------------------------------------------------------------
  const drop = (s: Soup) => taper(s.map((x, y, z) => [x, y + hoodDrop(z), z]));
  const hood = poly([[-0.605, NOSE + 0.005, 0.05], [0.605, NOSE + 0.005, 0.05], [0.605, -0.925, 0.02], [-0.605, -0.925, 0.02]]);
  kit.add(drop(onTop(panel(hood, { depth: 0.09, bevel: 0.024, segments: 3 }), BELT - 0.045)), skin);
  const bulge: Corner[] = [[-0.2, NOSE + 0.16, 0.05], [0.2, NOSE + 0.16, 0.05], [0.33, -1.02, 0.05], [-0.33, -1.02, 0.05]];
  kit.add(drop(onTop(panel(poly(bulge), { depth: 0.018, bevel: 0.017 }), BELT + 0.044)), skin);
  // Cowl vent between bonnet and glass.
  kit.add(onTop(panel(rect(-0.8, -0.925, 0.8, COWL + 0.03), { depth: 0.03, bevel: 0.006 }), BELT - 0.045), trim);
  for (let i = 0; i < 9; i++) kit.add(box(0.075, 0.008, 0.035, 0.003).move(-0.4 + i * 0.1, BELT - 0.013, -0.895), dark);
  // Bonnet catches.
  kit.both(drop(box(0.022, 0.05, 0.075, 0.007).move(0.612, BELT + 0.006, -1.78)), trim);

  // ---- nose --------------------------------------------------------------------------------------
  const nw = HALF, nt = BELT + hoodDrop(NOSE);
  const mouth = rect(-0.735, 0.835, 0.735, 1.105, 0.045);
  const face = rect(-nw, 0.66, nw, nt - 0.004);
  kit.add(taper(onFront(panel(face, { holes: [mouth], depth: 0.055, bevel: 0.018, segments: 2 }), NOSE + 0.05)), skin);
  kit.add(taper(onFront(panel(grow(mouth, 0.02), { depth: 0.02 }), NOSE + 0.07)), dark);
  kit.add(taper(onFront(panel(rect(-nw + 0.014, 0.672, nw - 0.014, nt - 0.02), { holes: [mouth], depth: 0.05 }), NOSE + 0.08)), dark);
  // Surround and slats.
  kit.add(taper(onFront(panel(grow(mouth, 0.004), { holes: [grow(mouth, -0.013)], depth: 0.05, bevel: 0.006 }), NOSE + 0.05)), chrome);
  for (let i = 0; i < 5; i++) kit.add(box(0.72, 0.018, 0.03, 0.006).rotX(0.25).move(0, 0.876 + i * 0.047, NOSE + 0.025), { color: hex.chrome, gloss: 0.5 });
  for (const x of [-0.36, -0.12, 0.12, 0.36]) kit.add(box(0.022, 0.244, 0.026, 0.005).move(x, 0.97, NOSE + 0.032), trim);
  for (const x of [-0.505, 0.505]) {
    const bezel = lathe([[0.13, -0.02], [0.13, 0.03], [0.122, 0.046], [0.11, 0.046], [0.1, 0.02], [0.098, 0]], 28);
    kit.add(onFront(bezel.move(x, 0.97, 0), NOSE + 0.03), { ...chrome, crease: 65 });
    const lens = lathe([[0.104, 0.004], [0.096, 0.016], [0.066, 0.026], [0.06, 0.02]], 28);
    kit.add(onFront(lens.move(x, 0.97, 0), NOSE + 0.03), { color: 0x8f9bb0, gloss: 0.5, head: true, crease: 60 });
    const core = lathe([[0.061, 0.016], [0.058, 0.028], [0.03, 0.036], [0, 0.038]], 24);
    kit.add(onFront(core.move(x, 0.97, 0), NOSE + 0.03), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
  }
  kit.both(onFront(panel(rect(0.648, 0.86, 0.716, 1.08, 0.012, 2), { depth: 0.04, bevel: 0.012 }), NOSE + 0.035), { color: colors.amber, gloss: 0.5 });

  // ---- side furniture ----------------------------------------------------------------------------
  for (const z of [0.05, 0.87]) {
    kit.both(onSide(panel(rect(z - 0.085, 1.165, z + 0.085, 1.212, 0.012, 2), { depth: 0.008, bevel: 0.003 }), HALF - 0.002), dark);
    kit.both(onSide(panel(rect(z - 0.07, 1.182, z + 0.075, 1.204, 0.008, 2), { depth: 0.018, bevel: 0.006 }), HALF + 0.004), chrome);
  }
  for (const [z, y] of [[-0.793, 0.72], [-0.793, 1.04], [0.172, 0.72], [0.172, 1.04]]) kit.both(box(0.022, 0.07, 0.03, 0.006).move(HALF + 0.002, y, z), skin);
  // Mirrors.
  const mz = screenZ(1.36) + 0.12;
  const arm = tube(bend([[0.82, 1.3, mz], [0.93, 1.31, mz - 0.03], [0.955, 1.36, mz - 0.03]], 0.03), 0.011, 6);
  kit.both(arm, dark);
  const shell = panel(poly([[-0.075, -0.1, 0.02], [0.075, -0.1, 0.03], [0.075, 0.1, 0.03], [-0.075, 0.1, 0.02]]), { depth: 0.06, bevel: 0.022, segments: 2, back: true });
  kit.both(onFront(shell.move(0.985, 1.44, 0), mz), dark);
  kit.both(onRear(panel(rect(0.922, 1.352, 1.048, 1.528, 0.015), { depth: 0.004 }), mz), chrome);
  // Fuel flap on the right.
  kit.add(onSide(panel(rect(1.99, 0.98, 2.14, 1.12, 0.02), { depth: 0.01, bevel: 0.005 }), HALF - 0.003), trim);
  kit.add(onSide(lathe([[0.052, 0], [0.052, 0.02], [0.044, 0.03], [0, 0.03]], 18).move(2.065, 1.05, 0), HALF), { color: colors.steel, crease: 40 });
  kit.add(box(0.014, 0.018, 0.07, 0.005).move(HALF + 0.034, 1.05, 2.065), dark);
  // Side repeaters.
  kit.both(taper(onSide(panel(rect(-0.965, 1.005, -0.9, 1.035, 0.008, 2), { depth: 0.014, bevel: 0.005 }), HALF - 0.002)), { color: colors.amber, gloss: 0.5 });

  buildInterior(kit);
}

/** Recovery boards bolted over the left rear window. */
export function buildBoards(kit: Kit) {
  const dark = { color: colors.dark }, cabX = HALF - 0.014;
  const slots: P2[][] = [];
  for (let i = 0; i < 6; i++) for (const y of [1.445, 1.515, 1.62, 1.69]) slots.push(rect(1.2 + i * 0.125, y - 0.016, 1.27 + i * 0.125, y + 0.016, 0.008, 2));
  const board = panel(poly([[1.12, 1.4, 0.04], [1.98, 1.4, 0.04], [1.98, 1.735, 0.04], [1.12, 1.735, 0.04]]), { holes: slots, depth: 0.022, bevel: 0.006 });
  kit.add(lean(onSide(board, cabX + 0.03)).scale(-1, 1, 1), { color: 0xe07a30 });
  kit.add(lean(onSide(panel(rect(1.13, 1.41, 1.97, 1.725, 0.035), { depth: 0.018, back: true }), cabX + 0.014)).scale(-1, 1, 1), { color: 0xa84f22 });
  for (const z of [1.16, 1.94]) kit.add(lean(onSide(panel(rect(z - 0.018, 1.34, z + 0.018, 1.8, 0.01, 2), { depth: 0.03, bevel: 0.005 }), cabX - 0.012)).scale(-1, 1, 1), dark);
  for (const z of [1.16, 1.94]) kit.add(onSide(rod(0.022, 0.03, 8)).move(cabX + 0.03, 1.5675, z).map((x, y, zz) => [-(x - (y - BELT) * 0.135), y, zz], true), dark);
}

function buildInterior(kit: Kit) {
  const seat = { color: colors.tan }, dash = { color: 0x2c2831 };
  for (const x of [-0.38, 0.38]) {
    kit.add(box(0.48, 0.16, 0.5, 0.04).move(x, 1.1, -0.02), seat);
    kit.add(box(0.46, 0.56, 0.13, 0.04).rotX(0.16).move(x, 1.36, 0.27), seat);
    kit.add(box(0.26, 0.14, 0.09, 0.03).rotX(0.16).move(x, 1.7, 0.32), seat);
  }
  kit.add(box(1.36, 0.46, 0.13, 0.04).rotX(0.16).move(0, 1.32, 1.08), seat);
  kit.add(box(1.5, 0.2, 0.3, 0.05).move(0, 1.2, -0.62), dash);
  kit.add(box(0.36, 0.09, 0.16, 0.03).move(-0.38, 1.33, -0.6), dash);
  const ring: P3[] = circle(0.18, 20).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.014, 6, [0, 0, 1], true).add(box(0.34, 0.035, 0.02, 0.008), box(0.035, 0.17, 0.02, 0.008).move(0, -0.09, 0), rod(0.045, 0.03, 10), rod(0.022, 0.24, 6).move(0, 0, -0.24));
  kit.add(wheel.rotX(-0.45).move(-0.38, 1.4, -0.36), { color: 0x16141a });
  // Things in the boot.
  kit.add(box(0.5, 0.36, 0.42, 0.03).move(-0.4, 1.26, 1.8), { color: hex.paintRed });
  kit.add(box(0.56, 0.24, 0.5, 0.03).move(0.3, 1.2, 1.75), { color: 0x4d6a5c });
}

/** All window panes as one soup. Call after buildBody. */
export const glassSoup = () => new Soup().add(...glassPanes);
