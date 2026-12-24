import { bend, box, circle, grow, Kit, lathe, onFront, onTop, panel, poly, rect, rod, Soup, tube, type P2 } from '../../truck/geo';
import type { Paint } from '../types';
import { arch, AXLE, bar as strip, col, CORNER, fall, HALF, hood, legAt, NOSE, SILL, skin, slice, steps, uAt } from './shape';

const LAMP_X = 0.487, Y = 0.95, R = 0.122; // lamps, and the bar they sit in

/** Bonnet, wings, grille and lamps. */
export function buildFace(kit: Kit, paint: Paint) {
  const main = { color: paint.main, gloss: 0.5 }, white = { color: paint.second, gloss: 0.5 };
  const dark = { color: col.dark }, trim = { color: col.trim }, chrome = { color: col.chrome, gloss: 1 };
  const low = 0.83, top = 1.134;

  // ---- wings, round the corner to the grille -----------------------------------------------------
  const end = uAt(0.6);
  const wing: P2[] = [[0.704, SILL], [AXLE - legAt(SILL), SILL], ...arch(AXLE, 0, SILL).slice(1, -1), [AXLE + legAt(low), low], [end, low], [end, top], [0.704, top]];
  const drop = (s: Soup) => slice(s, 0, steps(0.7, 2.0, 1)).map((u, y, d) => [u, y > 1.12 ? y + fall(-Math.min(u, 2)) : y, d]);
  kit.both(skin(drop(panel(wing, { depth: 0.045, bevel: 0.006, segments: 1 })), -0.045, -1), main);
  kit.add(onFront(panel(rect(-0.6, low, 0.6, 1.046), { depth: 0.045 }), NOSE + 0.045), main);
  // Black plastic below, all the way across.
  const chin: P2[] = [[AXLE + legAt(0.56), 0.56], [AXLE + legAt(low), low - 0.006], [uAt(0), low - 0.006], [uAt(0), 0.56]];
  kit.both(skin(panel(chin, { depth: 0.05, bevel: 0.008 }), -0.046, -1), trim);

  // ---- bonnet, in three steps --------------------------------------------------------------------
  const plan = (o: number): P2[] => {
    const w = HALF - 0.006;
    return grow(poly([[-w, NOSE - 0.006, CORNER], [w, NOSE - 0.006, CORNER], [w, -0.706, 0.01], [-w, -0.706, 0.01]], 5), o);
  };
  kit.add(hood(onTop(panel(plan(0), { depth: 0.074, bevel: 0.05, segments: 4 }), 1.128)), main);
  const lid = (o: number) => grow(poly([[-0.56, NOSE + 0.045, 0.09], [0.56, NOSE + 0.045, 0.09], [0.7, -0.735, 0.03], [-0.7, -0.735, 0.03]], 5), o);
  kit.add(hood(onTop(panel(lid(0.008), { depth: 0.0215 }), 1.183)), dark); // shut line
  kit.add(hood(onTop(panel(lid(0), { depth: 0.035, bevel: 0.012, segments: 2 }), 1.183)), main);
  const bulge = poly([[-0.36, NOSE + 0.1, 0.07], [0.36, NOSE + 0.1, 0.07], [0.43, -0.75, 0.03], [-0.43, -0.75, 0.03]], 5);
  kit.add(hood(onTop(panel(bulge, { depth: 0.05, bevel: 0.032, segments: 3 }), 1.2)), main);
  // Slot in the raised part, with a lip behind it.
  const slot = (o: number) => grow(poly([[-0.27, -1.8, 0.02], [0.27, -1.8, 0.02], [0.285, -1.725, 0.02], [-0.285, -1.725, 0.02]], 3), o);
  kit.add(hood(onTop(panel(slot(0.012), { holes: [slot(-0.004)], depth: 0.012, bevel: 0.006, segments: 2 }), 1.249)), main);
  kit.add(hood(onTop(panel(slot(0), { depth: 0.004 }), 1.249)), dark);
  for (let i = 0; i < 13; i++) kit.add(hood(strip(0.008, 0.006, 0.07).move(-0.24 + i * 0.04, 1.254, -1.762)), { color: col.grain });
  kit.both(hood(box(0.03, 0.016, 0.05, 0.005).move(0.5, 1.222, -0.77)), dark);

  // ---- grille bar, as wide as the bonnet ---------------------------------------------------------
  const L = 0.612, lampHole = (x: number) => circle(0.099, 26, x, Y), mouth = rect(-0.355, Y - 0.079, 0.355, Y + 0.079, 0.018, 3);
  const bar = rect(-L, Y - R, L, Y + R, R * 0.96, 8);
  kit.add(onFront(panel(grow(bar, 0.007), { depth: 0.012 }), NOSE), dark);
  kit.add(onFront(panel(bar, { holes: [mouth, lampHole(-LAMP_X), lampHole(LAMP_X)], depth: 0.04, bevel: 0.014, segments: 2 }), NOSE), white);
  kit.add(onFront(panel(grow(bar, -0.01), { depth: 0.002 }), NOSE - 0.012), { color: col.black });
  // Mesh, drawn as leaning bars both ways.
  const mesh = new Soup(), h = 0.079;
  for (let i = -7; i <= 7; i++) for (const s of [-1, 1]) {
    const x = i * 0.05, d = 0.0035;
    if (Math.abs(x) + h * 0.6 > 0.4) continue;
    mesh.add(onFront(panel([[x - s * h * 0.6 - d, Y - h], [x - s * h * 0.6 + d, Y - h], [x + s * h * 0.6 + d, Y + h], [x + s * h * 0.6 - d, Y + h]], { depth: 0.006 }), NOSE - 0.014 - (s > 0 ? 0.003 : 0)));
  }
  kit.add(mesh, { color: 0x4a4650 });
  kit.add(onFront(panel(rect(-0.35, Y - 0.013, 0.35, Y + 0.013, 0.008, 2), { depth: 0.016, bevel: 0.006 }), NOSE - 0.014), trim);
  for (const x of [-LAMP_X, LAMP_X]) {
    const put = (p: P2[], n: number) => onFront(lathe(p, n).move(x, Y, 0), NOSE - 0.022);
    kit.add(put([[0.101, -0.012], [0.101, 0.016], [0.097, 0.022], [0.088, 0.021], [0.084, 0.008]], 28), { ...chrome, crease: 65 });
    kit.add(put([[0.087, 0.0], [0.08, 0.016], [0.056, 0.026], [0.05, 0.022]], 24), { color: 0x9fabba, gloss: 0.5, head: true, crease: 60 });
    kit.add(put([[0.052, 0.018], [0.049, 0.031], [0.026, 0.038], [0, 0.04]], 18), { color: col.lens, gloss: 0.5, head: true, crease: 60 });
  }

  // ---- turn signals that wrap the corners --------------------------------------------------------
  const a = 1.87, b = uAt(0.638), signal = (o: number) => grow(poly([[a, Y - 0.045, 0.03], [b, Y - 0.068, 0.03], [b, Y + 0.068, 0.03], [a, Y + 0.05, 0.03]], 4), o);
  kit.both(skin(panel(signal(0.008), { depth: 0.01, bevel: 0.003 }), -0.002, -1), dark);
  kit.both(skin(panel(signal(-0.002), { depth: 0.024, bevel: 0.012, segments: 2 }), 0.002, -1), { color: col.amber, gloss: 0.5 });
  kit.both(skin(panel(rect(b - 0.125, Y - 0.036, b - 0.035, Y + 0.036, 0.016, 3), { depth: 0.006, bevel: 0.003 }), 0.0245, -1), { color: 0xf6b15e, gloss: 0.5 });

  // Engine bay.
  kit.add(box(0.84, 0.2, 1.15, 0.01).move(0, 1.0, -1.3), dark);
  // Whip aerial foot on the right wing.
  kit.add(tube(bend([[0.77, 1.15, -0.86], [0.77, 1.21, -0.86], [0.78, 1.66, -0.72]], 0.02, 2), 0.004, 5), dark);
  kit.add(rod(0.014, 0.034, 10).rotX(-Math.PI / 2).move(0.77, 1.18, -0.86), dark);
}
