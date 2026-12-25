import {
  box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3,
} from '../../truck/geo';
import type { Paint } from '../types';
import {
  arch, AXLE, BELT, cabinHalf, colors, curve, EAVE, FLARE, HALF, hoodDrop, hoodRise, lower, NOSE, onScreen, ROOF, screenZ, SILL, TAIL, upper,
} from './dims';
import { slice } from './hull';

const SKIN = 0.05, EDGE = 0.011;
/** Shut lines along the side, half width of the tail door, and the seam under the bonnet. */
const A = -0.9, B = 0.13, C = 1.02, DOOR = 0.66, SEAM = 1.135;
const EYE = 0.636, EYE_Y = 0.981; // the round lamps

// Set by buildBody for the chosen paint: the body, and the roof.
let skin = { color: 0, gloss: 0.5 }, top = skin;
const dark = { color: colors.dark }, trim = { color: colors.trim }, strip = { color: colors.strip }, gloss = { color: colors.gloss, gloss: 0.5 };
const chrome = { color: colors.chrome, gloss: 1 };

const glassPanes: Soup[] = [];
const Y0 = 1.272, Y1 = 1.722;
const frontWindow = poly([[screenZ(Y0) + 0.17, Y0, 0.03], [B - 0.05, Y0, 0.03], [B - 0.05, Y1, 0.03], [screenZ(Y1) + 0.17, Y1, 0.03]]);
const rearWindow = rect(B + 0.05, Y0, C - 0.03, Y1, 0.03);
const quarterWindow = rect(1.47, Y0, 2.075, Y1, 0.03);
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
  const put = (o: P2[]) => kit.both(lower.side3(panel(o, { depth: SKIN, bevel: EDGE }), -SKIN), skin);
  // Wing: from the lamp over the wheel to the door.
  const eye = lower.noseZ(0.66) + 0.285;
  const above = f.slice(1, -1).filter(([, y]) => y > 0.885);
  put([[eye, 0.875], [above[0][0] - 0.006, 0.875], ...above, ...f.slice(1, -1).filter(([z, y]) => y <= 0.885 && z > -AXLE), cut(f, SILL, 'back'), [A - 0.004, SILL], [A - 0.004, SEAM], [-1.6, SEAM + hoodDrop(-1.6)], [eye, SEAM + hoodDrop(-2.2)]]);
  // Doors and the quarter, which runs on around the corner to the tail door.
  const legAt = (z: number) => { const [p, q] = [r[0], r[1]]; return p[1] + ((q[1] - p[1]) * (z - p[0])) / (q[0] - p[0]); };
  put(rect(A + 0.004, SILL, B - 0.004, BELT));
  put([[B + 0.004, SILL], cut(r, SILL, 'front'), [C - 0.004, legAt(C - 0.004)], [C - 0.004, BELT], [B + 0.004, BELT]]);
  put([[C + 0.004, BELT], [C + 0.004, legAt(C + 0.004)], ...r.slice(1, -1), cut(r, 0.68, 'back'), [lower.tailZ(DOOR + 0.008), 0.68], [lower.tailZ(DOOR + 0.008), BELT]]);

  // Black arch lips that follow the body, and deep liners behind them.
  for (const c of [-AXLE, AXLE]) {
    const ring = (o: number, i: number, b: number) => [...arch(c, o, b), ...arch(c, i, b).reverse()];
    kit.both(lower.side3(panel(ring(0.058, -0.006, 0.55), { depth: FLARE - HALF + 0.03, bevel: 0.018 }), -0.03), trim);
    kit.both(onSide(panel(ring(0.02, -0.004, 0.55), { depth: 0.4, back: true }), 0.52), dark);
  }
  // Dark tub that fills the body behind the panels, with lines behind the seams.
  const tub: P2[] = [[-2.1, 0.58], ...arch(-AXLE, 0.012, 0.58), ...arch(AXLE, 0.012, 0.58), [2.18, 0.58], [2.18, 1.14], [-0.95, 1.14], [-2.1, 1.06]];
  kit.add(onSide(panel(tub, { depth: 1.64, back: true }), -0.82), dark);
  for (const z of [A, B, C]) kit.both(lower.side3(panel(rect(z - 0.007, SILL + 0.01, z + 0.007, z === A ? 1.13 : BELT - 0.004), { depth: 0 }), -0.009), dark);
  // The same around the nose and under the edge of the bonnet, and a floor below the nose.
  const sink = (s: Soup) => s.map((x, y, z) => [x, y > 1.05 ? y + hoodDrop(z) : y, z]);
  const e = lower.s(-2.09);
  kit.add(sink(lower.wrap(panel(rect(-e, 0.6, e, 1.13), { depth: 0 }), -0.06)), dark);
  kit.both(sink(lower.side3(panel(rect(-2.09, 1.06, A + 0.01, 1.137), { depth: 0 }), -0.025)), dark);
  const around = [...lower.noseU, e];
  const floor = [...around.slice(1).reverse().map((u) => -u), ...around].map((u): P2 => { const [x, , z] = lower.at(u, 0.62, -0.03); return [x, z]; });
  kit.add(onTop(panel(floor, { depth: 0.02, back: true }), 0.6), dark);

  // Black sill boards below the doors.
  const sill: P2[] = [[-0.985, 0.6], [-0.97, 0.47], [0.965, 0.47], [0.985, 0.6]];
  kit.both(lower.side3(panel(poly(sill.map(([z, y]) => [z, y, y < 0.5 ? 0.03 : 0]), 3), { depth: 0.25, bevel: 0.02, segments: 2, back: true }), -0.228), trim);
  kit.both(lower.side3(panel(rect(-0.86, 0.545, 0.87, 0.572, 0.008, 2), { depth: 0.008, bevel: 0.004 }), 0.02), strip);
}

