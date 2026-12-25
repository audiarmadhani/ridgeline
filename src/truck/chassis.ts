import { hex } from '../look/palette';
import { AXLE, colors, HALF, NOSE, TAIL, TRACK } from './dims';
import {
  bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3,
} from './geo';

/** Frame, bumpers, sliders, exhaust: everything below the body that is bolted to it. */
export function buildChassis(kit: Kit) {
  const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel };

  // Frame rails, kicked up over both axles and drawn in beside the front wheels to give them room on full lock.
  const rail = (x: number, top: P2[]) => kit.both(onSide(panel([...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])], { depth: 0.07, bevel: 0.01, back: true }), x), dark);
  rail(0.4, [[-2.0, 0.68], [-1.84, 0.696]]);
  rail(0.3, [[-1.86, 0.694], [-1.8, 0.7], [-1.65, 0.78], [-1.1, 0.78], [-0.88, 0.657]]);
  rail(0.4, [[-0.9, 0.668], [-0.85, 0.64], [0.8, 0.64], [1.05, 0.8], [1.7, 0.8], [1.9, 0.68], [2.25, 0.68]]);
  for (const [z, y] of [[-1.87, 0.644], [-0.87, 0.605]]) kit.both(box(0.16, 0.09, 0.05, 0.008).move(0.385, y, z), dark);
  for (const [z, y] of [[-0.75, 0.6], [0.35, 0.6], [1.95, 0.63]]) kit.add(box(0.84, 0.07, 0.09, 0.012).move(0, y, z), dark);
  // Engine, gearbox and transfer case.
  kit.add(box(0.46, 0.3, 0.8, 0.05).move(0, 0.92, -1.35), dark);
  kit.add(box(0.36, 0.16, 0.62, 0.05).move(0, 0.6, -0.55), steel);
  kit.add(box(0.44, 0.17, 0.3, 0.05).move(0.03, 0.56, -0.08), steel);
  // Inner wings: close the arches off above the axle travel.
  for (const [z, w] of [[-AXLE, 0.78], [AXLE, 1.0]]) kit.add(box(w, 0.3, 1.0, 0.02).move(0, 0.915, z), dark);
  // Fuel tank and skid plate.
  kit.add(box(0.62, 0.2, 0.5, 0.05).move(0.0, 0.57, 2.0), steel);
  kit.add(box(0.7, 0.02, 0.36, 0.006).rotX(-0.3).move(0, 0.56, -1.84), dark);
  kit.both(box(0.13, 0.05, 0.05, 0.008).move(0.37, 0.592, -1.8), dark);
  // Exhaust: silencer, then out past the right rear wheel.
  kit.add(rod(0.075, 0.5, 14, 0.02).move(0.27, 0.53, 0.2), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.27, 0.53, 0.68], [0.27, 0.56, 0.95], [0.3, 0.72, 1.35], [0.52, 0.55, 1.98], [0.6, 0.5, 2.1], [0.6, 0.49, 2.4]], 0.15, 3), 0.026, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.034, 0], [0.034, 0.1], [0.026, 0.1], [0.025, 0.02], [0, 0.02]], 12).move(0.6, 0.49, 0), 2.34), { color: colors.chrome, gloss: 1, crease: 60 });

  // Rock sliders.
  const slider = bend([[0.8, 0.52, -0.74], [0.9, 0.505, -0.68], [0.9, 0.505, 0.68], [0.8, 0.52, 0.74]], 0.05, 3) as P3[];
  kit.both(tube(slider, 0.034, 10), { ...trim, crease: 60 });
  kit.both(box(0.09, 0.012, 1.1, 0.004).move(0.852, 0.528, 0), trim);
  for (const z of [-0.45, 0, 0.45]) kit.both(tube([[0.45, 0.58, z], [0.88, 0.51, z]], 0.022, 6), dark);

  // Mud flaps behind all four wheels.
  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.25, 0.3)).rotX(-0.06).move(TRACK, 0.6, 1.965), dark);
  kit.both(onRear(flap(0.22, 0.2)).move(TRACK, 0.56, -0.835), dark);
}

