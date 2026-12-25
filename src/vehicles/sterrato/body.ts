import { bend, box, circle, type Kit, lathe, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Paint } from '../types';
import {
  arch, at, AXLE, back, block, col, deckHalf, endOutline, face, flankX, header, honeycomb, lerp, NOSE, onFlank, QB, QC, QR, railQ, ROOF_END, screen, screw,
  SCUTTLE, scuttle, SH, shape, sheet, skin, skinTop, steps, strip, SW, TAIL, TOP, toQ,
} from './shape';

const DOOR = 0.44;
/** Inner edge of the painted buttress beside the engine cover, as e. */
const INNER = 0.47, deckE = (z: number) => (TOP * INNER) / deckHalf(z);
const crisp = 24;

const mouth: P2[] = [[-0.36, 0.545], [0.36, 0.545], [0.47, 0.46], [0.4, 0.385], [-0.4, 0.385], [-0.47, 0.46]];
const gill: P2[] = [[0.525, 0.545], [0.665, 0.57], [0.725, 0.47], [0.6, 0.405]];
const lamp: P2[] = [[-2.14, 0.875], [-2.06, 0.89], [-1.72, 0.745], [-1.66, 0.7], [-1.75, 0.678], [-2.11, 0.75]];
const quarterPane: P2[] = [[0.5, 0.678], [0.5, 0.872], [0.62, 0.868], [0.8, 0.8], [0.875, 0.705], [0.855, 0.678]];
const slash: P2[] = [[0.72, 0.875], [0.84, 0.835], [0.955, 0.735], [1, 0.7], [1.2, 0.72], [1.01, 0.835]];
const band: P2[] = [[-0.5, 0.9], [0.5, 0.9], [0.765, 0.872], [0.8, 0.8], [0.72, 0.755], [-0.72, 0.755], [-0.8, 0.8], [-0.765, 0.872]];
const vent: P2[] = [[-0.44, 0.705], [0.44, 0.705], [0.6, 0.57], [0.52, 0.44], [-0.52, 0.44], [-0.6, 0.57]];
const flip = (p: P2[]): P2[] => p.map(([x, y]) => [-x, y]);
const wide = (p: P2[], k: number, cx: number, cy: number): P2[] => p.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);

