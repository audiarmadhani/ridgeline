import { bend, box, circle, grow, Kit, lathe, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import { arch, around, AXLE, BELT, cabin, col, EAVE, FLARE, flank, FOOT, HALF, LIP, onScreen, over, pane, screenZ, SILL, slice, steps, TAIL, tail, uAt } from './shape';

const GATE = 0.585; // half width of the swing gate
const DOOR0 = -0.498, DOOR1 = 0.44, BACK = 0.455; // door's shut lines, front edge of the rear quarter
const LOW = 0.68; // lower edge of the tub behind the wheels
const BAY = 0.87; // floor behind the seats

/** Leading edge of the door, just behind the windscreen frame. */
const front = (y: number) => screenZ(y) + 0.066;
const doorWindow = poly([[-0.485, 1.302, 0.03], [0.385, 1.302, 0.035], [0.385, 1.712, 0.045], [-0.325, 1.712, 0.03]], 3);
const screen = poly([[-0.7, 1.322, 0.05], [0.7, 1.322, 0.05], [0.655, 1.735, 0.05], [-0.655, 1.735, 0.05]]);

/** Tub, doors, windscreen, cage and roof. Returns the window panes. */
export function buildBody(kit: Kit, paint: Paint): Soup {
  const red = { color: paint.main, gloss: 0.5 }, top = { color: paint.second }, dark = { color: col.dark }, trim = { color: col.trim }, plastic = { color: col.plastic };
  const glass = new Soup();

  // ---- tub ---------------------------------------------------------------------------------------
  const end = uAt(GATE + 0.006);
  const quarter: P2[] = [[BACK, SILL], ...arch(AXLE, 0, SILL, LOW), [end, LOW], [end, BELT], [BACK, BELT]];
  kit.both(around(panel(quarter, { depth: 0.04, bevel: 0.012 }), -0.04), red);
  // Rolled top edge, and a pressed line under it that carries on across the door.
  kit.both(around(panel(rect(BACK, BELT - 0.03, end, BELT + 0.006), { depth: 0.012, bevel: 0.005 }), -0.002), red);
  kit.both(onSide(panel(rect(0.475, 1.15, 1.74, 1.172, 0.01, 2), { depth: 0.012, bevel: 0.006 }), HALF - 0.004), red);
  kit.both(onSide(panel(rect(-0.47, 1.15, 0.41, 1.172, 0.01, 2), { depth: 0.012, bevel: 0.006 }), HALF - 0.004), red);

  // Rear fenders: a square black shelf standing well away from the tub, dark underneath.
  kit.both(onSide(panel([...arch(AXLE, LIP, SILL, LOW), ...arch(AXLE, 0, SILL, LOW).reverse()], { depth: FLARE - 0.7, bevel: 0.02, segments: 3, back: true }), 0.7), plastic);
  kit.both(onSide(panel([...arch(AXLE, 0.004, SILL, LOW), ...arch(AXLE, -0.007, SILL, LOW).reverse()], { depth: 0.44, back: true }), 0.488), dark);
  kit.both(onSide(panel(arch(AXLE, 0.004, 0.8), { depth: 0.012, back: true }), 0.482), dark); // inner wall of the wheel house
  kit.both(onSide(panel(rect(1.49, 1.058, 1.555, 1.086, 0.008, 2), { depth: 0.012, bevel: 0.004 }), FLARE - 0.008), { color: col.lamp, gloss: 0.5 });

  // Floors and inner walls. The tub is open behind the seats, so it is finished inside.
  kit.add(box(1.48, 0.07, 1.42, 0.004).move(0, 0.655, -0.01), dark);
  kit.add(box(0.98, 0.07, 1.33, 0.004).move(0, BAY - 0.035, 1.135), plastic);
  kit.add(box(1.48, 0.25, 0.03, 0.004).move(0, 0.75, 0.482), dark);
  kit.both(box(0.24, 0.024, 0.95, 0.01).move(0.6, 1.068, AXLE), plastic); // wheel house lids
  kit.both(onSide(panel([[BACK + 0.005, 0.7], ...arch(AXLE, 0.004, 0.7), [TAIL - 0.03, 0.7], [TAIL - 0.03, BELT - 0.012], [BACK + 0.005, BELT - 0.012]], { depth: 0.03, back: true }), 0.705), dark);
  kit.add(box(1.46, BELT - 0.72, 0.03, 0.004).move(0, 0.7 + (BELT - 0.72) / 2, TAIL - 0.062), dark);
  kit.add(box(1.46, 0.06, 0.07, 0.004).move(0, LOW + 0.03, TAIL - 0.075), dark);
  kit.both(box(0.075, 0.018, TAIL - 0.09 - BACK, 0.006).move(0.735, BELT + 0.004, (TAIL - 0.09 + BACK) / 2), trim); // bed rails
  kit.add(box(1.2, 0.018, 0.05, 0.006).move(0, BELT + 0.004, TAIL - 0.052), trim);
  for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) kit.add(box(0.05, 0.012, 1.2, 0.005).move(x, BAY + 0.003, 1.12), trim);

  // Cowl: one block between bonnet and doors, its front following the wheel opening.
  const cowl: P2[] = [[-0.51, SILL], [-0.684, SILL], [-0.745, 0.81], [-0.745, BELT], [-0.51, BELT]];
  kit.both(slice(onSide(panel(poly(cowl.map(([z, y]) => [z, y, y === BELT ? 0.012 : 0]), 2), { depth: HALF, bevel: 0.014, segments: 2 })), 1, [0.74, 0.86, 1])
    .map((x, y, z) => [x * (1 - (0.05 * Math.min(1, Math.max(0, -0.52 - z))) / 0.225 - over(y) / HALF), y, z]), red);
  // Its front and foot are dark inside the wheel opening.
  kit.both(onSide(panel([[-0.66, SILL - 0.004], [-0.692, SILL - 0.004], [-0.752, 0.808], [-0.752, 1.07], [-0.735, 1.07], [-0.735, 0.81]], { depth: HALF - 0.02 }), 0), dark);
  // Air intake in front of the glass.
  kit.add(onTop(panel(poly([[-0.62, -0.735, 0.015], [0.62, -0.735, 0.015], [0.64, -0.652, 0.015], [-0.64, -0.652, 0.015]], 2), { depth: 0.012, bevel: 0.005 }), BELT - 0.002), trim);
  for (let i = -2; i <= 2; i++) kit.add(box(0.2, 0.006, 0.012, 0.002).move(i * 0.225, BELT + 0.011, -0.69), dark);
  // Vent behind the front wheel.
  kit.both(onSide(panel(poly([[-0.695, 1.04, 0.012], [-0.705, 0.94, 0.012], [-0.6, 0.94, 0.012], [-0.6, 1.04, 0.012]], 2), { depth: 0.022, bevel: 0.006 }), 0.748), trim);
  for (const y of [0.966, 0.99, 1.014]) kit.both(box(0.01, 0.01, 0.075, 0.003).move(0.771, y, -0.65), { color: 0x131217 });

  // ---- doors -------------------------------------------------------------------------------------
  const head = EAVE - 0.03;
  const door = poly([[DOOR0, SILL + 0.03, 0.03], [DOOR1, SILL + 0.03, 0.07], [DOOR1, head, 0.018], [front(head), head, 0.014], [front(BELT + 0.012), BELT + 0.012], [DOOR0, BELT + 0.012]]);
  kit.both(flank(panel(door, { holes: [doorWindow], depth: 0.045, bevel: 0.012 }), HALF - 0.045), red);
  kit.both(flank(panel(grow(door, 0.012), { holes: [grow(doorWindow, -0.016)], depth: 0.022, back: true }), HALF - 0.068), dark);
  kit.both(flank(panel(rect(DOOR0 - 0.02, SILL, BACK + 0.01, SILL + 0.024, 0.006, 2), { depth: 0.04, bevel: 0.008 }), HALF - 0.042), red); // sill
  const doorPane = flank(pane(doorWindow), HALF - 0.036);
  glass.add(doorPane, doorPane.mirrored());
  // Two bare hinges a side, bolted on.
  for (const y of [0.83, 1.09]) {
    const x = HALF - over(y);
    kit.both(onSide(panel(poly([[-0.6, y - 0.026, 0.012], [-0.505, y - 0.034, 0.008], [-0.405, y - 0.026, 0.02], [-0.405, y + 0.026, 0.02], [-0.505, y + 0.034, 0.008], [-0.6, y + 0.026, 0.012]], 2), { depth: 0.03, bevel: 0.007 }), x - 0.016), red);
    kit.both(rod(0.017, 0.09, 12).rotX(-Math.PI / 2).move(x + 0.014, y - 0.045, -0.504), red);
    for (const z of [-0.572, -0.44]) kit.both(onSide(rod(0.0095, 0.01, 6, 0.002)).move(x + 0.011, y, z), { color: col.steel });
  }
  // Pull handles.
  kit.both(onSide(panel(rect(0.245, 1.075, 0.405, 1.13, 0.022, 3), { depth: 0.01, bevel: 0.004 }), HALF - 0.003), dark);
  kit.both(tube(bend([[HALF, 1.103, 0.255], [HALF + 0.032, 1.103, 0.268], [HALF + 0.032, 1.103, 0.382], [HALF, 1.103, 0.395]], 0.018, 3), [0.016, 0.009]), red);

  // ---- swing gate --------------------------------------------------------------------------------
  kit.add(tail(panel(rect(-GATE, LOW + 0.02, GATE, BELT, 0.025, 3), { depth: 0.045, bevel: 0.012 }), TAIL - 0.045), red);
  kit.add(tail(panel(rect(-GATE - 0.008, LOW + 0.01, GATE + 0.008, BELT - 0.004), { depth: 0.02, back: true }), TAIL - 0.055), dark);
  for (const y of [0.83, 1.13]) {
    const z = TAIL - over(y);
    kit.add(onRear(panel(poly([[0.4, y - 0.024, 0.018], [0.59, y - 0.034, 0.008], [0.65, y - 0.03, 0.01], [0.65, y + 0.03, 0.01], [0.59, y + 0.034, 0.008], [0.4, y + 0.024, 0.018]], 2), { depth: 0.022, bevel: 0.006 }), z - 0.004), red);
    kit.add(rod(0.016, 0.085, 12).rotX(-Math.PI / 2).move(0.592, y - 0.0425, z + 0.016), red);
  }
  kit.add(onRear(panel(rect(-0.565, 1.155, -0.425, 1.205, 0.02, 3), { depth: 0.01, bevel: 0.004 }), TAIL - 0.002), dark);
  // Square lamps on the corners.
  for (const s of [-1, 1]) {
    const x = s * 0.703, z = TAIL - 0.095;
    kit.add(onRear(panel(rect(x - 0.068, 0.935, x + 0.068, 1.165, 0.022, 3), { depth: 0.135, bevel: 0.012, segments: 2, back: true }), z), trim);
    const ring = rect(x - 0.056, 0.948, x + 0.056, 1.152, 0.018, 3), eye = rect(x - 0.031, 1.0, x + 0.031, 1.1, 0.01, 2);
    kit.add(onRear(panel(ring, { holes: [eye], depth: 0.016, bevel: 0.006, segments: 2 }), z + 0.131), { color: col.lamp, gloss: 0.5, tail: true });
    kit.add(onRear(panel(rect(x - 0.03, 1.052, x + 0.03, 1.099, 0.006, 2), { depth: 0.006, bevel: 0.003 }), z + 0.133), { color: col.amber, gloss: 0.5 });
    kit.add(onRear(panel(rect(x - 0.03, 1.001, x + 0.03, 1.048, 0.006, 2), { depth: 0.006, bevel: 0.003 }), z + 0.133), { color: col.lens, gloss: 0.5 });
  }
  // Number plate low on the left.
  kit.add(onRear(panel(rect(-0.565, 0.735, -0.315, 0.86, 0.012, 2), { depth: 0.024, bevel: 0.004 }), TAIL - 0.022), dark);
  kit.add(onRear(panel(rect(-0.555, 0.745, -0.325, 0.85, 0.01, 2), { depth: 0.005, bevel: 0.002 }), TAIL + 0.002), { color: col.lens });
  for (const [x, w] of [[-0.52, 0.03], [-0.478, 0.03], [-0.415, 0.034], [-0.375, 0.018]]) kit.add(box(w, 0.05, 0.005, 0.001).move(x, 0.797, TAIL + 0.0075), { color: 0x3c4a63 });

  // ---- windscreen: a frame of its own, hinged on the cowl -----------------------------------------
  const across = (y0: number, y1: number, o: number, r = 0) => poly([[-cabin(y0) + o, y0, r], [cabin(y0) - o, y0, r], [cabin(y1) - o, y1, r], [-cabin(y1) + o, y1, r]]);
  kit.add(onScreen(panel(across(BELT + 0.004, EAVE - 0.004, 0.004, 0.022), { holes: [screen], depth: 0.05, bevel: 0.013, segments: 2, back: true }), -0.05), red);
  kit.add(onScreen(panel(across(BELT + 0.01, EAVE - 0.012, 0.02), { holes: [grow(screen, -0.018)], depth: 0.02, bevel: 0.004, back: true }), -0.058), dark);
  glass.add(onScreen(pane(screen), -0.032));
  kit.add(box(1.5, 0.03, 0.05, 0.008).move(0, BELT + 0.002, FOOT + 0.024), dark);
  for (const x of [-0.66, 0.66]) {
    kit.add(onScreen(panel(rect(x - 0.04, BELT + 0.012, x + 0.04, BELT + 0.066, 0.012, 2), { depth: 0.014, bevel: 0.005 }), -0.002), red);
    kit.add(onTop(panel(rect(x - 0.04, FOOT - 0.085, x + 0.04, FOOT - 0.012, 0.012, 2), { depth: 0.014, bevel: 0.005 }), BELT - 0.002), red);
    kit.add(onSide(rod(0.016, 0.1, 12)).move(x - 0.05, BELT + 0.013, FOOT - 0.012), trim);
    for (const k of [-0.022, 0.022]) kit.add(onScreen(rod(0.0075, 0.008, 6, 0.002).move(x + k, BELT + 0.044, 0), 0.01), { color: col.steel });
  }
  // Wipers asleep along the foot of the glass, both the same way.
  for (const x of [-0.42, 0.14]) {
    kit.add(onTop(rod(0.016, 0.03, 10)).move(x, BELT + 0.005, FOOT - 0.03), dark);
    kit.add(onScreen(tube([[x, 1.262, 0.024], [x + 0.12, 1.315, 0.022], [x + 0.26, 1.352, 0.004]], 0.007, 6)), dark);
    kit.add(onScreen(box(0.44, 0.015, 0.014, 0.004).rotZ(0.06).move(x + 0.25, 1.352, -0.01)), dark);
  }

  // ---- square mirrors on the doors ---------------------------------------------------------------
  const mz = -0.4, mx = HALF + 0.13;
  kit.both(tube(bend([[cabin(1.29) - 0.01, 1.285, mz], [HALF + 0.05, 1.29, mz - 0.01], [mx, 1.33, mz - 0.01]], 0.03, 3), [0.022, 0.014]), trim);
  kit.both(onRear(panel(rect(mx - 0.09, 1.31, mx + 0.09, 1.465, 0.035, 4), { depth: 0.07, bevel: 0.022, segments: 3, back: true })).map((x, y, z) => [x, y, -z]).flip().move(0, 0, mz + 0.03), trim);
  kit.both(onRear(panel(rect(mx - 0.078, 1.322, mx + 0.078, 1.453, 0.026, 3), { depth: 0.004 }), mz + 0.029), { color: 0x9fb0c4, gloss: 0.5 });

  // Fuel filler on the left, ahead of the wheel.
  kit.add(onSide(lathe([[0.062, 0], [0.062, 0.01], [0.054, 0.016], [0.046, 0.016], [0.046, 0.03], [0.038, 0.036], [0, 0.036]], 22).move(0.6, 0.98, 0), HALF - 0.002).mirrored(), { ...trim, crease: 45 });
  kit.add(box(0.012, 0.016, 0.07, 0.004).move(-HALF - 0.036, 0.98, 0.6), dark);

  // Rock rails.
  kit.both(box(0.075, 0.07, 1.28, 0.016).move(0.795, 0.575, 0), trim);
  for (const z of [-0.5, 0, 0.5]) kit.both(box(0.46, 0.04, 0.06, 0.008).move(0.55, 0.585, z), dark);
  for (const z of [-0.36, 0.36]) kit.both(box(0.055, 0.008, 0.3, 0.003).move(0.798, 0.612, z), { color: col.steel });

  roof(kit, top);
  cage(kit);
  interior(kit, paint);
  return glass;
}

