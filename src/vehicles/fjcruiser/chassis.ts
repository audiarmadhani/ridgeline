import { hex } from '../../look/palette';
import { buildAxle } from '../../truck/chassis';
import { bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type P2, type P3 } from '../../truck/geo';
import { AXLE, bar, col, NOSE, TAIL } from './shape';
import spec from './spec';

/** The rig always draws leaf packs. They tuck under the frame rails here, behind the coils. */
export const SPRING_X = 0.355, SPRING_Y = 0.66;
const COIL_X = 0.445;
const trim = { color: col.trim }, dark = { color: col.dark }, steel = { color: col.steel }, silver = { color: col.silver, gloss: 0.5 };

/** Live axle on coils that slide up into towers on the frame. */
export function buildAxles(kit: Kit, front: boolean) {
  buildAxle(kit, front, { track: spec.track, radius: spec.radius, springX: COIL_X });
  const turns = 5.5, helix: P3[] = [];
  for (let i = 0; i <= turns * 8; i++) { const a = (i / 8) * 2 * Math.PI; helix.push([Math.cos(a) * 0.044, 0.07 + (0.42 * i) / (turns * 8), Math.sin(a) * 0.044]); }
  kit.both(tube(helix, 0.0105, 4).move(COIL_X, 0, 0), { color: 0xa84a34, crease: 80 });
  const s = front ? 1 : -1;
  kit.both(tube([[0.36, -0.03, -0.09 * s], [0.36, 0, 0.1 * s], [0.34, 0.1, 0.72 * s]], [0.022, 0.04]), dark);
  kit.add(tube([[-0.5, 0.06, -0.12 * s], [0.4, 0.13, -0.12 * s]], 0.017, 7), steel);
}

/** Frame, rock rails, exhaust: everything bolted on below the body. */
export function buildChassis(kit: Kit) {
  const top: P2[] = [[-1.94, 0.68], [-1.8, 0.7], [-1.65, 0.77], [-1.04, 0.77], [-0.82, 0.64], [0.8, 0.64], [1.02, 0.77], [1.67, 0.77], [1.82, 0.68], [1.96, 0.68]];
  const rail = [...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.1])];
  kit.both(onSide(panel(rail, { depth: 0.07, bevel: 0.01, back: true }), 0.32), dark);
  for (const [z, y] of [[-0.75, 0.59], [0.4, 0.59], [1.85, 0.62]]) kit.add(box(0.7, 0.07, 0.09, 0.012).move(0, y, z), dark);
  for (const z of [-AXLE, AXLE]) {
    kit.add(box(0.84, 0.2, 1.0, 0.02).move(0, 0.94, z), dark);
    kit.both(lathe([[0, 0], [0.052, 0], [0.06, 0.01], [0.06, 0.38], [0, 0.38]], 14).rotX(-Math.PI / 2).move(COIL_X, 0.632, z), trim);
  }
  kit.add(box(0.36, 0.16, 0.7, 0.05).move(0, 0.62, -0.7), steel);
  kit.add(box(0.46, 0.17, 0.34, 0.05).move(0.03, 0.565, -0.02), steel);
  kit.add(box(0.6, 0.18, 0.36, 0.05).move(-0.02, 0.57, 0.64), steel);
  kit.add(box(1.3, 0.09, 0.08, 0.01).move(0, 0.605, NOSE + 0.1), dark);
  kit.add(box(1.3, 0.09, 0.08, 0.01).move(0, 0.605, TAIL - 0.1), dark);
  // Exhaust, out under the right rear corner.
  kit.add(rod(0.07, 0.46, 14, 0.02).move(0.27, 0.55, 0.2), { ...steel, crease: 60 });
  kit.add(tube(bend([[0.27, 0.55, 0.64], [0.27, 0.57, 0.9], [0.25, 0.7, 1.32], [0.46, 0.53, 1.84], [0.52, 0.48, 1.95], [0.52, 0.47, 2.08]], 0.15, 3), 0.026, 8), { ...steel, crease: 60 });
  kit.add(onRear(lathe([[0.034, 0], [0.034, 0.09], [0.026, 0.09], [0.025, 0.02], [0, 0.02]], 12).move(0.52, 0.47, 0), 2.03), { color: col.chrome, gloss: 1, crease: 60 });
  // Tubular side steps with tread pads.
  kit.both(tube(bend([[0.7, 0.55, -0.7], [0.9, 0.5, -0.62], [0.9, 0.5, 0.62], [0.7, 0.55, 0.7]], 0.09, 4), 0.037, 8), { ...trim, crease: 60 });
  for (const z of [-0.2, 0.42]) {
    kit.both(onTop(panel(rect(0.868, z - 0.2, 0.932, z + 0.2, 0.02, 3), { depth: 0.012, bevel: 0.004 }), 0.531), { color: col.grain });
    for (let i = 0; i < 5; i++) kit.both(bar(0.045, 0.005, 0.014).move(0.9, 0.545, z - 0.14 + i * 0.07), dark);
  }
  for (const z of [-0.48, 0, 0.48]) kit.both(tube([[0.36, 0.57, z], [0.88, 0.505, z]], 0.022, 6), dark);
  // Mud flaps.
  const flap = (w: number, h: number) => panel(rect(-w / 2, -h, w / 2, 0, 0.015, 2), { depth: 0.014, bevel: 0.004, back: true });
  kit.both(onRear(flap(0.24, 0.24)).rotX(-0.05).move(0.77, 0.6, AXLE + 0.535), dark);
  kit.both(onRear(flap(0.24, 0.15)).move(0.8, 0.56, -AXLE + 0.55), dark);
}

