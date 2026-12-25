import {
  bend, box, circle, grow, type Kit, lathe, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3, type Style,
} from '../../truck/geo';
import type { Paint } from '../types';
import {
  alu, along, arch, ARCH_R, AXLE, BED0, BED1, BELT, CHIN, clad, COWL, crown, dark, EAVE, edge, flat, FLOOR, glow, ink, INSET, MID, onBack, onFlank, onScreen,
  rearZ, red, roofFront, roofline, roofRear, screenZ, shape, side, SILL, SKIRT, slice, steel, steps, TAIL, TOP, trim, WALL, wrap, wrapBack,
} from './dims';

const SKIN = 0.04;
const A = -1.03, B = -0.07, C = 0.82; // shut lines: front of the front door, between the doors, back of the rear door
const GATE = 0.8; // half width of the tailgate
const pane = (o: P2[]) => panel(grow(o, -0.01), { depth: 0.001 });
const stadium = (x: number, y: number, w: number, h: number, n = 6): P2[] => rect(x - w, y - h, x + w, y + h, w * 0.999, n);

const screen = poly([[-0.76, 1.335, 0.05], [0.76, 1.335, 0.05], [0.615, 1.748, 0.07], [-0.615, 1.748, 0.07]], 4);
const sideGlass = poly([[screenZ(1.33) + 0.16, 1.33, 0.025], [0.84, 1.33, 0.05], [0.79, 1.745, 0.09], [screenZ(1.745) + 0.125, 1.745, 0.05]], 4);
const rearGlass = poly([[-0.62, 1.38, 0.06], [0.62, 1.38, 0.06], [0.54, 1.735, 0.07], [-0.54, 1.735, 0.07]], 4);