/** Hard panels: two over the front seats, one over the back, with a lip round the edge. No sides behind the doors. */
function roof(kit: Kit, top: { color: number }) {
  const hw = cabin(EAVE) + 0.008, z0 = screenZ(EAVE) - 0.024, z1 = 1.63, split = 0.42, base = EAVE - 0.018;
  const crown = (s: Soup) => slice(slice(s, 0, steps(-0.52, 0.52, 4)), 2, [-0.1, 0.75, 1.1, 1.4]).map((x, y, z) => {
    const k = Math.max(0, Math.min(1, (y - base - 0.03) / 0.03)), v = (z - 0.6) / 1.25;
    return [x, y + 0.03 * k * (1 - (x / 0.76) ** 2) * (1 - v * v * 0.7), z];
  });
  const plan = (o: number) => grow(poly([[-hw, z0, 0.07], [hw, z0, 0.07], [hw, z1, 0.1], [-hw, z1, 0.1]], 4), o);
  kit.add(onTop(panel(plan(0.008), { depth: 0.032, bevel: 0.012, segments: 2, back: true }), base), top);
  kit.both(crown(onTop(panel(poly([[0.004, z0 + 0.006, 0.01], [hw - 0.004, z0 + 0.006, 0.06], [hw - 0.004, split, 0.02], [0.004, split, 0.01]], 3), { depth: 0.066, bevel: 0.028, segments: 3 }), base)), top);
  kit.add(crown(onTop(panel(poly([[-hw + 0.004, split + 0.008, 0.02], [hw - 0.004, split + 0.008, 0.02], [hw - 0.004, z1 - 0.004, 0.09], [-hw + 0.004, z1 - 0.004, 0.09]], 4), { depth: 0.066, bevel: 0.028, segments: 3 }), base)), top);
  // Two shallow ribs down the rear panel, and catches on the header rail.
  for (const x of [-0.36, 0.36]) kit.add(crown(onTop(panel(rect(x - 0.05, 0.56, x + 0.05, 1.46, 0.045, 2), { depth: 0.012, bevel: 0.008 }), base + 0.062)), top);
  kit.both(box(0.05, 0.022, 0.07, 0.006).move(0.3, base - 0.012, z0 + 0.11), { color: col.steel });
}

