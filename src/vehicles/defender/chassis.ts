import { hex } from '../../look/palette';
import { buildAxle } from '../../truck/chassis';
import {
  bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3,
} from '../../truck/geo';
import { AXLE, colors, lower, NOSE, TAIL, TRACK } from './dims';

/** The rig always draws leaf packs. They tuck under the frame rails here, behind the coils. */
export const SPRING_X = 0.355, SPRING_Y = 0.68;
const COIL_X = 0.45;

const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel }, strip = { color: colors.strip }, silver = { color: colors.silver, gloss: 0.5 };

/** Axle with coil springs that slide up into towers on the body. */
export function buildAxles(kit: Kit, front: boolean) {
  buildAxle(kit, front, { track: TRACK, radius: 0.42, springX: COIL_X });
  const turns = 5, helix: P3[] = [];
  for (let i = 0; i <= turns * 5; i++) {
    const a = (i / 5) * 2 * Math.PI;
    helix.push([Math.cos(a) * 0.046, 0.07 + (0.42 * i) / (turns * 5), Math.sin(a) * 0.046]);
  }
  kit.both(tube(helix, 0.011, 4).move(COIL_X, 0, 0), { color: 0xb98a3a, crease: 80 });
  // Broad arms that hold it fore and aft, and the bar that holds it sideways.
  const s = front ? 1 : -1;
  kit.both(tube([[0.38, -0.03, -0.09 * s], [0.38, 0.0, 0.1 * s], [0.34, 0.1, 0.74 * s]], [0.032, 0.036]), dark);
  kit.add(tube([[-0.52, 0.06, -0.12 * s], [0.42, 0.13, -0.12 * s]], 0.017, 7), steel);
}

/** Frame, underbody, exhaust: everything below the body. */
export function buildChassis(kit: Kit) {
  const up: P2[] = [[-2.08, 0.68], [-1.95, 0.71], [-1.82, 0.79], [-1.2, 0.79], [-0.97, 0.64], [0.95, 0.64], [1.2, 0.79], [1.84, 0.79], [2.0, 0.68], [2.2, 0.68]];
  const rail = [...up, ...up.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.32), dark);
  for (const [z, y] of [[-0.85, 0.59], [0.45, 0.59], [2.05, 0.62]]) kit.add(box(0.7, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.82, 0.32, 1.06, 0.02).move(0, 0.93, z), dark); // closes the arches off above the axle
    kit.both(lathe([[0, 0], [0.054, 0], [0.062, 0.01], [0.062, 0.34], [0, 0.34]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.7, z), trim);
  }
  // Flat trays under the engine, gearbox and tank.
  kit.add(box(0.6, 0.08, 0.9, 0.02).move(0, 0.55, -0.62), steel);
  kit.add(box(0.5, 0.1, 0.5, 0.03).move(0.02, 0.55, 0.12), steel);
  kit.add(box(0.72, 0.17, 0.42, 0.05).move(-0.02, 0.57, 0.68), steel);
  // Exhaust, out under the right rear corner.
  kit.add(rod(0.075, 0.46, 14, 0.02).move(0.44, 0.53, 0.0), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.44, 0.53, 0.44], [0.4, 0.56, 0.95], [0.27, 0.73, 1.5], [0.46, 0.54, 2.02], [0.54, 0.47, 2.12], [0.54, 0.455, 2.34]], 0.15, 3), 0.026, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.034, 0], [0.034, 0.1], [0.026, 0.1], [0.025, 0.02], [0, 0.02]], 12).move(0.54, 0.455, 0), 2.32), { color: colors.chrome, gloss: 1, crease: 60 });
  // Pressed plate under the tail.
  kit.add(box(0.8, 0.02, 0.26, 0.006).rotX(-0.25).move(0, 0.6, 2.2), dark);

  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.25, 0.25)).rotX(-0.05).move(TRACK + 0.01, 0.6, 2.075), dark);
  kit.both(onRear(flap(0.22, 0.15)).move(TRACK + 0.01, 0.55, -0.955), dark);
}

