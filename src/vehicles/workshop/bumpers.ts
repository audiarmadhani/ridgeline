import { hex } from '../../look/palette';
import { colors } from '../../truck/dims';
import { bend, box, circle, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, tube, type Kit, type P3 } from '../../truck/geo';
import type { Mounts } from '../types';

const plate = { color: 0x2f2d36 }, dark = { color: colors.dark }, steel = { color: colors.steel }, red = { color: hex.paintRed };

/** A shackle hanging from an eye, facing -z (front) or +z. */
const shackle = (kit: Kit, x: number, y: number, z: number, dir: 1 | -1) => {
  kit.add(onSide(panel(circle(0.045, 14, z, y), { holes: [circle(0.022, 10, z, y)], depth: 0.024, bevel: 0.005, back: true }), x - 0.012), plate);
  const loop: P3[] = [[x - 0.036, y, z + dir * 0.012], [x - 0.04, y - 0.05, z + dir * 0.05], [x, y - 0.1, z + dir * 0.066], [x + 0.04, y - 0.05, z + dir * 0.05], [x + 0.036, y, z + dir * 0.012]];
  kit.add(tube(bend(loop, 0.03, 3), 0.012, 7), { ...red, crease: 65 });
  kit.add(onSide(rod(0.014, 0.1, 8)).move(x - 0.05, y, z + dir * 0.012), steel);
};

/** Drum, housings and a hook parked in the fairlead, centred on (0, y, z). */
function winch(kit: Kit, y: number, z: number, face: number) {
  kit.both(box(0.1, 0.14, 0.16, 0.025).move(0.215, y, z), dark);
  for (let i = 0; i < 9; i++) kit.add(onSide(lathe([[0.046, 0], [0.057, 0.008], [0.057, 0.024], [0.046, 0.033]], 14)).move(-0.15 + i * 0.0335, y, z), { color: 0xd9a441, crease: 65 });
  kit.add(onFront(panel(rect(-0.16, y - 0.17, 0.16, y - 0.04, 0.025), { holes: [rect(-0.105, y - 0.13, 0.105, y - 0.08, 0.024)], depth: 0.024, bevel: 0.007 }), face), { color: colors.chrome, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.12, y - 0.14, 0.12, y - 0.07), { depth: 0.002 }), face - 0.001), { color: 0x0f0d12 });
  const f = face - 0.045, q = y - 0.105, hook: P3[] = [[0, q, f], [0, q - 0.05, f], [0.028, q - 0.08, f], [0.024, q - 0.12, f], [-0.012, q - 0.135, f], [-0.042, q - 0.11, f], [-0.036, q - 0.085, f]];
  kit.add(tube(bend(hook, 0.02, 2), 0.0125, 6, [0, 0, 1]), { ...red, crease: 65 });
}

/** Folded plate with swept ends, a winch let into the top and an A-bar over it. */
export function frontSteel(kit: Kit, { front: { z, y, half } }: Mounts) {
  const w = half + 0.07, zf = z - 0.27, y0 = y - 0.1, y1 = y + 0.075;
  const plan = (o: number) => poly([[-w - o, z + 0.1, 0.02], [-w - o, z - 0.04 - o, 0.04], [-w * 0.64, zf - o, 0.05], [w * 0.64, zf - o, 0.05], [w + o, z - 0.04 - o, 0.04], [w + o, z + 0.1, 0.02]], 2);
  kit.add(onTop(panel(plan(0), { depth: y1 - y0, bevel: 0.022, segments: 2, back: true }), y0), plate);
  kit.add(onTop(panel(plan(-0.03), { depth: 0.07, back: true, bevel: 0.01 }), y0 - 0.06), dark);
  // a lighter pressed band and slots, so the big face is not blank
  for (const s of [-1, 1]) for (const k of [0, 1]) kit.add(onFront(panel(rect(s * (0.27 + k * 0.11) - 0.035, y - 0.045, s * (0.27 + k * 0.11) + 0.035, y + 0.02, 0.012), { depth: 0.004, bevel: 0.002 }), zf - 0.001), { color: 0x14131a });
  winch(kit, y1 + 0.075, zf + 0.12, zf);
  const top = y1 + 0.3, a: P3[] = [[-0.36, y1 - 0.02, zf + 0.08], [-0.24, top, zf + 0.12], [0.24, top, zf + 0.12], [0.36, y1 - 0.02, zf + 0.08]];
  kit.add(tube(bend(a, 0.09, 5), 0.027, 10), { ...plate, crease: 60 });
  kit.add(tube([[-0.27, y1 + 0.2, zf + 0.11], [0.27, y1 + 0.2, zf + 0.11]], 0.018, 8), { ...plate, crease: 60 });
  for (const s of [-1, 1]) shackle(kit, s * w * 0.6, y - 0.06, zf - 0.02, -1);
  // bash plate sweeping back under the nose
  kit.add(box(half * 1.1, 0.014, 0.36, 0.005).rotX(-0.42).move(0, y0 - 0.1, z - 0.02), steel);
  // side wings close the gap to the arches
  kit.both(onTop(panel(rect(half - 0.02, z + 0.02, w, z + 0.12, 0.02), { depth: 0.12, bevel: 0.016, back: true }), y0 + 0.02), plate);
}