function glasshouse(kit: Kit) {
  const y0 = 1.195, END = 2.118;
  const post = (y: number) => screenZ(y) + 0.115;
  // The pillars are gloss black, so the roof seems to float.
  const band: P2[] = [[post(y0), y0], [END - 0.004, y0], [END - 0.004, EAVE], [post(EAVE), EAVE]];
  kit.both(upper.side3(panel(band, { holes: windows, depth: 0.04, bevel: 0.007 }), -0.04), gloss);
  // Corner post in body colour, around to the tail door.
  kit.both(upper.side3(panel(rect(END + 0.002, 1.2, upper.tailZ(DOOR + 0.008), EAVE), { depth: 0.05, bevel: EDGE }), -0.051), skin);
  // The square panel behind the rear door.
  kit.both(upper.side3(panel(rect(C + 0.012, 1.232, 1.446, 1.752, 0.03), { depth: 0.032, bevel: 0.012, segments: 3 }), -0.012), skin);
  for (const z of [B, C]) kit.both(upper.side3(panel(rect(z - 0.004, y0, z + 0.004, EAVE), { depth: 0.002 })), { color: 0x0d0c10 });
  const liner: P2[] = [[post(1.12) - 0.02, 1.12], [2.2, 1.12], [2.2, EAVE], [post(EAVE) - 0.02, EAVE]];
  kit.both(upper.side3(panel(liner, { holes: windows.map((w) => grow(w, -0.02)), depth: 0.02, back: true }), -0.085), dark);
  for (const w of windows) {
    const pane = upper.side3(panel(grow(w, -0.01), { depth: 0 }), -0.021);
    glassPanes.push(pane, pane.mirrored());
  }
  kit.both(upper.side3(panel(rect(0.855, Y0 + 0.002, 0.88, Y1 - 0.002), { depth: 0.024, bevel: 0.004 }), -0.03), gloss);
  // Bright line where the glass meets the body.
  kit.both(upper.side3(panel(rect(screenZ(1.24) + 0.14, 1.226, C - 0.004, 1.24), { depth: 0.012, bevel: 0.004 }), -0.002), dark);

  // Windscreen, gently curved.
  const across = (a: number, b: number, inset: number, r = 0): P2[] =>
    poly([[-cabinHalf(a) + inset, a, r], [cabinHalf(a) - inset, a, r], [cabinHalf(b) - inset, b, r], [-cabinHalf(b) + inset, b, r]]);
  const screen = across(1.265, 1.722, 0.062, 0.04);
  kit.add(onScreen(panel(across(1.155, EAVE + 0.01, 0.002), { holes: [screen], depth: 0.055, bevel: 0.014 }), -0.055), gloss);
  kit.add(onScreen(panel(across(1.155, EAVE, 0.03), { holes: [grow(screen, -0.02)], depth: 0.034, back: true }), -0.075), dark);
  glassPanes.push(onScreen(panel(grow(screen, -0.012), { depth: 0 }), -0.034));
  for (const x of [-0.6, 0.04]) {
    const arm = tube([[x, 1.225, 0.005], [x + 0.05, 1.285, 0.012], [x + 0.36, 1.302, 0.01]], 0.007, 6);
    kit.add(onScreen(new Soup().add(arm, box(0.52, 0.016, 0.012, 0.004).rotZ(0.02).move(x + 0.33, 1.304, 0)), -0.024), dark);
    kit.add(onScreen(rod(0.015, 0.03, 8).move(x, 1.225, 0), -0.005), dark);
  }
}