export function buildBody(kit: Kit, { main, second }: Paint) {
  const paint = { color: main, gloss: 0.5, crease: crisp }, accent = { color: second, gloss: 0.5, crease: crisp };

  // ---- painted skin ------------------------------------------------------------------------------
  // Front wing with the lamp let into it, from the bonnet crease down to the arch and the sill.
  kit.both(skin(sheet([[NOSE, 0], ...onFlank(arch(-AXLE, 0.515)), [-0.68, 0], [SCUTTLE, QB], [SCUTTLE, QR], [NOSE, QR]], [lamp])), paint);
  kit.add(skinTop(sheet([[-TOP, NOSE], [TOP, NOSE], [TOP, SCUTTLE], [-TOP, SCUTTLE]])), paint);
  // Rear quarter: haunch, buttress and the rail over the windows, in one piece.
  const rail = [-0.61, -0.57, -0.5, -0.42, -0.32, -0.2, -0.02, 0.14, 0.3, DOOR];
  const quarter: P2[] = [
    [DOOR, 0], ...onFlank(arch(AXLE, 0.515)), [TAIL, 0], ...steps(TAIL, ROOF_END, 14).map((z): P2 => [z, QC - deckE(z)]),
    [ROOF_END, QR], [-0.61, QR], ...rail.map((z): P2 => [z, railQ(z)]),
  ];
  const haunch = sheet(quarter, [quarterPane, slash], 0.045), cut: number[] = [];
  // no inward edge round the arch and the door, it would show inside the wheel house
  for (let i = 0; i < haunch.p.length; i += 9) { const p = haunch.p.slice(i, i + 9); if (p[2] + p[5] + p[8] > -1e-6 || Math.min(p[1], p[4], p[7]) > QB) cut.push(...p); }
  kit.both(skin(new Soup(cut)), paint);
  kit.both(skin(sheet([[SCUTTLE + 0.012, QB - 0.006], [DOOR - 0.009, QB - 0.006], [DOOR - 0.009, 0.1], [-0.658, 0.1]], [], 0.03)), paint);
  // Rounded edge along pillar and roof.
  kit.both(tube([...steps(-0.61, 0.95, 18)].map((z) => at(z, QR, -0.004)), 0.0125, 6), { ...paint, crease: 60 });

  // ---- nose and tail faces
  kit.add(face(sheet(endOutline(NOSE), [mouth, gill, flip(gill)], 0.06)), paint);
  kit.add(back(sheet(endOutline(TAIL), [band, vent], 0.045)), paint);
  kit.add(face(sheet(wide(mouth, 1.1, 0, 0.465)), -0.09, true), col.void);
  kit.add(face(sheet(wide(mouth, 1.06, 0, 0.465), honeycomb(0.33, [0.425, 0.468, 0.511])), -0.045, true), col.dark);
  for (const g of [gill, flip(gill)]) {
    kit.add(face(sheet(wide(g, 1.15, (g[0][0] + g[2][0]) / 2, 0.49)), -0.07, true), col.void);
    const s = Math.sign(g[0][0]);
    for (const k of [0.3, 0.62]) kit.add(face(panel(strip([s * lerp(0.53, 0.6, k), lerp(0.545, 0.405, k)], [s * lerp(0.665, 0.725, k), lerp(0.57, 0.47, k)], 0.012), { depth: 0.03, bevel: 0.003 }), -0.045), col.black);
  }
  kit.add(back(sheet(wide(band, 1.03, 0, 0.83)), -0.075, true), col.void);
  kit.add(back(sheet(wide(band, 1.02, 0, 0.83), honeycomb(0.44, [0.785, 0.828, 0.871])), -0.03, true), col.dark);
  kit.add(back(sheet(wide(vent, 1.04, 0, 0.57)), -0.035, true), col.void);

  // ---- roof, engine cover ------------------------------------------------------------------------
  const cap: P2[] = [...steps(-1, 1, 16).map(header), [TOP, ROOF_END], [-TOP, ROOF_END]];
  kit.add(skinTop(sheet(cap, [], 0.045)), { ...col.black, crease: crisp });
  kit.add(skinTop(sheet(cap).flip(), -0.03, true), { color: 0x4a4650 });
  const well = [...steps(ROOF_END - 0.02, 2.12, 10).map((z): P2 => [deckE(z) + 0.012, z])];
  kit.add(skinTop(panel([...well, ...well.slice().reverse().map(([e, z]): P2 => [-e, z])], { depth: 0.01 }), -0.05, true), col.void);
  // Four slats, each standing up at its rear edge.
  [1.0, 1.24, 1.48, 1.72].forEach((z0, i) => {
    const w = deckE(z0 + 0.26) - 0.012, plan: P2[] = [[-w, z0], [w, z0], [w, z0 + 0.17], [w * 0.62, z0 + 0.265], [-w * 0.62, z0 + 0.265], [-w, z0 + 0.17]];
    const slat = panel(plan, { depth: 0.016, bevel: 0.005, back: true }).map((e, z, d) => [e, z, d - 0.042 + 0.058 * Math.min(1, (z - z0) / 0.25)]);
    kit.add(skinTop(slat, 0, true), { color: i % 2 ? 0x312f37 : 0x2b2930, gloss: 0.5, crease: 30 });
  });
  // Lip across the tail.
  const lipE = deckE(2.05) + 0.004;
  kit.add(skinTop(panel([[-lipE, 1.985], [lipE, 1.985], [lipE, TAIL], [-lipE, TAIL]], { depth: 0.06 }), -0.06, true), { ...col.black, crease: 30 });
  kit.add(skinTop(panel([[-0.5, 2.09], [-0.36, 2.045], [0.36, 2.045], [0.5, 2.09], [0.54, 2.185], [-0.54, 2.185]], { depth: 0.026, bevel: 0.009, back: true })
    .map((e, z, d) => [e, z, d + 0.02 * ((z - 2.045) / 0.14)]), 0, true), { ...col.black, crease: 40 });
  for (const s of [-1, 1]) kit.add(skinTop(panel(rect(s * 0.3 - 0.02, 2.06, s * 0.3 + 0.02, 2.175, 0.004), { depth: 0.002 }).map((e, z, d) => [e, z, d + 0.0265 + 0.02 * ((z - 2.045) / 0.14)])), accent);
  scoop(kit);

  // ---- rally stripe, off centre, over bonnet and roof, and a double line along the doors
  for (const [a, b] of [[-0.3, -0.13], [-0.1, -0.07]] as P2[]) {
    const foot = (e: number): P2 => { const n = steps(-1, 0, 60).map(scuttle).reduce((p, q) => (Math.abs(q[0] - e) < Math.abs(p[0] - e) ? q : p)); return [e, n[1] - 0.006]; };
    kit.add(skinTop(sheet([[a, NOSE + 0.008], [b, NOSE + 0.008], foot(b), foot(a)]), 0.0012), accent);
    kit.add(skinTop(sheet([[a, header(a / TOP)[1] + 0.02], [b, header(b / TOP)[1] + 0.02], [b, ROOF_END - 0.01], [a, ROOF_END - 0.01]]), 0.0012), accent);
  }
  for (const [q, h] of [[0.155, 0.05], [0.222, 0.012]]) kit.both(skin(sheet([[-0.648 + q * 0.03, q], [DOOR - 0.012, q], [DOOR - 0.012, q + h], [-0.648 + q * 0.03 + h * 0.05, q + h]]), 0.0012), accent);

  // ---- shut lines
  const line = { color: 0x1d1a20 };
  kit.both(skin(sheet(rect(-2.0, QR - 0.003, SCUTTLE, QR + 0.003)), 0.001), line);
  kit.both(skinTop(sheet(strip([0, -2.1], [TOP, -2.0], 0.006)), 0.0014), line);
  kit.both(skin(sheet([[-0.74, 0.02], [-0.665, QB], [0.6, QB], [0.6, 0.02]], [], 0.012, true), -0.048, true), col.dark); // door lining

  lamps(kit);
  glasshouse(kit);
  cladding(kit, second);
  tailEnd(kit);
  furniture(kit, paint);
  inside(kit, second);
}

