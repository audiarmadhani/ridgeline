import { hex } from '../../look/palette';
import {
  bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3,
} from '../../truck/geo';
import type { Paint } from '../types';
import { AXLE, black, colors, HALF, NOSE, SILL, TAIL, TRACK } from './dims';

/** The rig always draws leaf packs. They tuck under the frame rails here, behind the coils. */
export const SPRING_X = 0.355, SPRING_Y = 0.81;
const COIL_X = 0.465;
/** Portal gears carry the axle this far above the wheel centres. */
const RISE = 0.075;

const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel }, silver = { color: colors.silver, gloss: 0.5 };
const chrome = { color: colors.chrome, gloss: 1 }, red = { color: hex.paintRed };

/** Portal axle: the tube runs high and gear cases at both ends step down to the hubs. */
export function buildAxles(kit: Kit, front: boolean) {
  const s = front ? 1 : -1, dx = front ? 0.2 : -0.06, end = TRACK - 0.18;
  kit.add(onSide(rod(0.045, end * 2, 14, 0.006)).move(-end, RISE, 0), { ...dark, crease: 60 });
  const lay = (p: Soup) => p.scale(1.02, 1.02, s * 1.02).move(dx, RISE, 0);
  kit.add(lay(lathe([[0, -0.115], [0.07, -0.1], [0.125, -0.05], [0.142, 0], [0.13, 0.05], [0.075, 0.12], [0.055, 0.2], [0.05, 0.23], [0, 0.23]], 14)), { ...steel, crease: 60 });
  kit.add(lay(lathe([[0.1, -0.06], [0.147, -0.054], [0.147, -0.03], [0.1, -0.02]], 14)), { ...dark, crease: 60 });
  for (const e of [-1, 1]) kit.add(onSide(lathe([[0.045, -0.14], [0.085, -0.03], [0.085, 0], [0.045, 0.02]], 12)).scale(e, 1, 1).move(dx + e * 0.16, RISE, 0), { ...dark, crease: 60 });
  // Gear case, drawn from the side: small wheel above, big one below.
  const shell: P2[] = poly([[-0.062, 0.16, 0.055], [0.062, 0.16, 0.055], [0.098, -0.095, 0.07], [-0.098, -0.095, 0.07]], 4);
  kit.both(onSide(panel(shell, { depth: 0.108, bevel: 0.014, segments: 2, back: true }), end - 0.045), { color: 0x8d8a94, gloss: 0.5 });
  kit.both(onSide(panel(shell.map(([a, b]): P2 => [a * 1.12, (b - 0.03) * 1.1 + 0.03]), { depth: 0.022, bevel: 0.005, back: true }), end - 0.005), dark);
  kit.both(box(0.12, 0.035, 0.14, 0.008).move(COIL_X, RISE + 0.05, 0), dark);
  const turns = 5.5, helix: P3[] = [];
  for (let i = 0; i <= turns * 8; i++) {
    const a = (i / 8) * 2 * Math.PI;
    helix.push([Math.cos(a) * 0.05, RISE + 0.07 + (0.47 * i) / (turns * 8), Math.sin(a) * 0.05]);
  }
  kit.both(tube(helix, 0.0125, 4).move(COIL_X, 0, 0), { color: 0xc99a3c, crease: 80 });
  // Arms that hold the axle fore and aft, and the bar that holds it sideways.
  kit.both(tube([[0.37, RISE - 0.03, -0.09 * s], [0.37, RISE, 0.1 * s], [0.35, 0.18, 0.74 * s]], [0.024, 0.042]), dark);
  kit.add(tube([[-0.52, RISE + 0.06, -0.12 * s], [0.42, RISE + 0.13, -0.12 * s]], 0.018, 7), steel);
  if (front) kit.add(onSide(rod(0.017, end * 2, 8)).move(-end, 0.02, 0.13), steel);
}