/** Corner piece of a bumper plan, from x0 outwards, `o` proud of it. */
type Plan = (o: number) => P2[];
const capOf = (plan: Plan, x0: number, o: number): P2[] => {
  const inside = plan(0).filter(([x]) => x > x0), outside = plan(o).filter(([x]) => x > x0);
  return [...outside, ...inside.slice().reverse().map(([x, z]): P2 => [x - 0.03, z + (z > 0 ? -0.03 : 0.03)])];
};

export function buildBumperFront(kit: Kit) {
  const back = -1.925, face = -2.19;
  const plan: Plan = (o) => poly([[-0.915 - o, back, 0.01], [-0.915 - o, -2.03 - o, 0.09], [-0.68, face - o, 0.09], [0.68, face - o, 0.09], [0.915 + o, -2.03 - o, 0.09], [0.915 + o, back, 0.01]], 4);
  const slab = (p: P2[], y0: number, y1: number, b = 0.018, seg = 2) => {
    const m = (y0 + y1) / 2;
    return onTop(panel(p, { depth: y1 - m, bevel: b, segments: seg }), m).add(onTop(panel(p, { depth: m - y0, bevel: b, segments: seg })).scale(1, -1, 1).move(0, m, 0));
  };
  kit.add(slab(plan(0), 0.715, 0.838, 0.026, 3), trim); // the shelf under the grille
  kit.add(slab(plan(-0.012), 0.535, 0.62, 0.02), trim);
  // Cheeks either side of the air slot.
  const cheek = plan(-0.004).filter(([x]) => x > 0.6);
  kit.both(onTop(panel([[0.5, face + 0.004], ...cheek, [0.5, back]], { depth: 0.14, back: true }), 0.59), trim);
  // Air slot with mesh.
  kit.add(onFront(panel(rect(-0.52, 0.6, 0.52, 0.74), { depth: 0.01 }), face + 0.075), { color: col.black });
  for (let i = -9; i <= 9; i++) for (const s of [-1, 1]) {
    const x = i * 0.052, d = 0.004;
    kit.add(onFront(panel([[x - s * 0.035 - d, 0.615], [x - s * 0.035 + d, 0.615], [x + s * 0.035 + d, 0.722], [x + s * 0.035 - d, 0.722]], { depth: 0.006 }), face + 0.05 - (s > 0 ? 0.004 : 0)), { color: 0x3d3944 });
  }
  // Silver chin and corner caps.
  kit.add(onFront(panel(poly([[-0.44, 0.522, 0.02], [0.44, 0.522, 0.02], [0.515, 0.622, 0.02], [-0.515, 0.622, 0.02]], 4), { depth: 0.045, bevel: 0.014, segments: 3, back: true }), face + 0.025), silver);
  kit.both(slab(capOf(plan, 0.63, 0.022), 0.577, 0.7, 0.012), silver);
  // Fairlead in the slot, with the hook parked on it.
  const f = face - 0.004;
  kit.add(box(0.36, 0.15, 0.07, 0.01).move(0, 0.665, face + 0.045), dark);
  kit.add(onFront(panel(rect(-0.15, 0.62, 0.15, 0.74, 0.02), { holes: [rect(-0.1, 0.654, 0.1, 0.704, 0.02)], depth: 0.022, bevel: 0.007 }), f + 0.012), { color: col.steel, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.11, 0.646, 0.11, 0.711), { depth: 0.002 }), f + 0.004), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.662, 0], [0, 0.61, 0], [0.028, 0.58, 0], [0.024, 0.54, 0], [-0.012, 0.525, 0], [-0.042, 0.55, 0], [-0.036, 0.575, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y + 0.016, f - 0.042]), 0.02, 2), 0.012, 6, [0, 0, 1]), { color: hex.paintRed, crease: 65 });
  kit.add(box(0.045, 0.045, 0.05, 0.01).move(0, 0.678, f - 0.03), { color: hex.paintRed });
  // Bash plate and tow eyes.
  kit.add(box(0.96, 0.016, 0.3, 0.006).rotX(0.32).move(0, 0.53, -2.0), { color: col.steel });
  for (const x of [-0.56, 0.56]) kit.add(onSide(panel(circle(0.042, 14, face + 0.03, 0.51), { holes: [circle(0.022, 10, face + 0.03, 0.51)], depth: 0.024, bevel: 0.005, back: true }), x - 0.012), { color: hex.paintRed });
}