/** Snorkel scoop on the back of the roof, mouth forwards, running out over the first slat. */
function scoop(kit: Kit) {
  const ring = (z: number, w: number, h: number): P3[] => {
    const e = TOP * (w / deckHalf(z)), lo = -0.03;
    return [[e, lo], [e * 0.93, h * 0.55], [e * 0.66, h], [-e * 0.66, h], [-e * 0.93, h * 0.55], [-e, lo]].map(([k, d]) => at(z, QC - k, d));
  };
  const loft = (rings: P3[][], out = true) => {
    const s = new Soup();
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < 5; k++) s.quad(rings[i - 1][k], rings[i - 1][k + 1], rings[i][k + 1], rings[i][k]);
    return out ? s : s.flip();
  };
  const outer = [ring(0.645, 0.2, 0.066), ring(0.7, 0.215, 0.076), ring(0.85, 0.215, 0.082), ring(1.0, 0.19, 0.075), ring(1.12, 0.165, 0.045), ring(1.2, 0.15, 0.012)];
  kit.add(loft(outer), { ...col.black, crease: 32 });
  // rolled lip and a dark throat
  const inner = [ring(0.645, 0.2, 0.066), ring(0.655, 0.182, 0.052), ring(0.8, 0.17, 0.045)];
  kit.add(loft(inner, false), col.plastic);
  const [a, b, c, d, e, f] = ring(0.79, 0.175, 0.05), wall = new Soup();
  wall.tri(a, b, c).tri(a, c, d).tri(a, d, e).tri(a, e, f);
  kit.add(wall.clone().add(wall.clone().flip()), col.void);
  for (const x of [-0.06, 0.06]) kit.add(tube([at(0.68, QC - x, -0.01), at(0.68, QC - x, 0.066)], [0.004, 0.02], 4, [1, 0, 0]), col.plastic);
}

