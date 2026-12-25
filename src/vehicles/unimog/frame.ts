import {
  bend, box, circle, type Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3,
} from '../../truck/geo';
import { AXLE, BED1, chrome, cream, dark, frame, red, rubber, SILL, steel, TRACK } from './dims';

/** Frame, drive line, tanks, steps and mudguards: everything below the cab and the bed that stays on. */
export function buildFrame(kit: Kit, spareAt: P3) {
  // Rails dropped between the axles, raised over them.
  const top: P2[] = [[-2.06, 0.95], [-1.86, 0.97], [-1.68, 1.13], [-1.02, 1.13], [-0.8, 0.97], [0.62, 0.97], [0.86, 1.13], [2.28, 1.13]];
  kit.both(onSide(panel([...top, ...top.slice().reverse().map(([z, y]): P2 => [z, y - 0.15])], { depth: 0.07, bevel: 0.01, back: true }), 0.3), frame);
  for (const [z, y] of [[-1.98, 0.88], [-0.55, 0.9], [0.5, 0.9], [2.24, 1.05]]) kit.add(box(0.66, 0.12, 0.08, 0.012).move(0, y, z), frame);
  kit.both(box(0.16, 0.24, 0.09, 0.01).move(0.36, 0.94, 2.235), frame); // hangers for the rear bumper
  // Engine sump ahead of the axle, gearbox behind it.
  kit.add(box(0.42, 0.24, 0.24, 0.04).move(0, 0.98, -1.76), dark);
  kit.add(box(0.44, 0.3, 0.75, 0.05).move(0, 0.92, -0.56), steel);
  kit.add(box(0.36, 0.2, 0.34, 0.05).move(0.02, 0.87, -0.03), dark);
  for (let i = 0; i < 4; i++) kit.add(box(0.46, 0.2, 0.02, 0.005).move(0, 0.9, -0.82 + i * 0.13), dark);
  // Under the nose, so nothing is open without a bumper.
  kit.add(box(1.56, 0.1, 0.1, 0.02).move(0, 0.93, -1.99), dark);

  // Spring towers over the axles. The coils ride up inside them.
  for (const [z, y1] of [[-AXLE, 1.4], [AXLE, 1.34]]) {
    kit.both(lathe([[0, 0.0], [0.07, 0], [0.084, 0], [0.088, 0.006], [0.088, y1 - 1.0], [0, y1 - 1.0]], 16).rotX(-Math.PI / 2).move(0.47, 1.0, z), frame);
    kit.both(box(0.14, 0.12, 0.12, 0.01).move(0.4, 1.07, z), frame);
  }

  // ---- exposed tanks along the frame: fuel on the right, two for air on the left
  kit.add(onSide(panel(rect(0.0, 0.58, 0.68, 0.93, 0.07, 4), { depth: 0.44, bevel: 0.03, segments: 2, back: true }), 0.42), steel);
  for (const z of [0.13, 0.55]) kit.add(onSide(panel(rect(z - 0.02, 0.572, z + 0.02, 0.938, 0.0), { depth: 0.455, bevel: 0.004, back: true }), 0.415), dark);
  kit.add(lathe([[0.045, -0.02], [0.045, 0.025], [0.036, 0.034], [0, 0.034]], 14).rotX(-Math.PI / 2).move(0.76, 0.935, 0.34), dark);
  kit.add(onSide(rod(0.012, 0.16, 6)).move(0.62, 0.955, 0.34).rotX(0), chrome);
  for (const [y, x] of [[0.82, -0.74], [0.63, -0.68]]) {
    kit.add(lathe([[0, 0], [0.05, 0.004], [0.08, 0.02], [0.09, 0.05], [0.09, 0.64], [0.08, 0.67], [0.05, 0.686], [0, 0.69]], 16).move(x, y, 0), { ...frame, crease: 60 });
    for (const z of [0.12, 0.56]) kit.add(lathe([[0.088, -0.014], [0.096, -0.012], [0.096, 0.012], [0.088, 0.014]], 16).move(x, y, z), steel);
    kit.add(rod(0.016, 0.03, 6).move(x, y, 0.685), chrome);
  }
  for (const z of [0.12, 0.56]) kit.both(box(0.4, 0.07, 0.04, 0.008).move(0.52, 0.95, z), frame);
  kit.add(tube(bend([[-0.72, 0.9, 0.6], [-0.72, 0.98, 0.66], [-0.36, 0.98, 0.7]], 0.04, 3), 0.01, 5), chrome);
  // Battery box ahead of the air tanks.
  kit.add(box(0.26, 0.24, 0.05, 0.01).move(-0.58, 0.8, -0.03), dark);

  // ---- steps below the doors
  for (const [y, x] of [[0.72, 0.9], [0.5, 0.92]]) {
    kit.both(onTop(panel(rect(x - 0.14, -0.69, x + 0.07, -0.25, 0.02, 2), { depth: 0.03, bevel: 0.007, back: true }), y - 0.015), frame);
    for (let i = 0; i < 5; i++) kit.both(box(0.15, 0.008, 0.02, 0.003).move(x - 0.035, y + 0.017, -0.64 + i * 0.085), steel);
  }
  for (const z of [-0.665, -0.275]) kit.both(tube(bend([[0.76, SILL + 0.04, z], [0.78, 0.5, z], [0.95, 0.5, z]], 0.03, 2), [0.018, 0.012], 4), dark);

  // ---- exhaust: along the left rail and out ahead of the rear wheel
  kit.add(rod(0.085, 0.42, 14, 0.02).move(-0.2, 0.7, -0.36), { ...steel, crease: 60 });
  kit.add(tube(bend([[-0.2, 0.7, 0.05], [-0.22, 0.7, 0.3], [-0.4, 0.52, 0.52], [-0.84, 0.5, 0.7]], 0.1, 4), 0.03, 8), { ...steel, crease: 60 });

  // ---- mudguards under the bed, with rubber flaps
  const guard = (r: number, o: number): P2[] => poly([[AXLE - 0.66 - o, 0.8], [AXLE - 0.64 - o, 1.12 + o, 0.06], [AXLE - 0.42, r, 0.1], [AXLE + 0.42, r, 0.1], [AXLE + 0.64 + o, 1.12 + o, 0.06], [AXLE + 0.66 + o, 0.96]], 2);
  kit.both(onSide(panel([...guard(1.325, 0.012), ...guard(1.308, -0.004).reverse()], { depth: 0.36, back: true }), 0.64), frame);
  kit.both(onRear(panel(poly([[-0.17, -0.42, 0.03], [0.17, -0.42, 0.03], [0.17, 0], [-0.17, 0]], 3), { depth: 0.014, bevel: 0.004, back: true })).rotX(-0.06).move(TRACK, 0.99, AXLE + 0.655), rubber);
  kit.both(box(0.36, 0.06, 0.03, 0.006).move(TRACK, 0.97, AXLE + 0.66), frame);
  for (const z of [AXLE - 0.62, AXLE + 0.62]) kit.both(tube([[0.36, 1.08, z], [0.92, 1.1, z]], 0.016, 6), dark);

  // ---- cradle for the spare wheel behind the cab
  const [sx, sy, sz] = spareAt;
  kit.add(box(1.5, 0.06, 0.1, 0.01).move(0, 1.0, sz - 0.12), frame);
  kit.add(box(1.5, 0.06, 0.1, 0.01).move(0, 1.0, sz + 0.12), frame);
  kit.both(box(0.1, 0.09, 0.36, 0.01).move(0.335, 1.0, sz), frame);
  kit.add(box(0.07, sy - 0.9, 0.04, 0.008).move(sx, (sy + 1.0) / 2 - 0.02, sz + 0.185), frame);
  kit.add(rod(0.03, 0.16, 8).move(sx, sy, sz + 0.02), steel);
}