function tail(kit: Kit) {
  const glass = rect(-0.5, 1.31, 0.5, 1.7, 0.045);
  // Side-hinged door, one piece from bumper to roof.
  kit.add(lower.back(panel(rect(-DOOR, 0.68, DOOR, EAVE - 0.004, 0.02, 2), { holes: [glass], depth: 0.055, bevel: 0.013 }), -0.055), skin);
  kit.add(lower.back(panel(rect(-0.76, 1.1, 0.76, EAVE, 0), { holes: [grow(glass, -0.02)], depth: 0.02, bevel: 0.005, back: true }), -0.085), dark);
  kit.add(lower.back(panel(grow(glass, 0.014), { holes: [grow(glass, -0.008)], depth: 0.02, bevel: 0.006 }), -0.014), gloss);
  glassPanes.push(lower.back(panel(grow(glass, -0.004), { depth: 0 }), -0.011));
  kit.both(lower.back(panel(rect(DOOR - 0.006, 0.68, DOOR + 0.014, EAVE), { depth: 0.02 }), -0.032), dark);
  kit.add(box(1.72, 0.55, 0.04, 0.002).move(0, 0.9, TAIL - 0.085), dark);
  // Black corners with small square lamps, one above the other.
  const at = (x0: number, y0: number, x1: number, y1: number, r: number, depth: number, d0: number, bevel = 0.004) =>
    lower.side3(panel(rect(lower.tailZ(x1), y0, lower.tailZ(x0), y1, r, 2), { depth, bevel }), d0);
  kit.both(at(0.688, 0.845, 0.838, 1.232, 0.018, 0.014, -0.006), gloss);
  for (const [a, b] of [[1.112, 1.212], [0.99, 1.09]]) {
    kit.both(at(0.713, a, 0.813, b, 0.016, 0.014, 0.004, 0.007), { color: colors.red, gloss: 0.5, tail: true });
    kit.both(at(0.741, a + 0.028, 0.785, b - 0.028, 0.008, 0.008, 0.0145, 0.004), { color: 0xe0543c, gloss: 0.5, tail: true });
  }
  kit.both(at(0.768, 0.915, 0.813, 0.96, 0.008, 0.014, 0.004, 0.006), { color: colors.amber, gloss: 0.5 });
  kit.both(at(0.713, 0.915, 0.758, 0.96, 0.008, 0.014, 0.004, 0.006), { color: colors.lens, gloss: 0.5 });
  kit.both(at(0.713, 0.866, 0.813, 0.886, 0.004, 0.012, 0.004, 0.004), { color: colors.red, gloss: 0.5 });
  // Handle on the left, hinges on the right, high stop lamp and wiper.
  kit.add(lower.back(panel(rect(-0.632, 1.115, -0.565, 1.262, 0.014, 2), { depth: 0.008, bevel: 0.003 }), -0.001), gloss);
  kit.add(lower.back(panel(rect(-0.614, 1.13, -0.583, 1.247, 0.01, 2), { depth: 0.026, bevel: 0.009, segments: 2 }), 0), trim);
  for (const y of [0.8, 1.2]) {
    kit.add(lower.back(panel(rect(DOOR - 0.075, y - 0.03, DOOR + 0.02, y + 0.03, 0.01, 2), { depth: 0.014, bevel: 0.004 }), -0.001), trim);
    kit.add(rod(0.016, 0.085, 8).rotX(-Math.PI / 2).move(DOOR + 0.004, y - 0.0425, TAIL + 0.014), trim);
  }
  kit.add(lower.back(panel(rect(-0.17, 1.728, 0.17, 1.748, 0.008, 2), { depth: 0.012, bevel: 0.004 }), -0.002), { color: colors.red, gloss: 0.5, tail: true });
  kit.add(lower.back(rod(0.017, 0.03, 10).move(-0.36, 1.335, 0), -0.01), dark);
  kit.add(lower.back(box(0.42, 0.014, 0.012, 0.003).rotZ(0.09).move(-0.15, 1.358, 0.008)), dark);
  // Blank plate on the left of the door.
  kit.add(lower.back(panel(rect(-0.632, 0.7, -0.262, 0.79, 0.008, 2), { depth: 0.014, bevel: 0.003 }), -0.002), dark);
  kit.add(lower.back(panel(rect(-0.622, 0.71, -0.272, 0.78, 0.006, 2), { depth: 0.006, bevel: 0.002 }), 0.01), { color: 0xe6dcc6 });
  // Bracket for the spare.
  kit.add(onRear(rod(0.12, 0.12, 14)).move(0.2, 1.0, TAIL - 0.01), trim);
  for (const t of [0.6, 2.55, -0.6, -2.55]) kit.add(box(0.3, 0.055, 0.03, 0.008).move(0.15, 0, 0).rotZ(t).move(0.2, 1.0, TAIL + 0.012), trim);
}

