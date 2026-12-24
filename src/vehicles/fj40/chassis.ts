import { bend, box, circle, Kit, lathe, onFront, onRear, onSide, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { AXLE, col, NOSE, TAIL } from './shape';
import spec from './spec';

/** Frame, gearbox, tank and exhaust. */
export function buildChassis(kit: Kit) {
  const dark = { color: col.dark }, steel = { color: col.steel };

  // Frame rails close together, so the front wheels can turn beside them.
  const top: P2[] = [[-1.74, 0.68], [-1.6, 0.7], [-1.42, 0.79], [-0.88, 0.79], [-0.66, 0.68], [0.62, 0.68], [0.86, 0.8], [1.42, 0.8], [1.62, 0.7], [1.9, 0.7]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.265), dark);
  for (const z of [-0.6, 0.45, 1.75]) kit.add(box(0.6, 0.07, 0.08, 0.012).move(0, z > 1 ? 0.66 : 0.63, z), dark);
  kit.both(box(0.5, 0.05, 0.07, 0.01).move(0.5, 0.6, 0.5), dark);
  // Gearbox, transfer case, tank, silencer and tailpipe.
  kit.add(box(0.32, 0.16, 0.6, 0.05).move(0, 0.63, -0.42), steel);
  kit.add(box(0.4, 0.17, 0.26, 0.05).move(0.02, 0.57, 0.02), steel);
  kit.add(box(0.44, 0.16, 0.34, 0.04).move(0, 0.63, 1.66), steel);
  kit.add(box(0.6, 0.02, 0.24, 0.006).rotX(-0.35).move(0, 0.6, -1.6), dark);
  kit.add(rod(0.06, 0.42, 14, 0.018).move(-0.42, 0.56, 0.02), { ...steel, crease: 60 });
  kit.add(tube(bend([[-0.42, 0.56, 0.44], [-0.42, 0.57, 0.6], [-0.36, 0.68, 1.0], [-0.4, 0.68, 1.4], [-0.46, 0.55, 1.75], [-0.46, 0.53, 2.02]], 0.12, 3), 0.022, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.022, 0], [0.018, 0], [0.018, -0.05], [0, -0.05]], 12).move(-0.46, 0.53, 0), 2.022), { color: 0x0f0d12 });

  // Valance under the radiator, rear crossmember, mud flaps behind the rear wheels.
  kit.add(box(0.96, 0.1, 0.1, 0.01).move(0, 0.65, NOSE + 0.07), dark);
  kit.add(box(1.36, 0.09, 0.09, 0.012).move(0, 0.605, TAIL - 0.045), dark);
  const flap = panel(poly([[-0.12, -0.22, 0.02], [0.12, -0.22, 0.02], [0.12, 0], [-0.12, 0]], 2), { depth: 0.012, bevel: 0.004, back: true });
  kit.both(onRear(flap).rotX(-0.06).move(spec.track, 0.64, AXLE + 0.52), dark);
}

/** A plain straight channel with a small winch tucked behind it. */
export function buildBumperFront(kit: Kit) {
  const dark = { color: col.dark }, steel = { color: col.steel }, zinc = { color: col.zinc, gloss: 0.5 }, trim = { color: col.trim };
  const z = NOSE - 0.055;
  kit.add(onFront(panel(rect(-0.7, 0.525, 0.7, 0.655, 0.022, 3), { depth: 0.085, bevel: 0.018, segments: 3, back: true }), z), zinc);
  for (const x of [-0.3, 0.3]) for (const y of [0.565, 0.615]) kit.add(onFront(lathe([[0.011, 0], [0.011, 0.008], [0, 0.011]], 8).move(x, y, 0), z - 0.084), steel);
  // Winch tucked behind it.
  const wz = z - 0.015, wy = 0.705;
  kit.both(box(0.06, 0.11, 0.1, 0.014).move(0.17, wy, wz), dark);
  kit.add(onSide(rod(0.036, 0.3, 14)).move(-0.15, wy, wz), steel);
  for (let i = 0; i < 8; i++) kit.add(onSide(lathe([[0.036, 0], [0.045, 0.008], [0.045, 0.024], [0.036, 0.032]], 14)).move(-0.13 + i * 0.0325, wy, wz), { color: col.rope, crease: 65 });
  kit.add(onSide(rod(0.045, 0.1, 14, 0.012)).move(0.2, wy, wz), trim);
  // Fairlead, with the hook clipped to it.
  const fz = z - 0.085;
  kit.add(onFront(panel(rect(-0.12, 0.54, 0.12, 0.64, 0.02), { holes: [rect(-0.075, 0.57, 0.075, 0.61, 0.018)], depth: 0.018, bevel: 0.005 }), fz), dark);
  kit.add(onFront(panel(rect(-0.08, 0.565, 0.08, 0.615), { depth: 0.002 }), fz - 0.001), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.59, 0], [0, 0.55, 0], [0.024, 0.525, 0], [0.02, 0.49, 0], [-0.012, 0.478, 0], [-0.036, 0.5, 0], [-0.03, 0.52, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, fz - 0.036]), 0.018, 2), 0.0105, 6, [0, 0, 1]), { color: col.amber, crease: 65 });
  // Tow hooks on the frame horns.
  for (const x of [-0.42, 0.42]) {
    kit.add(box(0.05, 0.02, 0.09, 0.006).move(x, 0.664, z - 0.04), steel);
    kit.add(tube(bend([[x, 0.672, z - 0.02], [x, 0.672, z - 0.08], [x, 0.712, z - 0.08], [x, 0.712, z - 0.035]], 0.018, 3), 0.0105, 6, [1, 0, 0]), { ...steel, crease: 65 });
  }
}

/** Two corner pieces and a pintle hook. */
export function buildBumperRear(kit: Kit) {
  const dark = { color: col.dark }, steel = { color: col.steel }, zinc = { color: col.zinc, gloss: 0.5 };
  kit.both(onRear(panel(rect(0.47, 0.545, 0.8, 0.655, 0.022, 3), { depth: 0.1, bevel: 0.018, segments: 3, back: true }), TAIL + 0.02), zinc);
  kit.both(box(0.1, 0.06, 0.08, 0.008).move(0.55, 0.6, TAIL + 0.01), dark);
  kit.add(box(0.13, 0.11, 0.03, 0.008).move(0, 0.59, TAIL + 0.012), steel);
  kit.add(tube(bend([[0, 0.565, TAIL + 0.02], [0, 0.565, TAIL + 0.1], [0, 0.625, TAIL + 0.1], [0, 0.62, TAIL + 0.05]], 0.028, 4), 0.014, 8, [1, 0, 0]), { ...steel, crease: 65 });
  kit.both(onRear(panel(circle(0.026, 16, 0.735, 0.6), { depth: 0.01, bevel: 0.004 }), TAIL + 0.118), { color: col.lamp, gloss: 0.5 });
}