/** Frame, side steps, exhaust: everything bolted on below the body. */
export function buildChassis(kit: Kit) {
  const top: P2[] = [[-2.12, 0.83], [-2.0, 0.85], [-1.84, 0.91], [-1.1, 0.91], [-0.86, 0.79], [0.84, 0.79], [1.1, 0.91], [1.82, 0.91], [2.0, 0.83], [2.16, 0.83]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.32), dark);
  for (const [z, y] of [[-0.78, 0.73], [0.42, 0.73], [2.0, 0.76]]) kit.add(box(0.7, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.82, 0.37, 1.1, 0.02).move(0, 1.075, z), dark); // closes the arches off above the axle
    kit.both(lathe([[0, 0], [0.058, 0], [0.066, 0.01], [0.066, 0.4], [0, 0.4]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.83, z), trim);
    kit.both(box(0.12, 0.09, 0.12, 0.01).move(0.4, 0.88, z), dark);
  }
  // Engine sump, gearbox, transfer case under a plate, tank.
  kit.add(box(0.38, 0.16, 0.6, 0.05).move(0, 0.75, -0.74), steel);
  kit.add(box(0.46, 0.17, 0.4, 0.05).move(0.03, 0.7, -0.1), steel);
  kit.add(box(0.6, 0.2, 0.36, 0.05).move(-0.02, 0.71, 0.68), steel);
  kit.add(box(0.62, 0.014, 0.62, 0.005).move(0, 0.607, -0.12), silver);
  for (const x of [-0.18, 0, 0.18]) kit.add(box(0.03, 0.012, 0.56, 0.004).move(x, 0.598, -0.12), silver);
  kit.add(box(1.6, 0.1, 0.07, 0.01).move(0, 0.75, NOSE + 0.09), dark); // closes the nose below the panel
  kit.add(box(1.5, 0.08, 0.06, 0.01).move(0, 0.75, TAIL - 0.09), dark);

  // Silencer across the frame, twin pipes out of each side ahead of the rear wheels.
  kit.add(onSide(rod(0.088, 0.62, 16, 0.02)).move(-0.31, 0.668, 0.52), { ...steel, crease: 60 });
  for (const z of [0.465, 0.575]) {
    kit.both(tube(bend([[0.28, 0.655, z], [0.55, 0.65, z], [0.7, 0.575, z], [0.9, 0.572, z]], 0.08, 2), 0.03, 7), { ...steel, crease: 60 });
    kit.both(onSide(lathe([[0.03, 0], [0.041, 0.012], [0.041, 0.125], [0.037, 0.13], [0.032, 0.125], [0.03, 0.03]], 12).move(z, 0.572, 0)).move(0.86, 0, 0), { ...chrome, crease: 60 });
    kit.both(onSide(lathe([[0.034, 0.09], [0, 0.09]], 12).move(z, 0.572, 0)).move(0.86, 0, 0), dark);
  }

  // Sills, with a tread plate held on brackets; it stops short of the pipes.
  kit.both(onSide(panel(poly([[-0.86, 0.75], [-0.82, 0.625], [0.82, 0.625], [0.86, 0.75]]), { depth: 0.2, bevel: 0.012, back: true }), HALF - 0.215), trim);
  kit.both(onTop(panel(poly([[0.72, -0.76, 0.01], [0.965, -0.76, 0.03], [0.965, 0.37, 0.05], [0.72, 0.4, 0.01]], 3), { depth: 0.034, bevel: 0.009, segments: 2, back: true }), 0.584), black);
  kit.both(onTop(panel(poly([[0.83, -0.72, 0.01], [0.945, -0.72, 0.015], [0.945, 0.34, 0.03], [0.83, 0.34, 0.01]], 2), { depth: 0.004, bevel: 0.002 }), 0.617), silver);
  for (let i = 0; i < 9; i++) kit.both(onTop(panel(rect(0.845, -0.68 + i * 0.112, 0.932, -0.645 + i * 0.112), { depth: 0.006, bevel: 0.002 }), 0.62), { color: colors.trim });
  for (const z of [-0.55, -0.1, 0.33]) kit.both(box(0.2, 0.03, 0.04, 0.006).move(0.7, 0.612, z), dark);

  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.3, 0.24)).rotX(-0.05).move(TRACK + 0.005, 0.74, 2.045), dark);
  kit.both(onRear(flap(0.28, 0.17)).move(TRACK + 0.005, SILL, -0.845), dark);
}

