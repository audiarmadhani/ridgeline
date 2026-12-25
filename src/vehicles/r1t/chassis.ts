import { bend, box, Kit, lathe, onFront, onRear, onSide, panel, poly, rect, rod, tube, type P3 } from '../../truck/geo';
import { along, alu, AXLE, CHIN, clad, dark, glow, MID, red, shape, steel, TAIL, TRACK, trim, wrap, wrapBack, yellow } from './dims';

/** Independent suspension: a smooth drive unit on the centre line, half shafts, wishbones above and below, and uprights at the wheels. */
export function axleMesh(kit: Kit, front: boolean) {
  const dir = front ? 1 : -1, hub = TRACK - 0.17, silver = { color: 0x8f8d97, crease: 60 }, black = { color: 0x24222a, crease: 60 };
  // motor and gearbox in one casting
  kit.add(onSide(lathe([[0, -0.21], [0.075, -0.205], [0.098, -0.18], [0.102, 0.06], [0.09, 0.085], [0.09, 0.17], [0.07, 0.2], [0, 0.205]], 18)).move(0, 0.03, 0), silver);
  for (let i = 0; i < 4; i++) kit.add(onSide(lathe([[0.1, -0.006], [0.112, -0.004], [0.112, 0.004], [0.1, 0.006]], 18)).move(-0.15 + i * 0.05, 0.03, 0), silver);
  kit.add(box(0.2, 0.12, 0.2, 0.03).move(0.05, 0.02, dir * 0.12), silver);
  // carrier for the wishbones' inner pivots
  for (const z of [-0.2, 0.2]) kit.add(box(0.56, 0.035, 0.05, 0.008).move(0, -0.075, z), black);
  for (const s of [-1, 1]) {
    kit.add(rod(0.02, 0.6, 8).move(s * 0.27, -0.075, -0.3), black);
    // half shaft with a rubber boot at each end
    kit.add(onSide(rod(0.022, hub - 0.17, 10)).scale(s, 1, 1).move(s * 0.19, 0.0, 0), steel);
    for (const x of [0.25, hub - 0.07]) kit.add(onSide(lathe([[0.024, -0.06], [0.036, -0.04], [0.03, -0.028], [0.046, -0.008], [0.038, 0.004], [0.058, 0.03], [0.058, 0.055], [0.02, 0.06]], 12)).scale(s, 1, 1).move(s * x, 0, 0), black);
    // wishbones
    for (const [y0, y1, spread, r, style] of [[-0.075, -0.13, 0.27, 0.024, alu], [0.14, 0.155, 0.17, 0.017, alu]] as const) {
      const tip: P3 = [s * hub, y1, 0];
      for (const z of [-spread, spread]) {
        kit.add(tube(bend([[s * 0.27, y0, z], [s * (hub - 0.16), (y0 + y1) / 2, z * 0.42], tip], 0.12, 3), r, 8), { ...style, crease: 60 });
        kit.add(rod(r + 0.012, 0.07, 10).move(s * 0.27, y0, z - 0.035), black);
      }
    }
    // upright
    kit.add(box(0.055, 0.32, 0.09, 0.02).move(s * hub, 0.01, 0), { color: 0x6b6974 });
    kit.add(onSide(rod(0.075, 0.05, 14, 0.01)).scale(s, 1, 1).move(s * hub, 0, 0), { color: 0x6b6974 });
    // tie rod
    kit.add(onSide(rod(0.012, hub - 0.26, 8)).scale(s, 1, 1).move(s * 0.26, -0.02, dir * 0.13), steel);
  }
}