/** Light tube bumper: two rails, a stinger hoop and a small bash plate. */
export function frontTube(kit: Kit, { front: { z, y, half } }: Mounts) {
  const w = half + 0.03, zf = z - 0.2, tubeStyle = { ...plate, crease: 60 };
  const rail = (h: number, out: number, r: number): void => { kit.add(tube(bend([[-w, h, z + 0.12], [-w, h, z - 0.05], [-w * 0.6, h, zf - out], [w * 0.6, h, zf - out], [w, h, z - 0.05], [w, h, z + 0.12]] as P3[], 0.1, 5), r, 12), tubeStyle); };
  rail(y + 0.05, 0, 0.038); rail(y - 0.11, -0.03, 0.03);
  for (const x of [-w * 0.55, -0.2, 0.2, w * 0.55]) kit.add(tube([[x, y + 0.05, zf], [x, y - 0.11, zf + 0.03]], 0.02, 8), tubeStyle);
  kit.add(tube(bend([[-0.3, y + 0.05, zf], [-0.2, y + 0.3, zf - 0.1], [0.2, y + 0.3, zf - 0.1], [0.3, y + 0.05, zf]], 0.09, 6), 0.03, 10), tubeStyle);
  kit.both(box(0.05, 0.12, 0.3, 0.012).move(0.42, y - 0.03, z - 0.05), dark);
  kit.add(onFront(panel(poly([[-0.26, y - 0.11, 0.02], [0.26, y - 0.11, 0.02], [0.2, y + 0.04, 0.02], [-0.2, y + 0.04, 0.02]]), { holes: [-0.1, 0, 0.1].map((x) => circle(0.027, 12, x, y - 0.035)), depth: 0.012, bevel: 0.004, back: true }), zf + 0.03), { color: colors.steel });
  kit.add(box(half * 0.9, 0.012, 0.32, 0.004).rotX(0.45).move(0, y - 0.175, z - 0.02), steel);
  kit.both(tube([[half * 0.42, y - 0.24, z + 0.1], [0.415, y - 0.05, z + 0.08]], [0.022, 0.008], 6), dark);
  for (const s of [-1, 1]) shackle(kit, s * 0.32, y - 0.02, zf - 0.045, -1);
}

/** Boxed plate with step ends, a hitch and reflectors. */
export function rearSteel(kit: Kit, { rear: { z, y, half } }: Mounts) {
  const w = half + 0.05, zr = z + 0.19;
  const plan = poly([[-w, z - 0.1, 0.02], [w, z - 0.1, 0.02], [w, z + 0.1, 0.04], [w * 0.74, zr, 0.05], [-w * 0.74, zr, 0.05], [-w, z + 0.1, 0.04]], 2);
  kit.add(onTop(panel(plan, { depth: 0.16, bevel: 0.02, segments: 2, back: true }), y - 0.09), plate);
  // checker steps: rows of small studs
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) kit.add(box(0.04, 0.008, 0.012, 0.003).rotY(j % 2 ? 0.6 : -0.6).move(s * (w * 0.46 + i * w * 0.095), y + 0.073, z + 0.045 + j * 0.07), steel);
  kit.both(onRear(panel(rect(w * 0.46, y - 0.045, w * 0.68, y + 0.0, 0.01), { depth: 0.01, bevel: 0.004 }), zr - 0.002), { color: colors.red, tail: true, gloss: 0.5 });
  kit.add(box(0.09, 0.09, 0.16, 0.012).move(0, y - 0.05, zr + 0.02), dark);
  kit.add(box(0.1, 0.022, 0.13, 0.006).move(0, y - 0.07, zr + 0.13), steel);
  kit.add(lathe([[0.012, 0], [0.012, 0.03], [0.026, 0.042], [0.03, 0.058], [0.026, 0.075], [0.014, 0.086], [0, 0.088]], 14).rotX(-Math.PI / 2).move(0, y - 0.06, zr + 0.155), { color: colors.chrome, gloss: 1, crease: 60 });
  for (const s of [-1, 1]) shackle(kit, s * w * 0.32, y - 0.04, zr + 0.03, 1);
}

/** Tube rear bumper with corner hoops. */
export function rearTube(kit: Kit, { rear: { z, y, half } }: Mounts) {
  const w = half + 0.03, zr = z + 0.17, s0 = { ...plate, crease: 60 };
  kit.add(tube(bend([[-w, y + 0.03, z - 0.12], [-w, y + 0.03, z + 0.06], [-w * 0.72, y + 0.03, zr], [w * 0.72, y + 0.03, zr], [w, y + 0.03, z + 0.06], [w, y + 0.03, z - 0.12]], 0.09, 5), 0.038, 12), s0);
  kit.add(tube(bend([[-w * 0.6, y + 0.03, zr], [-w * 0.52, y - 0.11, zr - 0.03], [w * 0.52, y - 0.11, zr - 0.03], [w * 0.6, y + 0.03, zr]], 0.06, 4), 0.026, 10), s0);
  for (const x of [-0.24, 0.24]) kit.add(tube([[x, y + 0.03, zr], [x, y - 0.11, zr - 0.03]], 0.02, 8), s0);
  kit.both(box(0.06, 0.12, 0.3, 0.012).move(0.42, y - 0.02, z + 0.02), dark);
  kit.add(box(0.085, 0.085, 0.2, 0.012).move(0, y - 0.05, zr - 0.02), dark);
  for (const s of [-1, 1]) shackle(kit, s * 0.36, y - 0.04, zr + 0.03, 1);
}