function lamps(kit: Kit) {
  kit.both(skin(sheet(wide(lamp, 1.04, -1.9, 0.78)), -0.012), { color: 0x1c1d26, gloss: 0.5 });
  // Daylight line: a lying Y, and two small hexagonal projectors.
  const white = { color: 0xfaf4e6, gloss: 0.5, head: true };
  for (const [a, b, w] of [[[-2.09, 0.862], [-1.93, 0.79], 0.013], [[-1.93, 0.79], [-1.72, 0.725], 0.012], [[-1.93, 0.79], [-1.8, 0.7], 0.012]] as [P2, P2, number][])
    kit.both(skin(panel(strip(a, b, w), { depth: 0.005, bevel: 0.002 }), -0.011), white);
  for (const [z, q, r] of [[-2.04, 0.8, 0.027], [-1.955, 0.755, 0.02]]) {
    kit.both(skin(panel(circle(r, 6, z, q), { depth: 0.004 }), -0.011), { color: 0x5a6072, gloss: 0.5 });
    kit.both(skin(panel(circle(r * 0.68, 6, z, q), { depth: 0.005, bevel: 0.002 }), -0.009), { ...white, color: 0xe8ecf4 });
  }
}

let panes: Soup[] = [];
const frame = { top: SH - 0.035, low: 0.04, side: SW - 0.022 };
const shield: P2[] = poly([[-frame.side, frame.low, 0.03], [frame.side, frame.low, 0.03], [frame.side, frame.top, 0.03], [-frame.side, frame.top, 0.03]], 2);
const doorPane = (): P2[] => [[-0.535, QB + 0.012], [DOOR - 0.012, QB + 0.012], ...[DOOR - 0.012, 0.3, 0.14, -0.02, -0.2, -0.32, -0.42, -0.5, -0.535].map((z): P2 => [z, railQ(z) + 0.008])];
export const glassSoup = () => new Soup().add(...panes);

function glasshouse(kit: Kit) {
  const film = (o: P2[]) => sheet(o);
  const both = (s: Soup) => [s, s.mirrored()];
  panes = [screen(film(shield), -0.006), ...both(skin(film(doorPane()), -0.01)), ...both(skin(film(wide(quarterPane, 1.05, 0.68, 0.77)), -0.012))];
  // Black band round the windscreen, a seal along its foot.
  kit.add(screen(sheet(rect(-SW, 0, SW, SH), [shield], 0.008, true)), { ...col.black, crease: 30 });
  kit.add(tube(steps(-1, 1, 20).map((a) => { const [e, z] = scuttle(a); return at(z, QC - e, 0.002); }), 0.011, 6), col.plastic);
  // Belt trim, B pillar, and the sail the mirror stands on.
  kit.both(skin(sheet([[-0.61, QB - 0.004], [DOOR, QB - 0.004], [DOOR, QB + 0.014], [-0.61, QB + 0.014]], [], 0.02, true), 0.003), col.plastic);
  kit.both(skin(sheet([[DOOR - 0.016, QB], [0.502, QB], [0.502, railQ(0.5) + 0.004], [DOOR - 0.016, railQ(DOOR) + 0.004]], [], 0.02, true), 0.001), col.black);
  kit.both(skin(sheet([[-0.612, QB], [-0.612, railQ(-0.61) + 0.004], [-0.57, railQ(-0.57) + 0.004], [-0.53, railQ(-0.53) + 0.004], [-0.53, QB]], [], 0.02, true), -0.001), col.plastic);
  // Behind the slash: a black throat.
  kit.both(skin(sheet(wide(slash, 1.15, 0.96, 0.785)), -0.05), col.void);
  // Wipers.
  for (const [x0, x1] of [[-0.42, 0.02], [0.08, 0.5]]) {
    const p = (x: number, y: number, d: number): P3 => { const s = screen(new Soup([x, y, d, x, y, d, x, y, d])).p; return [s[0], s[1], s[2]]; };
    kit.add(tube([p(x0, 0.02, 0.016), p((x0 + x1) / 2, 0.055, 0.014), p(x1, 0.07, 0.009)], 0.006, 5), col.dark);
  }
}