/** Padded roll cage: a loop down each side, the hoop behind the seats and a bar across the back. */
function cage(kit: Kit) {
  const bar = { color: 0x3b3843, crease: 60 }, pad = { color: 0x26242b, crease: 60 }, y = 1.728;
  kit.both(tube(bend([[0.685, 1.24, -0.52], [0.61, y, -0.325], [0.61, y, 1.5], [0.66, 1.2, 1.69], [0.66, 1.075, 1.69]], 0.11, 4), 0.029, 8), bar);
  kit.add(tube(bend([[-0.655, 0.68, 0.5], [-0.655, 1.3, 0.5], [-0.605, y, 0.5], [0.605, y, 0.5], [0.655, 1.3, 0.5], [0.655, 0.68, 0.5]], 0.12, 4), 0.029, 8), bar);
  kit.add(onSide(rod(0.027, 1.22, 10)).move(-0.61, y, 1.49), bar);
  // braces from the hoop down to the wheel houses
  kit.both(tube([[0.62, 1.68, 0.53], [0.64, 1.09, 1.08]], 0.022, 8), bar);
  for (const [a, b] of [[-0.2, 0.36], [0.62, 1.36]]) kit.both(rod(0.04, b - a, 10, 0.01).move(0.61, y, a), pad);
  kit.add(onSide(rod(0.04, 0.9, 10, 0.01)).move(-0.45, y, 0.5), pad);
  // feet
  kit.both(box(0.1, 0.014, 0.1, 0.004).move(0.655, 1.086, 1.66), { color: col.steel });
  kit.both(box(0.075, 0.014, 0.1, 0.004).move(0.64, 1.086, 1.08), { color: col.steel });
}