/** The whole shell: one soft lower body, a glasshouse on it and an open bed. Returns the window panes. */
export function buildBody(kit: Kit, colours: Paint): Soup {
  const paint: Style = { color: colours.main, gloss: 0.5 }, rail: Style = { color: colours.second, gloss: 0.5 };
  const sheet = (o: P2[]) => panel(o, { depth: SKIN, bevel: 0.01, segments: 2 });

  // ---- lower body ----------------------------------------------------------------------------------
  // Nose and front wings are one piece, from door to door.
  const half: P2[] = [...flat(arch(-AXLE, ARCH_R, CHIN, SILL)), [along(A - 0.004), SILL], [along(A - 0.004), TOP]];
  kit.add(wrap(sheet([...half, ...half.slice().reverse().map(([v, y]): P2 => [-v, y])]), -SKIN), paint);
  for (const [a, b] of [[A + 0.004, B - 0.004], [B + 0.004, C - 0.004]]) kit.both(wrap(sheet(poly([[along(a), SILL, 0.02], [along(b), SILL, 0.02], [along(b), TOP], [along(a), TOP]], 2)), -SKIN), paint);
  // Bedsides run round the corner to the tailgate.
  kit.both(wrap(sheet([[along(C + 0.004), SILL], ...flat(arch(AXLE, ARCH_R, SILL, CHIN)), [MID - GATE - 0.004, CHIN], [MID - GATE - 0.004, TOP], [along(C + 0.004), TOP]]), -SKIN), paint);
  kit.add(wrapBack(sheet(rect(-GATE + 0.004, CHIN, GATE - 0.004, TOP, 0.012, 2)), -SKIN), paint);
  // What shows in the gaps.
  const inner = (a: number, b: number) => wrap(panel(rect(a, SILL + 0.01, b, TOP - 0.02), { depth: 0.004 }), -SKIN - 0.012);
  for (const z of [A, B, C]) kit.both(inner(along(z) - 0.03, along(z) + 0.03), dark);
  kit.both(wrapBack(panel(rect(GATE - 0.03, CHIN + 0.01, GATE + 0.03, TOP - 0.02), { depth: 0.004 }), -SKIN - 0.012), dark);

  // Black cladding: rings round the wheels, skirts between them, and the foot of nose and tail.
  for (const c of [-AXLE, AXLE]) {
    const [y0, y1] = c < 0 ? [0.63, SKIRT] : [SKIRT, 0.63];
    kit.both(wrap(panel([...flat(arch(c, ARCH_R + 0.05, y0, y1, 14)), ...flat(arch(c, ARCH_R - 0.014, y0, y1, 14)).reverse()], { depth: 0.045, bevel: 0.01, segments: 2 }), -0.031), clad);
  }
  const foot = Math.sqrt((ARCH_R + 0.03) ** 2 - 0.1 ** 2);
  kit.both(wrap(panel(rect(along(-AXLE + foot), SKIRT, along(AXLE - foot), SILL + 0.016, 0.01, 2), { depth: 0.045, bevel: 0.012, segments: 2 }), -0.032), clad);
  kit.both(wrap(panel(rect(along(-0.98), SILL + 0.03, along(0.98), SILL + 0.042, 0.005, 1), { depth: 0.008, bevel: 0.003 }), -0.004), paint); // a crease over the skirt
  const v0 = along(-AXLE - ARCH_R - 0.012), v1 = MID - along(AXLE + ARCH_R + 0.012);
  kit.add(wrap(panel(rect(-v0, 0.62, v0, CHIN + 0.02, 0.01, 1), { depth: 0.03, bevel: 0.008 }), -0.045), clad);
  kit.add(wrapBack(panel(rect(-v1, 0.62, v1, CHIN + 0.02, 0.01, 1), { depth: 0.03, bevel: 0.008 }), -0.045), clad);

  // ---- bonnet --------------------------------------------------------------------------------------
  const back = (x: number) => COWL - 0.02 - 0.1 * (1 - (x / 0.87) ** 2);
  const rim = (o: number) => { const end = along(COWL - 0.02); return steps(-end, end, 34).map((v): P2 => { const e = edge(v, INSET + o); return [e.x, e.z]; }); };
  const domed = (s: Soup) => slice(slice(s, 0, [-0.7, -0.5, -0.25, 0, 0.25, 0.5, 0.7]), 2, [-2.2, -2.05, -1.85, -1.6, -1.35]).map((x, y, z) => shape(x, y + crown(x, z), z));
  const lid = [...rim(0.004), ...steps(0.82, -0.82, 8).map((x): P2 => [x, back(x)])];
  kit.add(domed(onTop(panel(lid, { depth: 0.035, bevel: 0.009, segments: 2 }), BELT - 0.035)), paint);
  kit.add(domed(onTop(panel([...rim(-0.04), ...steps(0.84, -0.84, 4).map((x): P2 => [x, -1.08])], { depth: 0.004 }), BELT - 0.034)), dark);
  // Two soft creases that run from the lamps to the windscreen.
  for (const s of [-1, 1]) kit.add(domed(onTop(panel(poly([[s * 0.5, -2.3], [s * 0.53, -2.3], [s * 0.66, -1.38], [s * 0.6, -1.38]]), { depth: 0.012, bevel: 0.009, segments: 1 }), BELT - 0.004)), paint);
  // Black cowl under the glass, with wipers asleep on it.
  kit.add(domed(onTop(panel([...steps(-0.84, 0.84, 8).map((x): P2 => [x, back(x) + 0.006]), [0.84, -1.08], [-0.84, -1.08]], { depth: 0.014 }), BELT - 0.018)), clad);
  for (const x of [-0.36, 0.22]) {
    kit.add(tube([[x - 0.3, 1.318 - Math.abs(x - 0.3) * 0.05, -1.27], [x + 0.02, 1.342, -1.305], [x + 0.3, 1.326, -1.27]], 0.007, 5), dark);
  }

  // ---- face ----------------------------------------------------------------------------------------
  const LX = 0.79, LY = 1.015;
  kit.add(wrap(panel(rect(-LX, 1.044, LX, 1.106), { depth: 0.012, bevel: 0.005 }), -0.004), ink);
  kit.add(wrap(panel(rect(-LX, 1.061, LX, 1.089), { depth: 0.006, bevel: 0.003 }), 0.006), glow);
  for (const s of [-1, 1]) {
    kit.add(wrap(panel(stadium(s * LX, LY, 0.104, 0.206), { depth: 0.02, bevel: 0.01, segments: 2 }), -0.004), ink);
    kit.add(wrap(panel(stadium(s * LX, LY, 0.091, 0.193), { holes: [stadium(s * LX, LY, 0.065, 0.167)], depth: 0.014, bevel: 0.006, segments: 2 }), 0.011), glow);
    kit.add(wrap(panel(stadium(s * LX, LY, 0.058, 0.16, 4), { depth: 0.004 }), 0.015), { color: 0x3a4152, gloss: 0.5 });
    for (const y of [LY - 0.09, LY, LY + 0.09]) {
      kit.add(wrap(lathe([[0.037, 0], [0.037, 0.008], [0.032, 0.012], [0.029, 0.006]], 16).move(s * LX, y, 0), 0.017), { color: 0xb9bdc8, gloss: 1, crease: 60 });
      kit.add(wrap(lathe([[0.03, 0.004], [0.018, 0.01], [0, 0.012]], 14).move(s * LX, y, 0), 0.017), { ...glow, crease: 60 });
    }
  }

  // ---- flanks --------------------------------------------------------------------------------------
  // Flush handles, side markers, charge flap on the left wing.
  for (const z of [B - 0.2, C - 0.2]) {
    kit.both(wrap(panel(rect(along(z - 0.095), 1.112, along(z + 0.095), 1.148, 0.014, 3), { depth: 0.006, bevel: 0.002 }), -0.003), dark);
    kit.both(wrap(panel(rect(along(z - 0.089), 1.118, along(z + 0.089), 1.142, 0.011, 3), { depth: 0.006, bevel: 0.003 }), 0), paint);
  }
  const line = (o: P2[], onLeft?: boolean) => {
    const s = wrap(panel(o, { holes: [grow(o, -0.007)], depth: 0.003 }), 0.0005);
    if (onLeft === undefined) kit.both(s, dark); else kit.add(onLeft ? s.mirrored() : s, dark);
  };
  line(rect(along(-1.19), 0.98, along(-1.08), 1.15, 0.03, 3), true);
  // The door of the tunnel that runs across the car behind the cab.
  line(poly([[along(C + 0.035), 0.745, 0.03], [along(1.165), 0.745, 0.02], [along(1.235), 0.9, 0.05], [along(1.235), 1.02, 0.03], [along(C + 0.035), 1.02, 0.03]], 3));
  kit.both(wrap(panel(rect(along(C + 0.07), 0.955, along(C + 0.15), 0.98, 0.011, 3), { depth: 0.005, bevel: 0.002 }), 0), dark);
  kit.both(wrap(panel(rect(along(-2.315), 0.845, along(-2.245), 0.87, 0.01, 2), { depth: 0.007, bevel: 0.003 }), -0.001), { color: 0xf08a2c, gloss: 0.5 });

  // ---- tail ----------------------------------------------------------------------------------------
  const bar = MID - along(2.42);
  kit.add(wrapBack(panel(rect(-bar, 1.098, bar, 1.168, 0.03, 4), { depth: 0.012, bevel: 0.005 }), -0.004), ink);
  kit.add(wrapBack(panel(rect(-bar + 0.014, 1.113, bar - 0.014, 1.153, 0.019, 4), { depth: 0.01, bevel: 0.005, segments: 2 }), 0.005), red);
  for (const s of [-1, 1]) kit.add(wrapBack(panel(rect(s * 0.89 - 0.055, 0.985, s * 0.89 + 0.055, 1.055, 0.02, 3), { depth: 0.012, bevel: 0.005 }), -0.004), ink)
    .add(wrapBack(panel(rect(s * 0.89 - 0.043, 0.998, s * 0.89 + 0.043, 1.042, 0.012, 3), { depth: 0.006, bevel: 0.003 }), 0.006), { color: 0xf08a2c, gloss: 0.5 });
  kit.add(wrapBack(panel(rect(-0.1, 1.19, 0.1, 1.212, 0.01, 2), { depth: 0.006, bevel: 0.002 }), -0.002), dark); // release under the lip
  // Number plate in a shallow recess.
  const pz = shape(0, 0.9, TAIL)[2];
  kit.add(onRear(panel(rect(-0.18, 0.83, 0.18, 0.965, 0.02, 3), { depth: 0.02, bevel: 0.006 }), pz - 0.012), dark);
  kit.add(onRear(panel(rect(-0.145, 0.843, 0.145, 0.952, 0.01, 2), { depth: 0.006, bevel: 0.002 }), pz + 0.006), { color: 0xf4efe2 });
  for (const [x, w] of [[-0.1, 0.03], [-0.058, 0.03], [0.02, 0.034], [0.062, 0.02], [0.1, 0.03]]) kit.add(box(w, 0.054, 0.005, 0.001).move(x, 0.898, pz + 0.013), { color: 0x3c4a63 });

  under(kit);
  bed(kit, paint);
  const glass = greenhouse(kit, paint, rail);
  interior(kit);
  return glass;
}

