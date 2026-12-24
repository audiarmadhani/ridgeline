import { buildAxle } from '../../truck/chassis';
import { bend, box, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { AXLE, col, HALF, NOSE, TAIL, TRACK } from './dims';
import spec from './spec';

/** The rig always draws leaf packs. They tuck against the frame rails, behind the coils. */
export const SPRING_X = 0.33, SPRING_Y = 0.74;
const COIL_X = 0.46;
const trim = { color: col.trim }, dark = { color: col.dark }, steel = { color: col.steel };

export function buildAxles(kit: Kit, front: boolean) {
  buildAxle(kit, front, { track: TRACK, radius: spec.radius, springX: COIL_X });
  const helix: P3[] = [], turns = 5.5;
  for (let i = 0; i <= turns * 10; i++) { const a = (i / 10) * 2 * Math.PI; helix.push([Math.cos(a) * 0.046, 0.075 + (0.42 * i) / (turns * 10), Math.sin(a) * 0.046]); }
  kit.both(tube(helix, 0.011, 5).move(COIL_X, 0, 0), { color: 0xc98a35, crease: 80 });
  const s = front ? 1 : -1;
  kit.both(tube([[0.37, -0.03, -0.09 * s], [0.37, 0.0, 0.1 * s], [0.35, 0.09, 0.7 * s]], [0.022, 0.04]), dark);
  kit.add(tube([[-0.5, 0.06, -0.12 * s], [0.4, 0.13, -0.12 * s]], 0.018, 7), steel);
}

export function buildChassis(kit: Kit) {
  const top: P2[] = [[-1.93, 0.74], [-1.76, 0.76], [-1.6, 0.84], [-0.98, 0.84], [-0.72, 0.67], [0.68, 0.67], [0.94, 0.84], [1.58, 0.84], [1.74, 0.74], [1.93, 0.74]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.11])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.32), dark);
  for (const [z, y] of [[-0.68, 0.62], [0.45, 0.62], [1.8, 0.68]]) kit.add(box(0.7, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.84, 0.3, 1.1, 0.02).move(0, 0.95, z), dark);
    kit.both(lathe([[0, 0], [0.055, 0], [0.063, 0.01], [0.063, 0.3], [0, 0.3]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.79, z), trim);
  }
  // Skid plates, gearbox, tank, silencer.
  kit.add(box(0.62, 0.014, 0.42, 0.005).rotX(0.32).move(0, 0.645, -1.84), steel);
  kit.add(box(0.4, 0.16, 0.6, 0.05).move(0, 0.65, -0.6), steel);
  kit.add(box(0.5, 0.15, 0.4, 0.045).move(0.02, 0.605, -0.02), steel);
  kit.add(box(0.6, 0.16, 0.34, 0.045).move(0, 0.63, 0.55), steel);
  kit.add(rod(0.07, 0.46, 14, 0.02).rotY(Math.PI / 2).move(-0.23, 0.68, 1.74), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.2, 0.68, 1.74], [0.5, 0.68, 1.76], [0.6, 0.5, 1.84], [0.6, 0.48, 2.04]], 0.1, 3), 0.028, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.036, 0], [0.036, 0.09], [0.029, 0.09], [0.028, 0.02], [0, 0.02]], 14).move(0.6, 0.48, 0), 1.98), { color: col.chrome, gloss: 1, crease: 60 });
  // Rock rails.
  kit.both(onSide(panel(poly([[-0.68, 0.66], [-0.66, 0.57], [0.62, 0.57], [0.66, 0.66]]), { depth: 0.24, bevel: 0.012, back: true }), HALF - 0.27), dark);
  kit.both(tube(bend([[0.8, 0.585, -0.625], [0.925, 0.565, -0.56], [0.925, 0.565, 0.54], [0.8, 0.585, 0.605]], 0.06, 4), 0.034, 10), { ...trim, crease: 60 });
  for (const z of [-0.36, 0.0, 0.36]) kit.both(box(0.2, 0.04, 0.05, 0.008).move(0.81, 0.575, z), dark);
  // Valances under nose and tail.
  kit.add(box(1.7, 0.13, 0.08, 0.012).move(0, 0.7, NOSE + 0.075), dark);
  kit.add(box(1.64, 0.1, 0.09, 0.012).move(0, 0.63, TAIL - 0.055), dark);
  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.27, 0.2)).rotX(-0.05).move(TRACK, 0.64, 1.875), dark);
}