/** Roof edge seen from above, grown by d. */
const roofPlan = (d: number): P2[] => {
  const hw = cabinHalf(EAVE) + 0.012, out: P2[] = [];
  const zf = screenZ(EAVE) - 0.03;
  for (let i = -6; i <= 6; i++) { const x = (i / 6) * (hw - 0.05); out.push([x, zf + curve(x)]); }
  const back: P2[] = [];
  out.push([hw - 0.018, zf + 0.092]); out.unshift([-hw + 0.018, zf + 0.092]);
  const s0 = upper.s(zf + 0.14), s1 = upper.s(upper.tailZ(0));
  for (const u of [s0, ...Array.from({ length: 8 }, (_, k) => upper.s(TAIL - 0.15) + (k / 7) * 0.2356), s1 - 0.001]) { const [x, , z] = upper.at(u, EAVE, 0.014); back.push([x, z]); }
  const all: P2[] = [...out, ...back, ...back.slice(0, -1).reverse().map(([x, z]): P2 => [-x, z])];
  return d ? grow(all, d) : all;
};

function roof(kit: Kit) {
  const R = 0.095, crown = (s: Soup) => slice(s, 0, [0]).map((x, y, z) => [x, y > EAVE + 0.06 ? y + 0.016 * (1 - (x / 0.85) ** 2) : y, z]);
  kit.add(onTop(panel(roofPlan(-0.012), { depth: 0.02, back: true }), EAVE - 0.014), dark);
  kit.add(crown(onTop(panel(roofPlan(0), { depth: ROOF - 0.016 - EAVE, bevel: R, segments: 5 }), EAVE + 0.004)), top);
  // Two long pressings.
  for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) kit.add(crown(onTop(panel(rect(x - 0.045, -0.36, x + 0.045, 2.12, 0.03, 3), { depth: 0.01, bevel: 0.008 }), ROOF - 0.016)), top);
  kit.add(onTop(panel(roofPlan(-0.06), { depth: 0.01 }), EAVE - 0.03).flip(), { color: 0x77706c }); // headliner

  // Little windows let into the edge of the roof at the back.
  const hw = cabinHalf(EAVE) + 0.014 - R, yc = ROOF - 0.009 - R;
  const edge = (s: Soup, d0: number) => slice(s, 1, [-0.03, 0, 0.03]).map((z, v, d) => { const a = 0.72 + v / R; return [hw + (R + d + d0) * Math.cos(a), yc + (R + d + d0) * Math.sin(a), z]; }, true);
  kit.both(edge(panel(rect(1.43, -0.062, 1.97, 0.062, 0.03, 3), { depth: 0.012, bevel: 0.005 }), -0.004), gloss);
  kit.both(edge(panel(rect(1.448, -0.046, 1.952, 0.046, 0.02, 3), { depth: 0.004, bevel: 0.002 }), 0.007), { color: 0x47566b, gloss: 1 });
  // Fin on the roof.
  kit.add(onSide(panel(poly([[1.98, 0], [2.17, 0], [2.17, 0.03, 0.01], [2.13, 0.05, 0.015]]), { depth: 0.016, bevel: 0.006 }), 0).move(0, ROOF - 0.004, 0), gloss);
  kit.add(onSide(panel(poly([[1.98, 0], [2.17, 0], [2.17, 0.03, 0.01], [2.13, 0.05, 0.015]]), { depth: 0.016, bevel: 0.006 }), 0).move(0, ROOF - 0.004, 0).mirrored(), gloss);
}

