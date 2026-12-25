import type { Setup } from '../types';
import {
  bend, box, circle, grow, type Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3, type Style,
} from '../../truck/geo';
import {
  along, amber, arch, archY, BACK, BELT, cabPlan, chrome, cream, dark, EAVE, edge, frame, HALF, NOSE, noseAt, nosePlan, rearMiddle, rubber,
  SCREEN, shapeCab, shapeNose, SILL, slice, steel, steps, wingTop, wrapBack, wrapCab, wrapNose,
} from './dims';

const SKIN = 0.045, EDGE = 0.013, DOOR0 = -1.065, DOOR1 = -0.215;
const panes: Soup[] = [];
const side = (z: number) => along(cabPlan, z), wing = (z: number) => along(nosePlan, z);

const screen = poly([[-0.79, 1.595, 0.13], [0.79, 1.595, 0.13], [0.775, 2.125, 0.14], [-0.775, 2.125, 0.14]], 5);
const doorGlass = poly([[side(-0.975), 1.575, 0.08], [side(-0.3), 1.575, 0.08], [side(-0.3), 2.095, 0.1], [side(-0.975), 2.095, 0.1]], 4);
const rearGlass = rect(-0.52, 1.6, 0.52, 2.06, 0.1, 4);

export function buildCab(kit: Kit, paint: Style) {
  panes.length = 0;
  const sheet = (o: P2[], holes: P2[][] = [], bevel = EDGE) => panel(o, { holes, depth: SKIN, bevel, segments: 2 });
  const liner = (o: P2[], hole: P2[]) => panel(o, { holes: [grow(hole, -0.02)], depth: 0.03, bevel: 0.006, back: true });
  const pane = (o: P2[]) => panel(grow(o, -0.012), { depth: 0.001 });

  // ---- greenhouse: windscreen surround with both pillars, doors, and one piece round the back
  const a = side(DOOR0 - 0.005);
  kit.add(wrapCab(sheet(rect(-a, BELT - 0.1, a, EAVE), [screen]), -SKIN), paint);
  kit.add(wrapCab(liner(rect(-a, BELT - 0.05, a, EAVE), screen), -0.062), rubber);
  panes.push(wrapCab(pane(screen), -0.045));

  const low = arch(0.594).filter(([z, y]) => z > DOOR0 && y > SILL + 1e-3).map(([z, y]): P2 => [side(z), y]);
  const door: P2[] = [[side(DOOR0), archY(DOOR0, 0.594)], ...low, [side(-0.79), SILL], ...poly([[side(-0.79), SILL], [side(DOOR1), SILL, 0.05], [side(DOOR1), EAVE], [side(DOOR0), EAVE]], 3).slice(1)];
  kit.both(wrapCab(sheet(door, [doorGlass]), -SKIN), paint);
  kit.both(wrapCab(liner(rect(side(DOOR0) + 0.01, 1.45, side(DOOR1) - 0.01, EAVE), doorGlass), -0.062), rubber);
  const dg = wrapCab(pane(doorGlass), -0.045);
  panes.push(dg, dg.mirrored());
  // Quarter light bar.
  kit.both(wrapCab(panel(rect(side(-0.79), 1.57, side(-0.768), 2.1), { depth: 0.022, bevel: 0.005 }), -0.045), rubber);

  const q = rearMiddle(cabPlan) - side(DOOR1 + 0.008);
  kit.add(wrapBack(sheet(rect(-q, SILL, q, EAVE, 0.02, 2), [rearGlass]), -SKIN), paint);
  kit.add(wrapBack(liner(rect(-0.8, 1.45, 0.8, EAVE), rearGlass), -0.062), rubber);
  panes.push(wrapBack(pane(rearGlass), -0.045));
  // Pressed vents behind the doors.
  for (let i = 0; i < 4; i++) kit.both(box(0.012, 0.014, 0.075, 0.004).move(HALF + 0.001, 1.3 + i * 0.035, -0.16), frame);

  roof(kit, paint);
  nose(kit, paint);

  // ---- inside of the shell: a dark tub, shut over the wheels
  const tub: P2[] = [[-1.96, 0.92], ...arch(0.6, 0.92), [-0.03, 0.92], [-0.03, 1.44], [-1.3, 1.44], [-1.96, 1.28]];
  kit.add(onSide(panel(tub, { depth: 1.68, back: true }), -0.84), dark);
  const lip = arch(0.598, SILL + 0.005), rim = arch(0.585, SILL + 0.005);
  kit.both(slice(onSide(panel([...lip, ...rim.slice().reverse()], { depth: 0.6, bevel: 0.006, segments: 2, back: true }), HALF - 0.582), 2, steps(-1.8, -1.2, 4)).map(shapeNose), paint);
  kit.both(slice(onSide(panel([...lip, ...arch(0.58, SILL + 0.02).slice().reverse()], { depth: 0.5, back: true }), HALF - 0.6), 2, steps(-1.8, -1.2, 4)).map(shapeNose), dark);
  kit.add(box(0.72, 0.3, 1.1, 0.02).move(0, 1.22, -1.35), dark); // engine bay, above the axle's travel

  furniture(kit, paint);
  interior(kit);
}

