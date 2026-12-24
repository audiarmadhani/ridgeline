import { bend, box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import { around, AXLE, BELT, cabin, col, CORNER, EAVE, flank, FOOT, HALF, onScreen, pane, rearArch, screenZ, SILL, slice, steps, TAIL, tail, uAt, WING } from './shape';

const GATE = 0.5; // half width of the pair of rear doors
const BACK = 0.445; // the hardtop starts here, behind the door

const doorWindow = poly([[-0.318, 1.295, 0.035], [0.365, 1.295, 0.04], [0.365, 1.735, 0.05], [-0.232, 1.735, 0.035]]);
const sideWindow = rect(0.535, 1.305, 1.485, 1.735, 0.055);
const cornerWindow = rect(1.6, 1.305, uAt(0.57), 1.735, 0.075, 5);
const sealSide = rect(0.551, 1.321, 1.469, 1.719, 0.04, 2), sealCorner = rect(1.616, 1.321, uAt(0.57) - 0.016, 1.719, 0.06, 3); // rubber inside the panes
const gateWindow = rect(0.075, 1.305, 0.435, 1.735, 0.05);
const screen = poly([[-0.7, 1.3, 0.05], [0.7, 1.3, 0.05], [0.675, 1.75, 0.05], [-0.675, 1.75, 0.05]]);

/** Tub, doors, hardtop and windscreen. Returns the window panes. */
export function buildBody(kit: Kit, paint: Paint): Soup {
  const red = { color: paint.main, gloss: 0.5 }, white = { color: paint.second, gloss: 0.5 }, dark = { color: col.dark }, trim = { color: col.trim };
  const chrome = { color: col.chrome, gloss: 1 }, zinc = { color: col.zinc, gloss: 0.5 };
  const glass = new Soup();

  // ---- tub ---------------------------------------------------------------------------------------
  const end = uAt(GATE + 0.006), low = 0.63;
  const quarter: P2[] = [[BACK, SILL], ...rearArch(), [AXLE + 0.462, low], [end, low], [end, BELT], [BACK, BELT]];
  kit.both(around(panel(quarter, { depth: 0.05, bevel: 0.012 }), -0.05), red);
  // Rolled rim along the top of the tub.
  kit.both(around(panel(rect(BACK, BELT - 0.028, end, BELT + 0.004, 0.006, 2), { depth: 0.012, bevel: 0.005 }), -0.002), red);
  // Thin flares, running inwards as the wheel tub.
  kit.both(onSide(panel([...rearArch(0.034), ...rearArch(-0.006).reverse()], { depth: 0.3, bevel: 0.013, segments: 3, back: true }), WING - 0.3), red);
  kit.both(onSide(panel([...rearArch(0.006, 0.6), ...rearArch(-0.008, 0.6).reverse()], { depth: 0.24, back: true }), 0.538), dark);

  // Dark floor and inner walls behind the panels.
  const floor: P2[] = [[-0.63, 0.6], ...rearArch(0.02, 0.6), [AXLE + 0.48, 0.65], [TAIL - 0.05, 0.65], [TAIL - 0.05, 1.06], [-0.63, 1.06]];
  kit.add(onSide(panel(floor, { depth: 1.44, back: true }), -0.72), dark);
  kit.add(box(1.08, 0.3, 0.94, 0.01).move(0, 0.915, AXLE), dark);
  kit.both(around(panel([[BACK + 0.02, 1.0], [end - 0.02, 1.0], [end - 0.02, BELT + 0.02], [BACK + 0.02, BELT + 0.02]], { depth: 0.02, back: true }), -0.075), dark);
  kit.both(box(0.05, 0.62, 0.05, 0.004).move(HALF - 0.066, 0.91, BACK), dark);
  kit.add(box(1.28, 0.58, 0.05, 0.004).move(0, 0.95, TAIL - 0.08), dark);

  // Cowl: the full-width step between bonnet and windscreen, down to the sills.
  kit.add(onTop(panel(rect(-HALF, -0.625, HALF, -0.418, 0.02, 2), { depth: 1.215 - SILL, bevel: 0.028, segments: 3 }), SILL), red);
  kit.add(box(1.56, 0.03, 0.2, 0.004).move(0, SILL, -0.52), dark);
  // Vent flap and its hinges on top of the cowl.
  kit.add(onTop(panel(rect(-0.3, -0.6, 0.3, -0.51, 0.015, 2), { depth: 0.016, bevel: 0.007 }), 1.212), red);
  for (const x of [-0.2, 0.2]) kit.add(box(0.05, 0.012, 0.022, 0.004).move(x, 1.231, -0.514), zinc);
  // Louvred side vents in the cowl.
  for (let i = 0; i < 3; i++) kit.both(box(0.014, 0.014, 0.1, 0.005).move(HALF + 0.001, 0.98 + i * 0.032, -0.525), dark);

  // ---- doors -------------------------------------------------------------------------------------
  const front = (y: number) => screenZ(y) + 0.062;
  const door = poly([[-0.407, SILL + 0.02, 0.035], [0.434, SILL + 0.02, 0.06], [0.434, EAVE - 0.012, 0.012], [front(EAVE) - 0.002, EAVE - 0.012, 0.012], [-0.407, BELT]]);
  kit.both(flank(panel(door, { holes: [doorWindow], depth: 0.045, bevel: 0.012 }), HALF - 0.045), red);
  kit.both(flank(panel(grow(door, 0.015), { holes: [grow(doorWindow, -0.016)], depth: 0.02, back: true }), HALF - 0.07), dark);
  kit.both(flank(panel(rect(-0.147, 1.29, -0.12, 1.74), { depth: 0.022, bevel: 0.005 }), HALF - 0.045), dark); // quarterlight bar
  const doorPane = flank(pane(doorWindow), HALF - 0.036);
  glass.add(doorPane, doorPane.mirrored());
  // A pressed swage along the door and rear quarter, hinges, handle.
  kit.both(onSide(panel(rect(-0.375, 1.2, 0.4, 1.222, 0.01, 2), { depth: 0.012, bevel: 0.006 }), HALF - 0.004), red);
  for (const y of [0.76, 1.1]) {
    kit.both(onSide(panel(rect(-0.475, y - 0.03, -0.345, y + 0.03, 0.012, 2), { depth: 0.012, bevel: 0.005 }), HALF - 0.002), red);
    kit.both(rod(0.014, 0.075, 10).rotX(-Math.PI / 2).move(HALF + 0.012, y - 0.0375, -0.412), red);
  }
  kit.both(onSide(panel(rect(0.27, 1.105, 0.4, 1.155, 0.018, 3), { depth: 0.01, bevel: 0.004 }), HALF - 0.002), chrome);
  kit.both(tube(bend([[HALF, 1.13, 0.375], [HALF + 0.034, 1.13, 0.375], [HALF + 0.034, 1.125, 0.275]], 0.015, 2), [0.007, 0.012]), chrome);

  // ---- hardtop -----------------------------------------------------------------------------------
  const lid: P2[] = [[BACK, BELT + 0.012], [end, BELT + 0.012], [end, EAVE], [BACK, EAVE]];
  kit.both(around(panel(lid, { holes: [sideWindow, cornerWindow], depth: 0.04, bevel: 0.011 }), -0.048), white);
  kit.both(around(panel([[BACK - 0.005, BELT - 0.01], [end + 0.005, BELT - 0.01], [end + 0.005, EAVE], [BACK - 0.005, EAVE]], { holes: [sealSide, sealCorner], depth: 0.022, back: true }), -0.064), dark);
  kit.both(around(panel(rect(0.998, 1.31, 1.024, 1.73), { depth: 0.018, bevel: 0.004 }), -0.048), dark); // sliding pane
  for (const w of [sideWindow, cornerWindow]) { const p = around(pane(w), -0.044); glass.add(p, p.mirrored()); }

  // ---- rear doors --------------------------------------------------------------------------------
  kit.both(onRear(panel(rect(0.004, low, GATE, BELT, 0.012, 2), { depth: 0.05, bevel: 0.012 }), TAIL - 0.05), red);
  kit.both(tail(panel(rect(0.004, BELT + 0.012, GATE, EAVE, 0.012, 2), { holes: [gateWindow], depth: 0.04, bevel: 0.011 }), TAIL - 0.048), white);
  kit.both(tail(panel(rect(-0.001, BELT - 0.01, GATE + 0.02, EAVE), { holes: [grow(gateWindow, -0.016)], depth: 0.02, bevel: 0.004, back: true }), TAIL - 0.066), dark);
  const gatePane = tail(pane(gateWindow), TAIL - 0.044);
  glass.add(gatePane, gatePane.mirrored());
  for (const [y, style] of [[0.72, red], [1.1, red], [1.42, white], [1.7, white]] as const) {
    const z = TAIL - Math.max(0, y - BELT) * 0.075 + 0.004;
    kit.both(box(0.1, 0.045, 0.016, 0.005).move(GATE, y, z), style);
    kit.both(rod(0.013, 0.055, 10).rotX(-Math.PI / 2).move(GATE + 0.003, y - 0.0275, z + 0.01), style);
  }
  kit.add(box(0.05, 0.1, 0.02, 0.006).move(0.05, 1.17, TAIL + 0.006), zinc);
  kit.add(tube(bend([[0.05, 1.17, TAIL], [0.05, 1.17, TAIL + 0.04], [-0.06, 1.17, TAIL + 0.04]], 0.015, 2), [0.007, 0.012]), chrome);

  // Tail lamps: two round lenses on a pale plate.
  for (const s of [-1, 1]) {
    const x = s * 0.587;
    kit.add(onRear(panel(rect(x - 0.056, 0.72, x + 0.056, 0.985, 0.05, 5), { depth: 0.016, bevel: 0.006, segments: 2 }), TAIL - 0.003), zinc);
    for (const [y, r, color, tail] of [[0.915, 0.047, col.lamp, true], [0.8, 0.043, col.amber, false]] as const) {
      kit.add(onRear(lathe([[r + 0.006, 0], [r + 0.006, 0.02], [r, 0.026], [r - 0.004, 0.022]], 22).move(x, y, 0), TAIL + 0.01), { ...chrome, crease: 60 });
      kit.add(onRear(lathe([[r - 0.002, 0.012], [r - 0.004, 0.026], [r * 0.7, 0.036], [0, 0.041]], 22).move(x, y, 0), TAIL + 0.01), { color, gloss: 0.5, tail, crease: 60 });
    }
  }

  // Number plate on the left door.
  kit.add(onRear(panel(rect(-0.465, 0.745, -0.215, 0.875, 0.012, 2), { depth: 0.012, bevel: 0.004 }), TAIL), dark);
  kit.add(onRear(panel(rect(-0.455, 0.755, -0.225, 0.865, 0.01, 2), { depth: 0.006, bevel: 0.002 }), TAIL + 0.011), { color: col.white });
  for (const [x, w] of [[-0.42, 0.03], [-0.378, 0.03], [-0.315, 0.034], [-0.275, 0.018]]) kit.add(box(w, 0.052, 0.005, 0.001).move(x, 0.81, TAIL + 0.018), { color: 0x3c4a63 });

  // ---- roof --------------------------------------------------------------------------------------
  const hw = cabin(EAVE), z0 = screenZ(EAVE) - 0.018, z1 = TAIL - 0.048;
  const plan = (o: number) => grow(poly([[-hw, z0, 0.085], [hw, z0, 0.085], [hw, z1, CORNER - 0.03], [-hw, z1, CORNER - 0.03]], 5), o);
  kit.add(onTop(panel(plan(0.005), { depth: 0.02, back: true }), EAVE - 0.012), dark);
  kit.add(onTop(panel(plan(0.024), { depth: 0.02, bevel: 0.008, segments: 2, back: true }), EAVE - 0.004), white); // drip rail
  const crown = (s: Soup) => slice(slice(s, 0, steps(-0.52, 0.52, 4)), 2, steps(0, 1.5, 3)).map((x, y, z) => {
    const u = x / 0.76, v = (z - 0.73) / 1.2, k = Math.max(0, Math.min(1, (y - EAVE - 0.02) / 0.07));
    return [x, y + 0.034 * k * (1 - u * u) * (1 - v * v), z];
  });
  kit.add(crown(onTop(panel(plan(-0.002), { depth: 0.08, bevel: 0.062, segments: 4 }), EAVE + 0.012)), white);

  // ---- windscreen --------------------------------------------------------------------------------
  const across = (y0: number, y1: number, o: number, r = 0) => poly([[-cabin(y0) + o, y0, r], [cabin(y0) - o, y0, r], [cabin(y1) - o, y1, r], [-cabin(y1) + o, y1, r]]);
  kit.add(onScreen(panel(across(BELT - 0.005, EAVE - 0.002, 0.004, 0.02), { holes: [screen], depth: 0.05, bevel: 0.013, segments: 2, back: true }), -0.05), red);
  kit.add(onScreen(panel(across(BELT, EAVE - 0.01, 0.02), { holes: [grow(screen, -0.018)], depth: 0.02, bevel: 0.004, back: true }), -0.058), dark);
  glass.add(onScreen(pane(screen), -0.032));
  kit.add(box(1.5, 0.03, 0.05, 0.008).move(0, 1.222, FOOT + 0.022), dark); // rubber the frame rests on
  // Hinges it folds on.
  for (const x of [-0.56, 0.56]) {
    kit.add(onScreen(panel(rect(x - 0.045, BELT + 0.004, x + 0.045, BELT + 0.075, 0.012, 2), { depth: 0.014, bevel: 0.005 }), -0.002), red);
    kit.add(onTop(panel(rect(x - 0.045, FOOT - 0.09, x + 0.045, FOOT - 0.012, 0.012, 2), { depth: 0.014, bevel: 0.005 }), 1.212), red);
    kit.add(onSide(rod(0.018, 0.11, 12)).move(x - 0.055, BELT + 0.002, FOOT - 0.018), zinc);
    kit.add(onSide(rod(0.01, 0.13, 8)).move(x - 0.065, BELT + 0.002, FOOT - 0.018), chrome);
    for (const k of [-0.025, 0.025]) kit.add(onScreen(rod(0.008, 0.008, 6, 0.002).move(x + k, BELT + 0.052, 0), 0.01), zinc);
  }
  // Clamps that hold it up at the pillars.
  for (const s of [-1, 1]) kit.add(box(0.02, 0.05, 0.032, 0.006).move(s * (cabin(1.36) + 0.003), 1.36, screenZ(1.36) + 0.03), zinc);
  // Wipers hang from their motors at the top.
  for (const s of [-1, 1]) {
    const x = s * 0.33;
    kit.add(onScreen(panel(rect(x - 0.05, 1.757, x + 0.05, 1.803, 0.014, 2), { depth: 0.034, bevel: 0.01 }), -0.002), dark);
    kit.add(onScreen(tube([[x, 1.77, 0.028], [x - 0.09, 1.65, 0.012], [x - 0.17, 1.55, -0.004]], 0.0065, 6).map((a, b, c) => [a, b, c]), 0.012), dark);
    kit.add(onScreen(box(0.013, 0.34, 0.013, 0.004).rotZ(-0.62).move(x - 0.17, 1.55, 0), -0.018), dark);
  }

  // ---- side furniture ----------------------------------------------------------------------------
  // Round mirrors on bent arms.
  const mz = -0.3;
  kit.both(tube(bend([[HALF - 0.01, 1.255, mz], [HALF + 0.1, 1.27, mz - 0.02], [HALF + 0.125, 1.42, mz - 0.025]], 0.05, 4), 0.0085, 8), { ...chrome, crease: 60 });
  kit.both(onFront(lathe([[0.063, -0.012], [0.066, 0], [0.059, 0.02], [0.034, 0.032], [0, 0.036]], 18).move(HALF + 0.125, 1.44, 0), mz - 0.02), { ...chrome, crease: 60 });
  kit.both(onRear(lathe([[0.066, 0], [0.064, 0.008], [0.057, 0.01], [0.055, 0.006], [0, 0.006]], 18).move(HALF + 0.125, 1.44, 0), mz - 0.01), { color: 0x9fb0c4, gloss: 0.5, crease: 40 });
  // Fuel filler on the right.
  kit.add(onSide(lathe([[0.05, 0], [0.05, 0.012], [0.042, 0.018], [0.036, 0.018], [0.036, 0.034], [0.028, 0.04], [0, 0.04]], 20).move(0.56, 0.93, 0), HALF - 0.002), { ...zinc, crease: 45 });
  // Step plates below the doors.
  kit.both(onTop(panel(poly([[0.6, -0.2, 0.01], [0.86, -0.2, 0.04], [0.86, 0.2, 0.04], [0.6, 0.2, 0.01]]), { depth: 0.022, bevel: 0.007, back: true }), 0.485), trim);
  for (const z of [-0.13, 0.13]) kit.both(tube([[0.3, 0.62, z], [0.7, 0.6, z], [0.7, 0.49, z]], 0.014, 6), dark);
  for (const z of [-0.12, -0.04, 0.04, 0.12]) kit.both(box(0.16, 0.008, 0.02, 0.003).move(0.76, 0.51, z), { color: col.steel });

  buildInterior(kit, paint);
  return glass;
}

function buildInterior(kit: Kit, paint: Paint) {
  const seat = { color: col.vinyl }, dark = { color: 0x24212a };
  for (const x of [-0.34, 0.34]) {
    kit.add(box(0.46, 0.13, 0.44, 0.04).move(x, 1.13, 0.06), seat);
    kit.add(box(0.44, 0.42, 0.1, 0.04).rotX(0.14).move(x, 1.36, 0.3), seat);
  }
  // Fold-up benches along the sides at the back.
  for (const s of [-1, 1]) {
    kit.add(box(0.26, 0.09, 0.95, 0.03).move(s * 0.55, 1.17, 1.15), seat);
    kit.add(box(0.07, 0.24, 0.95, 0.03).move(s * 0.68, 1.36, 1.15), seat);
  }
  kit.add(box(1.44, 0.2, 0.16, 0.03).move(0, 1.2, -0.35), { color: paint.main, gloss: 0.5 }); // painted metal dash
  kit.add(box(0.3, 0.1, 0.03, 0.01).move(-0.34, 1.24, -0.262), dark);
  for (const x of [0.02, 0.12]) kit.add(rod(0.018, 0.02, 8).move(x, 1.23, -0.272), { color: col.chrome, gloss: 1 });
  const ring: P3[] = circle(0.185, 18).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.012, 6, [0, 0, 1], true).add(box(0.36, 0.022, 0.014, 0.005), box(0.022, 0.18, 0.014, 0.005).move(0, -0.09, 0), rod(0.04, 0.03, 12));
  kit.add(wheel.rotX(-0.5).move(-0.34, 1.36, -0.14), dark);
  kit.add(rod(0.016, 0.2, 8).rotX(-0.5).move(-0.34, 1.27, -0.3), dark);
  kit.add(tube([[0.02, 1.05, -0.12], [0.03, 1.3, -0.08]], 0.009, 6), dark);
  kit.add(lathe([[0, -0.024], [0.018, -0.018], [0.025, 0], [0.018, 0.018], [0, 0.024]], 10).move(0.03, 1.31, -0.08), dark);
}
