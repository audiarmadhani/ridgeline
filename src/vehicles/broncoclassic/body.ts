import { bend, box, circle, grow, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import {
  A, across, arch, AXLE, B, BELT, col, CREASE, EAVE, flank, HALF, legZ, NOSE, onGate, onScreen, pane, rearZ, ROOF, screenZ, SILL, slice, SPARE, steps, TAIL, wide,
} from './shape';

const Y0 = 1.262, Y1 = 1.715;
const post = (y: number) => screenZ(y) + 0.062; // where the door frame meets the windscreen frame
const doorWindow = poly([[post(Y0) + 0.075, Y0, 0.03], [B - 0.055, Y0, 0.03], [B - 0.055, Y1, 0.04], [post(Y1) + 0.055, Y1, 0.03]]);
const sideWindow = rect(B + 0.085, Y0 + 0.01, 1.66, Y1, 0.06, 5);
const gateWindow = poly([[-0.6, Y0 + 0.02, 0.06], [0.6, Y0 + 0.02, 0.06], [0.57, Y1, 0.06], [-0.57, Y1, 0.06]], 5);
const screen = across(1.275, 1.72, 0.072, 0.045);

/** Tub, doors, hardtop and windscreen. Returns the window panes. */
export function buildBody(kit: Kit, paint: Paint): Soup {
  const body = { color: paint.main, gloss: 0.5 }, white = { color: paint.second, gloss: 0.5 }, dark = { color: col.dark }, chrome = { color: col.chrome, gloss: 1, crease: 60 };
  const glass = new Soup();
  const r = arch(AXLE), low = 0.64;

  // ---- flanks ------------------------------------------------------------------------------------
  const quarter: P2[] = [[B + 0.004, SILL], [legZ(r, SILL, true), SILL], ...r.slice(1, -1), [legZ(r, low, false), low], [TAIL - 0.05, low], [TAIL - 0.05, BELT], [B + 0.004, BELT]];
  kit.both(flank(panel(quarter, { depth: 0.055, bevel: 0.016, segments: 3 }), -0.055), body);
  const door = poly([[A + 0.004, SILL + 0.008, 0.02], [B - 0.004, SILL + 0.008, 0.03], [B - 0.004, EAVE - 0.012, 0.014], [post(EAVE - 0.012), EAVE - 0.012, 0.014], [A + 0.004, BELT + (A + 0.004 - post(BELT)) / 0.37]]);
  kit.both(flank(panel(door, { holes: [doorWindow], depth: 0.05, bevel: 0.012, segments: 2 }), -0.05), body);
  kit.both(flank(panel(grow(door, 0.013), { holes: [grow(doorWindow, -0.016)], depth: 0.02, back: true }), -0.074), dark);
  // The pillar in front of the door's upright edge.
  kit.both(flank(panel([[screenZ(1.15) + 0.03, 1.15], [A - 0.005, 1.15], [A - 0.005, BELT + (A - 0.005 - post(BELT)) / 0.37 - 0.004], [post(BELT) - 0.03, BELT]], { depth: 0.045 }), -0.048), body);
  // The crease: a pressed line from the front lamps to the tail, broken at the door.
  for (const [a, b] of [[NOSE + 0.07, A - 0.02], [A + 0.02, B - 0.02], [B + 0.02, TAIL - 0.07]]) kit.both(flank(panel(rect(a, CREASE - 0.016, b, CREASE + 0.013, 0.004, 1), { depth: 0.013, bevel: 0.011, segments: 2 }), -0.003), body);
  // Rolled lips round the wheel openings, and dark liners behind them.
  for (const c of [-AXLE, AXLE]) {
    kit.both(onSide(panel([...arch(c, 0.03, 0.645), ...arch(c, -0.004, 0.645).reverse()], { depth: 0.06, bevel: 0.013, segments: 3, back: true }), HALF + 0.018 - 0.06), body);
    kit.both(onSide(panel([...arch(c, 0.014, 0.57), ...arch(c, -0.002, 0.57).reverse()], { depth: 0.24, back: true }), HALF - 0.252), dark);
  }
  // Dark tub that fills the body behind the panels.
  const tub: P2[] = [[NOSE + 0.08, 0.6], ...arch(-AXLE, 0.012, 0.6), [-0.62, 0.55], [0.62, 0.55], ...arch(AXLE, 0.012, 0.6), [TAIL - 0.07, 0.62], [TAIL - 0.07, 1.08], [NOSE + 0.08, 1.08]];
  kit.add(onSide(panel(tub, { depth: 1.56, back: true }), -0.78), dark);
  for (const z of [A, B]) kit.both(flank(panel(rect(z - 0.008, SILL + 0.01, z + 0.008, BELT - 0.01), { depth: 0.02 }), -0.045), dark);
  // Rolled rim along the top of the tub, with the seam of the hardtop above it.
  kit.both(flank(panel(rect(B + 0.012, BELT - 0.026, TAIL - 0.06, BELT - 0.002, 0.005, 1), { depth: 0.012, bevel: 0.006 }), -0.002), body);

  // ---- hardtop sides -----------------------------------------------------------------------------
  const side: P2[] = [[B + 0.006, BELT + 0.008], [rearZ(BELT) - 0.05, BELT + 0.008], [rearZ(EAVE) - 0.05, EAVE], [B + 0.006, EAVE]];
  kit.both(flank(panel(side, { holes: [sideWindow], depth: 0.045, bevel: 0.012, segments: 2 }), -0.052), white);
  kit.both(flank(panel([[B - 0.004, 1.12], [TAIL - 0.08, 1.12], [TAIL - 0.1, EAVE], [B - 0.004, EAVE]], { holes: [grow(sideWindow, -0.018)], depth: 0.02, back: true }), -0.078), dark);
  for (const w of [doorWindow, sideWindow]) { const p = flank(pane(w), -0.057 - (w === sideWindow ? 0.006 : 0)); glass.add(p, p.mirrored()); }
  kit.both(flank(panel(rect(-0.292, Y0 - 0.005, -0.27, Y1 + 0.005), { depth: 0.024, bevel: 0.005 }), -0.056), chrome); // quarterlight bar

  // ---- tail --------------------------------------------------------------------------------------
  const G = 0.615;
  const corner = poly([[G + 0.006, low], [HALF - 0.003, low], [HALF - 0.003, CREASE], [wide(BELT) - 0.003, BELT], [G + 0.006, BELT]]);
  kit.both(onRear(panel(corner, { depth: 0.055, bevel: 0.024, segments: 4, back: true }), TAIL - 0.055), body);
  kit.add(onRear(panel(rect(-G, low, G, BELT, 0.015, 2), { depth: 0.05, bevel: 0.012, segments: 2, back: true }), TAIL - 0.055), body);
  kit.add(onRear(panel(rect(-G + 0.06, low + 0.06, G - 0.06, BELT - 0.085, 0.035), { depth: 0.012, bevel: 0.01, segments: 2 }), TAIL - 0.007), body); // pressed field
  kit.both(onRear(panel(rect(G - 0.004, low + 0.01, G + 0.01, BELT - 0.01), { depth: 0.02 }), TAIL - 0.04), dark);
  kit.add(box(1.6, 0.54, 0.05, 0.002).move(0, 0.91, TAIL - 0.08), dark);
  kit.add(onGate(panel(across(BELT + 0.008, EAVE, 0.005), { holes: [gateWindow], depth: 0.05, bevel: 0.014, segments: 3, back: true }), -0.052), white);
  kit.add(onGate(panel(across(1.12, EAVE, 0.03), { holes: [grow(gateWindow, -0.018)], depth: 0.02, back: true }), -0.074), dark);
  glass.add(onGate(pane(gateWindow), -0.062));
  kit.both(onGate(panel(rect(0.655, BELT + 0.02, 0.662, EAVE - 0.01), { depth: 0.002 }), -0.003), dark); // edges of the lifting half
  kit.both(box(0.075, 0.03, 0.025, 0.007).move(0.48, EAVE - 0.012, rearZ(EAVE) + 0.008), chrome);
  // Handles: a lever on the gate, a latch on the glass frame.
  kit.add(onRear(panel(rect(-0.09, 1.135, 0.03, 1.18, 0.012, 2), { depth: 0.012, bevel: 0.004 }), TAIL - 0.007), chrome);
  kit.add(box(0.1, 0.018, 0.02, 0.006).move(-0.03, 1.158, TAIL + 0.016), chrome);

  // Tall lamps in bright frames, reversing lamp at the foot.
  const frame = rect(0.69, 0.75, 0.802, 1.02, 0.024, 3), lensHole = rect(0.704, 0.764, 0.788, 1.006, 0.01, 2);
  kit.both(onRear(panel(frame, { holes: [lensHole], depth: 0.034, bevel: 0.006, segments: 2 }), TAIL - 0.004), chrome);
  kit.both(onRear(panel(rect(0.7, 0.822, 0.792, 1.01, 0.012, 2), { depth: 0.026, bevel: 0.01, segments: 2 }), TAIL - 0.003), { color: col.lamp, gloss: 0.5, tail: true });
  kit.both(onRear(panel(rect(0.7, 0.76, 0.792, 0.816, 0.01, 2), { depth: 0.024, bevel: 0.008, segments: 2 }), TAIL - 0.003), { color: 0xf4efe2, gloss: 0.5 });
  // Plate, low on the left.
  kit.add(onRear(panel(rect(-0.57, 0.655, -0.27, 0.775, 0.012, 2), { depth: 0.014, bevel: 0.004 }), TAIL - 0.004), dark);
  kit.add(onRear(panel(rect(-0.558, 0.667, -0.282, 0.763, 0.008, 2), { depth: 0.006, bevel: 0.002 }), TAIL + 0.009), { color: 0xe6dcc6 });

  // ---- roof --------------------------------------------------------------------------------------
  const hw = wide(EAVE), zf = screenZ(EAVE) - 0.022, zr = rearZ(EAVE) + 0.004;
  const plan = (o: number): P2[] => grow(poly([[-hw, zf, 0.07], [hw, zf, 0.07], [hw, zr, 0.07], [-hw, zr, 0.07]], 4), o);
  kit.add(onTop(panel(plan(0), { depth: 0.014, back: true }), EAVE - 0.012), dark);
  kit.add(onTop(panel(plan(0.021), { depth: 0.02, bevel: 0.008, segments: 2, back: true }), EAVE - 0.002), white); // drip rail
  const crown = (s: Soup) => slice(slice(s, 0, steps(-0.5, 0.5, 4)), 2, steps(0, 1.4, 3)).map((x, y, z) => {
    const u = x / 0.78, v = (z - 0.67) / 1.18, k = Math.max(0, Math.min(1, (y - EAVE - 0.012) / 0.05));
    return [x, y + 0.026 * k * (1 - u * u) * (1 - v * v), z];
  });
  kit.add(crown(onTop(panel(plan(0), { depth: ROOF - 0.012 - EAVE, bevel: 0.05, segments: 4 }), EAVE + 0.012)), white);
  kit.add(onTop(panel(plan(-0.05), { depth: 0.01 }), EAVE - 0.024).flip(), { color: 0xcabfae }); // headliner

  // ---- windscreen --------------------------------------------------------------------------------
  kit.add(onScreen(panel(across(1.16, EAVE - 0.004, 0.002, 0.02), { holes: [screen], depth: 0.055, bevel: 0.015, segments: 3, back: true }), -0.055), body);
  kit.add(onScreen(panel(across(1.16, EAVE - 0.01, 0.02), { holes: [grow(screen, -0.02)], depth: 0.02, bevel: 0.005, back: true }), -0.06), dark);
  glass.add(onScreen(pane(screen), -0.048));
  kit.add(onScreen(panel(grow(screen, 0.012), { holes: [grow(screen, 0.001)], depth: 0.006, bevel: 0.003 }), -0.001), chrome);
  // Wipers hang from the top.
  for (const x of [-0.42, 0.42]) {
    kit.add(onScreen(rod(0.017, 0.032, 10).move(x, 1.748, 0), -0.002), chrome);
    kit.add(onScreen(tube([[x, 1.748, 0.024], [x - 0.09, 1.66, 0.008], [x - 0.21, 1.58, -0.012]], 0.0065, 6), 0), dark);
    kit.add(onScreen(box(0.36, 0.014, 0.012, 0.004).rotZ(0.62).move(x - 0.2, 1.585, -0.02), 0), dark);
  }

  // ---- side furniture ----------------------------------------------------------------------------
  kit.both(flank(panel(rect(0.245, 1.1, 0.365, 1.15, 0.018, 3), { depth: 0.01, bevel: 0.004 }), -0.002), chrome);
  kit.both(tube(bend([[wide(1.126) - 0.004, 1.126, 0.335], [wide(1.126) + 0.032, 1.126, 0.335], [wide(1.126) + 0.032, 1.122, 0.235]], 0.015, 2), [0.007, 0.012]), chrome);
  for (const y of [0.7, 1.135]) kit.both(box(0.016, 0.07, 0.03, 0.006).move(wide(y) + 0.002, y, A), body); // hinge knuckles
  // Mirrors on slim arms from the door.
  const mz = -0.42, mx = wide(1.25);
  kit.both(tube(bend([[mx - 0.01, 1.225, mz], [mx + 0.09, 1.245, mz - 0.02], [mx + 0.105, 1.33, mz - 0.025]], 0.04, 4), 0.0085, 8), chrome);
  kit.both(onFront(panel(rect(mx + 0.035, 1.325, mx + 0.18, 1.435, 0.025, 4), { depth: 0.032, bevel: 0.016, segments: 3, back: true }), mz - 0.008), chrome);
  kit.both(onRear(panel(rect(mx + 0.045, 1.335, mx + 0.17, 1.425, 0.018, 3), { depth: 0.003 }), mz - 0.009), { color: 0x9fb0c4, gloss: 0.5 });
  // Two round filler caps on the left, markers at the back.
  for (const z of [0.55, 1.36]) kit.add(flank(lathe([[0.043, 0], [0.043, 0.008], [0.036, 0.014], [0.033, 0.014], [0.033, 0.026], [0.026, 0.031], [0, 0.031]], 20).move(z, 1.095, 0), -0.003).mirrored(), chrome);
  kit.both(flank(panel(rect(1.61, 0.935, 1.725, 0.985, 0.012, 2), { depth: 0.008, bevel: 0.003 }), -0.001), chrome);
  kit.both(flank(panel(rect(1.618, 0.943, 1.717, 0.977, 0.008, 2), { depth: 0.008, bevel: 0.004 }), 0.005), { color: col.lamp, gloss: 0.5 });

  carrier(kit);
  interior(kit, paint);
  return glass;
}

/** Swing-out arm for the spare: a post on the right corner, two tubes and a plate. */
function carrier(kit: Kit) {
  const arm = { color: col.trim, crease: 60 }, chrome = { color: col.chrome, gloss: 1, crease: 60 };
  const [sx, sy, sz] = SPARE, px = 0.645, pz = TAIL + 0.04, back = sz - 0.12;
  kit.add(rod(0.02, 0.5, 12).rotX(-Math.PI / 2).move(px, 0.66, pz), arm);
  for (const y of [0.7, 1.1]) kit.add(box(0.07, 0.045, 0.06, 0.008).move(px, y, TAIL + 0.012), chrome);
  kit.add(tube(bend([[px, 1.13, pz], [0.5, 1.13, back], [sx - 0.12, 1.13, back], [sx - 0.12, 0.7, back], [px, 0.7, pz]], 0.06, 4), 0.018, 10), arm);
  kit.add(tube([[sx - 0.1, 0.72, back], [-0.12, 0.71, TAIL + 0.03]], 0.015, 8), arm);
  kit.add(box(0.05, 0.07, 0.05, 0.008).move(-0.12, 0.71, TAIL + 0.02), chrome);
  kit.add(onRear(panel(circle(0.125, 20, sx, sy), { depth: 0.03, bevel: 0.006, back: true }), back - 0.01), arm);
}

function interior(kit: Kit, paint: Paint) {
  const seat = { color: col.vinyl }, inlay = { color: col.vinylLight }, dark = { color: 0x24212a };
  for (const x of [-0.37, 0.37]) {
    kit.add(box(0.48, 0.14, 0.46, 0.045).move(x, 1.08, 0.08), seat);
    kit.add(box(0.46, 0.48, 0.11, 0.045).rotX(0.16).move(x, 1.31, 0.33), seat);
    for (const k of [-0.11, 0, 0.11]) kit.add(box(0.09, 0.36, 0.12, 0.025).rotX(0.16).move(x + k, 1.31, 0.322), inlay);
  }
  kit.add(box(1.2, 0.13, 0.42, 0.04).move(0, 1.08, 0.98), seat);
  kit.add(box(1.2, 0.36, 0.11, 0.04).rotX(0.16).move(0, 1.28, 1.2), seat);
  kit.add(box(1.52, 0.17, 0.16, 0.03).move(0, 1.19, -0.5), { color: paint.main, gloss: 0.5 }); // painted metal dash
  kit.add(box(1.5, 0.03, 0.2, 0.012).move(0, 1.285, -0.51), dark);
  kit.add(onRear(rod(0.07, 0.03, 20).move(-0.37, 1.2, 0), -0.425), { color: col.chrome, gloss: 1 });
  const ring: P3[] = circle(0.2, 20).map(([a, b]) => [a, b, 0]);
  kit.add(tube(ring, 0.011, 6, [0, 0, 1], true).add(box(0.39, 0.022, 0.014, 0.005), box(0.022, 0.19, 0.014, 0.005).move(0, -0.095, 0), rod(0.04, 0.03, 12)).rotX(-0.5).move(-0.37, 1.32, -0.22), { color: 0xe9dfca });
  kit.add(rod(0.016, 0.22, 8).rotX(-0.5).move(-0.37, 1.22, -0.4), dark);
  kit.add(tube([[0.02, 1.02, -0.12], [0.03, 1.27, -0.06]], 0.009, 6), dark);
  kit.add(lathe([[0, -0.024], [0.018, -0.018], [0.025, 0], [0.018, 0.018], [0, 0.024]], 10).move(0.03, 1.28, -0.06), dark);
  kit.add(onScreen(box(0.2, 0.05, 0.02, 0.008).move(0, 1.67, -0.1).add(box(0.014, 0.014, 0.1, 0.002).move(0, 1.67, -0.055))), dark);
  // A picnic basket and folded blankets behind the bench.
  kit.add(box(0.46, 0.24, 0.32, 0.03).move(0.3, 1.2, 1.55), { color: 0xb98a50 });
  kit.add(box(0.47, 0.03, 0.33, 0.01).move(0.3, 1.31, 1.55), { color: 0x8a6034 });
  for (const [i, c] of [0x5f97a0, 0xe6d8b8, 0xb8503a].entries()) kit.add(box(0.5, 0.065, 0.36, 0.028).move(-0.32, 1.12 + i * 0.066, 1.54), { color: c });
}