function bonnet(kit: Kit) {
  // Clamshell: its edge follows the body right round the nose.
  const plan = (d: number): P2[] => {
    const right = [...lower.noseU, lower.s(A - 0.008)], out: P2[] = [];
    for (const u of [...right.slice(1).reverse().map((v) => -v), ...right]) { const [x, , z] = lower.at(u, 1.0, d - 0.002); out.push([x, z]); }
    for (let i = 5; i >= -5; i--) { const x = (i / 5) * 0.8; out.push([x, -0.99 + curve(x)]); }
    return out;
  };
  const lay = (s: Soup) => slice(slice(s, 0, [-0.42, -0.355, 0.355, 0.42]), 2, [-2.24, -2.2, -2.15, -2.1]).map((x, y, z) => [x, y + (y > 1.17 ? hoodRise(x, z) : hoodDrop(z)), z]);
  kit.add(lay(onTop(panel(plan(0), { depth: 1.212 - SEAM - 0.008, bevel: 0.052, segments: 4, back: true }), SEAM + 0.008)), skin);
  kit.add(onTop(panel([[-0.86, -1.02], [0.86, -1.02], [0.86, -0.8], [-0.86, -0.8]], { depth: 0.02 }), 1.165), dark);

  // Black tread plates either side of the raised middle.
  const y = 1.2125, x0 = 0.45, x1 = 0.795, z0 = -2.03, z1 = -1.16;
  const plate = (s: Soup) => s.map((x, h, z) => [x, h + hoodDrop(z), z]);
  kit.both(plate(slice(onTop(panel(poly([[x0, z0, 0.03], [x1 - 0.04, z0, 0.05], [x1, z0 + 0.22, 0.1], [x1, z1, 0.03], [x0, z1, 0.03]], 4), { depth: 0.007, bevel: 0.003 }), y - 0.001), 2, [-1.6])), { color: 0x2a2830 });
  const bar = new Soup();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 11; j++) {
    const x = x0 + 0.042 + i * 0.085, z = z0 + 0.05 + j * 0.077;
    if (x > x1 - 0.06 && z < z0 + 0.16) continue;
    const a = (i + j) % 2 ? 0.75 : -0.75, L = 0.031, W = 0.009, h = 0.006;
    const p = (u: number, v: number, k: number): P3 => [x + u * Math.cos(a) - v * Math.sin(a), y + 0.006 + k, z + u * Math.sin(a) + v * Math.cos(a)];
    const base = [p(-L, 0, 0), p(0, W, 0), p(L, 0, 0), p(0, -W, 0)], ridge = [p(-L * 0.45, 0, h), p(L * 0.45, 0, h)];
    bar.quad(base[0], base[1], ridge[1], ridge[0]).tri(base[1], base[2], ridge[1]).quad(base[2], base[3], ridge[0], ridge[1]).tri(base[3], base[0], ridge[0]);
  }
  kit.both(plate(bar), { color: 0x4a4751, gloss: 0.5 });
  // Washer jets and bonnet vents.
  for (const x of [-0.2, 0.2]) kit.add(box(0.12, 0.01, 0.03, 0.004).move(x, 1.24, -1.07), dark);
}