/** Black lower bumper with a bright guard, fog lamps, two yellow tow loops and the winch hidden behind its fairlead. */
export function bumperFront(kit: Kit) {
  const v = along(-AXLE - 0.62);
  kit.add(wrap(panel(rect(-v, 0.6, v, CHIN - 0.008, 0.03, 3), { depth: 0.07, bevel: 0.016, segments: 2, back: true }), -0.026), clad);
  kit.add(wrap(panel(rect(-0.62, CHIN - 0.075, 0.62, CHIN - 0.03, 0.02, 3), { depth: 0.006, bevel: 0.002 }), 0.0425), dark); // intake
  for (let i = -6; i <= 6; i++) kit.add(wrap(panel(rect(i * 0.09 - 0.006, CHIN - 0.073, i * 0.09 + 0.006, CHIN - 0.032), { depth: 0.006 }), 0.044), trim);
  const face = (x: number, y: number) => shape(x, y, -2.5)[2] - 0.045;
  // guard sweeping back under the nose
  const z = face(0, 0.64);
  kit.add(onFront(panel(poly([[-0.36, 0.5, 0.03], [0.36, 0.5, 0.03], [0.44, 0.7, 0.03], [-0.44, 0.7, 0.03]], 3), { holes: [rect(-0.135, 0.61, 0.135, 0.665, 0.02)], depth: 0.022, bevel: 0.007, segments: 2, back: true })).map((x, y, d) => [x, y, d + z - (y - 0.7) * 0.5 - 0.004]), { color: 0xaeb0b8, gloss: 0.5 });
  kit.add(box(0.62, 0.016, 0.34, 0.005).rotX(-0.1).move(0, 0.515, z + 0.26), steel);
  for (const x of [-0.24, 0.24]) kit.add(onFront(panel(rect(x - 0.012, 0.535, x + 0.012, 0.6, 0.008, 1), { depth: 0.004 })).map((a, y, d) => [a, y, d + z - (y - 0.7) * 0.5 - 0.0265]), dark);
  // fairlead and hook
  const f = z - (0.637 - 0.7) * 0.5 - 0.026;
  kit.add(onFront(panel(rect(-0.15, 0.595, 0.15, 0.68, 0.022), { holes: [rect(-0.1, 0.618, 0.1, 0.657, 0.018)], depth: 0.016, bevel: 0.005, back: true }), f + 0.006), dark);
  kit.add(onFront(panel(rect(-0.11, 0.612, 0.11, 0.663), { depth: 0.002 }), f + 0.005), { color: 0x0f0d12 });
  const hook: P3[] = [[0, 0.637, 0], [0, 0.59, 0], [0.026, 0.562, 0], [0.022, 0.525, 0], [-0.012, 0.512, 0], [-0.04, 0.535, 0], [-0.034, 0.558, 0]];
  kit.add(tube(bend(hook.map(([x, y]): P3 => [x, y, f - 0.036]), 0.02, 2), 0.012, 6, [0, 0, 1]), { ...yellow, crease: 65 });
  kit.add(box(0.04, 0.04, 0.045, 0.01).move(0, 0.637, f - 0.026), yellow);
  for (const x of [-0.53, 0.53]) {
    const q = face(x, 0.67);
    kit.add(tube(bend([[x - 0.045, 0.665, q + 0.02], [x - 0.045, 0.65, q - 0.075], [x + 0.045, 0.65, q - 0.075], [x + 0.045, 0.665, q + 0.02]], 0.035, 4), 0.0145, 8), { ...yellow, crease: 65 });
    const l = Math.sign(x) * 0.83;
    kit.add(wrap(panel(rect(l - 0.085, 0.662, l + 0.085, 0.712, 0.022, 3), { depth: 0.006, bevel: 0.002 }), 0.0425), dark);
    kit.add(wrap(panel(rect(l - 0.074, 0.673, l + 0.074, 0.701, 0.013, 3), { depth: 0.008, bevel: 0.004 }), 0.046), glow);
  }
}

/** The same at the back, with steps let into the corners, a receiver and tow loops. */
export function bumperRear(kit: Kit) {
  const v = MID - along(AXLE + 0.62), z = shape(0, 0.7, TAIL)[2] + 0.045;
  kit.add(wrapBack(panel(rect(-v, 0.6, v, CHIN - 0.008, 0.03, 3), { depth: 0.08, bevel: 0.016, segments: 2, back: true }), -0.026), clad);
  kit.add(onRear(panel(poly([[-0.34, 0.545, 0.02], [0.34, 0.545, 0.02], [0.42, 0.68, 0.03], [-0.42, 0.68, 0.03]], 3), { holes: [rect(-0.062, 0.575, 0.062, 0.655, 0.01)], depth: 0.02, bevel: 0.007, segments: 2, back: true }), z), { color: 0xaeb0b8, gloss: 0.5 });
  kit.add(onRear(panel(rect(-0.058, 0.579, 0.058, 0.651, 0.008), { holes: [rect(-0.032, 0.589, 0.032, 0.641, 0.004)], depth: 0.05, bevel: 0.006, back: true }), z - 0.01), dark);
  kit.add(box(0.07, 0.06, 0.004, 0.001).move(0, 0.615, z + 0.012), { color: 0x0f0d12 });
  for (const x of [-0.53, 0.53]) {
    kit.add(tube(bend([[x - 0.045, 0.665, z - 0.03], [x - 0.045, 0.65, z + 0.07], [x + 0.045, 0.65, z + 0.07], [x + 0.045, 0.665, z - 0.03]], 0.035, 4), 0.0145, 8), { ...yellow, crease: 65 });
    const l = Math.sign(x) * 0.82;
    kit.add(wrapBack(panel(rect(l - 0.08, 0.7, l + 0.08, 0.728, 0.01, 2), { depth: 0.008, bevel: 0.003 }), 0.052), red);
  }
}