/** Everything black and bolted on round the bottom: flares with their screws, skirts, roof rails. */
function cladding(kit: Kit, second: number) {
  const style = { ...col.plastic, crease: 40 };
  const flares: [number, P2[], P2[]][] = [
    [-AXLE, [[-0.6, 0.3], [-0.645, 0.47], [-0.58, 0.68], [-0.37, 0.82], [-0.09, 0.92], [0.25, 0.912], [0.5, 0.78], [0.585, 0.58], [0.55, 0.3]],
      [[-0.585, 0.5], [-0.52, 0.675], [-0.345, 0.782], [-0.06, 0.895], [0.24, 0.885], [0.475, 0.74], [0.545, 0.5]]],
    [AXLE, [[-0.545, 0.3], [-0.6, 0.52], [-0.52, 0.76], [-0.28, 0.93], [0.08, 0.975], [0.4, 0.95], [0.585, 0.76], [0.6, 0.5], [0.55, 0.3]],
      [[-0.55, 0.52], [-0.485, 0.74], [-0.265, 0.895], [0.08, 0.94], [0.375, 0.915], [0.54, 0.73], [0.55, 0.5]]],
  ];
  for (const [c, outer, screws] of flares) {
    const ring: P2[] = [...onFlank(outer.map(([z, y]): P2 => [c + z, y])), ...onFlank(arch(c, 0.505, 20)).reverse()];
    kit.both(skin(panel(ring, { depth: 0.058, bevel: 0.013, back: true }), -0.012), style);
    for (const [z, y] of screws) kit.both(screw(c + z, y, 0.045), { color: 0x8b858c, gloss: 0.5 });
    // Lining between flare and wheel house.
    const lip = arch(c, 0.511, 16), rim = arch(c, 0.53, 16).reverse();
    kit.both(panel([...lip, ...rim], { depth: 1, back: true }).map((z, y, d) => [lerp(0.8, flankX(z, y) + 0.002, d), y, z], true), col.dark);
  }
  kit.both(skin(panel(rect(-1.9, toQ(-1.87, 0.6), -1.835, toQ(-1.87, 0.6) + 0.022, 0.004), { depth: 0.008, bevel: 0.003 }), 0.043), { color: 0xf08a2c, gloss: 0.5, head: true });
  kit.both(skin(panel([[1.9, 0.33], [2.06, 0.35], [2.05, 0.372], [1.9, 0.352]], { depth: 0.006, bevel: 0.002 }), 0.001), { color: 0xb8261f, gloss: 0.5, tail: true });

  // Skirt rising into the intake ahead of the rear wheel.
  const skirt: P2[] = [[-0.74, -0.03], [-0.8, 0.02], [-0.8, 0.07], [-0.66, 0.115], [0.3, 0.125], [0.52, 0.31], [0.7, 0.33], [0.79, 0.12], [0.79, 0.02], [0.73, -0.03]];
  kit.both(skin(sheet(rect(-0.76, -0.03, 0.75, 0.05)).flip(), -0.036, true), col.dark);
  const hole: P2[] = [[0.47, 0.17], [0.56, 0.275], [0.67, 0.285], [0.665, 0.17]];
  kit.both(skin(panel(skirt, { holes: [hole], depth: 0.085, bevel: 0.014 }), -0.04), style);
  kit.both(skin(sheet(wide(hole, 1.2, 0.59, 0.23)), 0.003), col.void);
  kit.both(skin(panel(rect(-0.62, 0.028, 0.42, 0.04), { depth: 0.004 }), 0.044), { color: second });
  for (let i = 0; i < 6; i++) kit.both(block(0.05, 0.022, 0.09, 0.885, 0.262, -0.55 + i * 0.2, 0.007), col.dark);

  // Roof rails.
  const X = 0.55, foot = (z: number): P3 => { const [, y] = at(z, QR); return [X - 0.005, y - 0.01, z]; };
  kit.both(tube(bend([foot(0), [X, 1.238, 0.11], [X, 1.238, 0.84], foot(0.965)], 0.07, 4), [0.015, 0.014]), { ...col.plastic, crease: 40 });
  for (const z of [0.33, 0.62]) kit.both(block(0.026, 0.05, 0.05, X, 1.215, z, 0.006), col.plastic);
}

