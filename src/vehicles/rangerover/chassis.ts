import { hex } from '../../look/palette';
import { buildAxle } from '../../truck/chassis';
import {
  bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3,
} from '../../truck/geo';
import { AXLE, colors, NOSE, TAIL, TRACK } from './dims';

/** The rig always draws leaf packs. They tuck under the frame rails here, behind the coils. */
export const SPRING_X = 0.35, SPRING_Y = 0.64;
const COIL_X = 0.42;

const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel }, strip = { color: colors.strip };
const chrome = { color: colors.chrome, gloss: 1 }, silver = { color: colors.silver, gloss: 1 };

/** Live axle on long-travel coils. */
export function buildAxles(kit: Kit, front: boolean) {
  buildAxle(kit, front, { track: TRACK, radius: 0.39, springX: COIL_X });
  const helix: P3[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = (i / 7) * 2 * Math.PI;
    helix.push([Math.cos(a) * 0.044, 0.07 + (0.4 * i) / 36, Math.sin(a) * 0.044]);
  }
  kit.both(tube(helix, 0.011, 4).move(COIL_X, 0, 0), { color: 0x6b6672, crease: 80 });
  const s = front ? 1 : -1;
  kit.both(tube([[0.35, -0.03, -0.09 * s], [0.35, 0.0, 0.1 * s], [0.33, 0.1, 0.68 * s]], [0.022, 0.038]), dark);
  kit.add(tube([[-0.48, 0.06, -0.12 * s], [0.4, 0.12, -0.12 * s]], 0.017, 7), steel);
}

/** Frame, exhaust and flaps: everything below the body. */
export function buildChassis(kit: Kit) {
  const up: P2[] = [[-1.88, 0.64], [-1.76, 0.66], [-1.6, 0.74], [-0.98, 0.74], [-0.76, 0.6], [0.72, 0.6], [0.96, 0.74], [1.6, 0.74], [1.78, 0.65], [2.24, 0.65]];
  const rail = [...up, ...up.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.31), dark);
  for (const [z, y] of [[-0.68, 0.55], [0.36, 0.55], [1.86, 0.6]]) kit.add(box(0.68, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.8, 0.3, 0.98, 0.02).move(0, 0.88, z), dark); // closes the arches off above the axle
    kit.both(lathe([[0, 0], [0.052, 0], [0.06, 0.01], [0.06, 0.32], [0, 0.32]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.65, z), trim);
  }
  // Sump, gearbox and tank.
  kit.add(box(0.4, 0.15, 0.6, 0.05).move(0, 0.575, -0.62), steel);
  kit.add(box(0.46, 0.16, 0.4, 0.05).move(0.03, 0.53, 0.02), steel);
  kit.add(box(0.76, 0.18, 0.34, 0.05).move(-0.02, 0.55, 2.0), steel);
  // Exhaust, out under the left rear corner.
  kit.add(rod(0.068, 0.46, 14, 0.02).move(-0.28, 0.5, 0.14), { ...steel, crease: 60 });
  kit.add(tube(bend([[-0.28, 0.5, 0.58], [-0.28, 0.53, 0.85], [-0.26, 0.68, 1.27], [-0.48, 0.52, 1.8], [-0.54, 0.45, 1.92], [-0.54, 0.44, 2.3]], 0.15, 3), 0.023, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.03, 0], [0.03, 0.09], [0.023, 0.09], [0.022, 0.02], [0, 0.02]], 12).move(-0.54, 0.44, 0), 2.27), { ...chrome, crease: 60 });
  // Rubber flaps.
  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.012, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.23, 0.25)).rotX(-0.05).move(TRACK + 0.005, 0.57, 1.79), dark);
  kit.both(onRear(flap(0.21, 0.15)).move(TRACK + 0.005, 0.51, -0.735), dark);
}

/** Slim bright beam with rubber corners, following z = face, turned back at the ends. */
function beam(kit: Kit, dir: 1 | -1, y: number, wall: number, face: number, half: number) {
  const plan = (x: number, o: number, back: number): P2[] => {
    const e = half + o;
    return x ? poly([[x, back], [x, face + dir * o], [e - 0.06, face + dir * o, 0.04], [e, face - dir * 0.06, 0.03], [e, wall - dir * 0.16], [e - 0.05, wall - dir * 0.16], [e - 0.05, back]], 3)
      : poly([[-half + 0.08, back], [-half + 0.08, face], [half - 0.08, face], [half - 0.08, back]]);
  };
  const back = face - dir * 0.045;
  kit.add(onTop(panel(plan(0, 0, back), { depth: 0.1, bevel: 0.016, segments: 2, back: true }), y - 0.05), silver);
  kit.add(onTop(panel(rect(-half + 0.1, Math.min(face, face + dir * 0.006), half - 0.1, Math.max(face, face + dir * 0.006)), { depth: 0.022, back: true }), y - 0.011), dark); // rubber line
  kit.both(onTop(panel(plan(half - 0.12, 0.008, back), { depth: 0.118, bevel: 0.014, segments: 2, back: true }), y - 0.059), trim);
  for (const x of [-0.36, 0.36]) kit.add(box(0.07, 0.08, Math.abs(back - wall) + 0.1, 0.008).move(x, y, (back + wall) / 2 - dir * 0.04), dark);
}