function interior(kit: Kit, paint: Paint) {
  const seat = { color: col.seat }, dark = { color: 0x24212a }, piping = { color: paint.main };
  for (const x of [-0.35, 0.35]) {
    kit.add(box(0.46, 0.14, 0.48, 0.045).move(x, 0.98, 0.06), seat);
    kit.add(box(0.38, 0.22, 0.4, 0.02).move(x, 0.8, 0.07), dark);
    kit.add(box(0.44, 0.52, 0.12, 0.045).rotX(0.17).move(x, 1.27, 0.32), seat);
    kit.add(box(0.24, 0.14, 0.09, 0.035).rotX(0.17).move(x, 1.585, 0.375), seat);
    for (const s of [-0.13, 0.13]) kit.add(box(0.012, 0.44, 0.014, 0.004).rotX(0.17).move(x + s, 1.28, 0.258), piping);
  }
  // Dash with a painted band, centre screen, vents and a grab bar.
  kit.add(box(1.46, 0.14, 0.2, 0.03).move(0, 1.215, -0.44), dark);
  kit.add(box(1.44, 0.075, 0.04, 0.012).move(0, 1.175, -0.335), { color: paint.main, gloss: 0.5 });
  kit.add(box(0.28, 0.13, 0.05, 0.012).move(0, 1.22, -0.335), dark);
  kit.add(box(0.22, 0.085, 0.006, 0.002).move(0, 1.228, -0.307), { color: 0x5b7f99 });
  for (const x of [-0.62, -0.18, 0.2, 0.62]) kit.add(rod(0.034, 0.02, 12).move(x, 1.225, -0.34), { color: col.steel });
  kit.add(box(0.32, 0.09, 0.05, 0.02).move(-0.35, 1.275, -0.35), dark);
  kit.add(tube(bend([[0.24, 1.16, -0.32], [0.24, 1.18, -0.27], [0.5, 1.18, -0.27], [0.5, 1.16, -0.32]], 0.02, 2), 0.011, 6), dark);
  const ring: P3[] = circle(0.18, 18).map(([a, b]) => [a, b, 0]);
  const wheel = tube(ring, 0.014, 6, [0, 0, 1], true).add(box(0.35, 0.026, 0.014, 0.005), box(0.026, 0.17, 0.014, 0.005).move(0, -0.09, 0), rod(0.045, 0.03, 12));
  kit.add(wheel.rotX(-0.42).move(-0.35, 1.29, -0.17), dark);
  kit.add(rod(0.018, 0.2, 8).rotX(-0.42).move(-0.35, 1.21, -0.35), dark);
  // Console with two levers.
  kit.add(box(0.2, 0.24, 0.7, 0.03).move(0, 0.82, 0.05), dark);
  for (const [x, z, h] of [[0.02, -0.12, 0.2], [-0.05, 0.0, 0.13]]) {
    kit.add(tube([[x, 0.92, z], [x, 0.94 + h, z + 0.03]], 0.009, 6), dark);
    kit.add(lathe([[0, -0.024], [0.018, -0.018], [0.025, 0], [0.018, 0.018], [0, 0.024]], 10).move(x, 0.95 + h, z + 0.03), dark);
  }
}