/** Channel section bumper with a small winch behind it and tow eyes. */
export function buildBumperFront(kit: Kit) {
  const z = -2.12, beam = (o: number) => poly([[-0.95 - o, z + 0.08, 0.02], [-0.95 - o, z - 0.05, 0.05], [-0.74, z - 0.12 - o, 0.1], [0.74, z - 0.12 - o, 0.1], [0.95 + o, z - 0.05, 0.05], [0.95 + o, z + 0.08, 0.02]], 3);
  kit.add(onTop(panel(beam(0), { depth: 0.175, bevel: 0.018, segments: 2, back: true }), 0.735), frame);
  kit.add(onTop(panel(beam(-0.03), { depth: 0.02, bevel: 0.006, back: true }), 0.72), dark);
  kit.both(box(0.09, 0.14, 0.26, 0.01).move(0.335, 0.84, -2.02), frame);
  const f = z - 0.12;
  // Fairlead with the hook parked in it.
  kit.add(onFront(panel(rect(-0.16, 0.765, 0.16, 0.89, 0.03), { holes: [rect(-0.105, 0.8, 0.105, 0.855, 0.025)], depth: 0.022, bevel: 0.007 }), f), { ...chrome, gloss: 0.5 });
  kit.add(onFront(panel(rect(-0.12, 0.785, 0.12, 0.87), { depth: 0.002 }), f - 0.001), { color: 0x0f0d12 });
  const h = f - 0.045, hook: P3[] = [[0, 0.83, h], [0, 0.77, h], [0.032, 0.735, h], [0.027, 0.69, h], [-0.014, 0.672, h], [-0.048, 0.7, h], [-0.041, 0.728, h]];
  kit.add(tube(bend(hook, 0.022, 2), 0.014, 6, [0, 0, 1]), { ...red, crease: 65 });
  kit.add(box(0.05, 0.05, 0.055, 0.01).move(0, 0.83, f - 0.035), red);
  // Tow eyes and rivets.
  for (const x of [-0.52, 0.52]) {
    kit.add(onSide(panel(circle(0.055, 16, f - 0.03, 0.825), { holes: [circle(0.028, 10, f - 0.03, 0.825)], depth: 0.028, bevel: 0.006, back: true }), x - 0.014), red);
    kit.add(onFront(panel(rect(x - 0.05, 0.765, x + 0.05, 0.885, 0.01, 2), { depth: 0.012, bevel: 0.004 }), f), dark);
  }
  // Red and cream warning stripes on both ends.
  stripes(kit, (s) => onFront(s, f - 0.001), 0.6, 0.8225);
}