/** Everything dark behind the skin, and the flat floor with the battery in it. */
function under(kit: Kit) {
  for (const c of [-AXLE, AXLE]) {
    kit.both(onSide(panel([...arch(c, ARCH_R + 0.004, 0.6, 0.6), ...arch(c, ARCH_R - 0.012, 0.6, 0.6).reverse()], { depth: 0.47, back: true }), 0.48), dark);
    kit.both(onSide(panel(arch(c, ARCH_R + 0.004, 0.76, 0.76), { depth: 0.012, back: true }), 0.474), dark);
  }
  kit.add(box(0.94, 0.33, 1.2, 0.02).move(0, 0.925, -1.72), dark); // front boot, above the drive unit
  kit.add(box(1.5, 0.34, 0.12, 0.02).move(0, 0.82, -2.31), dark);
  kit.add(box(1.4, 0.03, 0.18, 0.004).move(0, 0.74, -2.39), dark); // closes the nose from below
  kit.add(box(1.74, 0.5, 2.16, 0.01).move(0, 0.8, -0.04), dark);
  kit.add(box(1.7, 0.2, 0.36, 0.01).move(0, 0.74, 2.47), dark);
  // Battery tray with cooling ribs and a guard plate; subframes at both ends.
  kit.add(box(1.83, 0.09, 2.12, 0.02).move(0, 0.545, 0), clad);
  kit.add(box(1.2, 0.02, 1.96, 0.008).move(0, 0.497, 0), steel);
  for (const x of [-0.45, -0.15, 0.15, 0.45]) kit.add(box(0.05, 0.012, 1.84, 0.005).move(x, 0.486, 0), trim);
  for (const s of [-1, 1]) {
    kit.both(box(0.07, 0.08, 1.24, 0.012).move(0.42, 0.79, s * AXLE), clad);
    for (const z of [-0.52, 0.52]) kit.add(box(0.9, 0.07, 0.08, 0.012).move(0, 0.755, s * AXLE + z), clad);
  }
}