export function buildFrontBumper(kit: Kit) {
  const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel };
  const z = NOSE - 0.02;
  // Main beam in plan: swept back at the ends.
  const beam = poly([[-0.9, z + 0.1, 0.02], [-0.9, z - 0.02, 0.03], [-0.62, z - 0.2, 0.04], [0.62, z - 0.2, 0.04], [0.9, z - 0.02, 0.03], [0.9, z + 0.1, 0.02]], 2);
  kit.add(onTop(panel(beam, { depth: 0.05, bevel: 0.014, segments: 2 }), 0.655), trim);
  kit.add(onTop(panel(beam, { depth: 0.13, bevel: 0.014, segments: 2 })).scale(1, -1, 1).move(0, 0.655, 0), trim);
  // Lower valance between beam and body.
  kit.add(box(1.5, 0.1, 0.12, 0.012).move(0, 0.66, NOSE + 0.08), dark);

  // Winch, sitting on the beam.
  const wz = z - 0.09, wy = 0.765;
  kit.both(box(0.09, 0.13, 0.15, 0.02).move(0.215, wy, wz), dark);
  kit.add(onSide(lathe([[0.03, 0], [0.062, 0], [0.066, 0.012], [0.066, 0.016], [0.045, 0.02], [0.045, 0.34], [0.066, 0.344], [0.066, 0.35], [0.03, 0.36]], 16)).move(-0.18, wy, wz), steel);
  for (let i = 0; i < 9; i++) kit.add(onSide(lathe([[0.046, 0], [0.056, 0.008], [0.056, 0.024], [0.046, 0.033]], 14)).move(-0.15 + i * 0.0335, wy, wz), { color: 0xd9a441, crease: 65 });
  kit.add(onSide(rod(0.05, 0.12, 14, 0.012)).move(0.26, wy, wz), steel);
  // Fairlead with the hook parked on it.
  const fz = z - 0.2;
  kit.add(onFront(panel(rect(-0.15, 0.548, 0.15, 0.682, 0.02), { holes: [rect(-0.1, 0.59, 0.1, 0.64, 0.02)], depth: 0.02, bevel: 0.006 }), fz), { color: colors.chrome, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.11, 0.58, 0.11, 0.65), { depth: 0.002 }), fz - 0.001), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.615, 0], [0, 0.565, 0], [0.028, 0.535, 0], [0.024, 0.495, 0], [-0.012, 0.48, 0], [-0.042, 0.505, 0], [-0.036, 0.53, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, fz - 0.045]), 0.02, 2), 0.0125, 6, [0, 0, 1]), { color: hex.paintRed, crease: 65 });
  kit.add(box(0.045, 0.045, 0.05, 0.01).move(0, 0.615, fz - 0.035), { color: hex.paintRed });

  // Hoop with two driving lamps.
  const hz = z - 0.13;
  const hoop = bend([[-0.33, 0.7, hz], [-0.3, 0.9, hz + 0.02], [0.3, 0.9, hz + 0.02], [0.33, 0.7, hz]], 0.08, 5);
  kit.add(tube(hoop, 0.024, 10), { ...trim, crease: 60 });
  for (const x of [-0.47, 0.47]) {
    kit.add(onFront(lathe([[0, -0.06], [0.05, -0.055], [0.086, -0.01], [0.09, 0.02], [0.082, 0.03]], 20).move(x, 0.79, 0), hz + 0.01), { ...dark, crease: 60 });
    kit.add(onFront(lathe([[0.083, 0.024], [0.07, 0.038], [0.035, 0.046], [0, 0.048]], 20).move(x, 0.79, 0), hz + 0.01), { color: hex.leafYellow, gloss: 0.5, crease: 60 });
    kit.add(box(0.03, 0.06, 0.03, 0.005).move(x, 0.705, hz + 0.02), dark);
  }
  // Tow eyes.
  for (const x of [-0.5, 0.5]) kit.add(onSide(panel(circle(0.045, 14, fz - 0.03, 0.6), { holes: [circle(0.024, 10, fz - 0.03, 0.6)], depth: 0.024, bevel: 0.005, back: true }), x - 0.012), { color: hex.paintRed });
}