/** Underrun bar with warning stripes and a trailer jaw. */
export function buildBumperRear(kit: Kit) {
  const z = BED1 - 0.04;
  kit.add(onTop(panel(rect(-0.93, z, 0.93, z + 0.09, 0.02, 2), { depth: 0.14, bevel: 0.016, segments: 2, back: true }), 0.81), frame);
  kit.both(box(0.07, 0.22, 0.09, 0.01).move(0.335, 0.95, z + 0.0), frame);
  kit.both(box(0.06, 0.1, 0.12, 0.01).move(0.335, 1.04, z - 0.04), frame);
  stripes(kit, (s) => onRear(s, z + 0.089), 0.72, 0.88);
  // Jaw and pin.
  const j = z + 0.09;
  kit.add(onRear(panel(circle(0.085, 16, 0, 0.88), { depth: 0.03, bevel: 0.008 }), j), steel);
  for (const y of [0.845, 0.915]) kit.add(onTop(panel(poly([[-0.075, j], [0.075, j], [0.055, j + 0.12, 0.04], [-0.055, j + 0.12, 0.04]], 3), { depth: 0.024, bevel: 0.006, back: true }), y - 0.012), red);
  kit.add(rod(0.016, 0.15, 8).rotX(-Math.PI / 2).move(0, 0.815, j + 0.075), chrome);
}

