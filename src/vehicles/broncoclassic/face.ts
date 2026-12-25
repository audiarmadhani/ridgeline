import { box, circle, grow, Kit, lathe, onFront, onTop, panel, poly, rect, Soup, type P2 } from '../../truck/geo';
import type { Paint } from '../types';
import { A, across, arch, AXLE, col, flank, HALF, HOOD, hoodDrop, legZ, NOSE, SILL } from './shape';

const H = 0.7; // half width of the bonnet
const drop = (s: Soup) => s.map((x, y, z) => [x, y > 1.09 ? y + hoodDrop(z) : y, z]);

/** Bonnet, wings, grille and lamps. */
export function buildFace(kit: Kit, paint: Paint) {
  const body = { color: paint.main, gloss: 0.5 }, white = { color: paint.second, gloss: 0.5 }, dark = { color: col.dark }, chrome = { color: col.chrome, gloss: 1, crease: 60 };

  // ---- wings: one slab each, softly rounded over the top
  const f = arch(-AXLE);
  const wing: P2[] = [[NOSE + 0.05, 0.64], [legZ(f, 0.64, true), 0.64], ...f.slice(1, -1), [legZ(f, SILL, false), SILL], [A - 0.004, SILL], [A - 0.004, HOOD], [NOSE + 0.05, HOOD]];
  kit.both(drop(flank(panel(wing, { depth: 0.21, bevel: 0.034, segments: 4, back: true }), -0.21)), body);
  const foot = legZ(f, SILL, false);
  kit.both(box(0.2, 0.012, A - foot + 0.006, 0.002).move(HALF - 0.122, SILL - 0.004, (A + foot) / 2), dark); // no paint underneath

  // ---- bonnet: a wide flat lid with a shallow raised field that narrows towards the nose
  const y = HOOD + 0.007, back = -0.735;
  kit.add(drop(onTop(panel(poly([[-H, NOSE + 0.008, 0.045], [H, NOSE + 0.008, 0.045], [H, back, 0.012], [-H, back, 0.012]]), { depth: 0.075, bevel: 0.03, segments: 4 }), y - 0.075)), body);
  kit.add(drop(onTop(panel(poly([[-0.34, NOSE + 0.13, 0.05], [0.34, NOSE + 0.13, 0.05], [0.5, back - 0.05, 0.04], [-0.5, back - 0.05, 0.04]]), { depth: 0.024, bevel: 0.021, segments: 3 }), y - 0.01)), body);
  kit.both(drop(onTop(panel(rect(H - 0.004, NOSE + 0.06, H + 0.01, back), { depth: 0.004 }), HOOD - 0.0028)), dark);
  // Cowl with a row of slots.
  kit.add(onTop(panel(rect(-0.76, back + 0.006, 0.76, -0.6), { depth: 0.08, bevel: 0.01 }), HOOD - 0.079), body);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) kit.add(box(0.05, 0.006, 0.014, 0.002).move(s * (0.17 + i * 0.075), HOOD + 0.002, back + 0.03), dark);

  // ---- front panel
  const nt = HOOD + hoodDrop(NOSE), mouth = rect(-0.765, 0.768, 0.765, 1.058, 0.03);
  kit.add(onFront(panel(across(0.64, nt - 0.002, 0.003), { holes: [mouth], depth: 0.058, bevel: 0.03, segments: 4, back: true }), NOSE + 0.056), body);
  kit.add(box(2 * HALF - 0.06, 0.4, 0.03, 0.002).move(0, 0.86, NOSE + 0.076), dark);
  // A bright rim round the opening.
  kit.add(onFront(panel(grow(mouth, 0.004), { holes: [grow(mouth, -0.013)], depth: 0.05, bevel: 0.006, segments: 2 }), NOSE + 0.046), chrome);

  // ---- grille: one flat pressing, a round lamp at either end, bars in between
  const Y = 0.913, LX = 0.628, R = 0.113;
  const open = rect(-0.486, 0.796, 0.486, 1.03, 0.012, 2);
  kit.add(onFront(panel(grow(mouth, -0.008), { holes: [open, circle(R + 0.004, 32, -LX, Y), circle(R + 0.004, 32, LX, Y)], depth: 0.03, bevel: 0.008, segments: 2 }), NOSE + 0.036), white);
  kit.add(onFront(panel(grow(mouth, 0.008), { depth: 0.006 }), NOSE + 0.066), { color: 0x131117 });
  const bars = new Soup();
  for (let i = 1; i < 5; i++) bars.add(box(0.99, 0.0125, 0.03, 0.004).move(0, 0.796 + i * 0.0468, NOSE + 0.026));
  for (let i = -5; i <= 5; i++) bars.add(box(0.0095, 0.24, 0.022, 0.003).move(i * 0.0835, Y, NOSE + 0.034));
  kit.add(bars, white);
  // Amber indicators set into the bars.
  for (const s of [-1, 1]) {
    kit.add(onFront(panel(rect(s * 0.408 - 0.052, 0.863, s * 0.408 + 0.052, 0.963, 0.01, 2), { depth: 0.022, bevel: 0.006 }), NOSE + 0.028), white);
    kit.add(onFront(panel(rect(s * 0.408 - 0.042, 0.873, s * 0.408 + 0.042, 0.953, 0.01, 2), { depth: 0.018, bevel: 0.007, segments: 2 }), NOSE + 0.014), { color: col.amber, gloss: 0.5 });
    const put = (p: P2[], n = 28) => onFront(lathe(p, n).move(s * LX, Y, 0), NOSE + 0.004);
    kit.add(put([[R, -0.03], [R, 0.012], [R - 0.006, 0.02], [R - 0.015, 0.02], [R - 0.02, 0.004]]), chrome);
    kit.add(put([[R - 0.017, 0], [R - 0.026, 0.014], [0.052, 0.025], [0.048, 0.02]]), { color: 0x9aa6b8, gloss: 0.5, head: true, crease: 60 });
    kit.add(put([[0.05, 0.016], [0.046, 0.028], [0.024, 0.035], [0, 0.037]], 20), { color: 0xf7f3ea, gloss: 0.5, head: true, crease: 60 });
  }

  // ---- wing furniture: amber markers and a stubby aerial foot
  kit.both(flank(panel(rect(-1.7, 0.935, -1.585, 0.985, 0.012, 2), { depth: 0.008, bevel: 0.003 }), -0.001), chrome);
  kit.both(flank(panel(rect(-1.692, 0.943, -1.593, 0.977, 0.008, 2), { depth: 0.008, bevel: 0.004 }), 0.005), { color: col.amber, gloss: 0.5 });
}