function bed(kit: Kit, paint: Style) {
  const len = BED1 - BED0, mid = (BED0 + BED1) / 2;
  // The floor is narrow between the wheels, and the wheel houses follow the arches.
  const wing = arch(AXLE, ARCH_R + 0.018, FLOOR - 0.03), a = wing[0][0] + 0.01, b = wing[wing.length - 1][0] - 0.01;
  kit.add(box(0.96, 0.07, len + 0.04, 0.004).move(0, FLOOR - 0.035, mid), clad);
  for (const [z0, z1] of [[BED0 - 0.02, a], [b, BED1 + 0.02]]) kit.both(box(WALL - 0.47, 0.07, z1 - z0, 0.004).move((WALL + 0.47) / 2, FLOOR - 0.035, (z0 + z1) / 2), clad);
  for (let i = -4; i <= 4; i++) kit.add(box(0.06, 0.012, len - 0.1, 0.005).move(i * 0.155, FLOOR + 0.003, mid), trim);
  kit.both(onSide(panel([...wing, ...arch(AXLE, ARCH_R + 0.008, FLOOR - 0.03).reverse()], { depth: WALL - 0.45 }), 0.46), clad);
  kit.both(onSide(panel(wing, { depth: 0.008, back: true }), 0.455), clad);
  kit.both(onSide(panel([[BED0 - 0.02, 0.875], ...arch(AXLE, ARCH_R + 0.012, 0.875), [BED1 + 0.02, 0.875], [BED1 + 0.02, 1.275], [BED0 - 0.02, 1.275]], { depth: 0.03, back: true }), WALL - 0.003), clad);
  kit.add(box(2 * WALL + 0.04, 0.42, 0.05, 0.004).move(0, 1.07, BED0 - 0.015), clad);
  kit.add(box(2 * WALL + 0.04, 0.4, 0.04, 0.004).move(0, 1.075, BED1 + 0.01), clad);
  // Rails along the top of the sides, with a slot for sliding tie-downs.
  kit.both(box(0.115, 0.016, len + 0.02, 0.006).move(0.807, BELT + 0.002, mid - 0.01), clad);
  kit.both(box(0.022, 0.006, len - 0.2, 0.002).move(0.8, BELT + 0.0115, mid), { color: 0x141318 });
  kit.add(box(2 * WALL, 0.016, 0.075, 0.006).move(0, BELT + 0.002, BED1 - 0.015), clad);
  for (const z of [1.5, 2.2]) kit.both(tube(bend([[0.76, 1.19, z - 0.05], [0.735, 1.19, z - 0.05], [0.735, 1.19, z + 0.05], [0.76, 1.19, z + 0.05]], 0.012, 2), 0.007, 6), alu);
  // Shoulder between the cab and the front of the bed.
  kit.add(box(1.7, 0.03, 0.12, 0.006).move(0, BELT - 0.018, 1.0), paint);
}

