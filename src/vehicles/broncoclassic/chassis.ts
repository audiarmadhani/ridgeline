import { bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { AXLE, col, NOSE, TAIL } from './shape';
import spec from './spec';

const dark = { color: col.dark }, steel = { color: col.steel }, chrome = { color: col.chrome, gloss: 1, crease: 60 };

/** Frame, gearbox, tank and exhaust. */
export function buildChassis(kit: Kit) {
  const top: P2[] = [[-1.76, 0.66], [-1.6, 0.68], [-1.45, 0.78], [-0.9, 0.78], [-0.68, 0.64], [0.64, 0.64], [0.88, 0.78], [1.44, 0.78], [1.62, 0.68], [1.82, 0.68]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.065, bevel: 0.01, back: true }), 0.262), dark);
  for (const [z, y] of [[-0.6, 0.6], [0.45, 0.6], [1.72, 0.64]]) kit.add(box(0.56, 0.07, 0.08, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) kit.add(box(0.68, 0.24, 0.92, 0.01).move(0, 0.9, z), dark);
  kit.add(box(0.32, 0.16, 0.6, 0.05).move(0, 0.6, -0.45), steel);
  kit.add(box(0.4, 0.16, 0.28, 0.05).move(0.02, 0.555, 0.02), steel);
  kit.add(box(0.46, 0.16, 0.32, 0.04).move(0, 0.63, 1.62), steel);
  kit.add(box(0.6, 0.014, 0.26, 0.005).rotX(0.35).move(0, 0.59, -1.68), dark);
  kit.add(rod(0.058, 0.42, 14, 0.018).move(-0.42, 0.545, -0.02), { ...steel, crease: 60 });
  kit.add(tube(bend([[-0.42, 0.545, 0.4], [-0.42, 0.55, 0.56], [-0.37, 0.67, 0.95], [-0.4, 0.67, 1.35], [-0.5, 0.52, 1.7], [-0.5, 0.485, 1.98]], 0.12, 3), 0.022, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.027, -0.09], [0.028, 0], [0.022, 0], [0.021, -0.06], [0, -0.06]], 12).move(-0.5, 0.483, 0), 2.0), chrome);
  // Sills, valances, flaps.
  kit.both(onSide(panel(poly([[-0.62, 0.59], [-0.6, 0.51], [0.6, 0.51], [0.62, 0.59]]), { depth: 0.2, bevel: 0.012, back: true }), 0.61), dark);
  kit.add(box(1.66, 0.1, 0.08, 0.01).move(0, 0.61, NOSE + 0.09), dark);
  kit.add(box(1.66, 0.08, 0.09, 0.012).move(0, 0.615, TAIL - 0.06), dark);
  const flap = panel(poly([[-0.12, -0.19, 0.02], [0.12, -0.19, 0.02], [0.12, 0], [-0.12, 0]], 2), { depth: 0.012, bevel: 0.004, back: true });
  kit.both(onRear(flap).rotX(-0.06).move(spec.track, 0.65, AXLE + 0.49), dark);
}

/** One straight chrome blade that turns back a little at the ends. */
const blade = (kit: Kit, dir: 1 | -1, from: number, y: number) => {
  const z = (d: number) => from + dir * d, W = 0.862;
  const plan: P2[] = poly([[-W, z(-0.05), 0.008], [-W, z(0.05), 0.045], [-0.74, z(0.115), 0.09], [0.74, z(0.115), 0.09], [W, z(0.05), 0.045], [W, z(-0.05), 0.008], [0.74, z(0.06), 0.06], [-0.74, z(0.06), 0.06]], 4);
  kit.add(onTop(panel(plan, { depth: 0.062, bevel: 0.018, segments: 4 }), y), chrome);
  kit.add(onTop(panel(plan, { depth: 0.062, bevel: 0.018, segments: 4 })).scale(1, -1, 1).move(0, y, 0), chrome);
};

export function buildBumperFront(kit: Kit) {
  const y = 0.572, f = NOSE - 0.135;
  blade(kit, -1, NOSE - 0.02, y);
  for (const x of [-0.31, 0.31]) {
    kit.add(box(0.07, 0.06, 0.14, 0.008).move(x, y, NOSE), dark);
    for (const k of [-0.045, 0.045]) kit.add(onFront(lathe([[0.012, 0], [0.011, 0.006], [0, 0.009]], 10).move(x + k, y, 0), f - 0.001), steel);
  }
  // Rubber-faced uprights.
  for (const x of [-0.52, 0.52]) {
    kit.add(onFront(panel(rect(x - 0.034, y - 0.085, x + 0.034, y + 0.095, 0.022, 3), { depth: 0.04, bevel: 0.016, segments: 3, back: true }), f + 0.006), chrome);
    kit.add(onFront(panel(rect(x - 0.016, y - 0.06, x + 0.016, y + 0.07, 0.012, 2), { depth: 0.012, bevel: 0.005 }), f - 0.032), dark);
  }
  // Small winch behind the blade, fairlead and hook in front.
  const wz = NOSE - 0.06, wy = 0.665;
  kit.both(box(0.055, 0.085, 0.085, 0.014).move(0.165, wy, wz), dark);
  for (let i = 0; i < 8; i++) kit.add(onSide(lathe([[0.024, 0], [0.034, 0.008], [0.034, 0.026], [0.024, 0.034]], 12)).move(-0.138 + i * 0.0345, wy, wz), { color: 0xdcc79a, crease: 65 });
  kit.add(onFront(panel(rect(-0.12, y - 0.05, 0.12, y + 0.05, 0.02), { holes: [rect(-0.075, y - 0.019, 0.075, y + 0.019, 0.017)], depth: 0.018, bevel: 0.005 }), f), dark);
  kit.add(onFront(panel(rect(-0.08, y - 0.024, 0.08, y + 0.024), { depth: 0.002 }), f - 0.001), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0, 0], [0, -0.04, 0], [0.024, -0.065, 0], [0.02, -0.1, 0], [-0.012, -0.112, 0], [-0.036, -0.09, 0], [-0.03, -0.07, 0]];
  kit.add(tube(bend(hook.map(([a, b]): P3 => [a, y + b, f - 0.036]), 0.018, 2), 0.0105, 6, [0, 0, 1]), { color: col.hook, crease: 65 });
}

export function buildBumperRear(kit: Kit) {
  const y = 0.572, f = TAIL + 0.135;
  blade(kit, 1, TAIL + 0.02, y);
  for (const x of [-0.31, 0.31]) {
    kit.add(box(0.07, 0.06, 0.14, 0.008).move(x, y, TAIL), dark);
    for (const k of [-0.045, 0.045]) kit.add(onRear(lathe([[0.012, 0], [0.011, 0.006], [0, 0.009]], 10).move(x + k, y, 0), f + 0.001), steel);
  }
  kit.add(box(0.12, 0.05, 0.13, 0.01).move(0, 0.492, f - 0.05), dark);
  kit.add(box(0.1, 0.02, 0.12, 0.006).move(0, 0.505, f + 0.04), steel);
  kit.add(lathe([[0.012, 0], [0.012, 0.03], [0.024, 0.042], [0.028, 0.056], [0.024, 0.07], [0.013, 0.08], [0, 0.082]], 14).rotX(-Math.PI / 2).move(0, 0.514, f + 0.065), chrome);
  kit.both(onRear(panel(circle(0.026, 16, 0.6, y), { depth: 0.01, bevel: 0.004 }), f - 0.002), { color: col.lamp, gloss: 0.5 });
}