export function frontBumper(kit: Kit) {
  const y = 0.545, face = NOSE - 0.13;
  beam(kit, -1, y, NOSE, face, 0.89);
  // Overriders and two covered driving lamps on a bar between them.
  for (const x of [-0.3, 0.3]) kit.add(onFront(panel(rect(x - 0.032, y - 0.075, x + 0.032, y + 0.1, 0.018, 3), { depth: 0.05, bevel: 0.016, segments: 2, back: true }), face), trim);
  for (const x of [-0.17, 0.17]) {
    const put = (p: P2[]) => onFront(lathe(p, 20).move(x, y + 0.125, 0), face + 0.03);
    kit.add(put([[0, -0.05], [0.045, -0.045], [0.07, -0.01], [0.074, 0.014], [0.068, 0.022]]), { ...chrome, crease: 60 });
    kit.add(put([[0.069, 0.016], [0.058, 0.03], [0.03, 0.037], [0, 0.039]]), { color: hex.leafYellow, gloss: 0.5, crease: 60 });
    kit.add(box(0.026, 0.05, 0.03, 0.005).move(x, y + 0.055, face + 0.03), dark);
  }
  // Winch rope eye with the hook, and a plate below the nose.
  kit.add(onFront(panel(rect(-0.13, y - 0.05, 0.13, y + 0.046, 0.018), { holes: [rect(-0.085, y - 0.02, 0.085, y + 0.018, 0.018)], depth: 0.022, bevel: 0.006 }), face - 0.004), { color: colors.silver, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.1, y - 0.03, 0.1, y + 0.03), { depth: 0.002 }), face - 0.007), { color: 0x0f0d12 });
  const f = face - 0.045, hook: P3[] = [[0, y, f], [0, y - 0.05, f], [0.026, y - 0.078, f], [0.022, y - 0.115, f], [-0.012, y - 0.128, f], [-0.04, y - 0.105, f], [-0.034, y - 0.082, f]];
  kit.add(tube(bend(hook, 0.02, 2), 0.0115, 6, [0, 0, 1]), { color: hex.paintRed, crease: 65 });
  kit.add(box(0.042, 0.042, 0.05, 0.01).move(0, y, face - 0.035), { color: hex.paintRed });
  kit.add(box(0.9, 0.014, 0.34, 0.005).rotX(0.34).move(0, 0.5, NOSE + 0.04), steel);
  for (const x of [-0.42, 0.42]) kit.add(onSide(panel(circle(0.038, 14, face + 0.03, y - 0.085), { holes: [circle(0.02, 10, face + 0.03, y - 0.085)], depth: 0.022, bevel: 0.005, back: true }), x - 0.011), steel);
}

export function rearBumper(kit: Kit) {
  const y = 0.545, face = TAIL + 0.12;
  beam(kit, 1, y, TAIL, face, 0.89);
  kit.both(onRear(panel(rect(0.32, y - 0.03, 0.44, y - 0.006 + 0.03, 0.006, 2), { depth: 0.012, bevel: 0.004 }), face - 0.002), { color: colors.red, gloss: 0.5 });
  // Fold-away step and a tow ball.
  kit.add(box(0.34, 0.022, 0.13, 0.006).move(0.38, y - 0.09, face - 0.02), strip);
  for (const x of [0.25, 0.51]) kit.add(box(0.02, 0.09, 0.05, 0.004).move(x, y - 0.06, face - 0.06), dark);
  kit.add(box(0.1, 0.022, 0.2, 0.006).move(0, y - 0.065, face - 0.01), steel);
  kit.add(lathe([[0.012, 0], [0.012, 0.03], [0.025, 0.042], [0.029, 0.057], [0.025, 0.073], [0.013, 0.084], [0, 0.086]], 14).rotX(-Math.PI / 2).move(0, y - 0.056, face + 0.055), { ...chrome, crease: 60 });
}