function roof(kit: Kit, paint: Style) {
  const M = rearMiddle(cabPlan), at = [...steps(0, HALF - cabPlan.rf, 4), ...steps(HALF - cabPlan.rf, along(cabPlan, SCREEN + cabPlan.rf), 6).slice(1),
    ...steps(along(cabPlan, SCREEN + cabPlan.rf), along(cabPlan, BACK - cabPlan.rb), 3).slice(1), ...steps(along(cabPlan, BACK - cabPlan.rb), M - HALF + cabPlan.rb, 6).slice(1), M];
  const all = [...at, ...at.slice(1, -1).reverse().map((v) => -v)];
  const ring = (y: number, out: number, k = 1): P3[] => all.map((v) => {
    const e = edge(cabPlan, v), [x, , z] = shapeCab(e.x + e.nx * out, EAVE, e.z + e.nz * out), c = -0.56;
    return [x * k, y, c + (z - c) * k];
  });
  const join = (rings: P3[][]) => {
    const s = new Soup();
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < all.length; k++) { const j = (k + 1) % all.length; s.quad(rings[i - 1][k], rings[i][k], rings[i][j], rings[i - 1][j]); }
    return s;
  };
  const dome = [1, 0.992, 0.968, 0.925, 0.86, 0.76, 0.6, 0.35, 0].map((k) => ring(EAVE + 0.012 + 0.175 * Math.pow(1 - Math.pow(k, 3.2), 0.55), 0.004, k));
  kit.add(join(dome), { ...paint, crease: 60 });
  kit.add(join([ring(EAVE - 0.012, -0.02), ring(EAVE - 0.012, 0.018), ring(EAVE - 0.006, 0.024), ring(EAVE + 0.012, 0.024), ring(EAVE + 0.018, 0.018), ring(EAVE + 0.018, -0.01)]), { ...paint, crease: 40 }); // rain gutter
  kit.add(join([ring(EAVE - 0.01, -0.01, 0), ring(EAVE - 0.01, -0.01)]), { color: 0x6b6068 });
  kit.add(up(lathe([[0.215, -0.03], [0.215, 0.012], [0.2, 0.022], [0.165, 0.024], [0, 0.028]], 28), 0.26, top(0.26, -0.55) - 0.005, -0.55), { ...frame, crease: 40 }); // round hatch
}

const top = (x: number, z: number) => EAVE + 0.19 - 0.05 * (x / 0.8) ** 2 - 0.06 * ((z + 0.56) / 0.5) ** 4;
const up = (s: Soup, x: number, y: number, z: number) => s.rotX(-Math.PI / 2).move(x, y, z);

/** What came on the cab roof: a warning beacon, and two work lamps on the front corners. The lamps make way for a lamp rail. */
export function buildRoofGear(kit: Kit, { lamps }: Pick<Setup, 'lamps'>) {
  kit.add(up(lathe([[0.07, -0.02], [0.07, 0.035], [0.058, 0.045], [0, 0.045]], 18), -0.42, top(-0.42, -0.42), -0.42), { ...dark, crease: 40 });
  kit.add(up(lathe([[0.058, 0.04], [0.06, 0.06], [0.056, 0.12], [0.045, 0.148], [0.024, 0.162], [0, 0.166]], 18), -0.42, top(-0.42, -0.42), -0.42), { ...amber, head: true, crease: 60 });
  if (lamps === 'none' || lamps === 'spots') for (const x of [-0.6, 0.6]) {
    const y = 2.405, z = -0.96;
    kit.add(tube([[x, 2.2, z + 0.06], [x, y - 0.07, z + 0.02]], 0.014, 6), dark);
    lamp(kit, x, y, z, 0.082);
  }
}

/** Round lamp facing forwards. */
function lamp(kit: Kit, x: number, y: number, z: number, r: number) {
  const k = r / 0.09, at = (s: Soup) => onFront(s.scale(k, k, k).move(x, y, 0), z);
  kit.add(at(lathe([[0, -0.075], [0.045, -0.07], [0.082, -0.02], [0.09, 0.015], [0.09, 0.028], [0.08, 0.032]], 20)), { ...frame, crease: 60 });
  kit.add(at(lathe([[0.081, 0.024], [0.068, 0.034], [0.034, 0.041], [0, 0.043]], 20)), { color: 0xf7f0dc, gloss: 0.5, head: true, crease: 60 });
}