/** Two plates of slanted stripes, centred `x` to both sides. */
function stripes(kit: Kit, lay: (s: Soup) => Soup, x: number, y: number) {
  const w = 0.36, h = 0.095, base = y - h / 2, skew = 0.03;
  kit.both(lay(panel(rect(x - w / 2, base, x + w / 2, base + h, 0.008, 2), { depth: 0.006, bevel: 0.002 })), cream);
  for (let i = 0; i < 4; i++) {
    const a = x - w / 2 + 0.012 + i * 0.087;
    kit.both(lay(panel([[a, base + 0.006], [a + 0.045, base + 0.006], [a + 0.045 + skew, base + h - 0.006], [a + skew, base + h - 0.006]], { depth: 0.0085 })), { ...red, gloss: 0.5 });
  }
}

/** Portal axle: the tube rides high, a gear case at each end drops down to the wheel. */
export function buildAxle(kit: Kit, front: boolean) {
  const lift = 0.13, end = 0.62, dir = front ? 1 : -1, dx = front ? 0.12 : 0;
  kit.add(onSide(rod(0.052, 2 * end, 14, 0.006)).move(-end, lift, 0), frame);
  kit.add(lathe([[0, -0.13], [0.08, -0.12], [0.135, -0.075], [0.16, -0.01], [0.15, 0.05], [0.09, 0.13], [0.07, 0.18], [0, 0.18]], 18).scale(1, 1, dir).move(dx, lift, 0), { ...steel, crease: 60 });
  kit.add(lathe([[0.12, -0.03], [0.168, -0.024], [0.168, 0.004], [0.12, 0.012]], 18).scale(1, 1, dir).move(dx, lift, 0), dark);
  kit.add(tube([[dx, lift - 0.02, dir * 0.08], [front ? 0.2 : -0.06, 0.0, dir * 0.23]], 0.055, 10), { ...frame, crease: 60 }); // down to the prop shaft
  for (const s of [-1, 1]) {
    kit.add(onSide(lathe([[0.052, -0.16], [0.105, -0.03], [0.105, 0], [0.052, 0.02]], 14)).scale(s, 1, 1).move(dx + s * 0.17, lift, 0), frame);
    const at = (p: Soup) => (s > 0 ? p : p.scale(-1, 1, 1));
    // Gear case: an egg from the axle tube down to the hub.
    const egg: P2[] = [];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; egg.push([0.1 * Math.cos(a), lift + 0.01 + 0.1 * Math.sin(a)]); }
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; egg.push([0.135 * Math.cos(a), 0.135 * Math.sin(a)]); }
    kit.add(at(onSide(panel(egg, { depth: 0.13, bevel: 0.02, segments: 2, back: true }), end - 0.03)), steel);
    kit.add(at(onSide(panel(egg.map(([z, y]): P2 => [z * 1.1, (y - 0.04) * 1.08 + 0.04]), { depth: 0.022, bevel: 0.006, back: true }), end + 0.02)), dark);
    for (let i = 0; i < 6; i++) { const a = Math.PI * 1.02 + (i / 5) * Math.PI * 0.96; kit.add(at(onSide(rod(0.011, 0.02, 6)).move(end - 0.044, 0.108 * Math.sin(a), 0.108 * Math.cos(a))), chrome); }
    kit.add(at(onSide(rod(0.1, 0.08, 16)).move(end + 0.09, 0, 0)), dark);
    // Coil spring on its seat, with the damper inside.
    kit.add(at(onTop(panel(circle(0.09, 16), { depth: 0.02, bevel: 0.006, back: true }), lift + 0.055).move(0.47, 0, 0)), frame);
    kit.add(at(box(0.1, 0.1, 0.1, 0.012).move(0.47, lift + 0.02, 0)), frame);
    const turns = 5.5, n = 44, y0 = lift + 0.085, H = 0.5, helix: P3[] = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * turns * 2 * Math.PI; helix.push([0.47 + 0.066 * Math.cos(a), y0 + (H * i) / n, 0.066 * Math.sin(a)]); }
    kit.add(at(tube(helix, 0.0125, 4)), { ...red, crease: 65 });
    kit.add(at(rod(0.026, H, 8).rotX(-Math.PI / 2).move(0.47, y0 - 0.01, 0)), dark);
  }
  if (front) kit.add(onSide(rod(0.018, 2 * end, 8)).move(-end, -0.03, 0.17), steel);
}