function tailEnd(kit: Kit) {
  const red = { color: 0xc62a20, gloss: 0.5, tail: true };
  for (const s of [-1, 1]) {
    const y = (p: P2[]): P2[] => p.map(([a, b]) => [a * s, b]);
    kit.add(back(panel(y([[0.47, 0.888], [0.755, 0.862], [0.782, 0.8], [0.715, 0.768], [0.47, 0.768]]), { depth: 0.02 }), -0.034), col.black);
    for (const [a, b, w] of [[[0.49, 0.826], [0.655, 0.822], 0.016], [[0.648, 0.822], [0.752, 0.852], 0.015], [[0.648, 0.822], [0.72, 0.782], 0.015]] as [P2, P2, number][])
      kit.add(back(panel(strip([a[0] * s, a[1]], [b[0] * s, b[1]], w), { depth: 0.012, bevel: 0.004 }), -0.013), red);
    // Exhausts, high in the middle.
    const pipe = (p: P2[]) => onRear(lathe(p, 22).move(s * 0.33, 0.585, 0), TAIL - 0.04);
    kit.add(pipe([[0.068, -0.03], [0.068, 0.062], [0.06, 0.07], [0.053, 0.062], [0.05, -0.02]]), { color: 0x8f8a92, gloss: 1, crease: 50 });
    kit.add(pipe([[0.05, 0.005], [0, 0.005]]), col.void);
    kit.add(pipe([[0.024, 0.0], [0.024, 0.03], [0.018, 0.034], [0, 0.034]]), col.steel);
    // Two slits in the corner.
    for (const h of [0, 0.045]) kit.add(back(panel(y([[0.665, 0.585 - h], [0.8, 0.62 - h], [0.795, 0.6 - h], [0.65, 0.565 - h]]), { depth: 0.002 }), 0.001), col.dark);
  }
  kit.add(back(panel(rect(-0.17, 0.52, 0.17, 0.62, 0.01, 2), { depth: 0.014, bevel: 0.003 }), -0.026), { color: 0xe9e2d2 });
  kit.add(back(panel(rect(-0.2, 0.635, 0.2, 0.655), { depth: 0.012, bevel: 0.003 }), -0.026), col.plastic);
}

function furniture(kit: Kit, paint: { color: number; gloss: number }) {
  // Flush handles.
  kit.both(skin(panel(rect(0.12, 0.53, 0.33, 0.575, 0.012, 2), { depth: 0.002 }), 0.0008), col.dark);
  kit.both(skin(panel(rect(0.127, 0.537, 0.3, 0.568, 0.009, 2), { depth: 0.007, bevel: 0.003 }), 0.001), paint);
  // Mirrors on thin arms.
  kit.both(tube(bend([[0.75, 0.985, -0.575], [0.87, 0.995, -0.565], [0.935, 1.03, -0.53]], 0.04, 3), [0.028, 0.012]), { ...col.black, crease: 40 });
  const head = onRear(panel(poly([[0.87, 1.02, 0.02], [1.0, 1.0, 0.02], [1.065, 1.035, 0.02], [1.05, 1.095, 0.02], [0.92, 1.105, 0.02]], 2), { depth: 0.11, bevel: 0.03, segments: 3, back: true }).map((x, y, d) => [x, y, -d], true), -0.44);
  kit.both(head, { ...col.black, crease: 45 });
  kit.both(onRear(panel(poly([[0.885, 1.03, 0.01], [0.998, 1.012, 0.01], [1.05, 1.04, 0.01], [1.038, 1.085, 0.01], [0.928, 1.093, 0.01]], 2), { depth: 0.003 }), -0.4405), { color: 0xb8bccb, gloss: 1 });
}

