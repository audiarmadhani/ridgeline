import { bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { c, F, NOSE, R, split, TAIL, TRACK } from './dims';

const trim = { color: c.trim }, dark = { color: c.dark }, steel = { color: c.steel }, chrome = { color: c.chrome, gloss: 1 };

/** Frame, driveline and exhaust. The frame shows: a highboy carries its body well above it. */
export function buildChassis(kit: Kit) {
  const top: P2[] = [[-2.44, 0.8], [-2.1, 0.82], [-1.15, 0.82], [-0.95, 0.72], [0.55, 0.72], [0.95, 0.85], [2.3, 0.85], [2.66, 0.82]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.125])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.36), dark);
  for (const z of [-2.2, -0.75, 0.42, 1.05, 2.3]) kit.add(box(0.76, 0.08, 0.09, 0.012).move(0, z < -1 || z > 1 ? 0.76 : 0.65, z), dark);
  // Hangers that carry the spring eyes below the rails.
  for (const z of [F - 0.5, F + 0.5, R - 0.5, R + 0.5]) kit.both(onSide(panel(poly([[z - 0.07, 0.76], [z - 0.035, 0.585, 0.03], [z + 0.035, 0.585, 0.03], [z + 0.07, 0.76]], 3), { depth: 0.075, bevel: 0.008, back: true }), 0.382), dark);

  // Engine and inner wings close the front arches above the axle's travel.
  kit.add(box(0.88, 0.36, 1.16, 0.03).move(0, 0.99, F), dark);
  kit.add(box(0.42, 0.2, 0.7, 0.05).move(0, 0.8, -1.2), dark);
  kit.add(box(0.34, 0.22, 0.75, 0.05).move(0, 0.66, -0.62), steel);
  kit.add(box(0.42, 0.24, 0.3, 0.05).move(0.03, 0.59, -0.08), steel); // transfer case
  kit.add(onSide(rod(0.085, 0.05, 14, 0.012)).move(0.23, 0.58, -0.08), dark);
  // Fuel tank between the rails behind the axle, and one saddle tank under the cab.
  kit.add(box(0.66, 0.2, 0.46, 0.05).move(0, 0.74, 2.38), steel);
  kit.add(box(0.36, 0.17, 0.62, 0.04).move(-0.66, 0.655, -0.3), steel);
  for (const z of [-0.5, -0.1]) kit.add(box(0.37, 0.182, 0.035, 0.008).move(-0.66, 0.655, z), dark);
  // Exhaust: silencer, over the axle, out behind the right rear wheel.
  kit.add(rod(0.08, 0.6, 14, 0.02).move(0.56, 0.62, 0.0), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.56, 0.62, 0.58], [0.5, 0.63, 0.9], [0.5, 0.83, 1.3], [0.5, 0.83, 1.8], [0.62, 0.68, 2.3], [0.78, 0.655, 2.5], [0.93, 0.64, 2.56]], 0.14, 3), 0.028, 8), { ...steel, crease: 60 });

  // Step bar under each door.
  const step: P3[] = bend([[0.72, 0.7, -0.78], [0.9, 0.6, -0.72], [0.9, 0.6, 0.06], [0.72, 0.7, 0.12]], 0.06, 3);
  kit.both(tube(step, 0.026, 9), { ...trim, crease: 60 });
  kit.both(box(0.1, 0.012, 0.62, 0.004).move(0.885, 0.63, -0.33), trim);
  for (const z of [-0.62, -0.04]) kit.both(tube([[0.42, 0.68, z], [0.88, 0.6, z]], 0.02, 6), dark);

  // Closing panels under the grille and across the back.
  kit.add(box(1.66, 0.09, 0.1, 0.012).move(0, 0.855, NOSE + 0.06), dark);
  kit.add(box(1.6, 0.09, 0.05, 0.01).move(0, 0.75, TAIL - 0.09), dark);
  // Mud flaps with a bright weight along the foot.
  kit.both(onRear(panel(rect(-0.14, -0.34, 0.14, 0, 0.012, 2), { depth: 0.014, bevel: 0.004, back: true })).rotX(-0.05).move(TRACK, 0.8, R + 0.56), dark);
  kit.both(box(0.25, 0.03, 0.012, 0.004).move(TRACK, 0.505, R + 0.597), chrome);
}

/** Pull the ends of a bumper back towards the body. */
const cuts = [-0.88, -0.78, -0.68, -0.58, 0.58, 0.68, 0.78, 0.88];
const wrap = (s: ReturnType<typeof box>, dir: number) => split(s, 0, cuts).map((x, y, z) => [x, y, z + dir * 0.42 * Math.max(0, Math.abs(x) - 0.56) ** 2]);

