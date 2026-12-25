import {
  box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3,
} from '../../truck/geo';
import type { Paint } from '../types';
import { slice } from '../defender/hull';
import {
  arch, AXLE, BELT, cabinHalf, colors, curve, EAVE, hoodDrop, lower, NOSE, onScreen, ROOF, screenZ, shape, SILL, TAIL, upper,
} from './dims';

const SKIN = 0.045, EDGE = 0.009;
/** Shut lines along the side, the inner edge of the wings on the nose, half width of the tailgate, and the clamshell's seam. */
const A = -0.63, B = 0.2, C = 0.9, CHEEK = 0.722, GATE = 0.655, SEAM = 1.058;

// Set by buildBody for the chosen paint: the body, and the roof.
let skin = { color: 0, gloss: 0.5 }, top = skin;
const dark = { color: colors.dark }, trim = { color: colors.trim }, strip = { color: colors.strip }, gloss = { color: colors.gloss, gloss: 0.5 };
const chrome = { color: colors.chrome, gloss: 1 };

const glassPanes: Soup[] = [];
const Y0 = 1.17, Y1 = 1.645;
const frontWindow = poly([[screenZ(Y0) + 0.115, Y0, 0.02], [B - 0.026, Y0, 0.02], [B - 0.026, Y1, 0.02], [screenZ(Y1) + 0.115, Y1, 0.02]]);
const rearWindow = rect(B + 0.026, Y0, C - 0.026, Y1, 0.02);
const quarterWindow = rect(C + 0.026, Y0, 1.96, Y1, 0.025);
const windows = [frontWindow, rearWindow, quarterWindow];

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
}

