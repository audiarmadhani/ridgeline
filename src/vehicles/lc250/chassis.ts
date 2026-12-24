import { buildAxle } from '../../truck/chassis';
import { hex } from '../../look/palette';
import { bend, box, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { AXLE, colors, HALF, NOSE, SILL, TAIL, TRACK } from './dims';

/** The rig always draws leaf packs. They tuck under the frame rails here, behind the coils. */
export const SPRING_X = 0.355, SPRING_Y = 0.68;
const COIL_X = 0.45;

const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel }, strip = { color: colors.strip };
const silver = { color: colors.silver, gloss: 0.5 };

/** Live axle with coil springs that slide up into the towers on the frame. */
export function buildAxles(kit: Kit, front: boolean) {
  buildAxle(kit, front, { track: TRACK, radius: 0.42, springX: COIL_X });
  const turns = 5.5, helix: P3[] = [];
  for (let i = 0; i <= turns * 10; i++) {
    const a = (i / 10) * 2 * Math.PI;
    helix.push([Math.cos(a) * 0.044, 0.07 + (0.42 * i) / (turns * 10), Math.sin(a) * 0.044]);
  }
  kit.both(tube(helix, 0.0105, 5).move(COIL_X, 0, 0), { color: 0x6b6672, crease: 80 });
  const s = front ? 1 : -1;
  kit.both(tube([[0.36, -0.03, -0.09 * s], [0.36, 0.0, 0.1 * s], [0.34, 0.1, 0.72 * s]], [0.022, 0.04]), dark);
  kit.add(tube([[-0.55, 0.06, -0.12 * s], [0.42, 0.13, -0.12 * s]], 0.017, 7), steel);
}

/** Frame, running boards, exhaust, spare: everything bolted on below the body. */
export function buildChassis(kit: Kit) {
  const top: P2[] = [[-2.1, 0.68], [-1.9, 0.7], [-1.74, 0.79], [-1.1, 0.79], [-0.88, 0.64], [0.86, 0.64], [1.08, 0.79], [1.76, 0.79], [1.94, 0.68], [2.3, 0.68]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.33), dark);
  for (const [z, y] of [[-0.8, 0.59], [0.4, 0.59], [2.24, 0.62]]) kit.add(box(0.72, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.86, 0.34, 1.06, 0.02).move(0, 0.93, z), dark); // closes the arches off above the axle
    kit.both(lathe([[0, 0], [0.052, 0], [0.06, 0.01], [0.06, 0.36], [0, 0.36]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.69, z), trim);
  }
  // Engine guard, gearbox, transfer case, tank.
  kit.add(box(0.36, 0.16, 0.7, 0.05).move(0, 0.62, -0.75), steel);
  kit.add(box(0.46, 0.17, 0.34, 0.05).move(0.03, 0.565, -0.05), steel);
  kit.add(box(0.6, 0.2, 0.36, 0.05).move(-0.02, 0.57, 0.66), steel);
  kit.add(box(0.66, 0.02, 0.34, 0.006).rotX(-0.35).move(0, 0.59, -1.99), steel);
  // Spare wheel, slung flat under the tail.
  kit.add(lathe([[0, 0], [0.19, 0], [0.2, 0.03], [0.24, 0.0], [0.29, 0.005], [0.31, 0.035], [0.31, 0.13], [0, 0.13]], 28).rotX(-Math.PI / 2).move(0, 0.535, 1.97), { color: colors.dark, crease: 40 });
  // Exhaust, out under the right rear corner.
  kit.add(rod(0.07, 0.5, 14, 0.02).move(0.27, 0.54, 0.22), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.27, 0.54, 0.7], [0.27, 0.56, 0.95], [0.25, 0.72, 1.4], [0.47, 0.53, 1.94], [0.56, 0.48, 2.05], [0.56, 0.47, 2.36]], 0.15, 3), 0.026, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.034, 0], [0.034, 0.09], [0.027, 0.09], [0.026, 0.02], [0, 0.02]], 12).move(0.56, 0.47, 0), 2.34), { color: colors.chrome, gloss: 1, crease: 60 });

  // Sills, with a slim running board on brackets.
  kit.both(onSide(panel(poly([[-0.88, 0.6], [-0.86, 0.52], [0.86, 0.52], [0.88, 0.6]]), { depth: 0.2, bevel: 0.012, back: true }), HALF - 0.22), trim);
  kit.both(onTop(panel(poly([[0.74, -0.78, 0.01], [0.955, -0.7, 0.04], [0.955, 0.7, 0.04], [0.74, 0.78, 0.01]], 2), { depth: 0.026, bevel: 0.008, back: true }), 0.488), dark);
  for (let i = 0; i < 12; i++) kit.both(box(0.09, 0.006, 0.06, 0.002).move(0.885, 0.515, -0.594 + i * 0.108), strip);
  kit.both(box(0.008, 0.012, 1.34, 0.002).move(0.955, 0.501, 0), silver);
  for (const z of [-0.5, 0, 0.5]) kit.both(box(0.2, 0.03, 0.04, 0.006).move(0.76, 0.5, z), dark);

  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.25, 0.28)).rotX(-0.05).move(TRACK + 0.01, 0.62, 1.985), dark);
  kit.both(onRear(flap(0.24, 0.17)).move(TRACK + 0.01, SILL + 0.01, -0.885), dark);
}