/** Folded steel in three parts, square lamps let into the ends, a low hoop in the middle. */
export function frontBumper(kit: Kit) {
  const f = NOSE - 0.17, y0 = 0.605, y1 = 0.795;
  const plan = (o: number): P2[] => poly([[-0.945 - o, NOSE + 0.07, 0.01], [-0.945 - o, NOSE - 0.03, 0.04], [-0.66, f - o, 0.05], [0.66, f - o, 0.05], [0.945 + o, NOSE - 0.03, 0.04], [0.945 + o, NOSE + 0.07, 0.01]], 3);
  kit.add(onTop(panel(plan(0), { depth: 0.1, bevel: 0.022, segments: 3 }), y1 - 0.1), trim);
  kit.add(onTop(panel(plan(0), { depth: 0.1, bevel: 0.022, segments: 3 })).scale(1, -1, 1).move(0, y0 + 0.1, 0), trim);
  // A lighter plate in the middle, with the fairlead and hook.
  kit.add(onFront(panel(poly([[-0.34, y0 + 0.018, 0.012], [0.34, y0 + 0.018, 0.012], [0.4, y1 - 0.022, 0.012], [-0.4, y1 - 0.022, 0.012]], 2), { depth: 0.02, bevel: 0.008, segments: 2 }), f + 0.002), { color: col.strip });
  kit.add(onFront(panel(rect(-0.15, 0.635, 0.15, 0.755, 0.02), { holes: [rect(-0.1, 0.672, 0.1, 0.718, 0.02)], depth: 0.024, bevel: 0.007 }), f - 0.016), { color: col.silver, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.11, 0.66, 0.11, 0.73), { depth: 0.002 }), f - 0.019), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.695, 0], [0, 0.645, 0], [0.028, 0.615, 0], [0.024, 0.575, 0], [-0.012, 0.56, 0], [-0.042, 0.585, 0], [-0.036, 0.61, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, f - 0.062]), 0.02, 2), 0.0125, 6, [0, 0, 1]), { color: col.hook, crease: 65 });
  kit.add(box(0.045, 0.045, 0.05, 0.01).move(0, 0.695, f - 0.05), { color: col.hook });
  // Square lamps.
  for (const x of [-0.53, 0.53]) {
    kit.add(onFront(panel(rect(x - 0.082, 0.642, x + 0.082, 0.758, 0.014, 3), { depth: 0.03, bevel: 0.01, segments: 2 }), f + 0.004), dark);
    for (const k of [-0.036, 0.036]) kit.add(onFront(panel(rect(x + k - 0.03, 0.66, x + k + 0.03, 0.74, 0.008, 2), { depth: 0.01, bevel: 0.005 }), f - 0.024), { color: 0xf1ead8, gloss: 0.5, head: true });
  }
  // Tow hooks either side of the plate.
  for (const s of [-1, 1]) {
    const x = s * 0.426;
    kit.add(tube(bend([[x, 0.63, f + 0.03], [x, 0.63, f - 0.055], [x, 0.705, f - 0.055], [x, 0.705, f - 0.01]], 0.028, 4), 0.0145, 8, [1, 0, 0]), { color: col.hook, crease: 65 });
  }
  // Low hoop.
  const h = f + 0.05;
  kit.add(tube(bend([[-0.36, y1 - 0.02, h], [-0.27, 0.905, h - 0.02], [0.27, 0.905, h - 0.02], [0.36, y1 - 0.02, h]], 0.07, 5), 0.024, 10), { ...trim, crease: 60 });
  // Chin plate.
  kit.add(box(0.7, 0.014, 0.22, 0.005).rotX(0.5).move(0, 0.605, f + 0.15), steel);
}

export function rearBumper(kit: Kit) {
  const z = TAIL + 0.15;
  const plan: P2[] = poly([[-0.93, TAIL - 0.06, 0.01], [0.93, TAIL - 0.06, 0.01], [0.93, TAIL + 0.08, 0.04], [0.82, z, 0.05], [-0.82, z, 0.05], [-0.93, TAIL + 0.08, 0.04]], 3);
  kit.add(onTop(panel(plan, { depth: 0.07, bevel: 0.018, segments: 3 }), 0.59), trim);
  kit.add(onTop(panel(plan, { depth: 0.07, bevel: 0.018, segments: 3 })).scale(1, -1, 1).move(0, 0.59, 0), trim);
  kit.both(onRear(panel(rect(0.5, 0.555, 0.62, 0.625, 0.01, 2), { depth: 0.008, bevel: 0.004 }), z - 0.002), { color: 0xf1ead8, gloss: 0.5 });
  kit.both(onRear(panel(rect(0.66, 0.57, 0.78, 0.61, 0.006, 2), { depth: 0.008, bevel: 0.003 }), z - 0.002), { color: col.red, gloss: 0.5 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kit.add(box(0.035, 0.007, 0.075, 0.003).move(s * (0.46 + i * 0.07), 0.6605, TAIL + 0.075), { color: col.strip });
  kit.add(box(0.09, 0.09, 0.16, 0.012).move(0, 0.56, z - 0.03), dark);
  kit.add(onRear(panel(rect(-0.028, 0.532, 0.028, 0.588, 0.004, 2), { depth: 0.002 }), z + 0.051), { color: 0x0f0d12 });
  for (const x of [-0.36, 0.36]) kit.add(tube(bend([[x, 0.565, z - 0.03], [x, 0.565, z + 0.055], [x, 0.63, z + 0.055], [x, 0.63, z - 0.01]], 0.026, 4), 0.0135, 8, [1, 0, 0]), { color: col.hook, crease: 65 });
}