function face(kit: Kit) {
  const end = lower.s(-2.045), eye = lower.s(lower.noseZ(0.66) + 0.279), yTop = SEAM + hoodDrop(NOSE) - 0.004;
  // Painted bar below the lamps, around both corners to the arches.
  const slot = poly([[-0.4, 0.655, 0.02], [0.4, 0.655, 0.02], [0.46, 0.765, 0.03], [-0.46, 0.765, 0.03]], 3);
  kit.add(lower.wrap(panel(rect(-end, 0.62, end, 0.87, 0.02, 2), { holes: [slot], depth: SKIN, bevel: 0.016 }), -SKIN), skin);
  kit.add(lower.wrap(panel(grow(slot, 0.02), { depth: 0.004 }), -0.045), { color: 0x131117 });
  for (const y of [0.685, 0.71, 0.735]) kit.add(lower.wrap(panel(rect(-0.45, y - 0.006, 0.45, y + 0.006), { depth: 0.012, bevel: 0.004 }), -0.036), strip);

  // One black band holds the grille and both lamps.
  const band = rect(-eye, 0.876, eye, yTop, 0.045);
  kit.add(lower.wrap(panel(band, { depth: 0.03, bevel: 0.01 }), -0.037), gloss);
  for (const y of [0.908, 0.938, 1.022, 1.05]) kit.add(lower.wrap(panel(rect(-0.455, y - 0.0065, 0.455, y + 0.0065, 0.004, 1), { depth: 0.014, bevel: 0.004 }), -0.008), strip);
  kit.add(lower.wrap(panel(rect(-0.36, 0.956, 0.36, 1.006, 0.018), { depth: 0.02, bevel: 0.008, segments: 2 }), -0.006), skin);

  // Round eyes, cut off flat along the top, each with two little cubes inboard.
  const cutCircle = (r: number, lid: number, n = 26): P2[] => circle(r, n).map(([x, y]) => [x, Math.min(y, lid)]);
  for (const m of [-1, 1]) {
    const [, , z0] = lower.at(EYE, EYE_Y, 0);
    const put = (s: Soup, d: number) => onFront(s).rotY(-m * 0.1).move(m * EYE, EYE_Y, z0 - d);
    kit.add(put(panel(cutCircle(0.098, 0.072), { depth: 0.012, bevel: 0.004 }), -0.012), { color: 0x34343e, gloss: 1 });
    kit.add(put(panel(cutCircle(0.096, 0.07), { holes: [cutCircle(0.075, 0.05)], depth: 0.02, bevel: 0.006, segments: 2 }), -0.006), { color: 0xf7f3ea, gloss: 0.5, head: true });
    kit.add(put(lathe([[0.052, -0.004], [0.05, 0.004], [0.044, 0.006], [0.04, 0.0]], 28), 0), { ...chrome, crease: 60 });
    kit.add(put(lathe([[0.041, 0], [0.034, 0.008], [0.018, 0.014], [0, 0.016]], 24), 0), { color: 0xc6d2dc, gloss: 1, head: true, crease: 60 });
    for (const y of [-0.034, 0.034]) {
      const [cx, , cz] = lower.at(0.499, EYE_Y + y, 0);
      const cube = (s: Soup, d: number) => onFront(s).move(m * cx, EYE_Y + y + 0.002, cz - d);
      kit.add(cube(panel(rect(-0.027, -0.026, 0.027, 0.026, 0.008, 2), { depth: 0.014, bevel: 0.004 }), -0.006), { color: 0x3b3b46, gloss: 1 });
      kit.add(cube(panel(rect(-0.019, -0.018, 0.019, 0.018, 0.005, 2), { depth: 0.012, bevel: 0.005 }), 0), { color: 0xf4efe2, gloss: 0.5, head: true });
    }
    // Indicator, wrapped around the corner.
    const a = lower.s(-2.158), b = lower.s(-2.215);
    kit.add((m > 0 ? (s: Soup) => s : (s: Soup) => s.mirrored())(lower.wrap(panel(rect(b, 0.92, a, 1.04, 0.015, 2), { depth: 0.012, bevel: 0.005 }), -0.004)), { color: colors.amber, gloss: 0.5 });
  }
}