export function frontBumper(kit: Kit) {
  const back = NOSE + 0.165, face = NOSE - 0.15;
  // Black beam with its corners cut off, in plan and from below.
  const plan = (o: number, d = 0): P2[] => poly([
    [-0.955 - o, back], [-0.955 - o, NOSE + 0.03, 0.03], [-0.69 - o * 0.5, face - o + d, 0.04], [0.69 + o * 0.5, face - o + d, 0.04], [0.955 + o, NOSE + 0.03, 0.03], [0.955 + o, back],
  ], 3);
  kit.add(onTop(panel(plan(0), { depth: 0.095, bevel: 0.016, segments: 2, back: true }), 0.598), trim);
  kit.add(onTop(panel(plan(0), { depth: 0.03, bevel: 0.012, segments: 2 })).scale(1, -1, 1).move(0, 0.6, 0), trim);
  kit.add(onTop(panel(plan(0.006), { depth: 0.02, bevel: 0.006, back: true }), 0.6), strip);
  kit.add(onTop(panel(plan(-0.05, 0.05), { depth: 0.11, bevel: 0.02, back: true })).scale(1, -1, 1).move(0, 0.59, 0), dark);
  // Silver skid plate, raked back under the middle, with ribs pressed into it.
  const put = (o: P2[], z: number, depth: number, style: typeof silver | typeof dark, holes?: P2[][]) =>
    kit.add(onFront(panel(o, { holes, depth, bevel: 0.006, segments: 1, back: true }), z).rotX(-0.6).move(0, 0.598, face - 0.004), style);
  put(poly([[-0.44, 0, 0.01], [-0.38, -0.155, 0.02], [0.38, -0.155, 0.02], [0.44, 0, 0.01]], 2), 0, 0.02, silver);
  for (const x of [-0.27, -0.09, 0.09, 0.27]) put(rect(x - 0.05, -0.118, x + 0.05, -0.045, 0.012, 2), -0.018, 0.007, dark);
  // Fairlead let into the beam, with the hook parked on it.
  kit.add(onFront(panel(rect(-0.135, 0.612, 0.135, 0.682, 0.018), { holes: [rect(-0.09, 0.632, 0.09, 0.662, 0.014)], depth: 0.02, bevel: 0.006 }), face), { color: colors.strip, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.1, 0.625, 0.1, 0.669), { depth: 0.002 }), face - 0.005), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.645, 0], [0, 0.598, 0], [0.028, 0.568, 0], [0.024, 0.528, 0], [-0.012, 0.513, 0], [-0.042, 0.538, 0], [-0.036, 0.563, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, face - 0.045]), 0.02, 2), 0.012, 6, [0, 0, 1]), { color: hex.paintRed, crease: 65 });
  kit.add(box(0.045, 0.04, 0.05, 0.01).move(0, 0.647, face - 0.035), { color: hex.paintRed });
  // Recovery eyes either side of the plate.
  for (const x of [-0.55, 0.55]) kit.add(tube(bend([[x - 0.035, 0.585, face + 0.04], [x - 0.035, 0.56, face - 0.035], [x + 0.035, 0.56, face - 0.035], [x + 0.035, 0.585, face + 0.04]], 0.03, 3), 0.013, 7), { color: hex.paintRed, crease: 65 });
}

export function rearBumper(kit: Kit) {
  const z = TAIL + 0.11;
  const plan = (d: number): P2[] => poly([[-0.955 + d, 2.045], [0.955 - d, 2.045], [0.955 - d, z - 0.14, 0.04], [0.77 - d, z - d, 0.04], [-0.77 + d, z - d, 0.04], [-0.955 + d, z - 0.14, 0.04]], 3);
  kit.add(onTop(panel(plan(0), { depth: 0.115, bevel: 0.016, segments: 2, back: true }), 0.6), trim);
  kit.add(onTop(panel(plan(0), { depth: 0.03, bevel: 0.012, segments: 2 })).scale(1, -1, 1).move(0, 0.602, 0), trim);
  kit.add(onTop(panel(plan(0.045), { depth: 0.075, bevel: 0.02, back: true })).scale(1, -1, 1).move(0, 0.59, 0), dark);
  // Ribbed step along the top.
  for (let i = 0; i < 4; i++) kit.add(box(1.24, 0.006, 0.01, 0.002).move(0, 0.716, TAIL + 0.03 + i * 0.018), strip);
  kit.both(onRear(panel(rect(0.6, 0.645, 0.735, 0.675, 0.006, 2), { depth: 0.008, bevel: 0.003 }), z - 0.002), { color: colors.red, gloss: 0.5 });
  // Silver plate below, raked forward, with a tow eye.
  kit.add(onRear(panel(poly([[-0.44, 0, 0.01], [-0.38, -0.11, 0.02], [0.38, -0.11, 0.02], [0.44, 0, 0.01]], 2), { depth: 0.02, bevel: 0.006, back: true })).rotX(0.5).move(0, 0.612, z + 0.002), silver);
  kit.add(tube(bend([[-0.035, 0.585, z - 0.04], [-0.035, 0.56, z + 0.04], [0.035, 0.56, z + 0.04], [0.035, 0.585, z - 0.04]], 0.03, 3), 0.013, 7), { color: hex.paintRed, crease: 65 });
}