/** A plan outline as a solid from y0 to y1, softened above and below. */
const slab = (plan: P2[], y0: number, y1: number, bevel: number) => {
  const m = (y0 + y1) / 2, half = (h: number) => onTop(panel(plan, { depth: h, bevel, segments: bevel > 0.01 ? 2 : 1 }));
  return half(y1 - m).move(0, m, 0).add(half(m - y0).scale(1, -1, 1).move(0, m, 0));
};
/** A shackle eye with a red D-ring. `dir` is -1 at the front. */
function shackle(kit: Kit, x: number, y: number, z: number, dir: 1 | -1) {
  kit.add(onSide(panel(circle(0.042, 14, z, y), { holes: [circle(0.02, 10, z, y)], depth: 0.026, bevel: 0.005, back: true }), x - 0.013), trim);
  const loop: P3[] = [[x - 0.034, y, z + dir * 0.012], [x - 0.038, y - 0.045, z + dir * 0.045], [x, y - 0.09, z + dir * 0.058], [x + 0.038, y - 0.045, z + dir * 0.045], [x + 0.034, y, z + dir * 0.012]];
  kit.add(tube(bend(loop, 0.03, 2), 0.0115, 6), { ...red, crease: 65 });
  kit.add(onSide(rod(0.013, 0.094, 8)).move(x - 0.047, y, z + dir * 0.012), steel);
}

/** Deep painted bumper that wraps round to the flares: three intakes, a silver skid plate and a hidden winch. */
export function frontBumper(kit: Kit, paint: Paint) {
  const skin = { color: paint.main, gloss: 0.5 }, face = NOSE - 0.15, back = -2.05, W = 0.985;
  const plan = (o: number, end = back): P2[] => poly([[-W - o, end, 0.01], [-W - o, NOSE + 0.02 - o, 0.08], [-0.76, face - o, 0.12], [0.76, face - o, 0.12], [W + o, NOSE + 0.02 - o, 0.08], [W + o, end, 0.01]], 3);
  kit.add(slab(plan(0, -2.0), 0.885, 1.025, 0.022), skin);
  kit.add(slab(plan(-0.05), 0.66, 0.9, 0), { color: 0x141218 });
  // The lower lip stops either side of the skid plate, which slopes back through its place.
  kit.both(slab(poly([[0.41, back], [0.41, face - 0.004, 0.015], [0.76, face - 0.004, 0.12], [W + 0.004, NOSE + 0.016, 0.08], [W + 0.004, back, 0.01]], 4), 0.63, 0.7, 0.018), black);
  // Painted posts part the intakes, painted corners close them off.
  kit.both(onFront(panel(poly([[0.435, 0.685], [0.51, 0.685], [0.545, 0.9], [0.435, 0.9]]), { depth: 0.07, bevel: 0.014, segments: 2 }), face + 0.062), skin);
  kit.both(slab(poly([[0.84, back], [W - 0.002, back, 0.01], [W - 0.002, NOSE + 0.022, 0.08], [0.875, NOSE - 0.055, 0.02], [0.84, NOSE + 0.02]], 4), 0.69, 0.895, 0), skin);
  // Blades across the side intakes, a grid in the middle one.
  for (const y of [0.755, 0.822]) kit.add(slab(plan(-0.022), y - 0.009, y + 0.009, 0.004), black);
  for (let i = 0; i < 9; i++) { const x = -0.36 + i * 0.09; if (Math.abs(x) > 0.15) kit.add(box(0.012, 0.17, 0.02, 0.004).move(x, 0.79, face + 0.036), trim); }
  // A dark pinstripe under the top edge gives the big painted face a second line.
  kit.add(slab(plan(0.0015, -2.0), 0.903, 0.911, 0), dark);

  // Skid plate: folds under the lip and runs back to the frame.
  const fold: P2[] = [[face - 0.022, 0.742], [face - 0.034, 0.725], [face + 0.075, 0.592], [-1.94, 0.6], [-1.94, 0.615], [face + 0.085, 0.612], [face + 0.0, 0.725], [face + 0.0, 0.742]];
  kit.add(onSide(panel(fold, { depth: 0.39, bevel: 0.006 }), 0).add(onSide(panel(fold, { depth: 0.39, bevel: 0.006 }), 0).mirrored()), silver);
  const lean = Math.atan2(0.109, 0.133);
  for (const x of [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]) kit.add(box(0.045, 0.1, 0.006, 0.0025).rotX(-lean).move(x, 0.658, face + 0.019), { color: 0x2a2830 });
  // Fairlead with the hook parked on it.
  kit.add(onFront(panel(rect(-0.145, 0.752, 0.145, 0.868, 0.02), { holes: [rect(-0.1, 0.787, 0.1, 0.835, 0.02)], depth: 0.024, bevel: 0.007, back: true }), face + 0.02), silver);
  kit.add(onFront(panel(rect(-0.11, 0.775, 0.11, 0.845), { depth: 0.002 }), face + 0.015), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.81, 0], [0, 0.76, 0], [0.028, 0.73, 0], [0.024, 0.69, 0], [-0.012, 0.675, 0], [-0.042, 0.7, 0], [-0.036, 0.725, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, face - 0.05]), 0.02, 2), 0.012, 6, [0, 0, 1]), { ...red, crease: 65 });
  kit.add(box(0.045, 0.045, 0.06, 0.01).move(0, 0.81, face - 0.03), red);
  for (const x of [-0.475, 0.475]) shackle(kit, x, 0.68, face - 0.022, -1);
}