export function buildRearBumper(kit: Kit) {
  const trim = { color: colors.trim }, dark = { color: colors.dark }, steel = { color: colors.steel };
  const z = TAIL + 0.02;
  const plan = (x0: number, x1: number, d: number) => rect(x0, z - 0.06, x1, z + d, 0.02, 2);
  // Two box corners and a dropped centre step.
  kit.both(onTop(panel(plan(0.42, HALF + 0.035, 0.14), { depth: 0.15, bevel: 0.016, segments: 2, back: true }), 0.545), trim);
  kit.add(onTop(panel(plan(-0.43, 0.43, 0.115), { depth: 0.11, bevel: 0.014, back: true }), 0.545), dark);
  kit.both(onTop(panel(rect(0.47, z + 0.0, HALF, z + 0.115, 0.01), { depth: 0.006, bevel: 0.003 }), 0.694), steel);
  // Red reflectors.
  kit.both(onRear(panel(rect(0.68, 0.6, 0.83, 0.64, 0.006, 2), { depth: 0.008, bevel: 0.003 }), z + 0.138), { color: colors.red });
  // Hitch and ball.
  kit.add(box(0.075, 0.075, 0.22, 0.01).move(0, 0.52, z + 0.08), dark);
  kit.add(box(0.09, 0.022, 0.13, 0.006).move(0, 0.505, z + 0.21), steel);
  kit.add(lathe([[0.012, 0], [0.012, 0.03], [0.026, 0.042], [0.03, 0.058], [0.026, 0.075], [0.014, 0.086], [0, 0.088]], 14).rotX(-Math.PI / 2).move(0, 0.515, z + 0.235), { color: colors.chrome, gloss: 1, crease: 60 });
  for (const x of [-0.5, 0.5]) {
    const loop = tube(bend([[x - 0.035, 0.6, z + 0.14], [x - 0.035, 0.535, z + 0.185], [x + 0.035, 0.535, z + 0.185], [x + 0.035, 0.6, z + 0.14]], 0.03, 3), 0.011, 6);
    kit.add(loop, { color: hex.paintRed, crease: 65 });
  }
}

/** Live axle centred on its own origin, along X. `front` puts the diff on the other side and adds steering. */
export function buildAxle(kit: Kit, front: boolean, { track = TRACK, radius = 0.4, springX = 0.55 } = {}) {
  const steel = { color: colors.steel, crease: 60 }, dark = { color: colors.dark, crease: 60 };
  const half = track - 0.1, g = radius / 0.4; // bigger tyres carry a bigger diff
  const dx = front ? 0.2 : -0.06;
  kit.add(onSide(rod(0.042, half * 2, 12, 0.006)).move(-half, 0, 0), dark);
  // Diff pumpkin: ball housing with a ribbed cover, nose towards the gearbox.
  const dir = front ? 1 : -1;
  kit.add(lathe([[0, -0.115], [0.07, -0.1], [0.125, -0.05], [0.142, 0], [0.13, 0.05], [0.075, 0.12], [0.055, 0.2], [0.05, 0.23], [0, 0.23]], 16).scale(g, g, dir * g).move(dx, 0, 0), steel);
  kit.add(lathe([[0.1, -0.06], [0.144, -0.054], [0.144, -0.03], [0.1, -0.02]], 16).scale(g, g, dir * g).move(dx, 0, 0), dark);
  for (const s of [-1, 1]) {
    kit.add(onSide(lathe([[0.042, -0.14], [0.085, -0.03], [0.085, 0.0], [0.042, 0.02]], 12)).scale(s, 1, 1).move(dx + s * 0.16, 0, 0), dark);
    kit.add(onSide(lathe([[0.05, 0], [0.075, 0.02], [0.075, 0.06], [0.05, 0.08]], 12)).move(s * (half - 0.03) - 0.04, 0, 0), steel);
    kit.add(box(0.1, 0.035, 0.13, 0.008).move(s * springX, 0.055, 0), dark);
    for (const z of [-0.045, 0.045]) kit.add(box(0.09, 0.09, 0.014, 0.003).move(s * springX, 0.02, z), steel);
  }
  if (front) kit.add(onSide(rod(0.016, half * 2, 8)).move(-half, -0.02, 0.15), steel);
}

/** Unit leaf pack: eyes at y = 0, centre at y = -1, so one Y scale fits it to the axle. */
export function buildSpring(kit: Kit) {
  const steel = { color: colors.steel };
  for (let k = 0; k < 4; k++) {
    const L = 0.5 * (1 - k * 0.2), pts: P3[] = [];
    for (let i = 0; i <= 8; i++) {
      const z = (i / 4 - 1) * L;
      pts.push([0, -(1 - (z / 0.5) ** 2) - k * 0.06, z]);
    }
    kit.add(tube(pts, [0.03, 0.0085]), k % 2 ? { color: colors.dark } : steel);
  }
}
/** Unit rod along +Z, stretched between two points for dampers and prop shafts. */
export const buildLink = (kit: Kit) =>
  kit.add(lathe([[0, 0], [1, 0], [1, 0.5], [0.62, 0.5], [0.62, 1], [0, 1]], 10), { color: colors.steel });

