import { hex } from '../../look/palette';
import { buildAxle } from '../../truck/chassis';
import {
  bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3,
} from '../../truck/geo';
import { AXLE, colors, HALF, NOSE, SILL, TAIL, TRACK } from './dims';

/** The rig always draws leaf packs. They tuck under the frame rails here, behind the coils. */
export const SPRING_X = 0.355, SPRING_Y = 0.66;
const COIL_X = 0.44;

const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel };

/** Live axle with coil springs that slide up into the towers on the frame. */
export function buildAxles(kit: Kit, front: boolean) {
  buildAxle(kit, front, { track: TRACK, radius: 0.4, springX: COIL_X });
  const turns = 5.5, helix: P3[] = [];
  for (let i = 0; i <= turns * 10; i++) {
    const a = (i / 10) * 2 * Math.PI;
    helix.push([Math.cos(a) * 0.044, 0.07 + (0.42 * i) / (turns * 10), Math.sin(a) * 0.044]);
  }
  kit.both(tube(helix, 0.0105, 5).move(COIL_X, 0, 0), { color: 0x6b6672, crease: 80 });
  // Arms that hold the axle fore and aft, and the bar that holds it sideways.
  const s = front ? 1 : -1;
  kit.both(tube([[0.36, -0.03, -0.09 * s], [0.36, 0.0, 0.1 * s], [0.34, 0.1, 0.72 * s]], [0.022, 0.04]), dark);
  kit.add(tube([[-0.5, 0.06, -0.12 * s], [0.4, 0.13, -0.12 * s]], 0.017, 7), steel);
}

/** Frame, side steps, exhaust: everything bolted on below the body. */
export function buildChassis(kit: Kit) {
  const top: P2[] = [[-2.02, 0.68], [-1.86, 0.7], [-1.72, 0.76], [-1.12, 0.76], [-0.9, 0.64], [0.86, 0.64], [1.1, 0.76], [1.74, 0.76], [1.9, 0.68], [2.06, 0.68]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.32), dark);
  for (const [z, y] of [[-0.8, 0.59], [0.4, 0.59], [1.9, 0.62]]) kit.add(box(0.7, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.8, 0.32, 1.02, 0.02).move(0, 0.9, z), dark); // closes the arches off above the axle
    kit.both(lathe([[0, 0], [0.052, 0], [0.06, 0.01], [0.06, 0.36], [0, 0.36]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.665, z), trim);
  }
  // Engine sump, gearbox, transfer case, tank.
  kit.add(box(0.36, 0.16, 0.7, 0.05).move(0, 0.62, -0.75), steel);
  kit.add(box(0.46, 0.17, 0.34, 0.05).move(0.03, 0.565, -0.05), steel);
  kit.add(box(0.6, 0.2, 0.36, 0.05).move(-0.02, 0.57, 0.66), steel);
  kit.add(box(0.62, 0.02, 0.3, 0.006).rotX(-0.35).move(0, 0.6, -1.95), dark);
  // Exhaust, out under the right rear corner.
  kit.add(rod(0.07, 0.5, 14, 0.02).move(0.27, 0.54, 0.22), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.27, 0.54, 0.7], [0.27, 0.56, 0.95], [0.25, 0.7, 1.4], [0.45, 0.52, 1.92], [0.52, 0.47, 2.0], [0.52, 0.46, 2.2]], 0.15, 3), 0.025, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.032, 0], [0.032, 0.09], [0.025, 0.09], [0.024, 0.02], [0, 0.02]], 12).move(0.52, 0.46, 0), 2.17), { color: colors.chrome, gloss: 1, crease: 60 });

  // Sills, with a flat step on brackets.
  kit.both(onSide(panel(poly([[-0.93, 0.6], [-0.9, 0.52], [0.89, 0.52], [0.92, 0.6]]), { depth: 0.2, bevel: 0.012, back: true }), HALF - 0.22), trim);
  kit.both(onTop(panel(poly([[0.68, -0.78, 0.01], [0.855, -0.7, 0.03], [0.855, 0.7, 0.03], [0.68, 0.78, 0.01]], 2), { depth: 0.022, bevel: 0.006, back: true }), 0.5), dark);
  for (let i = 0; i < 9; i++) kit.both(box(0.075, 0.006, 0.085, 0.002).move(0.79, 0.525, -0.56 + i * 0.14), { color: colors.strip });
  for (const z of [-0.5, 0, 0.5]) kit.both(box(0.2, 0.03, 0.04, 0.006).move(0.7, 0.505, z), dark);

  kit.add(box(1.54, 0.12, 0.08, 0.01).move(0, 0.64, NOSE + 0.06), dark); // closes the nose below the panel

  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.24, 0.27)).rotX(-0.05).move(TRACK + 0.01, 0.6, 1.95), dark);
  kit.both(onRear(flap(0.22, 0.17)).move(TRACK + 0.01, SILL, -0.915), dark);
}

