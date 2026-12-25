import { bend, box, circle, grow, Kit, lathe, onFront, onSide, onTop, panel, poly, rect, rod, Soup, tube, type Corner, type P2 } from '../../truck/geo';
import type { Paint } from '../types';
import { col, HOOD_BACK, hoodDrop, hoodHalf, NOSE, pill, SILL, slice, steps, WING, WING_TOP } from './shape';

/** Bonnet, wings, grille and lamps. */
export function buildFace(kit: Kit, paint: Paint) {
  const red = { color: paint.main, gloss: 0.5 }, white = { color: paint.second, gloss: 0.5 }, dark = { color: col.dark };
  const chrome = { color: col.chrome, gloss: 1 }, zinc = { color: col.zinc, gloss: 0.5 };
  const drop = (s: Soup) => s.map((x, y, z) => [x, y + hoodDrop(z), z]);

  // ---- bonnet ------------------------------------------------------------------------------------
  const plan = (o: number, z0: number, z1: number, r: number): P2[] =>
    grow(poly([[-hoodHalf(z0), z0, r], [hoodHalf(z0), z0, r], [hoodHalf(z1), z1, 0.02], [-hoodHalf(z1), z1, 0.02]], 5), o);
  const crown = (s: Soup) => slice(s, 0, steps(-0.42, 0.42, 4)).map((x, y, z) => [x, y > 1.16 ? y + 0.02 * (1 - (x / 0.6) ** 2) : y, z]);
  kit.add(drop(crown(onTop(panel(plan(0, NOSE + 0.012, HOOD_BACK, 0.06), { depth: 0.1, bevel: 0.046, segments: 4, back: true }), 1.108))), red);
  // Fixed side aprons below it.
  kit.add(drop(onTop(panel(plan(-0.012, NOSE + 0.03, -0.6, 0.03), { depth: 0.07 }), 1.04)), red); // ends above the wing's underside
  kit.add(drop(onTop(panel(plan(-0.018, NOSE + 0.04, -0.6, 0.03), { depth: 0.13, back: true }), 0.985)), dark);
  // Hinges on the cowl.
  for (const x of [-0.42, 0.42]) {
    kit.add(onTop(panel(rect(x - 0.032, -0.735, x + 0.032, -0.644, 0.012, 2), { depth: 0.012, bevel: 0.004 }), 1.212), red);
    kit.add(onTop(panel(rect(x - 0.032, -0.618, x + 0.032, -0.56, 0.012, 2), { depth: 0.014, bevel: 0.004 }), 1.212), red);
    kit.add(onSide(rod(0.015, 0.08, 12)).move(x - 0.04, 1.226, -0.63), zinc);
  }
  // Rests for the folded windscreen, and the loops it straps to.
  for (const x of [-0.3, 0.3]) {
    const y = 1.222 + hoodDrop(-1.13);
    kit.add(box(0.05, 0.03, 0.09, 0.01).move(x, y + 0.008, -1.13), { color: col.trim });
    kit.add(tube(bend([[x - 0.03, y - 0.01, -1.23], [x - 0.03, y + 0.02, -1.23], [x + 0.03, y + 0.02, -1.23], [x + 0.03, y - 0.01, -1.23]], 0.012, 2), 0.005, 6), zinc);
  }
  // Side latches: a keeper on the bonnet, a spring lever on the apron.
  for (const z of [-1.36]) {
    const x = hoodHalf(z), y = 1.12 + hoodDrop(z);
    kit.both(box(0.02, 0.026, 0.05, 0.006).move(x + 0.004, y + 0.028, z), zinc);
    kit.both(box(0.022, 0.036, 0.06, 0.006).move(x, y - 0.05, z), zinc);
    for (const k of [-0.016, 0.016]) kit.both(rod(0.0055, 0.075, 6, 0.001).rotX(-Math.PI / 2).move(x + 0.016, y - 0.045, z + k), chrome);
  }

  // ---- wings -------------------------------------------------------------------------------------
  // One pressing, seen from the side: short lip in front, flat top, leg down to the sill.
  const lip = 0.986;
  const wing: Corner[] = [
    [-1.655, 0.79, 0.02], [-1.6, 0.775, 0.02], [-1.572, lip, 0.13], [-0.735, lip, 0.16], [-0.69, SILL, 0], [-0.612, SILL, 0], [-0.612, WING_TOP, 0.012], [-1.65, WING_TOP, 0.085],
  ];
  const IN = 0.45, R = 0.13;
  // In plan the front outer corner is rounded off.
  const round = (s: Soup) => slice(s, 2, steps(-1.655, -1.655 + R, 4).slice(1)).map((x, y, z) => {
    const t = Math.min(1, Math.max(0, (z + 1.655) / R)), k = 1 - (R * (1 - Math.sqrt(1 - (1 - t) ** 2))) / (WING - IN);
    return [IN + (x - IN) * k, y, z];
  });
  kit.both(round(onSide(panel(poly(wing, 5), { depth: WING - IN, bevel: 0.026, segments: 3, back: true }), IN)), red);
  // Dark liner so the pressing reads as sheet metal from below.
  const under: Corner[] = [[-1.585, 0.82], [-1.562, lip - 0.007, 0.12], [-0.742, lip - 0.007, 0.15], [-0.699, SILL + 0.01], [-0.68, SILL + 0.01], [-0.72, lip + 0.004, 0.15], [-1.58, lip + 0.004, 0.13], [-1.6, 0.82]];
  kit.both(onSide(panel(poly(under, 4), { depth: 0.33, back: true }), IN + 0.005), dark);
  // Piping between wing and apron.
  kit.both(tube([[hoodHalf(-1.6) + 0.004, WING_TOP + 0.001, -1.6], [hoodHalf(-0.62) + 0.004, WING_TOP + 0.001, -0.625]], 0.008, 6), dark);

  // Engine bay, narrow enough for the wheels to swing beside it.
  kit.add(box(0.64, 0.3, 0.98, 0.01).move(0, 0.92, -1.12), dark);
  kit.add(box(1.0, 0.06, 0.98, 0.004).move(0, 1.018, -1.12), dark);

  kit.add(box(1.02, 0.34, 0.03, 0.004).move(0, 0.83, -1.582), dark); // behind the radiator shell

  // Round turn signals standing on the wings.
  for (const s of [-1, 1]) {
    const x = s * 0.685, y = WING_TOP + 0.052, z = -1.5;
    kit.add(onTop(panel(rect(x - 0.028, z - 0.01, x + 0.028, z + 0.06, 0.014, 3), { depth: 0.04, bevel: 0.006 }), WING_TOP - 0.005), red);
    kit.add(onFront(lathe([[0, -0.058], [0.022, -0.054], [0.04, -0.03], [0.047, 0], [0.048, 0.02], [0.042, 0.024]], 16).move(x, y, 0), z), { ...chrome, crease: 60 });
    kit.add(onFront(lathe([[0.043, 0.016], [0.04, 0.03], [0.026, 0.039], [0, 0.043]], 16).move(x, y, 0), z), { color: col.amber, gloss: 0.5, crease: 60 });
  }

  // ---- radiator shell ----------------------------------------------------------------------------
  const Y = 0.915, L = 0.462, HR = 0.132, LAMP = 0.33;
  const shell: Corner[] = [[-0.5, 0.67, 0.02], [0.5, 0.67, 0.02], [0.5, 1.068, 0.05], [-0.5, 1.068, 0.05]];
  kit.add(onFront(panel(poly(shell), { holes: [pill(L - 0.02, HR - 0.02, Y)], depth: 0.07, bevel: 0.02, segments: 3, back: true }), NOSE + 0.07), red);
  kit.add(box(0.94, 0.26, 0.02, 0.002).move(0, Y, NOSE + 0.045), { color: 0x17151b });
  const lampHole = (x: number) => circle(0.094, 24, x, Y);
  const mouth: Corner[] = [[-0.2, Y - 0.094, 0.02], [0.2, Y - 0.094, 0.02], [0.2, Y + 0.094, 0.02], [-0.2, Y + 0.094, 0.02]];
  kit.add(onFront(panel(pill(L, HR, Y, 8), { holes: [lampHole(-LAMP), lampHole(LAMP), poly(mouth)], depth: 0.038, bevel: 0.012, segments: 3 }), NOSE + 0.012), white);
  // Mesh.
  const mesh = new Soup();
  for (let i = -3; i <= 3; i++) mesh.add(onFront(panel(rect(-0.205, Y + i * 0.0255 - 0.0033, 0.205, Y + i * 0.0255 + 0.0033), { depth: 0.008 }), NOSE + 0.012));
  for (let i = -7; i <= 7; i++) mesh.add(onFront(panel(rect(i * 0.0255 - 0.0033, Y - 0.098, i * 0.0255 + 0.0033, Y + 0.098), { depth: 0.008 }), NOSE + 0.016));
  kit.add(mesh, { color: 0xb9b0ac });
  for (const x of [-LAMP, LAMP]) {
    kit.add(onFront(lathe([[0.096, -0.02], [0.096, 0.004], [0.09, 0.013], [0.083, 0.012], [0.079, 0]], 24).move(x, Y, 0), NOSE - 0.022), { ...chrome, crease: 65 });
    kit.add(onFront(lathe([[0.082, -0.004], [0.074, 0.01], [0.048, 0.02], [0.044, 0.016]], 24).move(x, Y, 0), NOSE - 0.022), { color: 0x9aa6b8, gloss: 0.5, head: true, crease: 60 });
    kit.add(onFront(lathe([[0.045, 0.012], [0.042, 0.023], [0.022, 0.029], [0, 0.031]], 18).move(x, Y, 0), NOSE - 0.022), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
  }
}