function furniture(kit: Kit) {
  // Pull handles in dark cups.
  for (const z of [B - 0.15, C - 0.15]) {
    kit.both(lower.side3(panel(rect(z - 0.1, 1.045, z + 0.1, 1.1, 0.024), { depth: 0.004, bevel: 0.002 }), -0.001), dark);
    kit.both(lower.side3(panel(rect(z - 0.105, 1.062, z + 0.105, 1.088, 0.012, 3), { depth: 0.022, bevel: 0.008, segments: 2 }), 0.002), skin);
  }
  // Black plate on the wing behind the wheel.
  kit.both(lower.side3(panel(rect(-1.03, 1.01, -0.925, 1.1, 0.012, 2), { depth: 0.012, bevel: 0.005 }), -0.002), gloss);
  for (const y of [1.035, 1.055, 1.075]) kit.both(lower.side3(panel(rect(-1.018, y - 0.004, -0.937, y + 0.004), { depth: 0.005, bevel: 0.002 }), 0.009), strip);
  // Mirrors: squarish, on a short arm from the door.
  const mz = screenZ(1.3) + 0.24;
  kit.both(tube([[cabinHalf(1.25) - 0.02, 1.25, mz], [0.99, 1.275, mz - 0.01]], [0.045, 0.016]), trim);
  kit.both(onFront(panel(rect(0.965, 1.262, 1.135, 1.42, 0.035, 4), { depth: 0.1, bevel: 0.034, segments: 3, back: true }), mz + 0.03), gloss);
  kit.both(onRear(panel(rect(0.98, 1.277, 1.12, 1.405, 0.025, 3), { depth: 0.003 }), mz + 0.029), chrome);
  // Fuel flap on the right.
  kit.add(lower.side3(panel(rect(2.07, 0.95, 2.19, 1.09, 0.02, 3), { depth: 0.001 }), 0.0005), dark);
  kit.add(lower.side3(panel(rect(2.075, 0.955, 2.185, 1.085, 0.017, 3), { depth: 0.007, bevel: 0.003 }), 0), skin);
}

function interior(kit: Kit) {
  const seat = { color: colors.cloth }, dash = { color: 0x2c2831 }, side = { color: 0x6a5b4a };
  for (const x of [-0.42, 0.42]) {
    kit.add(box(0.5, 0.16, 0.5, 0.04).move(x, 1.1, -0.06), seat);
    kit.add(box(0.48, 0.52, 0.13, 0.04).rotX(0.16).move(x, 1.35, 0.21), seat);
    for (const e of [-0.21, 0.21]) kit.add(box(0.1, 0.48, 0.14, 0.03).rotX(0.16).move(x + e, 1.35, 0.205), side);
    kit.add(box(0.27, 0.13, 0.08, 0.03).rotX(0.16).move(x, 1.665, 0.265), seat);
  }
  kit.add(box(1.44, 0.44, 0.13, 0.04).rotX(0.16).move(0, 1.3, 1.06), seat);
  for (const x of [-0.45, 0, 0.45]) kit.add(box(0.26, 0.11, 0.08, 0.03).rotX(0.16).move(x, 1.58, 1.11), seat);
  // A shelf across the dash with a screen standing on it.
  kit.add(box(1.6, 0.14, 0.3, 0.03).move(0, 1.18, -0.66), dash);
  kit.add(box(0.3, 0.16, 0.025, 0.01).rotX(-0.15).move(0.02, 1.31, -0.58), { color: 0x16141a, gloss: 0.5 });
  kit.add(box(0.36, 0.09, 0.1, 0.015).move(-0.42, 1.28, -0.6), dash);
  const ring: P3[] = circle(0.185, 22).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.014, 6, [0, 0, 1], true).add(box(0.35, 0.04, 0.02, 0.008), box(0.04, 0.17, 0.02, 0.008).move(0, -0.09, 0), rod(0.055, 0.03, 12), rod(0.022, 0.24, 6).move(0, 0, -0.24));
  kit.add(wheel.rotX(-0.42).move(-0.42, 1.35, -0.4), { color: 0x16141a });
  kit.add(onScreen(box(0.22, 0.055, 0.02, 0.008).move(0, 1.665, -0.12).add(box(0.014, 0.014, 0.1, 0.002).move(0, 1.665, -0.055))), dash);
  // Drawer unit, a fridge and bedding in the back.
  kit.add(box(1.36, 0.16, 0.9, 0.012).move(0, 1.17, 1.7), { color: 0x4a4550 });
  kit.add(box(0.46, 0.3, 0.62, 0.03).move(0.36, 1.4, 1.7), { color: 0x9aa0a0 });
  kit.add(box(0.47, 0.05, 0.63, 0.02).move(0.36, 1.56, 1.7), { color: 0x3a464e });
  kit.add(box(0.6, 0.14, 0.62, 0.05).move(-0.32, 1.32, 1.72), { color: 0xb9774a });
  kit.add(box(0.56, 0.1, 0.56, 0.04).move(-0.33, 1.44, 1.72), { color: 0xd9cdb4 });
}

/** All window panes as one soup. Call after buildBody. */
export const glassSoup = () => new Soup().add(...glassPanes);