/** Closed underneath, dark wheel houses, and a cabin worth looking into. */
function inside(kit: Kit, second: number) {
  const lift = (p: P2[]): P2[] => p.map(([z, y]) => [z, Math.max(y, 0.285)]);
  // Wheel houses, floor and sills as one block across the car ...
  const tub: P2[] = [[-1.86, 0.3], ...lift(arch(-AXLE, 0.505)), ...lift(arch(AXLE, 0.525)), [1.95, 0.32], [1.95, 0.8], [1.6, 0.86], [1.31, 0.9], [0.62, 0.9], [0.62, 0.42], [-0.6, 0.42], [-0.6, 0.78], [-0.95, 0.84], [-1.31, 0.892], [-1.6, 0.8], [-1.86, 0.67]];
  kit.add(onSide(panel(tub, { depth: 1.66, back: true }), -0.83), col.dark);
  // ... and a narrower one between the wheels.
  const spine: P2[] = [[-1.9, 0.285], [1.86, 0.285], [2, 0.4], [2, 0.8], [1.31, 0.9], [0.62, 0.9], [0.62, 0.41], [-0.6, 0.41], [-0.6, 0.88], [-1.31, 0.87], [-1.6, 0.79], [-1.9, 0.7]];
  kit.add(onSide(panel(spine, { depth: 0.92, back: true }), -0.46), col.dark);
  // Undertrays follow the plan of nose and tail.
  const tray = (z: number, y: number, z1: number, inset: number): P2[] => {
    const edge = steps(-0.78, 0.78, 12).map((x): P2 => [x, shape(x, y, z)[2] + inset]);
    return [...edge, [0.84, z1], [-0.84, z1]];
  };
  kit.add(onTop(panel(tray(NOSE, 0.34, -1.82, 0.004), { depth: 0.065, back: true }), 0.283), col.dark);
  kit.add(onTop(panel(tray(TAIL, 0.4, 1.83, -0.004), { depth: 0.1, back: true }).map((x, z, d) => [x, z, d + 0.075 * Math.max(0, (z - 1.86) / 0.24)]), 0.292), col.dark);

  // ---- cabin
  kit.add(skinTop(panel([...steps(-0.965, 0.965, 16).map((a): P2 => { const [e, z] = scuttle(a); return [e, z + 0.012]; }), [scuttle(0.965)[0], SCUTTLE], [scuttle(-0.965)[0], SCUTTLE]], { depth: 0.004 }), 0.002), { color: 0x24212a });
  kit.add(block(1.44, 0.2, 0.2, 0, 0.845, -0.55, 0.04), { color: 0x24212a });
  kit.add(block(0.4, 0.07, 0.16, -0.34, 0.95, -0.54, 0.025), col.dark);
  kit.add(block(0.2, 0.2, 1.0, 0, 0.5, -0.05, 0.03), col.dark);
  kit.add(onRear(panel(rect(-0.09, 0.79, 0.09, 0.9, 0.012, 2), { depth: 0.006 }), -0.452), { color: 0x7f93a8 });
  kit.add(block(1.06, 0.24, 0.32, 0, 1.055, 0.78, 0.02), col.dark); // bulkhead behind the seats
  kit.add(block(1.5, 0.1, 0.1, 0, 0.92, 0.6, 0.02), col.dark);
  for (const s of [-1, 1]) {
    const x = s * 0.35, leather = { color: 0x3b3742 }, trim = { color: second };
    kit.add(box(0.46, 0.13, 0.5, 0.04).rotX(-0.12).move(x, 0.5, 0.02), leather);
    kit.add(box(0.44, 0.6, 0.11, 0.045).rotX(0.36).move(x, 0.79, 0.36), leather);
    kit.add(box(0.24, 0.16, 0.09, 0.035).rotX(0.36).move(x, 1.09, 0.455), leather);
    for (const k of [-1, 1]) kit.add(box(0.07, 0.5, 0.09, 0.025).rotX(0.36).move(x + k * 0.2, 0.79, 0.315), leather);
    kit.add(box(0.12, 0.52, 0.012, 0.004).rotX(0.36).move(x, 0.81, 0.303), trim);
  }
  const wheel = (s: Soup) => s.rotX(-0.4).move(-0.35, 0.9, -0.37);
  kit.add(wheel(tube(circle(0.165, 18).map(([a, b]): P3 => [a, Math.max(b, -0.135), 0]), 0.014, 6, [0, 0, 1], true)), { color: 0x201d25, crease: 60 });
  kit.add(wheel(box(0.31, 0.045, 0.02, 0.006)), col.dark);
  kit.add(wheel(rod(0.045, 0.03, 12).add(rod(0.024, 0.2, 6).move(0, 0, -0.2))), col.dark);
}