/** Chrome beam with overriders, and a winch's fairlead let into the middle. */
export function bumperFront(kit: Kit) {
  const z = NOSE - 0.015, y0 = 0.68, y1 = 0.865;
  kit.both(box(0.07, 0.1, 0.16, 0.01).move(0.395, 0.755, z + 0.03), dark);
  const outline = poly([[-0.975, y0 + 0.035, 0.03], [-0.8, y0, 0.05], [0.8, y0, 0.05], [0.975, y0 + 0.035, 0.03], [0.975, y1 - 0.012, 0.03], [0.8, y1, 0.05], [-0.8, y1, 0.05], [-0.975, y1 - 0.012, 0.03]], 3);
  kit.add(wrap(onFront(panel(outline, { depth: 0.085, bevel: 0.034, segments: 4, back: true }), z), 1), chrome);
  for (const x of [-0.6, 0.6]) kit.add(onFront(lathe([[0.02, 0], [0.018, 0.008], [0, 0.012]], 12).move(x, 0.772, 0), z - 0.083), chrome);
  // Overriders with rubber faces.
  for (const x of [-0.36, 0.36]) {
    kit.add(onFront(panel(rect(x - 0.04, 0.655, x + 0.04, 0.955, 0.025, 3), { depth: 0.12, bevel: 0.016, segments: 2, back: true }), z - 0.0), chrome);
    kit.add(onFront(panel(rect(x - 0.022, 0.69, x + 0.022, 0.925, 0.016, 2), { depth: 0.012, bevel: 0.005 }), z - 0.118), dark);
  }
  // Fairlead let into the middle, hook parked on it.
  const fz = z - 0.085;
  kit.add(onFront(panel(rect(-0.16, 0.7, 0.16, 0.85, 0.02), { holes: [rect(-0.105, 0.75, 0.105, 0.8, 0.02)], depth: 0.022, bevel: 0.006 }), fz), trim);
  kit.add(onFront(panel(rect(-0.115, 0.74, 0.115, 0.81), { depth: 0.002 }), fz - 0.001), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.775, 0], [0, 0.725, 0], [0.028, 0.695, 0], [0.024, 0.655, 0], [-0.012, 0.64, 0], [-0.042, 0.665, 0], [-0.036, 0.69, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, fz - 0.045]), 0.02, 2), 0.0125, 6, [0, 0, 1]), { color: 0xc94a35, crease: 65 });
  kit.add(box(0.045, 0.045, 0.05, 0.01).move(0, 0.775, fz - 0.035), { color: 0xc94a35 });
  // Tow eyes under the beam.
  for (const x of [-0.42, 0.4]) kit.add(onSide(panel(circle(0.042, 14, z - 0.05, 0.655), { holes: [circle(0.022, 10, z - 0.05, 0.655)], depth: 0.022, bevel: 0.005, back: true }), x), { color: 0xc94a35 });
}

/** Chrome step bumper. */
export function bumperRear(kit: Kit) {
  const z = TAIL - 0.005, y0 = 0.635, y1 = 0.775;
  const outline = poly([[-0.95, y0, 0.02], [-0.33, y0, 0.01], [-0.29, y0 + 0.05, 0.01], [0.29, y0 + 0.05, 0.01], [0.33, y0, 0.01], [0.95, y0, 0.02], [0.95, y1, 0.03], [-0.95, y1, 0.03]], 2);
  kit.add(wrap(onRear(panel(outline, { depth: 0.09, bevel: 0.02, segments: 3, back: true }), z), -1), chrome);
  kit.both(box(0.07, 0.1, 0.22, 0.01).move(0.395, 0.725, z - 0.05), dark);
  // Ribbed tread on the step.
  for (const x of [-0.56, 0, 0.56]) kit.add(onTop(panel(rect(x - (x ? 0.2 : 0.26), z + 0.012, x + (x ? 0.2 : 0.26), z + 0.07, 0.01, 2), { depth: 0.006, bevel: 0.003 }), y1 - 0.002), trim);
  // Hitch ball.
  kit.add(box(0.1, 0.022, 0.16, 0.006).move(0, 0.672, z + 0.08), steel);
  kit.add(lathe([[0.012, 0], [0.012, 0.03], [0.026, 0.042], [0.03, 0.058], [0.026, 0.075], [0.014, 0.086], [0, 0.088]], 14).rotX(-Math.PI / 2).move(0.0, y1 - 0.004, z + 0.045), { ...chrome, crease: 60 });
}