export function frontBumper(kit: Kit) {
  const back = NOSE + 0.02, face = NOSE - 0.14;
  // A straight pressed channel whose ends turn back towards the wheels.
  const plan = (o: number): P2[] => poly([[-0.83 - o, back, 0.01], [-0.83 - o, face + 0.06 - o, 0.05], [-0.75, face - o, 0.05], [0.75, face - o, 0.05], [0.83 + o, face + 0.06 - o, 0.05], [0.83 + o, back, 0.01]], 3);
  kit.add(onTop(panel(plan(0), { depth: 0.07, bevel: 0.014, segments: 2 }), 0.62), trim);
  kit.add(onTop(panel(plan(0), { depth: 0.075, bevel: 0.014, segments: 2 })).scale(1, -1, 1).move(0, 0.62, 0), trim);
  kit.add(onTop(panel(plan(0.008), { depth: 0.04, bevel: 0.01, segments: 2, back: true }), 0.6), { color: colors.strip }); // rubber insert

  // Overriders.
  kit.both(onFront(panel(rect(0.455, 0.535, 0.525, 0.735, 0.02, 3), { depth: 0.05, bevel: 0.016, segments: 2, back: true }), face), dark);
  // Fairlead with the hook parked on it.
  kit.add(onFront(panel(rect(-0.15, 0.558, 0.15, 0.682, 0.02), { holes: [rect(-0.1, 0.595, 0.1, 0.645, 0.02)], depth: 0.024, bevel: 0.007 }), face), { color: colors.chrome, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.11, 0.585, 0.11, 0.655), { depth: 0.002 }), face - 0.009), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.618, 0], [0, 0.57, 0], [0.028, 0.54, 0], [0.024, 0.5, 0], [-0.012, 0.485, 0], [-0.042, 0.51, 0], [-0.036, 0.535, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, face - 0.045]), 0.02, 2), 0.012, 6, [0, 0, 1]), { color: hex.paintRed, crease: 65 });
  kit.add(box(0.045, 0.045, 0.05, 0.01).move(0, 0.618, face - 0.035), { color: hex.paintRed });
  // Fog lamps on top of the beam.
  for (const x of [-0.3, 0.3]) {
    kit.add(onFront(lathe([[0, -0.05], [0.04, -0.045], [0.07, -0.01], [0.074, 0.015], [0.067, 0.024]], 20).move(x, 0.775, 0), face + 0.035), { ...dark, crease: 60 });
    kit.add(onFront(lathe([[0.068, 0.018], [0.058, 0.03], [0.03, 0.036], [0, 0.038]], 20).move(x, 0.775, 0), face + 0.035), { color: hex.leafYellow, gloss: 0.5, crease: 60 });
    kit.add(box(0.026, 0.05, 0.03, 0.005).move(x, 0.7, face + 0.045), dark);
  }
  // Tow eyes under the beam.
  for (const x of [-0.355, 0.355]) kit.add(onSide(panel(circle(0.04, 14, face + 0.04, 0.545), { holes: [circle(0.021, 10, face + 0.04, 0.545)], depth: 0.024, bevel: 0.005, back: true }), x - 0.012), steel);
}

export function rearBumper(kit: Kit) {
  const z = TAIL + 0.13;
  const plan: P2[] = poly([[-0.83, TAIL - 0.05, 0.01], [0.83, TAIL - 0.05, 0.01], [0.83, z - 0.04, 0.045], [0.77, z, 0.045], [-0.77, z, 0.045], [-0.83, z - 0.04, 0.045]], 3);
  kit.add(onTop(panel(plan, { depth: 0.05, bevel: 0.012, segments: 2 }), 0.57), trim);
  kit.add(onTop(panel(plan, { depth: 0.05, bevel: 0.012, segments: 2 })).scale(1, -1, 1).move(0, 0.57, 0), trim);
  kit.add(onRear(panel(rect(-0.4, 0.533, 0.4, 0.607, 0.01, 2), { depth: 0.006, bevel: 0.003 }), z - 0.002), { color: colors.strip });
  // Tread plates either side, reflectors, blank plate, tow jaw.
  kit.both(onTop(panel(rect(0.44, TAIL + 0.02, 0.76, z - 0.015, 0.01, 2), { depth: 0.005, bevel: 0.002 }), 0.619), { color: colors.strip });
  kit.both(onRear(panel(rect(0.6, 0.55, 0.74, 0.588, 0.006, 2), { depth: 0.008, bevel: 0.003 }), z - 0.002), { color: colors.red });
  kit.add(box(0.12, 0.022, 0.12, 0.006).move(0, 0.605, z + 0.03), steel);
  kit.add(box(0.12, 0.022, 0.12, 0.006).move(0, 0.525, z + 0.03), steel);
  kit.add(rod(0.014, 0.15, 8).rotX(-Math.PI / 2).move(0, 0.49, z + 0.05), { color: colors.chrome, gloss: 1 });
}
