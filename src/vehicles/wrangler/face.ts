import { box, circle, grow, Kit, lathe, onFront, onSide, onTop, panel, poly, rect, rod, Soup, tube, type Corner, type P2 } from '../../truck/geo';
import type { Paint } from '../types';
import { arch, AXLE, col, FLARE, HOOD, HOOD_BACK, hoodDrop, hoodHalf, LIP, NOSE, sculpt, SILL, slice, steps } from './shape';

const LAMP_X = 0.405, LAMP_Y = 0.985, LAMP_R = 0.1;
const FENDER = -1.745; // front edge of the front fenders

/** Bonnet, front fenders, grille and lamps. */
export function buildFace(kit: Kit, paint: Paint) {
  const red = { color: paint.main, gloss: 0.5 }, dark = { color: col.dark }, trim = { color: col.trim }, plastic = { color: col.plastic };

  // ---- bonnet ------------------------------------------------------------------------------------
  const plan = (o: number, z0: number, z1: number, r: number): P2[] =>
    poly([[-hoodHalf(z0) - o, z0, r], [hoodHalf(z0) + o, z0, r], [hoodHalf(z1) + o, z1, 0.015], [-hoodHalf(z1) - o, z1, 0.015]], 4);
  kit.add(sculpt(onTop(panel(plan(0, NOSE + 0.028, HOOD_BACK - 0.006, 0.055), { depth: 0.1, bevel: 0.045, segments: 3, back: true }), HOOD - 0.1)), red);
  // The raised middle, narrower at the front, with a black vent either side of its spine.
  const dome = poly([[-0.2, -1.6, 0.06], [0.2, -1.6, 0.06], [0.31, -0.8, 0.05], [-0.31, -0.8, 0.05]], 4);
  kit.add(sculpt(onTop(panel(dome, { depth: 0.036, bevel: 0.024, segments: 3 }), HOOD - 0.01)), red);
  for (const s of [-1, 1]) {
    const hole: Corner[] = [[s * 0.075, -1.27, 0.012], [s * 0.165, -1.24, 0.012], [s * 0.175, -1.03, 0.012], [s * 0.085, -1.0, 0.012]];
    kit.add(sculpt(onTop(panel(poly(hole, 2), { depth: 0.012, bevel: 0.005 }), HOOD + 0.022)), trim);
    for (let i = 0; i < 4; i++) kit.add(sculpt(box(0.066, 0.008, 0.02, 0.003).rotX(0.5).rotY(s * -0.25).move(s * (0.121 + i * 0.003), HOOD + 0.037, -1.205 + i * 0.047)), { color: 0x131217 });
  }
  // Body-coloured apron between bonnet and fenders, closed underneath.
  kit.add(slice(onTop(panel(plan(-0.014, NOSE + 0.05, HOOD_BACK + 0.01, 0.03), { depth: 0.125 }), 1.05), 2, steps(-1.62, -0.92, 4)).map((x, y, z) => [x, y > 1.1 ? y + hoodDrop(z) : y, z]), red);
  kit.add(onTop(panel(plan(-0.016, NOSE + 0.055, HOOD_BACK + 0.02, 0.03), { depth: 0.02, back: true }), 1.046), dark);
  // Rubber catches on the bonnet's shoulders.
  {
    const z = -1.47, x = hoodHalf(z), y = HOOD + hoodDrop(z);
    kit.both(box(0.03, 0.045, 0.062, 0.008).move(x - 0.002, y - 0.115, z), trim);
    kit.both(box(0.016, 0.085, 0.034, 0.006).rotZ(0.3).move(x + 0.002, y - 0.062, z), trim);
    kit.both(box(0.055, 0.02, 0.05, 0.007).rotZ(-0.28).move(x - 0.032, y - 0.004, z), trim);
    kit.both(onSide(rod(0.008, 0.02, 8, 0.002)).move(x + 0.008, y - 0.115, z), { color: col.steel });
  }
  // Rests for the folded windscreen, and washer jets.
  for (const x of [-0.42, 0.42]) kit.add(sculpt(box(0.045, 0.03, 0.05, 0.01).move(x, HOOD + 0.01, -1.36)), trim);
  for (const x of [-0.36, 0.36]) kit.add(sculpt(box(0.035, 0.014, 0.022, 0.005).move(x, HOOD + 0.004, -0.8)), trim);

  // ---- front fenders -----------------------------------------------------------------------------
  // One square black shelf over each wheel, touching the body only at its inner edge. The front outer corner is cut back in plan.
  const IN = 0.55, R = 0.15, LEG = 0.86;
  const round = (s: Soup) => slice(s, 2, steps(FENDER, FENDER + R, 4).slice(1)).map((x, y, z) => {
    const t = Math.min(1, Math.max(0, (z - FENDER) / R)), k = 1 - (R * (1 - Math.sqrt(1 - (1 - t) ** 2))) / (FLARE - IN);
    return [IN + (x - IN) * k, y, z];
  });
  kit.both(round(onSide(panel([...arch(-AXLE, LIP, LEG, SILL), ...arch(-AXLE, 0, LEG, SILL).reverse()], { depth: FLARE - IN, bevel: 0.02, segments: 3, back: true }), IN)), plastic);
  kit.both(round(onSide(panel([...arch(-AXLE, 0.004, LEG + 0.01, SILL), ...arch(-AXLE, -0.007, LEG + 0.01, SILL).reverse()], { depth: FLARE - IN - 0.02, back: true }), IN)), dark);
  // Running light and indicator let into the front edge, marker on the side.
  for (const s of [-1, 1]) {
    const at = (x0: number, y0: number, x1: number, y1: number, r: number) => rect(s > 0 ? x0 : -x1, y0, s > 0 ? x1 : -x0, y1, r, 3);
    kit.add(onFront(panel(at(0.615, 0.935, 0.785, 1.06, 0.022), { depth: 0.012, bevel: 0.004 }), FENDER + 0.002), dark);
    kit.add(onFront(panel(at(0.625, 1.004, 0.775, 1.05, 0.014), { depth: 0.012, bevel: 0.005 }), FENDER - 0.006), { color: col.lens, gloss: 0.5, head: true });
    kit.add(onFront(panel(at(0.625, 0.945, 0.775, 0.99, 0.014), { depth: 0.012, bevel: 0.005 }), FENDER - 0.006), { color: col.amber, gloss: 0.5 });
  }
  kit.both(onSide(panel(rect(-1.525, 1.058, -1.46, 1.086, 0.008, 2), { depth: 0.012, bevel: 0.004 }), FLARE - 0.008), { color: col.amber, gloss: 0.5 });

  // Engine bay, narrow enough for the wheels to swing beside it.
  kit.add(box(0.62, 0.28, 0.98, 0.01).move(0, 0.94, -1.21), dark);
  kit.add(box(0.84, 0.36, 0.03, 0.004).move(0, 0.87, NOSE + 0.115), dark);

  // ---- grille ------------------------------------------------------------------------------------
  // Seven upright slots. The round lamps bite into the outer two.
  const S0 = 0.815, S1 = 1.1, W = 0.026, PITCH = 0.098;
  const holes: P2[][] = [circle(LAMP_R, 28, -LAMP_X, LAMP_Y), circle(LAMP_R, 28, LAMP_X, LAMP_Y)];
  for (let i = -2; i <= 2; i++) holes.push(rect(i * PITCH - W, S0, i * PITCH + W, S1, 0.022, 4));
  {
    const x0 = 3 * PITCH - W, x1 = 3 * PITCH + W, r = LAMP_R + 0.016, a = Math.acos((LAMP_X - x1) / r);
    const bite = steps(-a, a, 8).map((t): P2 => [LAMP_X - r * Math.cos(t), LAMP_Y + r * Math.sin(t)]);
    const slot: P2[] = [[x0, S0 + 0.014], [x0 + 0.014, S0], [x1 - 0.014, S0], [x1, S0 + 0.014], ...bite, [x1, S1 - 0.014], [x1 - 0.014, S1], [x0 + 0.014, S1], [x0, S1 - 0.014]];
    holes.push(slot, slot.map(([x, y]): P2 => [-x, y]));
  }
  const shell: Corner[] = [[-0.545, 0.735, 0.03], [0.545, 0.735, 0.03], [0.596, 0.88, 0.08], [0.6, 1.17, 0.085], [-0.6, 1.17, 0.085], [-0.596, 0.88, 0.08]];
  // Its top edge leans back to meet the bonnet.
  const kink = (s: Soup) => slice(s, 1, [1.12]).map((x, y, z) => [x, y, z + 4 * Math.max(0, y - 1.09) ** 2 + 0.12 * Math.max(0, y - 1.09)]);
  kit.add(kink(onFront(panel(poly(shell, 5), { holes, depth: 0.07, bevel: 0.007, back: true }), NOSE + 0.07)), red);
  kit.add(box(1.04, 0.34, 0.012, 0.002).move(0, 0.955, NOSE + 0.058), { color: 0x121116 });
  // Fine bars deep in the slots.
  const mesh = new Soup();
  for (let i = 0; i < 6; i++) mesh.add(box(0.66, 0.006, 0.006, 0.001).move(0, S0 + 0.024 + i * 0.047, NOSE + 0.045));
  kit.add(mesh, { color: 0x4a4750 });

  for (const x of [-LAMP_X, LAMP_X]) {
    const at = (p: P2[], n = 26) => onFront(lathe(p, n).move(x, LAMP_Y, 0), NOSE);
    kit.add(at([[0.101, -0.05], [0.101, 0.002], [0.097, 0.01], [0.09, 0.01], [0.086, -0.004], [0.085, -0.03]]), { ...trim, crease: 60 });
    // a bright ring round a dark bowl with one lens in the middle
    kit.add(at([[0.086, -0.012], [0.083, -0.001], [0.073, 0.002], [0.069, -0.006]]), { color: 0xf6f1e6, gloss: 0.5, head: true, crease: 60 });
    kit.add(at([[0.07, -0.004], [0.058, -0.016], [0.048, -0.02], [0.044, -0.02]]), { color: 0x8f93a3, gloss: 0.5, head: true, crease: 50 });
    kit.add(at([[0.046, -0.024], [0.045, -0.006], [0.041, -0.003], [0.038, -0.006]], 20), { color: col.chrome, gloss: 1, crease: 60 });
    kit.add(at([[0.039, -0.008], [0.03, 0.002], [0.016, 0.008], [0, 0.0095]], 20), { color: 0xdfe6f2, gloss: 0.5, head: true, crease: 60 });
  }
  kit.add(onFront(panel(grow(poly(shell, 2), -0.008), { depth: 0.006, back: true }), NOSE + 0.078), dark); // no paint on the inside
  // Splash guard under it.
  kit.add(box(1.0, 0.13, 0.07, 0.012).move(0, 0.695, NOSE + 0.075), dark);
  kit.add(tube([[-0.5, 1.045, NOSE + 0.075], [0.5, 1.045, NOSE + 0.075]], 0.02, 6), dark);
}