export function frontBumper(kit: Kit) {
  // A black bumper that runs around the corners to the arches.
  const end = lower.s(-2.125);
  kit.add(lower.wrap(panel(rect(-end, 0.462, end, 0.642, 0.03, 3), { depth: 0.13, bevel: 0.026 }), -0.055), trim);
  for (const m of [-1, 1]) {
    kit.add(lower.wrap(panel(rect(m * 0.66 - 0.09, 0.517, m * 0.66 + 0.09, 0.593), { depth: 0.004 }), 0.074), dark);
    kit.add(lower.wrap(panel(rect(m * 0.66 - 0.07, 0.531, m * 0.66 + 0.07, 0.579, 0.012, 3), { depth: 0.016, bevel: 0.007 }), 0.074), { color: hex.leafYellow, gloss: 0.5 });
  }
  // Deeper middle that carries the winch cable.
  const zf = NOSE - 0.19;
  const plan: P2[] = poly([[-0.5, NOSE + 0.02], [-0.5, NOSE - 0.08, 0.02], [-0.4, zf, 0.04], [0.4, zf, 0.04], [0.5, NOSE - 0.08, 0.02], [0.5, NOSE + 0.02]], 3);
  kit.add(onTop(panel(plan, { depth: 0.165, bevel: 0.02, segments: 2, back: true }), 0.492), trim);
  kit.add(onTop(panel(rect(-0.36, zf + 0.035, 0.36, NOSE - 0.03, 0.015, 2), { depth: 0.006, bevel: 0.002 }), 0.656), strip);
  for (let i = 0; i < 9; i++) kit.add(box(0.05, 0.007, 0.012, 0.002).rotY(i % 2 ? 0.7 : -0.7).move(-0.3 + i * 0.075, 0.664, NOSE - 0.095), steel);
  // Silver skid plate, folding under the nose.
  const skid = poly([[-0.33, 0.405, 0.01], [0.33, 0.405, 0.01], [0.41, 0.525, 0.02], [-0.41, 0.525, 0.02]], 2);
  kit.add(onFront(panel(skid, { depth: 0.024, bevel: 0.008, back: true })).move(0, -0.465, 0).rotX(0.3).move(0, 0.462, zf + 0.05), silver);
  for (const x of [-0.2, 0, 0.2]) kit.add(onFront(panel(rect(x - 0.045, 0.43, x + 0.045, 0.448, 0.008, 2), { depth: 0.004 })).move(0, -0.465, -0.0215).rotX(0.3).move(0, 0.462, zf + 0.05), dark);
  kit.add(box(0.66, 0.014, 0.56, 0.005).rotX(0.03).move(0, 0.41, zf + 0.3), silver);
  kit.both(box(0.035, 0.12, 0.05, 0.006).move(0.28, 0.465, zf + 0.4), dark);
  kit.add(box(0.9, 0.09, 0.3, 0.01).move(0, 0.55, NOSE + 0.1), dark);
  // Fairlead with the hook parked on it.
  const y = 0.578;
  kit.add(onFront(panel(rect(-0.15, y - 0.055, 0.15, y + 0.055, 0.02), { holes: [rect(-0.1, y - 0.022, 0.1, y + 0.022, 0.02)], depth: 0.024, bevel: 0.007 }), zf), { color: colors.chrome, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.11, y - 0.03, 0.11, y + 0.03), { depth: 0.002 }), zf - 0.001), { color: 0x0f0d12 });
  const hook: P3[] = [[0, y, 0], [0, y - 0.05, 0], [0.028, y - 0.08, 0], [0.024, y - 0.12, 0], [-0.012, y - 0.135, 0], [-0.042, y - 0.11, 0], [-0.036, y - 0.085, 0]];
  kit.add(tube(bend(hook.map(([a, b]): P3 => [a, b, zf - 0.045]), 0.02, 2), 0.012, 6, [0, 0, 1]), { color: hex.leafOrange, crease: 65 });
  kit.add(box(0.045, 0.045, 0.05, 0.01).move(0, y, zf - 0.035), { color: hex.leafOrange });
  // Tow eyes either side.
  for (const x of [-0.3, 0.3]) kit.add(onSide(panel(circle(0.042, 16, zf - 0.022, 0.575), { holes: [circle(0.022, 12, zf - 0.022, 0.575)], depth: 0.026, bevel: 0.005, back: true }), x - 0.013), { color: hex.leafOrange });
}

export function rearBumper(kit: Kit) {
  // Follows the corners in plan, from arch to arch.
  const plan = (d: number): P2[] => {
    const right: P2[] = [];
    for (const z of [2.13, 2.18, ...[1, 2, 3, 4, 5, 6].map((k) => 2.18 + (k / 6) * 0.2356)]) { const [x, , w] = lower.at(lower.s(z), 0.7, d); right.push([x, w]); }
    return [...right, ...right.slice().reverse().map(([x, z]): P2 => [-x, z])];
  };
  kit.add(onTop(panel(plan(0.075), { depth: 0.18, bevel: 0.028, segments: 3, back: true }), 0.492), trim);
  const z = TAIL + 0.075;
  kit.both(onTop(panel(rect(0.42, TAIL + 0.004, 0.76, z - 0.022, 0.008, 2), { depth: 0.005, bevel: 0.002 }), 0.671), strip);
  kit.both(onRear(panel(rect(0.6, 0.545, 0.77, 0.582, 0.008, 2), { depth: 0.008, bevel: 0.003 }), z - 0.002), { color: colors.red, gloss: 0.5 });
  // Silver plate and a tow hitch in the middle.
  kit.add(onRear(panel(poly([[-0.3, 0.45, 0.015], [0.3, 0.45, 0.015], [0.36, 0.565, 0.02], [-0.36, 0.565, 0.02]], 2), { depth: 0.022, bevel: 0.008, back: true }), z - 0.012), silver);
  kit.add(box(0.09, 0.075, 0.12, 0.01).move(0, 0.508, z + 0.045), dark);
  kit.add(box(0.075, 0.02, 0.13, 0.005).move(0, 0.5, z + 0.14), steel);
  kit.add(lathe([[0.012, 0], [0.012, 0.03], [0.025, 0.042], [0.029, 0.057], [0.025, 0.073], [0.013, 0.084], [0, 0.086]], 14).rotX(-Math.PI / 2).move(0, 0.508, z + 0.175), { color: colors.chrome, gloss: 1, crease: 60 });
  for (const x of [-0.46, 0.46]) kit.add(onSide(panel(circle(0.042, 16, z + 0.022, 0.55), { holes: [circle(0.022, 12, z + 0.022, 0.55)], depth: 0.026, bevel: 0.005, back: true }), x - 0.013), { color: hex.leafOrange });
}