function sides(kit: Kit) {
  const f = arch(-AXLE), r = arch(AXLE);
  /** Point on the arch leg at height y. */
  const cut = (a: P2[], y: number, from: 'front' | 'back'): P2 => {
    const [p, q] = from === 'front' ? [a[0], a[1]] : [a[a.length - 1], a[a.length - 2]];
    return [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  };
  const put = (o: P2[]) => kit.both(lower.side3(panel(o, { depth: SKIN, bevel: EDGE, segments: 2 }), -SKIN), skin);
  const nose = lower.noseZ(CHEEK), corner = lower.tailZ(GATE + 0.007);
  put([[nose, 0.58], cut(f, 0.58, 'front'), ...f.slice(1, -1), cut(f, SILL, 'back'), [A - 0.004, SILL], [A - 0.004, SEAM], [-1.88, SEAM + hoodDrop(-1.88)], [nose, SEAM + hoodDrop(NOSE)]]);
  const legAt = (z: number) => { // height of the arch's front edge at z
    for (let i = 1; i < r.length; i++) if (r[i][0] >= z) { const p = r[i - 1], q = r[i]; return p[1] + ((q[1] - p[1]) * (z - p[0])) / (q[0] - p[0]); }
    return 0.9;
  };
  const before = r.slice(1, -1).filter(([z]) => z < C - 0.006), after = r.slice(1, -1).filter(([z]) => z > C + 0.006);
  put(rect(A + 0.004, SILL, B - 0.004, BELT));
  put([[B + 0.004, SILL], cut(r, SILL, 'front'), ...before, [C - 0.004, legAt(C - 0.004)], [C - 0.004, BELT], [B + 0.004, BELT]]);
  put([[C + 0.004, BELT], [C + 0.004, legAt(C + 0.004)], ...after, cut(r, 0.58, 'back'), [corner, 0.58], [corner, BELT]]);

  // Rolled lips round the arches, and deep liners behind them.
  for (const c of [-AXLE, AXLE]) {
    const ring = (o: number, i: number, b: number) => [...arch(c, o, b), ...arch(c, i, b).reverse()];
    kit.both(lower.side3(panel(ring(0.026, -0.005, 0.585), { depth: 0.045, bevel: 0.007, segments: 2 }), -0.034), skin);
    kit.both(onSide(panel(ring(0.02, -0.004, 0.52), { depth: 0.36, back: true }), 0.485), dark);
  }
  // Dark tub that fills the body behind the panels, with lines behind the seams.
  const tub: P2[] = [[-1.87, 0.55], ...arch(-AXLE, 0.012, 0.55), ...arch(AXLE, 0.012, 0.55), [2.2, 0.55], [2.2, 1.08], [-0.7, 1.08], [-1.87, 1.02]];
  kit.add(onSide(panel(tub, { depth: 1.6, back: true }), -0.8), dark);
  for (const z of [A, B, C]) kit.both(lower.side3(panel(rect(z - 0.007, z === C ? 0.75 : SILL + 0.01, z + 0.007, z === A ? 1.05 : BELT - 0.004), { depth: 0 }), -0.008), dark);
  kit.both(lower.side3(panel(rect(-1.86, 1.0, A + 0.01, 1.062), { depth: 0 }), -0.024).map((x, y, z) => [x, y > 1.055 ? y + hoodDrop(z) : y, z]), dark);
  kit.add(onTop(panel(rect(-0.84, NOSE + 0.03, 0.84, -1.8), { depth: 0.02, back: true }), 0.575), dark);
  kit.add(onTop(panel(rect(-0.84, 2.15, 0.84, TAIL - 0.03), { depth: 0.02, back: true }), 0.575), dark);
  kit.add(box(1.72, 0.44, 0.03, 0.002).move(0, 0.8, NOSE + 0.07), dark);

  // Black boards below the doors.
  const sill = poly([[-0.76, 0.56], [-0.745, 0.455, 0.02], [0.745, 0.455, 0.02], [0.76, 0.56]], 3);
  kit.both(lower.side3(panel(sill, { depth: 0.22, bevel: 0.016, segments: 2, back: true }), -0.225), trim);
}

function glasshouse(kit: Kit) {
  const y0 = 1.1, END = upper.tailZ(0.712);
  const side = (s: Soup, d0 = 0) => shape(upper.side3(s, d0));
  const post = (y: number) => screenZ(y) + 0.075;
  // Thin black pillars carry the roof.
  const band: P2[] = [[post(y0), y0], [END, y0], [END, EAVE + 0.004], [post(EAVE), EAVE + 0.004]];
  kit.both(side(panel(band, { holes: windows, depth: 0.036, bevel: 0.007 }), -0.036), gloss);
  for (const z of [B, C]) kit.both(side(panel(rect(z - 0.004, y0, z + 0.004, EAVE), { depth: 0 }), 0.0015), { color: 0x0d0c10 });
  const liner: P2[] = [[post(1.05) - 0.015, 1.05], [2.18, 1.05], [2.18, EAVE], [post(EAVE) - 0.015, EAVE]];
  kit.both(side(panel(liner, { holes: windows.map((w) => grow(w, -0.016)), depth: 0.02, back: true }), -0.064), dark);
  for (const w of windows) {
    const pane = side(panel(grow(w, -0.008), { depth: 0 }), -0.02);
    glassPanes.push(pane, pane.mirrored());
  }
  // Quarter light in the front door, sliding panes at the back.
  const bar = (z: number, w: number) => kit.both(side(panel(rect(z - w, Y0 + 0.002, z + w, Y1 - 0.002), { depth: 0.022, bevel: 0.004 }), -0.026), gloss);
  bar(-0.255, 0.01); bar(1.44, 0.011);
  // Bright line along the foot of the windows.
  for (const [a, b] of [[A + 0.09, B - 0.006], [B + 0.006, C - 0.006], [C + 0.006, 2.17]]) kit.both(side(panel(rect(a, 1.128, b, 1.144), { depth: 0.014, bevel: 0.005 }), 0), { color: colors.silver, gloss: 1 });

  const across = (a: number, b: number, inset: number, r = 0): P2[] =>
    poly([[-cabinHalf(a) + inset, a, r], [cabinHalf(a) - inset, a, r], [cabinHalf(b) - inset, b, r], [-cabinHalf(b) + inset, b, r]]);
  const screen = across(1.172, 1.645, 0.042, 0.03);
  kit.add(onScreen(panel(across(1.075, EAVE + 0.01, 0.002), { holes: [screen], depth: 0.045, bevel: 0.01 }), -0.045), gloss);
  kit.add(onScreen(panel(across(1.075, EAVE, 0.02), { holes: [grow(screen, -0.016)], depth: 0.02, back: true }), -0.066), dark);
  glassPanes.push(onScreen(panel(grow(screen, -0.01), { depth: 0 }), -0.028));
  for (const x of [-0.52, 0.06]) {
    const arm = tube([[x, 1.13, 0.004], [x + 0.05, 1.19, 0.012], [x + 0.32, 1.204, 0.01]], 0.0065, 6);
    kit.add(onScreen(new Soup().add(arm, box(0.44, 0.014, 0.012, 0.004).rotZ(0.03).move(x + 0.3, 1.206, 0)), -0.017), dark);
    kit.add(onScreen(rod(0.014, 0.03, 8).move(x, 1.13, 0), -0.005), dark);
  }
}

function tail(kit: Kit) {
  // Glass hatch above, drop-down tailgate below.
  const frame = rect(-0.706, 1.137, 0.706, EAVE + 0.002, 0.012, 2), glass = rect(-0.652, 1.192, 0.652, 1.632, 0.03);
  const back = (s: Soup, d0 = 0) => shape(upper.back(s, d0));
  kit.add(back(panel(frame, { holes: [glass], depth: 0.04, bevel: 0.009, segments: 2, back: true }), -0.036), gloss);
  kit.add(back(panel(rect(-0.76, 1.06, 0.76, EAVE), { holes: [grow(glass, -0.016)], depth: 0.02, back: true }), -0.07), dark);
  glassPanes.push(back(panel(grow(glass, -0.008), { depth: 0 }), -0.018));
  kit.add(back(rod(0.016, 0.03, 10).move(0.0, 1.163, 0), -0.004), dark);
  kit.add(back(new Soup().add(tube([[0, 1.163, 0.02], [-0.05, 1.25, 0.014], [-0.2, 1.38, 0.01]], 0.006, 6), box(0.4, 0.013, 0.012, 0.003).rotZ(0.74).move(-0.2, 1.38, 0.002)), 0), dark);
  kit.both(back(box(0.07, 0.03, 0.03, 0.007).move(0.48, EAVE - 0.012, 0.01)), trim); // hatch hinges

  kit.add(lower.back(panel(rect(-GATE, 0.625, GATE, BELT, 0.014, 2), { depth: SKIN, bevel: EDGE, segments: 2 }), -SKIN), skin);
  kit.add(lower.back(panel(rect(-GATE + 0.06, 0.7, GATE - 0.06, 0.94, 0.03, 3), { depth: 0.008, bevel: 0.007 }), -0.001), skin); // pressed field
  kit.add(lower.back(panel(rect(-GATE, 0.58, GATE, 0.617, 0), { depth: SKIN, bevel: EDGE }), -SKIN), skin);
  kit.add(box(1.7, 0.54, 0.03, 0.002).move(0, 0.85, TAIL - 0.066), dark);
  // Handle bar with the lock in it.
  kit.add(lower.back(panel(rect(-0.17, 1.02, 0.17, 1.072, 0.012, 2), { depth: 0.01, bevel: 0.003 }), -0.001), trim);
  kit.add(tube([[-0.12, 1.046, TAIL + 0.008], [-0.11, 1.046, TAIL + 0.032], [0.11, 1.046, TAIL + 0.032], [0.12, 1.046, TAIL + 0.008]], [0.01, 0.007]), chrome);
  // Blank plate with its lamp, right of the middle.
  kit.add(lower.back(panel(rect(-0.125, 0.755, 0.335, 0.885, 0.008, 2), { depth: 0.014, bevel: 0.004 }), 0.004), trim);
  kit.add(lower.back(panel(rect(-0.11, 0.768, 0.32, 0.872, 0.006, 2), { depth: 0.005, bevel: 0.002 }), 0.016), { color: 0xe6dcc6 });
  kit.add(box(0.2, 0.02, 0.035, 0.006).move(0.105, 0.9, TAIL + 0.02), chrome);

  // Upright lamps at the corners: amber, red, clear.
  const at = (x0: number, a: number, x1: number, b: number, r: number, depth: number, d0: number, bevel = 0.004) =>
    lower.side3(panel(rect(lower.tailZ(x1), a, lower.tailZ(x0), b, r, 2), { depth, bevel }), d0);
  kit.both(at(0.688, 0.782, 0.836, 1.078, 0.012, 0.014, -0.003), gloss);
  for (const [a, b, style] of [
    [0.99, 1.066, { color: colors.amber }], [0.872, 0.983, { color: colors.red, tail: true }], [0.794, 0.865, { color: colors.lens }],
  ] as const) kit.both(at(0.7, a, 0.824, b, 0.008, 0.02, 0.008, 0.007), { gloss: 0.5, ...style });
}

/** Roof edge seen from above, grown by d. */
const roofPlan = (d: number): P2[] => {
  const hw = cabinHalf(EAVE), zf = screenZ(EAVE) - 0.022, out: P2[] = [];
  for (let i = -5; i <= 5; i++) { const x = (i / 5) * (hw - 0.05); out.push([x, zf + curve(x)]); }
  const side: P2[] = [[hw - 0.012, zf + 0.068], [hw + 0.006, zf + 0.115]];
  const pts = new Soup();
  for (const k of [0, 0.25, 0.5, 0.75, 1]) pts.p.push(...upper.at(upper.s(TAIL - 0.074 + k * 0.10996), EAVE, 0.008));
  for (let i = 0; i < 15; i += 3) { const [x, , z] = shape(new Soup(pts.p.slice(i, i + 3))).p; side.push([x, z]); }
  const all: P2[] = [...out, ...side, ...side.slice().reverse().map(([x, z]): P2 => [-x, z])];
  return d ? grow(all, d) : all;
};

function roof(kit: Kit) {
  // Gutter all round, then a low, crisp lid.
  kit.add(onTop(panel(roofPlan(0.012), { depth: 0.016, bevel: 0.004, back: true }), EAVE - 0.004), { color: colors.silver, gloss: 0.5 });
  const crown = (s: Soup) => slice(s, 0, [-0.35, 0, 0.35]).map((x, y, z) => [x, y > EAVE + 0.05 ? y + 0.02 * (1 - (x / 0.76) ** 2) : y, z]);
  kit.add(crown(onTop(panel(roofPlan(-0.006), { depth: ROOF - 0.02 - EAVE - 0.01, bevel: 0.048, segments: 4 }), EAVE + 0.01)), top);
  for (const x of [-0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48]) kit.add(crown(onTop(panel(rect(x - 0.03, -0.24, x + 0.03, 1.94, 0.02, 2), { depth: 0.01, bevel: 0.009 }), ROOF - 0.0225)), top);
  kit.add(onTop(panel(roofPlan(-0.05), { depth: 0.01 }), EAVE - 0.02).flip(), { color: 0x8a8078 }); // headliner
}

function bonnet(kit: Kit) {
  const y = 1.137, back = (x: number) => -0.765 + curve(x) * 2.1;
  const right = [...lower.noseU, lower.s(-0.668)], plan: P2[] = [];
  for (const u of [...right.slice(1).reverse().map((v) => -v), ...right]) { const [x, , z] = lower.at(u, 1.0, 0.0); plan.push([x, z]); }
  for (let i = 4; i >= -4; i--) { const x = (i / 4) * 0.79; plan.push([x, back(x)]); }
  const lay = (s: Soup) => s.map((x, h, z) => [x, h + hoodDrop(z), z]);
  kit.add(lay(onTop(panel(plan, { depth: y - SEAM - 0.007, bevel: 0.026, segments: 3, back: true }), SEAM + 0.007)), skin);
  // Raised corners step down to a long low rib, with a flat field between them.
  const block = (x0: number, x1: number, z0: number, z1: number, h: number, r: number) =>
    kit.both(lay(onTop(panel(rect(x0, z0, x1, z1, r, 3), { depth: h + 0.004, bevel: Math.min(0.02, h), segments: 2 }), y - 0.004)), skin);
  block(0.575, 0.845, NOSE + 0.03, -1.5, 0.036, 0.03);
  block(0.6, 0.835, -1.485, -0.83, 0.017, 0.025);
  kit.add(lay(onTop(panel(poly([[-0.5, NOSE + 0.1, 0.05], [0.5, NOSE + 0.1, 0.05], [0.5, -0.84, 0.05], [-0.5, -0.84, 0.05]], 3), { depth: 0.014, bevel: 0.012 }), y - 0.002)), skin);
  // Grille in front of the screen.
  kit.add(onTop(panel(rect(-0.8, -0.8, 0.8, -0.6), { depth: 0.02 }), 1.075), dark);
  for (let i = 0; i < 15; i++) kit.add(box(0.014, 0.008, 0.045, 0.002).move(-0.42 + i * 0.06, 1.102, -0.735), strip);
}

function face(kit: Kit) {
  const yTop = SEAM + hoodDrop(NOSE) - 0.004, y0 = 0.8, LX = 0.588, LY = (y0 + yTop) / 2, R = 0.104;
  const front = (s: Soup, z = 0) => onFront(s, NOSE + z);
  // Painted apron with a slot, below the grille.
  const slot = rect(-0.38, 0.645, 0.38, 0.72, 0.02, 3);
  kit.add(front(panel(rect(-CHEEK + 0.007, 0.58, CHEEK - 0.007, y0 - 0.006, 0.008, 1), { holes: [slot], depth: SKIN, bevel: EDGE, segments: 2 }), SKIN), skin);
  kit.add(front(panel(grow(slot, 0.02), { depth: 0.004 }), 0.05), { color: 0x131117 });
  for (const y of [0.67, 0.695]) kit.add(front(panel(rect(-0.375, y - 0.005, 0.375, y + 0.005), { depth: 0.01, bevel: 0.003 }), 0.034), strip);
  // Black grille of upright slats between two round lamps.
  const mouth = rect(-CHEEK + 0.006, y0, CHEEK - 0.006, yTop, 0.014, 2), open = rect(-0.462, y0 + 0.022, 0.462, yTop - 0.022, 0.012, 2);
  const eye = (x: number) => circle(R, 28, x, LY);
  kit.add(front(panel(mouth, { holes: [open, eye(-LX), eye(LX)], depth: 0.03, bevel: 0.006 }), 0.022), trim);
  kit.add(front(panel(grow(mouth, 0.01), { depth: 0.004 }), 0.046), { color: 0x121016 });
  const n = 23, w = 0.924 / n;
  for (let i = 0; i < n; i++) kit.add(box(w * 0.42, yTop - y0 - 0.04, 0.036, 0.005).move(-0.462 + (i + 0.5) * w, LY, NOSE + 0.014), strip);
  kit.add(box(0.924, 0.012, 0.012, 0.003).move(0, LY, NOSE + 0.034), strip);
  for (const x of [-LX, LX]) {
    const put = (p: P2[], k: number) => front(lathe(p, k).move(x, LY, 0), 0.018);
    kit.add(put([[0.103, -0.02], [0.103, 0.024], [0.099, 0.03], [0.09, 0.03], [0.086, 0.018], [0.084, -0.01]], 30), { ...chrome, crease: 65 });
    kit.add(put([[0.087, 0.002], [0.082, 0.018], [0.062, 0.028], [0.055, 0.027]], 26), { color: 0xa9b4bf, gloss: 0.5, head: true, crease: 60 });
    kit.add(put([[0.056, 0.024], [0.053, 0.033], [0.026, 0.04], [0, 0.042]], 22), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
  }
  // Side lamp and indicator, one above the other, wrapped around the corner of the wing.
  const at = (z0: number, a: number, z1: number, b: number, depth: number, d0: number) => lower.side3(panel(rect(z0, a, z1, b, 0.008, 2), { depth, bevel: 0.005 }), d0);
  const z0 = lower.noseZ(0.742), z1 = -1.905;
  kit.both(at(z0, 0.812, z1, 1.022, 0.01, -0.002), gloss);
  kit.both(at(z0 + 0.01, 0.905, z1 - 0.01, 1.012, 0.014, 0.004), { color: colors.amber, gloss: 0.5 });
  kit.both(at(z0 + 0.01, 0.822, z1 - 0.01, 0.898, 0.014, 0.004), { color: colors.lens, gloss: 0.5, head: true });
}

function furniture(kit: Kit) {
  // The pressed line that runs the whole length of the car.
  for (const [a, b] of [[-1.87, A - 0.012], [A + 0.012, B - 0.012], [B + 0.012, C - 0.012], [C + 0.012, 2.19]]) {
    kit.both(lower.side3(panel(rect(a, 0.99, b, 1.012), { depth: 0.008, bevel: 0.007 }), -0.001), skin);
  }
  // Flush black handles.
  for (const z of [B - 0.125, C - 0.125]) {
    kit.both(lower.side3(panel(rect(z - 0.09, 1.028, z + 0.09, 1.08, 0.01, 2), { depth: 0.007, bevel: 0.002 }), -0.001), dark);
    kit.both(lower.side3(panel(rect(z - 0.08, 1.044, z + 0.045, 1.072, 0.008, 2), { depth: 0.014, bevel: 0.005 }), 0.004), trim);
    kit.both(lower.side3(rod(0.011, 0.014, 10, 0.003).move(z + 0.066, 1.054, 0), 0.002), chrome);
  }
  // Exposed hinges on the front doors.
  for (const y of [0.7, 0.93]) kit.both(lower.side3(panel(rect(A - 0.03, y - 0.02, A + 0.022, y + 0.02, 0.006, 2), { depth: 0.012, bevel: 0.004 }), -0.001), skin);
  // Mirrors: black, on the front corner of the door.
  const mz = screenZ(1.26) + 0.15;
  for (const y of [1.2, 1.245]) kit.both(tube([[cabinHalf(y) - 0.008, y, mz + 0.03], [0.915, y + 0.03, mz + 0.01]], 0.009, 6), dark);
  kit.both(onFront(panel(rect(0.895, 1.19, 1.05, 1.31, 0.018, 3), { depth: 0.055, bevel: 0.018, segments: 2, back: true }), mz + 0.03), gloss);
  kit.both(onRear(panel(rect(0.907, 1.202, 1.038, 1.298, 0.01, 2), { depth: 0.003 }), mz + 0.029), chrome);
  // Fuel flap on the right, side repeaters on the wings, louvres on the rear pillar.
  kit.add(lower.side3(panel(rect(1.93, 0.79, 2.07, 0.93, 0.012, 2), { depth: 0 }), 0.0006), dark);
  kit.add(lower.side3(panel(rect(1.936, 0.796, 2.064, 0.924, 0.01, 2), { depth: 0.006, bevel: 0.003 }), 0), skin);
  kit.both(lower.side3(panel(rect(-0.75, 1.022, -0.685, 1.05, 0.006, 2), { depth: 0.013, bevel: 0.005 }), -0.001), { color: colors.amber, gloss: 0.5 });
  for (let i = 0; i < 5; i++) kit.both(shape(upper.side3(panel(rect(2.03, 1.24 + i * 0.045, 2.15, 1.255 + i * 0.045), { depth: 0.007, bevel: 0.004 }), 0)), strip);
}

function interior(kit: Kit) {
  const seat = { color: colors.cloth }, dash = { color: 0x2c2831 }, side = { color: 0x86693f };
  for (const x of [-0.38, 0.38]) {
    kit.add(box(0.5, 0.15, 0.5, 0.04).move(x, 1.04, 0.0), seat);
    kit.add(box(0.48, 0.48, 0.13, 0.04).rotX(0.18).move(x, 1.27, 0.26), seat);
    for (const e of [-0.21, 0.21]) kit.add(box(0.1, 0.44, 0.14, 0.03).rotX(0.18).move(x + e, 1.27, 0.255), side);
    kit.add(box(0.26, 0.12, 0.07, 0.03).rotX(0.18).move(x, 1.56, 0.31), seat);
  }
  kit.add(box(1.36, 0.42, 0.13, 0.04).rotX(0.18).move(0, 1.22, 1.03), seat);
  kit.add(box(1.52, 0.13, 0.26, 0.03).move(0, 1.1, -0.46), dash);
  kit.add(box(0.44, 0.1, 0.12, 0.02).move(-0.38, 1.2, -0.42), dash);
  const ring: P3[] = circle(0.19, 22).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.012, 6, [0, 0, 1], true).add(box(0.36, 0.035, 0.02, 0.008), box(0.035, 0.18, 0.02, 0.008).move(0, -0.09, 0), rod(0.05, 0.03, 12));
  kit.add(wheel.rotX(-0.45).move(-0.38, 1.26, -0.2), { color: 0x16141a });
  kit.add(onScreen(box(0.2, 0.05, 0.02, 0.008).move(0, 1.585, -0.1).add(box(0.014, 0.014, 0.1, 0.002).move(0, 1.585, -0.055))), dash);
  // Boot: a rug, wellies in a crate and a folded blanket.
  kit.add(box(1.34, 0.05, 0.98, 0.01).move(0, 1.1, 1.66), { color: 0x4a4038 });
  kit.add(box(0.5, 0.26, 0.4, 0.02).move(0.36, 1.25, 1.72), { color: 0xb98d55 });
  kit.add(box(0.42, 0.06, 0.32, 0.02).move(0.36, 1.39, 1.72), { color: 0x4d7a72 });
  kit.add(box(0.6, 0.12, 0.44, 0.045).move(-0.3, 1.18, 1.68), { color: 0x9c4a3a });
  kit.add(box(0.56, 0.09, 0.4, 0.04).move(-0.31, 1.285, 1.68), { color: 0xd9cdb4 });
}

/** All window panes as one soup. Call after buildBody. */
export const glassSoup = () => new Soup().add(...glassPanes);