function greenhouse(kit: Kit, paint: Style, rail: Style): Soup {
  const glass = new Soup(), black = { color: 0x1a191f, gloss: 0.5 };
  // ---- sides: one hoop from the windscreen's foot over the doors and down behind them
  const z1 = rearZ(EAVE) - 0.004, z0 = screenZ(EAVE);
  const line = steps(z1, z0, 10).map((z): P2 => [z, roofline(z) + 0.004]);
  const hoop: P2[] = [[screenZ(BELT - 0.012), BELT - 0.012], [rearZ(BELT), BELT - 0.012], ...line];
  kit.both(onFlank(panel(hoop, { holes: [sideGlass], depth: 0.035, bevel: 0.009, segments: 2 }), -0.035), rail);
  kit.both(onFlank(panel(hoop.map(([z, y]): P2 => [z * 0.99, Math.min(y, 1.8)]), { holes: [grow(sideGlass, -0.014)], depth: 0.02, back: true }), -0.056), dark);
  // Black posts between the panes.
  for (const [z, w] of [[B, 0.045], [0.6, 0.014]]) kit.both(onFlank(panel(rect(z - w, 1.32, z + w, 1.755), { depth: 0.022, bevel: 0.004 }), -0.04), black);
  // A bright line along the waist.
  kit.both(onFlank(panel(rect(screenZ(1.31) + 0.17, 1.304, 0.87, 1.314, 0.004, 1), { depth: 0.006, bevel: 0.002 }), -0.002), clad);
  const sg = onFlank(pane(sideGlass), -0.028);
  glass.add(sg, sg.mirrored());

  // ---- windscreen and rear window
  const w0 = side(BELT - 0.012, -1.03) - 0.004, w1 = side(EAVE, z0) - 0.004;
  const lip = EAVE + 0.012, front = poly([[-w0, BELT - 0.012], [w0, BELT - 0.012], [w1, lip], [-w1, lip]], 1);
  kit.add(onScreen(panel(front, { holes: [screen], depth: 0.035, bevel: 0.009, segments: 2, back: true }), -0.035), rail);
  kit.add(onScreen(panel(grow(front, -0.02), { holes: [grow(screen, -0.02)], depth: 0.014, bevel: 0.004, back: true }), -0.048), dark);
  glass.add(onScreen(pane(screen), -0.024));
  const r0 = side(BELT - 0.012, 1.0) - 0.004, r1 = side(EAVE, 0.96) - 0.004;
  const rear = poly([[-r0, BELT - 0.03], [r0, BELT - 0.03], [r1, EAVE + 0.012], [-r1, EAVE + 0.012]], 1);
  kit.add(onBack(panel(rear, { holes: [rearGlass], depth: 0.035, bevel: 0.009, segments: 2, back: true }), -0.035), rail);
  kit.add(onBack(panel(grow(rear, -0.02), { holes: [grow(rearGlass, -0.016)], depth: 0.014, back: true }), -0.05), dark);
  glass.add(onBack(pane(rearGlass), -0.026));

  // ---- roof: painted shoulders, dark glass between them, one smooth skin
  const us = [-1, -0.985, -0.95, -0.89, -0.8, -0.79, -0.55, -0.28, 0, 0.28, 0.55, 0.79, 0.8, 0.89, 0.95, 0.985, 1];
  const ws = [0, 0.012, 0.045, 0.1, 0.115, 0.3, 0.5, 0.7, 0.87, 0.885, 0.95, 0.985, 1];
  const point = (u: number, w: number): P3 => {
    const zEdge = z0 + (z1 - z0) * w, y = roofline(zEdge), x = u * side(y, zEdge), zf = roofFront(x), zr = roofRear(x);
    const k = Math.pow(1 - Math.abs(u) ** 3.4, 0.55) * Math.pow(1 - Math.abs(2 * w - 1) ** 5, 0.55);
    return [x, y + 0.062 * k, zf + (zr - zf) * w];
  };
  const paintSkin = new Soup(), glassSkin = new Soup();
  for (let i = 1; i < us.length; i++) for (let j = 1; j < ws.length; j++) {
    const a = us[i - 1], b = us[i], c = ws[j - 1], d = ws[j], inside = Math.abs(a + b) / 2 < 0.795 && c + d > 0.2 && c + d < 1.75;
    (inside ? glassSkin : paintSkin).quad(point(a, d), point(b, d), point(b, c), point(a, c));
  }
  kit.add(paintSkin, { ...rail, crease: 70 }).add(glassSkin, { color: 0x1b1c24, gloss: 0.5, crease: 70 });
  // a cross rib where the two panes of the roof meet, and a small fin at the back
  kit.add(tube(us.filter((u) => Math.abs(u) < 0.795).map((u) => point(u, 0.5)), [0.012, 0.002], 4), dark);
  kit.add(onSide(panel(poly([[0.83, 1.84], [0.95, 1.83], [0.94, 1.905, 0.012], [0.91, 1.905, 0.012]], 3), { depth: 0.024, bevel: 0.008, back: true }), -0.012), rail);
  // underside of the roof
  kit.add(onTop(panel(poly([[-0.66, -0.42], [0.66, -0.42], [0.66, 0.95], [-0.66, 0.95]]), { depth: 0.004, back: true }), 1.782), { color: 0x4d4a55 });
  // brake light over the rear window
  kit.add(onBack(panel(rect(-0.2, 1.757, 0.2, 1.772, 0.006, 2), { depth: 0.006, bevel: 0.002 }), -0.002), red);

  // ---- mirrors: smooth pods on a flat arm
  const mz = -0.87, mx = 1.0, my = 1.375;
  kit.both(tube(bend([[side(1.32, mz) - 0.01, 1.315, mz], [mx - 0.09, 1.325, mz - 0.01], [mx - 0.03, 1.345, mz - 0.01]], 0.03, 3), [0.028, 0.011]), clad);
  const pod = lathe([[0, -0.08], [0.045, -0.074], [0.085, -0.045], [0.1, 0], [0.098, 0.03], [0.088, 0.036]], 20).map((x, y, z): P3 => {
    const sq = 1 / Math.pow(Math.abs(Math.cos(Math.atan2(y, x))) ** 3 + Math.abs(Math.sin(Math.atan2(y, x))) ** 3, 1 / 3);
    return [x * sq * 1.08 + 0.02, y * sq * 0.7, z];
  });
  kit.both(pod.clone().move(mx, my, mz), { ...paint, crease: 70 });
  kit.both(onRear(panel(rect(mx - 0.082, my - 0.062, mx + 0.122, my + 0.062, 0.035, 4), { depth: 0.004 }), mz + 0.033), { color: 0x9fb0c4, gloss: 0.5 });
  return glass;
}

