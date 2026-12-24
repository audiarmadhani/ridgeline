import { box, circle, grow, Kit, lathe, onFront, onTop, panel, poly, rect, type P2, type Style } from '../../truck/geo';
import { BELT, bow, CLAD, colors, HALF, hoodDrop, NOSE, sweep, tab } from './dims';

const dark = { color: colors.dark }, trim = { color: colors.trim }, strip = { color: colors.strip }, black = { color: 0x131117 };
const LAMP_X = 0.612, LAMP_Y = 1.022, R = 0.088;

/** A grid of thin bars, `nx` by `ny` openings, laid on the plane z. */
function mesh(kit: Kit, x: number, y0: number, y1: number, nx: number, ny: number, z: number) {
  for (let i = 1; i < nx; i++) kit.add(tab(0.009, y1 - y0, 0.012).move(-x + (2 * x * i) / nx, (y0 + y1) / 2, z + 0.006), strip);
  for (let i = 1; i < ny; i++) kit.add(tab(2 * x, 0.009, 0.014).move(0, y0 + ((y1 - y0) * i) / ny, z + 0.006), strip);
}

export function buildFace(kit: Kit, skin: Style) {
  const top = BELT + hoodDrop(NOSE) - 0.006, w = HALF - 0.03;
  const band = rect(-0.822, 0.928, 0.822, 1.118, 0.012, 2);
  // Painted frame: wings outside the lamps, a thin brow above them.
  kit.add(bow(onFront(panel(rect(-w, CLAD, w, top), { holes: [band], depth: 0.056, bevel: 0.016, segments: 2, back: true }), NOSE + 0.056)).map((x, y, z) => [x, y > 1.12 ? y + hoodDrop(z) - hoodDrop(NOSE) : y, z]), skin);
  kit.add(bow(onFront(panel(rect(-w + 0.01, 0.66, w - 0.01, top - 0.01), { depth: 0.02, back: true }), NOSE + 0.085)), dark);

  // One black panel across the whole face, with a round lamp and an indicator at each end.
  const lampHole = (x: number) => circle(R + 0.006, 28, x, LAMP_Y);
  kit.add(bow(onFront(panel(grow(band, 0.004), { holes: [lampHole(-LAMP_X), lampHole(LAMP_X)], depth: 0.03, bevel: 0.005 }), NOSE + 0.034)), { color: 0x201e25, gloss: 0.5 });
  kit.add(bow(onFront(panel(grow(band, 0.01), { depth: 0.006 }), NOSE + 0.05)), black);
  for (const s of [-1, 1]) {
    const x = s * LAMP_X, z = NOSE + sweep(LAMP_X);
    const put = (p: P2[], n: number) => onFront(lathe(p, n).rotY(s * 0.09).move(x, LAMP_Y, 0), z + 0.012);
    kit.add(put([[R + 0.006, -0.02], [R + 0.006, 0.026], [R + 0.001, 0.032], [R - 0.004, 0.03], [R - 0.006, 0.016]], 28), { color: colors.strip, gloss: 0.5, crease: 60 });
    // A bright ring, a dark well, and the lens in the middle of it.
    kit.add(put([[R - 0.004, 0.01], [R - 0.009, 0.027], [R - 0.026, 0.027], [R - 0.031, 0.008]], 28), { color: 0xfbf7ee, gloss: 0.5, head: true, crease: 70 });
    kit.add(put([[R - 0.028, 0.014], [0.04, 0.0]], 24), { color: 0x4b525e, gloss: 1 });
    kit.add(put([[0.046, 0.0], [0.044, 0.014], [0.036, 0.018]], 20), { color: colors.chrome, gloss: 1, crease: 60 });
    kit.add(put([[0.038, 0.012], [0.03, 0.024], [0.016, 0.03], [0, 0.032]], 18), { color: 0xc8d4e0, gloss: 0.5, head: true });
    kit.add(bow(onFront(panel(rect(s * 0.768 - 0.041, 0.944, s * 0.768 + 0.041, 1.1, 0.01, 2), { depth: 0.022, bevel: 0.009, segments: 2 }), NOSE + 0.012)), { color: colors.amber, gloss: 0.5 });
    for (const y of [0.983, 1.022, 1.061]) kit.add(bow(onFront(panel(rect(s * 0.768 - 0.036, y - 0.003, s * 0.768 + 0.036, y + 0.003), { depth: 0.004 }), NOSE - 0.009)), { color: 0xb35f1c });
  }

  // Grille: a proud rectangular frame round a mesh, with a plain bar through the middle and a comb of slots on top.
  const open = rect(-0.448, 0.956, 0.448, 1.074, 0.008, 2);
  kit.add(onFront(panel(rect(-0.482, 0.924, 0.482, 1.108, 0.014, 2), { holes: [open], depth: 0.07, bevel: 0.009, segments: 2 }), NOSE + 0.036), trim);
  kit.add(onFront(panel(grow(open, 0.006), { depth: 0.004 }), NOSE - 0.002), black);
  mesh(kit, 0.45, 0.954, 1.076, 30, 5, NOSE - 0.012);
  kit.add(box(0.9, 0.026, 0.022, 0.006).move(0, 1.015, NOSE - 0.02), strip);
  for (let i = 0; i < 30; i++) kit.add(tab(0.018, 0.012, 0.004).move(-0.435 + i * 0.03, 1.092, NOSE - 0.032), black);

  // Painted corner blocks with cut edges, each with a fog lamp.
  const plan = poly([[0.485, NOSE + 0.05], [0.485, NOSE - 0.045, 0.012], [0.7, NOSE - 0.045, 0.03], [0.9, NOSE + 0.045, 0.02], [HALF - 0.012, NOSE + 0.1, 0.01], [HALF - 0.014, NOSE + 0.135], [0.7, NOSE + 0.135]], 3);
  kit.both(onTop(panel(plan, { depth: 0.105, bevel: 0.02, segments: 3 }), 0.812), skin);
  kit.both(onTop(panel(plan, { depth: 0.115, bevel: 0.02, segments: 3 })).scale(1, -1, 1).move(0, 0.812, 0), skin);
  kit.both(onFront(panel(rect(0.545, 0.745, 0.67, 0.795, 0.01, 2), { holes: [rect(0.553, 0.752, 0.662, 0.788, 0.006, 2)], depth: 0.008, bevel: 0.003 }), NOSE - 0.043), dark);
  kit.both(onFront(panel(rect(0.55, 0.75, 0.665, 0.79), { depth: 0.002 }), NOSE - 0.044), black);
  kit.both(onFront(lathe([[0.017, 0], [0.013, 0.007], [0, 0.009]], 14).move(0.608, 0.77, 0), NOSE - 0.045), { color: colors.lens, gloss: 0.5, head: true });

  // Black middle between them: a second, lower mesh and a blank plate.
  const mouth = rect(-0.44, 0.722, 0.44, 0.822, 0.01, 2);
  kit.add(onFront(panel(rect(-0.482, CLAD - 0.01, 0.482, 0.922), { holes: [mouth], depth: 0.07, bevel: 0.01, back: true }), NOSE + 0.036), trim);
  kit.add(onFront(panel(grow(mouth, 0.006), { depth: 0.004 }), NOSE), black);
  mesh(kit, 0.442, 0.72, 0.824, 26, 4, NOSE - 0.012);
  kit.add(box(0.36, 0.086, 0.014, 0.004).move(0, 0.872, NOSE - 0.038), dark);
  kit.add(box(0.335, 0.066, 0.012, 0.003).move(0, 0.872, NOSE - 0.043), { color: 0xe6dcc6 });
  kit.add(box(1.6, 0.14, 0.1, 0.01).move(0, 0.64, NOSE + 0.1), dark); // closes the nose below
}