function nose(kit: Kit, paint: Style) {
  const MID = 0.475;
  // Wings: one sheet from beside the grille, round the corner, over the wheel to the door.
  const cut = arch(0.594, 0.9).filter(([z]) => z < DOOR0 - 0.01).map(([z, y]): P2 => [wing(z), y]);
  const sheet: P2[] = [[MID + 0.004, 0.9], ...cut, [wing(DOOR0 - 0.008), archY(DOOR0 - 0.008, 0.594)], [wing(DOOR0 - 0.008), wingTop], [MID + 0.004, wingTop]];
  kit.both(wrapNose(panel(sheet, { depth: SKIN, bevel: EDGE, segments: 2 }), -SKIN), paint);
  // Middle panel with the wide grille.
  const mouth = poly([[-0.42, 0.965, 0.13], [0.42, 0.965, 0.13], [0.445, 1.365, 0.15], [-0.445, 1.365, 0.15]], 5);
  kit.add(wrapNose(panel(rect(-MID, 0.9, MID, wingTop), { holes: [mouth], depth: SKIN, bevel: EDGE, segments: 2 }), -SKIN), paint);
  kit.add(wrapNose(panel(grow(mouth, 0.014), { holes: [grow(mouth, -0.016)], depth: 0.05, bevel: 0.01, segments: 2 }), -0.028), frame);
  kit.add(wrapNose(panel(rect(-0.86, 0.91, 0.86, 1.39), { depth: 0.01 }), -0.085), dark);
  for (let i = 0; i < 7; i++) {
    const y = 1.01 + i * 0.052, w = 0.45 - (i === 0 ? 0.05 : i === 6 ? 0.045 : 0);
    kit.add(wrapNose(panel(rect(-w, y - 0.009, w, y + 0.009), { depth: 0.024, bevel: 0.006 }), -0.05), steel);
  }
  for (const x of [-0.28, -0.14, 0, 0.14, 0.28]) kit.add(wrapNose(panel(rect(x - 0.008, 0.96, x + 0.008, 1.37), { depth: 0.014, bevel: 0.004 }), -0.066), steel);

  // Bonnet, domed, dropping over its own front edge.
  const lid = onTop(panel(rect(-0.772, NOSE + 0.158, 0.772, -1.462, 0.035, 3), { depth: 0.06, bevel: 0.024, segments: 3 }), BELT - 0.03);
  slice(slice(lid, 0, steps(-0.66, 0.66, 8)), 2, steps(-1.84, -1.55, 5));
  kit.add(lid.map((x, y, z) => shapeNose(x, y + 0.06 * (1 - (x / 0.78) ** 2) * Math.min(1, (z - NOSE - 0.1) / 0.3), z)), paint);
  const onLid = (x: number, z: number) => shapeNose(x, BELT + 0.03 + 0.06 * (1 - (x / 0.78) ** 2) * Math.min(1, (z - NOSE - 0.1) / 0.3), z);
  for (const x of [-0.3, 0.3]) { // two pressed ribs
    const path = steps(-1.82, -1.52, 4).map((z): P3 => { const p = onLid(x * (1 + (z + 1.52) * 0.5), z); return [p[0], p[1], p[2]]; });
    kit.add(tube(path, [0.028, 0.009], 4), paint);
  }
  kit.both(box(0.03, 0.05, 0.08, 0.008).move(0.74, 1.41, -1.8), frame);
  // Cowl under the windscreen.
  kit.add(onTop(panel(poly([[-0.84, -1.47], [0.84, -1.47], [0.84, -1.2], [-0.84, -1.2]]), { depth: 0.05, bevel: 0.006 }), BELT - 0.045), frame);
  for (let i = 0; i < 9; i++) kit.add(box(0.08, 0.01, 0.022, 0.003).move(-0.42 + i * 0.105, BELT + 0.007, -1.452), dark);

  // Headlights in round bezels.
  const hx = 0.635, hy = 1.115, hz = noseAt(0.67) + 0.008;
  const on = (s: Soup) => onFront(s.move(hx, hy, 0), 0).rotY(0).map((x, y, z) => [x, y, z + (x - hx) * 0.12 + hz]);
  kit.both(on(lathe([[0.142, -0.03], [0.142, 0.022], [0.134, 0.036], [0.122, 0.038], [0.115, 0.02], [0.113, 0]], 30)), { ...paint, crease: 60 });
  kit.both(on(lathe([[0.121, 0.01], [0.121, 0.045], [0.113, 0.052], [0.104, 0.046], [0.1, 0.01]], 30)), { ...chrome, crease: 65 });
  kit.both(on(lathe([[0.105, 0.012], [0.098, 0.03], [0.066, 0.044], [0.06, 0.036]], 28)), { color: 0x8f9bb0, gloss: 0.5, head: true, crease: 60 });
  kit.both(on(lathe([[0.061, 0.032], [0.056, 0.048], [0.03, 0.057], [0, 0.059]], 24)), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
  // Indicators standing on the wings.
  const [ix, iy, iz] = shapeNose(0.86, 1.455, -1.88);
  kit.both(box(0.05, 0.04, 0.07, 0.012).move(ix - 0.01, iy + 0.0, iz), dark);
  kit.both(onFront(lathe([[0, -0.06], [0.026, -0.05], [0.036, 0], [0.036, 0.02], [0.026, 0.035], [0, 0.04]], 14).move(ix - 0.01, iy + 0.045, 0), iz), { ...amber, crease: 60 });
}

function furniture(kit: Kit, paint: Style) {
  // Handles, hinges, door seam on the pillar.
  kit.both(onSide(panel(rect(-0.42, 1.385, -0.255, 1.44, 0.02, 3), { depth: 0.01, bevel: 0.004 }), HALF - 0.002), dark);
  kit.both(onSide(panel(rect(-0.405, 1.402, -0.265, 1.424, 0.01, 2), { depth: 0.026, bevel: 0.007 }), HALF + 0.004), chrome);
  for (const y of [1.32, 1.46]) kit.both(box(0.024, 0.06, 0.034, 0.007).move(HALF + 0.004, y, DOOR0 - 0.005), paint);
  // Grab rail behind the door.
  kit.both(tube(bend([[HALF - 0.02, 1.52, -0.12], [HALF + 0.035, 1.52, -0.12], [HALF + 0.005, 1.95, -0.12], [HALF - 0.06, 1.95, -0.12]], 0.03, 3), 0.011, 6), { ...dark, crease: 60 });
  // Tall mirrors on tube arms.
  const m = 1.13, mz = -1.0;
  kit.both(tube(bend([[0.88, 1.56, mz + 0.02], [m, 1.6, mz - 0.03], [m, 2.04, mz - 0.03], [0.84, 2.06, mz + 0.12]], 0.05, 3), 0.011, 6), { ...dark, crease: 60 });
  kit.both(onFront(panel(rect(m - 0.085, 1.66, m + 0.085, 1.98, 0.035, 3), { depth: 0.045, bevel: 0.018, segments: 2, back: true }), mz - 0.03), dark);
  kit.both(onRear(panel(rect(m - 0.07, 1.675, m + 0.07, 1.965, 0.025, 3), { depth: 0.004 }), mz - 0.03), chrome);
  // Wipers, parked. Laid on the glass by the same warp as the glass.
  for (const x of [-0.5, 0.12]) {
    const arm = tube([[x, 1.585, 0.02], [x + 0.05, 1.63, 0.016], [x + 0.34, 1.665, 0.012]], 0.007, 5), blade = box(0.46, 0.016, 0.012, 0.004).rotZ(0.05).move(x + 0.3, 1.665, 0.006);
    kit.add(wrapCab(new Soup().add(arm, blade), -0.035), dark);
  }
}

function interior(kit: Kit) {
  const seat = { color: 0x8a5a3e }, dash = { color: 0x2c2831 };
  for (const x of [-0.42, 0.42]) {
    kit.add(box(0.52, 0.14, 0.5, 0.04).move(x, 1.49, -0.5), seat);
    kit.add(box(0.5, 0.5, 0.12, 0.04).rotX(0.12).move(x, 1.76, -0.2), seat);
  }
  kit.add(box(0.26, 0.16, 0.5, 0.04).move(0, 1.47, -0.7), dash);
  kit.add(box(1.6, 0.15, 0.22, 0.05).move(0, 1.52, -1.16), dash);
  kit.add(box(0.34, 0.09, 0.12, 0.03).move(-0.42, 1.62, -1.1), dash);
  const wheel = tube(circle(0.205, 22).map(([x, y]): P3 => [x, y, 0]), 0.014, 6, [0, 0, 1], true).add(box(0.39, 0.03, 0.018, 0.007), box(0.03, 0.2, 0.018, 0.007).move(0, -0.1, 0), rod(0.045, 0.03, 10));
  kit.add(wheel.rotX(-0.8).move(-0.42, 1.74, -0.84), { color: 0x16141a });
  kit.add(tube([[-0.42, 1.52, -1.06], [-0.42, 1.73, -0.85]], 0.02, 6), dark);
  kit.add(tube([[0.02, 1.5, -0.78], [0.05, 1.74, -0.72]], 0.01, 5), steel);
  kit.add(lathe([[0, 0], [0.024, 0.01], [0.026, 0.03], [0, 0.05]], 10).rotX(-Math.PI / 2).move(0.05, 1.73, -0.72), cream);
}

/** All window panes as one soup. Call after buildCab. */
export const glass = () => new Soup().add(...panes);