/** Painted wrap-round bumper with a black tread on top and a silver plate between two tow eyes. */
export function rearBumper(kit: Kit, paint: Paint) {
  const skin = { color: paint.main, gloss: 0.5 }, z = TAIL + 0.16, W = 0.985, back = 2.05;
  const plan = (o: number): P2[] => poly([[-W - o, back, 0.01], [W + o, back, 0.01], [W + o, z - 0.08 + o, 0.07], [0.78, z + o, 0.12], [-0.78, z + o, 0.12], [-W - o, z - 0.08 + o, 0.07]], 4);
  kit.add(slab(plan(0), 0.69, 0.805, 0.02), skin);
  kit.both(slab(poly([[0.38, back], [0.38, z - 0.018, 0.015], [0.775, z - 0.018, 0.12], [W - 0.018, z - 0.098, 0.07], [W - 0.018, back, 0.01]], 4), 0.61, 0.7, 0.014), black);
  kit.add(box(0.8, 0.09, 0.05, 0.004).move(0, 0.66, z - 0.1), dark);
  kit.add(onTop(panel(poly([[-0.8, TAIL + 0.012, 0.01], [0.8, TAIL + 0.012, 0.01], [0.76, z - 0.03, 0.03], [-0.76, z - 0.03, 0.03]], 3), { depth: 0.008, bevel: 0.003 }), 0.803), trim);
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) kit.add(onTop(panel(rect(-0.025, -0.007, 0.025, 0.007), { depth: 0.005, bevel: 0.002 })).rotY(i % 2 ? 0.7 : -0.7).move(e * (0.4 + i * 0.055), 0.811, TAIL + 0.075), { color: 0x4a4652 });
  kit.both(onRear(panel(rect(0.55, 0.725, 0.73, 0.755, 0.006, 2), { depth: 0.008, bevel: 0.003 }), z - 0.004), { color: colors.red, gloss: 0.5 });
  // Skid plate with slots.
  const fold: P2[] = [[z + 0.004, 0.7], [z + 0.012, 0.685], [z - 0.05, 0.592], [2.06, 0.6], [2.06, 0.615], [z - 0.06, 0.612], [z - 0.02, 0.685], [z - 0.02, 0.7]];
  const half = onSide(panel(fold, { depth: 0.36, bevel: 0.006 }), 0);
  kit.add(half.clone().add(half.mirrored()), silver);
  for (const x of [-0.27, -0.17, 0.17, 0.27]) kit.add(box(0.045, 0.07, 0.006, 0.0025).rotX(0.58).move(x, 0.64, z - 0.017), { color: 0x2a2830 });
  // Receiver hitch.
  kit.add(box(0.09, 0.09, 0.14, 0.012).move(0, 0.652, z - 0.02), trim);
  kit.add(onRear(panel(rect(-0.029, 0.623, 0.029, 0.681), { depth: 0.002 }), z + 0.0495), { color: 0x0f0d12 });
  for (const x of [-0.48, 0.48]) shackle(kit, x, 0.665, z + 0.01, 1);
}