export function buildBumperRear(kit: Kit) {
  const back = 1.93, face = 2.17;
  const plan: Plan = (o) => poly([[-0.91 - o, back, 0.01], [0.91 + o, back, 0.01], [0.91 + o, 2.04 + o, 0.08], [0.7, face + o, 0.08], [-0.7, face + o, 0.08], [-0.91 - o, 2.04 + o, 0.08]], 4);
  const slab = (p: P2[], y0: number, y1: number, b: number) => {
    const m = (y0 + y1) / 2;
    return onTop(panel(p, { depth: y1 - m, bevel: b, segments: 2 }), m).add(onTop(panel(p, { depth: m - y0, bevel: b, segments: 2 })).scale(1, -1, 1).move(0, m, 0));
  };
  kit.add(slab(plan(0), 0.53, 0.7, 0.024), trim);
  // Tread on top, silver corners and centre bar, reflectors, tow hitch.
  kit.add(onTop(panel(rect(-0.56, TAIL + 0.02, 0.56, face - 0.03, 0.015, 2), { depth: 0.008, bevel: 0.003 }), 0.699), { color: col.grain });
  for (let i = 0; i < 11; i++) kit.add(bar(0.016, 0.006, 0.09).move(-0.475 + i * 0.095, 0.708, TAIL + 0.08), dark);
  kit.both(slab(capOf(plan, 0.6, 0.02), 0.572, 0.678, 0.012), silver);
  kit.add(onRear(panel(poly([[-0.36, 0.515, 0.015], [0.36, 0.515, 0.015], [0.42, 0.583, 0.015], [-0.42, 0.583, 0.015]], 3), { depth: 0.035, bevel: 0.012, segments: 2, back: true }), face - 0.022), silver);
  kit.both(onRear(panel(rect(0.44, 0.608, 0.57, 0.656, 0.01, 2), { depth: 0.01, bevel: 0.004 }), face - 0.002), { color: col.lamp, gloss: 0.5, tail: true });
  kit.add(box(0.075, 0.075, 0.2, 0.01).move(0, 0.495, face - 0.05), dark);
  kit.both(onSide(panel(circle(0.042, 14, face + 0.03, 0.62), { holes: [circle(0.022, 10, face + 0.03, 0.62)], depth: 0.024, bevel: 0.005, back: true }), 0.24), { color: hex.paintRed });
}
