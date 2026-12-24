import { bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { col, NOSE, TAIL } from './shape';

const dark = { color: col.dark }, steel = { color: col.steel }, trim = { color: col.trim }, hookRed = { color: col.hook, crease: 65 };

/** Frame, driveline, tank and exhaust. */
export function buildChassis(kit: Kit) {
  // Frame rails close together, so the front wheels can turn beside them.
  const top: P2[] = [[-1.8, 0.72], [-1.66, 0.74], [-1.5, 0.81], [-0.95, 0.81], [-0.72, 0.69], [0.68, 0.69], [0.92, 0.81], [1.52, 0.81], [1.7, 0.73], [1.87, 0.73]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.28), dark);
  for (const z of [-0.66, 0.5, 1.75]) kit.add(box(0.62, 0.07, 0.08, 0.012).move(0, z > 1 ? 0.68 : 0.63, z), dark);
  // Gearbox, transfer case behind its skid plate, tank, silencer across the tail.
  kit.add(box(0.32, 0.16, 0.6, 0.05).move(0, 0.63, -0.45), steel);
  kit.add(box(0.4, 0.15, 0.28, 0.05).move(0.02, 0.59, 0.02), steel);
  kit.add(onSide(panel(poly([[-0.3, 0.6], [-0.18, 0.515, 0.03], [0.22, 0.515, 0.03], [0.34, 0.6]], 2), { depth: 0.52, bevel: 0.01, back: true }), -0.26), dark);
  kit.add(box(0.5, 0.14, 0.5, 0.04).move(-0.02, 0.63, 0.42), dark);
  kit.add(onSide(rod(0.075, 0.62, 14, 0.02)).move(-0.31, 0.66, 1.68), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.3, 0.66, 1.68], [0.44, 0.63, 1.7], [0.5, 0.56, 1.8], [0.5, 0.535, 1.93]], 0.08, 3), 0.024, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.024, 0], [0.019, 0], [0.019, -0.05], [0, -0.05]], 12).move(0.5, 0.535, 0), 1.932), { color: 0x0f0d12 });
  // Sump guard sweeping back from the nose, rear crossmember.
  kit.add(box(0.66, 0.016, 0.34, 0.006).rotX(-0.32).move(0, 0.63, -1.62), steel);
  kit.add(box(1.4, 0.09, 0.09, 0.012).move(0, 0.645, TAIL - 0.055), dark);
}