function interior(kit: Kit) {
  const seat = { color: 0xb9a88f }, seam = { color: 0x8b775d }, floor = 1.05;
  const chair = (x: number, z: number, w: number) => {
    kit.add(box(w, 0.13, 0.46, 0.045).move(x, floor + 0.06, z), seat);
    kit.add(box(w - 0.02, 0.44, 0.11, 0.045).rotX(0.2).move(x, floor + 0.31, z + 0.26), seat);
  };
  for (const x of [-0.36, 0.36]) {
    chair(x, -0.3, 0.48);
    kit.add(box(0.26, 0.12, 0.08, 0.035).rotX(0.2).move(x, floor + 0.58, 0.035), seat);
    kit.add(box(0.2, 0.3, 0.012, 0.004).rotX(0.2).move(x, floor + 0.33, 0.02), seam);
  }
  chair(0, 0.56, 1.32);
  for (const x of [-0.42, 0, 0.42]) kit.add(box(0.22, 0.1, 0.07, 0.03).rotX(0.2).move(x, floor + 0.55, 0.875), seat);
  // A plank of wood, a wide screen and a small wheel.
  kit.add(box(1.5, 0.13, 0.22, 0.03).move(0, 1.27, -0.96), { color: 0x2a2830 });
  kit.add(box(1.48, 0.035, 0.03, 0.01).move(0, 1.29, -0.845), { color: 0x9c6b42 });
  kit.add(box(0.4, 0.2, 0.02, 0.01).rotX(-0.12).move(0.02, 1.36, -0.81), { color: 0x1a1920 });
  kit.add(box(0.37, 0.17, 0.004, 0.002).rotX(-0.12).move(0.02, 1.361, -0.798), { color: 0x5f8fa3 });
  kit.add(box(0.3, 0.11, 0.02, 0.01).rotX(-0.12).move(-0.38, 1.35, -0.82), { color: 0x1a1920 });
  const ring: P3[] = circle(0.17, 18).map(([a, b]) => [a, b * 0.92, 0]);
  const wheel = tube(ring, 0.014, 6, [0, 0, 1], true).add(box(0.33, 0.034, 0.016, 0.006), rod(0.05, 0.03, 12));
  kit.add(wheel.rotX(-0.45).move(-0.36, 1.34, -0.67), { color: 0x24222a });
  kit.add(rod(0.02, 0.18, 8).rotX(-0.45).move(-0.36, 1.27, -0.83), { color: 0x24222a });
  kit.add(box(0.2, 0.12, 0.6, 0.03).move(0, 1.12, -0.35), { color: 0x2a2830 });
}