/** Short steel bumper that leaves the tyres bare, with a winch let into the top, fog lamps and two hooks. */
export function buildBumperFront(kit: Kit) {
  const z = NOSE - 0.035, y0 = 0.565, y1 = 0.745, D = 0.15, face = z - D;
  kit.both(box(0.08, 0.1, 0.16, 0.01).move(0.315, 0.67, z + 0.03), dark);
  const lamp = (x: number) => circle(0.047, 18, x, 0.665);
  const slot = rect(-0.15, 0.625, 0.15, 0.705, 0.02);
  const face0 = poly([[-0.4, y0, 0.02], [0.4, y0, 0.02], [0.52, y0 + 0.075, 0.03], [0.52, y1, 0.02], [-0.52, y1, 0.02], [-0.52, y0 + 0.075, 0.03]], 3);
  kit.add(onFront(panel(face0, { holes: [lamp(-0.375), lamp(0.375), slot], depth: D, bevel: 0.014, segments: 2, back: true }), z), trim);
  kit.add(box(0.9, 0.12, 0.02, 0.003).move(0, 0.665, face + 0.05), { color: 0x131217 });
  // Stub wings, dropping away outside the face.
  kit.both(onTop(panel(poly([[0.5, z], [0.5, face + 0.012], [0.6, face + 0.055, 0.02], [0.635, z - 0.03, 0.02], [0.635, z]], 2), { depth: 0.075, bevel: 0.012, back: true }), y1 - 0.08), trim);
  for (const s of [-1, 1]) {
    kit.add(onFront(lathe([[0.047, -0.04], [0.044, 0], [0.038, 0.003], [0.036, -0.004]], 20).move(s * 0.375, 0.665, 0), face + 0.008), { color: col.chrome, gloss: 1, crease: 60 });
    kit.add(onFront(lathe([[0.037, -0.006], [0.026, 0.001], [0, 0.004]], 18).move(s * 0.375, 0.665, 0), face + 0.008), { color: col.lens, gloss: 0.5, head: true, crease: 60 });
  }
  for (const x of [-0.26, 0.26]) for (const y of [0.63, 0.7]) kit.add(onFront(lathe([[0.012, 0], [0.012, 0.007], [0, 0.01]], 6).move(x, y, 0), face), { color: col.steel });
  // Winch on the deck.
  const wz = z - 0.075, wy = y1 + 0.052;
  kit.add(box(0.5, 0.014, 0.14, 0.004).move(0, y1 + 0.003, wz), dark);
  kit.both(box(0.075, 0.105, 0.125, 0.018).move(0.185, wy, wz), dark);
  kit.add(onSide(rod(0.045, 0.1, 14, 0.012)).move(0.21, wy, wz), trim);
  kit.add(onSide(rod(0.032, 0.3, 14)).move(-0.15, wy, wz), steel);
  for (let i = 0; i < 9; i++) kit.add(onSide(lathe([[0.034, 0], [0.044, 0.008], [0.044, 0.024], [0.034, 0.032]], 14)).move(-0.146 + i * 0.0325, wy, wz), { color: 0x4f86a8, crease: 65 });
  // Fairlead in the face, hook clipped to it.
  kit.add(onFront(panel(rect(-0.165, 0.612, 0.165, 0.718, 0.022), { holes: [rect(-0.105, 0.643, 0.105, 0.687, 0.02)], depth: 0.02, bevel: 0.006 }), face), { color: 0x8d8993, gloss: 0.5 });
  const f = face - 0.042;
  kit.add(tube(bend(([[0, 0.665, 0], [0, 0.615, 0], [0.028, 0.585, 0], [0.024, 0.545, 0], [-0.012, 0.53, 0], [-0.042, 0.555, 0], [-0.036, 0.58, 0]] as P3[]).map(([x, y]): P3 => [x, y, f]), 0.02, 2), 0.0125, 6, [0, 0, 1]), hookRed);
  kit.add(box(0.042, 0.042, 0.05, 0.01).move(0, 0.665, f + 0.012), hookRed);
  // Tow hooks standing on the top edge.
  for (const x of [-0.41, 0.41]) {
    kit.add(box(0.05, 0.02, 0.1, 0.006).move(x, y1 + 0.006, z - 0.06), hookRed);
    kit.add(tube(bend([[x, y1 + 0.02, z - 0.05], [x, y1 + 0.02, z - 0.165], [x, y1 + 0.078, z - 0.165], [x, y1 + 0.07, z - 0.095]], 0.026, 4), 0.0135, 8, [1, 0, 0]), hookRed);
  }
}

/** Full-width steel channel with a tread on top, a receiver and hooks. */
export function buildBumperRear(kit: Kit) {
  const z = TAIL - 0.005, y0 = 0.555, y1 = 0.685;
  const plan = poly([[-0.8, z - 0.02, 0.01], [0.8, z - 0.02, 0.01], [0.8, z + 0.07, 0.03], [0.66, z + 0.135, 0.05], [-0.66, z + 0.135, 0.05], [-0.8, z + 0.07, 0.03]], 3);
  kit.add(onTop(panel(plan, { depth: y1 - y0, bevel: 0.016, segments: 2, back: true }), y0), trim);
  for (const x of [-0.5, 0.5]) kit.add(onTop(panel(rect(x - 0.19, z + 0.03, x + 0.19, z + 0.11, 0.012, 2), { depth: 0.006, bevel: 0.003 }), y1 - 0.001), steel);
  kit.both(box(0.08, 0.1, 0.14, 0.01).move(0.315, 0.64, z - 0.05), dark);
  kit.both(onRear(panel(rect(0.52, 0.6, 0.62, 0.63, 0.008, 2), { depth: 0.008, bevel: 0.003 }), z + 0.133), { color: col.lamp, gloss: 0.5, tail: true });
  kit.add(onRear(panel(rect(-0.05, 0.565, 0.05, 0.665, 0.012), { holes: [rect(-0.028, 0.587, 0.028, 0.643, 0.004)], depth: 0.05, bevel: 0.006 }), z + 0.13), dark);
  kit.add(box(0.07, 0.07, 0.004, 0.001).move(0, 0.615, z + 0.14), { color: 0x0f0d12 });
  for (const x of [-0.31, 0.31]) kit.add(tube(bend([[x - 0.04, 0.625, z + 0.13], [x - 0.04, 0.6, z + 0.2], [x + 0.04, 0.6, z + 0.2], [x + 0.04, 0.625, z + 0.13]], 0.03, 4), 0.013, 8), hookRed);
}
