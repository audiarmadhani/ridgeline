import {
  bend, box, circle, type Kit, lathe, onFront, onRear, onSide, panel, poly, rect, rod, Soup, tube, type P2, type P3, type Style,
} from '../../truck/geo';
import { amber, AXLE, BED0, BED1, chrome, cream, dark, FLOOR, frame, lining, RAIL, rope, steel, steps, tail, wood, woodDark } from './dims';

const OUT = 1.0, MIDDLE = (BED0 + BED1) / 2, LONG = BED1 - BED0;
const HEM = 1.7, BOWS = steps(BED0 + 0.01, BED1 + 0.02, 4);

/** Half of the tilt's cross section from the hem to the middle of the top. */
const half: P2[] = [[1.014, HEM], [1.016, 1.82], [1.006, 2.05], [0.99, 2.25]];
for (let i = 1; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); half.push([0.7 + 0.29 * Math.cos(a), 2.25 + 0.271 * Math.sin(a) ** 0.95]); }
for (let i = 3; i >= 0; i--) { const x = (i / 4) * 0.7; half.push([x, 2.585 - 0.13 * x * x]); }
const section: P2[] = [...half, ...half.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y])];
/** The cloth stands proud over the bows and sinks in between them. */
const sag = (z: number) => {
  const k = Math.min(3, Math.max(0, Math.floor(((z - BOWS[0]) / (BOWS[4] - BOWS[0])) * 4))), t = (z - BOWS[k]) / (BOWS[1] - BOWS[0]), near = Math.min(t, 1 - t) * (BOWS[1] - BOWS[0]);
  return near < 0.03 ? -0.012 : 0.034 * Math.pow(4 * t * (1 - t), 0.7);
};
const cloth = ([x, y]: P2, z: number, out = 0, dip = sag(z)): P3 => {
  const d = out - dip * Math.min(1, Math.max(0, (y - HEM) / 0.25)), l = Math.hypot(x, y - 1.75) || 1, up = Math.min(1, Math.max(0, (y - 2.1) / 0.3));
  return [x + d * ((x / l) * up + Math.sign(x) * (1 - up)), y + ((d * (y - 1.75)) / l) * up, z];
};

/** The flat bed with its drop sides and the canvas over it. `boards` is the cab's paint. */
export function buildBed(kit: Kit, boards: Style, canvas: Style) {
  kit.add(box(2 * OUT - 0.02, 0.05, LONG, 0.008).move(0, FLOOR - 0.03, MIDDLE), frame);
  for (let i = 0; i < 9; i++) kit.add(box(0.205, 0.016, LONG - 0.06, 0.005).move((i - 4) * 0.213, FLOOR - 0.002, MIDDLE), woodDark);
  kit.both(box(0.09, 0.21, LONG - 0.08, 0.012).move(0.33, 1.235, MIDDLE), frame);
  for (const z of steps(BED0 + 0.06, BED1 - 0.1, 4)) { const h = Math.abs(z - AXLE) < 0.2 ? 0.034 : 0.07; kit.add(box(1.94, h, 0.07, 0.01).move(0, FLOOR - 0.05 - h / 2, z), frame); } // shallow over the wheels

  // ---- drop sides: three boards each, dark behind the gaps, posts, hinges and latches
  const wall = (from: number, to: number, lay: (s: Soup, d: number) => Soup) => {
    const s = new Soup();
    for (let i = 0; i < 3; i++) { const y = FLOOR - 0.02 + i * 0.138; s.add(lay(panel(rect(from, y, to, y + 0.129, 0.006, 1), { depth: 0.026, bevel: 0.008 }), 0.974)); }
    return s;
  };
  const right = (s: Soup, d: number) => onSide(s, d), mid = MIDDLE;
  for (const [a, b] of [[BED0 + 0.035, mid - 0.032], [mid + 0.032, BED1 - 0.035]]) {
    kit.both(wall(a, b, right), boards);
    for (const z of [a + 0.16, b - 0.16]) {
      kit.both(box(0.018, 0.36, 0.045, 0.005).move(OUT + 0.003, FLOOR + 0.16, z), frame);
      kit.both(rod(0.017, 0.09, 8).move(OUT + 0.006, FLOOR - 0.035, z - 0.045), steel);
    }
  }
  kit.both(box(0.02, 0.42, LONG - 0.02, 0.003).move(0.964, FLOOR + 0.19, MIDDLE), woodDark);
  for (const z of [BED0 + 0.005, mid, BED1 - 0.005]) {
    kit.both(box(0.06, 0.46, 0.058, 0.01).move(0.985, FLOOR + 0.18, z), frame);
    if (z > BED0 + 0.1) kit.both(new Soup().add(box(0.02, 0.05, 0.11, 0.005).move(OUT + 0.018, RAIL - 0.07, z), box(0.018, 0.1, 0.022, 0.005).rotX(0.3).move(OUT + 0.03, RAIL - 0.105, z + 0.03)), chrome);
  }
  const back = (s: Soup, d: number) => onRear(s, d + BED1 - 0.985);
  kit.add(wall(-0.95, 0.95, back), boards);
  kit.add(box(1.935, 0.42, 0.02, 0.003).move(0, FLOOR + 0.19, BED1 - 0.022), woodDark);
  for (const x of [-0.72, -0.24, 0.24, 0.72]) {
    kit.add(box(0.045, 0.36, 0.018, 0.005).move(x, FLOOR + 0.16, BED1 + 0.018), frame);
    kit.add(onSide(rod(0.017, 0.09, 8)).move(x - 0.045, FLOOR - 0.035, BED1 + 0.02), steel);
  }
  kit.both(new Soup().add(box(0.11, 0.05, 0.02, 0.005).move(0.955, RAIL - 0.07, BED1 + 0.036), box(0.022, 0.1, 0.018, 0.005).rotZ(0.3).move(0.93, RAIL - 0.105, BED1 + 0.048)), chrome);

  // ---- headboard, with a rack of steel above it that keeps the load off the cab
  kit.add(wall(-0.95, 0.95, (s, d) => onFront(s, BED0 + 0.955 - d + 0.02)), boards);
  kit.add(box(1.935, 0.42, 0.02, 0.003).move(0, FLOOR + 0.19, BED0 + 0.03), woodDark);
  kit.add(tube(bend([[-0.9, FLOOR, BED0 - 0.012], [-0.9, 2.46, BED0 - 0.012], [0.9, 2.46, BED0 - 0.012], [0.9, FLOOR, BED0 - 0.012]], 0.16, 5), 0.021, 8), { ...frame, crease: 60 });
  for (const y of [1.98, 2.24]) kit.add(onSide(rod(0.014, 1.8, 8)).move(-0.9, y, BED0 - 0.012), frame);

  tilt(kit, canvas);
  lamps(kit);
}

function tilt(kit: Kit, canvas: Style) {
  const stations: number[] = [];
  for (let k = 0; k < 4; k++) { const a = BOWS[k], w = BOWS[1] - BOWS[0]; stations.push(a, a + 0.028, a + 0.05, a + w * 0.27, a + w * 0.5, a + w * 0.73, a + w - 0.05, a + w - 0.028); }
  stations.push(BOWS[4]);
  const skin = (out: number) => {
    const s = new Soup();
    for (let i = 1; i < stations.length; i++) for (let k = 1; k < section.length; k++) {
      const a = stations[i - 1], b = stations[i], p = section[k - 1], q = section[k];
      s.quad(cloth(p, a, out), cloth(q, a, out), cloth(q, b, out), cloth(p, b, out));
    }
    return s;
  };
  kit.add(skin(0), { ...canvas, crease: 35 });
  // The lining hangs straight, clear of the deepest sag.
  const inside = new Soup();
  for (let k = 1; k < section.length; k++) {
    const p = section[k - 1], q = section[k], a = BOWS[0] + 0.02, b = BOWS[4] - 0.002, o = -0.05;
    inside.quad(cloth(p, a, o, 0), cloth(p, b, o, 0), cloth(q, b, o, 0), cloth(q, a, o, 0));
  }
  kit.add(inside, lining);
  for (const z of BOWS.slice(1, 4)) kit.add(tube(section.filter((_, k) => k % 2 === 0).map((q) => cloth(q, z, -0.058, 0)), 0.013, 5, [0, 0, 1]), { ...frame, crease: 65 });
  // Rolled hem along the sides.
  kit.both(tube([[1.012, HEM, BOWS[0]], [1.012, HEM, BOWS[4]]], 0.011, 6), canvas);
  const rim = (z: number) => section.map((q): P2 => { const [x, y] = cloth(q, z); return [x, y]; });
  // Front wall, and a frame of cloth around the open back.
  kit.add(onFront(panel(rim(BOWS[0]), { depth: 0.012, bevel: 0.008, back: true }), BOWS[0] + 0.012), canvas);
  const opening: P2[] = [[-0.82, HEM], ...poly([[-0.82, HEM], [-0.8, 2.37, 0.16], [0.8, 2.37, 0.16], [0.82, HEM]], 5).slice(1, -1), [0.82, HEM]];
  const back = [...rim(BOWS[4]), ...opening];
  kit.add(onRear(panel(back, { depth: 0.014, bevel: 0.006, back: true }), BOWS[4] - 0.004), canvas);
  // The flap, rolled up and tied.
  const y = 2.34, z = BED1 + 0.095, R = 0.072;
  const curl: P2[] = [[0, -0.84], [0.018, -0.84], [0.02, -0.83], [0.036, -0.83], [0.038, -0.842], [0.054, -0.842], [0.056, -0.832], [R - 0.006, -0.832], [R, -0.82]];
  const roll = onSide(lathe([...curl, [R, -0.5], [R * 0.95, -0.2], [R, 0.1], [R * 0.96, 0.4], ...curl.slice().reverse().map(([r, q]): P2 => [r, -q])], 16)).move(0, y, z);
  kit.add(roll, canvas);
  kit.add(onRear(panel(rect(-0.82, y, 0.82, y + 0.13), { depth: 0.012, back: true })).rotX(0).move(0, 0, BED1 + 0.02).map((a, b, c) => [a, b, c + Math.max(0, y + 0.13 - b) * 0.36]), canvas);
  for (const x of [-0.5, 0.5]) {
    kit.add(onSide(lathe([[R, -0.018], [R + 0.007, -0.016], [R + 0.007, 0.016], [R, 0.018]], 16)).move(x, y, z), woodDark);
    kit.add(tube(bend([[x, y + 0.15, z - 0.055], [x, y + 0.05, z + 0.07], [x, y - 0.075, z + 0.045], [x + 0.01, y - 0.26, z + 0.03]], 0.04, 3), [0.013, 0.003], 4, [1, 0, 0]), woodDark);
  }
  // Lacing: eyelets in the hem, a cord down to hooks on the top board.
  const lace: P3[] = [], n = 9;
  for (let i = 0; i <= n * 2; i++) lace.push([1.026, i % 2 ? HEM - 0.052 : HEM + 0.042, BED0 + 0.06 + (i / (n * 2)) * (LONG - 0.12)]);
  kit.both(tube(lace, 0.0085, 3), { color: 0xe9dcc0, crease: 65 });
  for (let i = 0; i <= n; i++) kit.both(onSide(lathe([[0.02, 0], [0.017, 0.009], [0, 0.009]], 7)).move(1.016, HEM + 0.044, lace[i * 2][2]), steel);
  for (let i = 0; i < n; i++) kit.both(onSide(lathe([[0.012, 0], [0.012, 0.032], [0, 0.032]], 6)).move(1.0, HEM - 0.054, lace[i * 2 + 1][2]), dark);
  // A sewn-on patch, and a stitched seam along both shoulders.
  const patch = (z0: number, y0: number, w: number, h: number, sx: number, color: number) => {
    const s = new Soup(), zs = steps(z0, z0 + w, 5), ys = steps(y0, y0 + h, 2), at = (yy: number, zz: number): P3 => { const p = cloth([1.016 - Math.max(0, yy - 1.82) * 0.055, yy], zz, 0.013); return [p[0] * sx, p[1], p[2]]; };
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) s.quad(at(ys[k], zs[i]), at(ys[k + 1], zs[i]), at(ys[k + 1], zs[i + 1]), at(ys[k], zs[i + 1]));
    kit.add(sx < 0 ? s.flip() : s, { color, crease: 60 });
  };
  patch(1.53, 1.9, 0.24, 0.2, 1, 0xb08a5a);
  patch(0.62, 1.86, 0.2, 0.26, -1, 0x9c8f6a);
}

function lamps(kit: Kit) {
  const z = BED1 - 0.03, at = (s: Soup, x: number, y: number) => onRear(s.move(x, y, 0), z);
  // Brackets under the bed's corners, big round lamps on them.
  kit.both(onRear(panel(poly([[0.58, 1.09, 0.03], [0.95, 1.05, 0.05], [0.95, FLOOR - 0.05], [0.58, FLOOR - 0.05]], 3), { depth: 0.018, bevel: 0.005, back: true }), z - 0.02), frame);
  const lamp = (x: number, y: number, r: number, style: Style) => {
    kit.both(at(lathe([[r + 0.006, -0.01], [r + 0.006, 0.05], [r, 0.058], [r - 0.012, 0.05]], 20), x, y), { ...dark, crease: 60 });
    kit.both(at(lathe([[r - 0.006, 0.04], [r - 0.012, 0.064], [r * 0.55, 0.078], [0, 0.082]], 20), x, y), { ...style, crease: 60 });
  };
  lamp(0.855, 1.16, 0.092, tail);
  lamp(0.665, 1.18, 0.066, amber);
  kit.both(at(lathe([[0.034, 0.07], [0.03, 0.09], [0, 0.093]], 14), 0.855, 1.16), { color: 0xe8573f, gloss: 0.5, tail: true });
  // Blank number plate on the left, and a rubber flap behind each wheel.
  kit.add(box(0.42, 0.13, 0.014, 0.004).move(-0.3, 1.24, BED1 + 0.012), dark);
  kit.add(box(0.395, 0.105, 0.01, 0.003).move(-0.3, 1.24, BED1 + 0.02), cream);
  for (const x of [-0.42, -0.18]) kit.add(box(0.03, 0.06, 0.1, 0.006).move(x, 1.285, BED1 - 0.04), dark);
}

/** What the truck carries and what hangs on it. All of it can be left at home. */
export function buildGear(kit: Kit) {
  // ---- load under the canvas, stacked so it shows over the tailgate
  crate(kit, -0.52, FLOOR + 0.01, 1.92, 0.68, 0.36, 0.5, 0.04);
  crate(kit, -0.5, FLOOR + 0.385, 1.95, 0.56, 0.3, 0.44, -0.08);
  crate(kit, 0.24, FLOOR + 0.01, 1.98, 0.6, 0.42, 0.46, -0.05);
  crate(kit, 0.1, FLOOR + 0.01, 1.35, 1.2, 0.75, 0.55, 0.02, 0.25);
  const drum = (x: number, z: number, color: number) => {
    const up = (s: Soup) => s.rotX(-Math.PI / 2).move(x, FLOOR + 0.01, z);
    kit.add(up(lathe([[0, 0], [0.155, 0], [0.16, 0.01], [0.155, 0.19], [0.165, 0.2], [0.155, 0.21], [0.155, 0.39], [0.165, 0.4], [0.155, 0.41], [0.158, 0.6], [0.15, 0.605], [0.146, 0.59], [0, 0.59]], 18)), { color, gloss: 0.3, crease: 45 });
  };
  drum(0.74, 2.02, 0x4d7a72);
  // Sack slumped on the right hand crate.
  kit.add(lathe([[0, 0], [0.17, 0.005], [0.215, 0.05], [0.22, 0.13], [0.18, 0.21], [0.1, 0.265], [0.045, 0.29], [0.04, 0.31], [0.062, 0.35], [0, 0.34]], 16).rotX(-Math.PI / 2).map((x, y, z) => [x * 1.15 + 0.25 * y, y, z * 0.85]).move(0.2, FLOOR + 0.44, 1.98), { color: 0xc9b48a, crease: 60 });
  // Storm lantern under the last bow, lit with the headlights.
  const lx = -0.02, ly = 2.1, lz = 2.24, up = (p: P2[], n = 12) => lathe(p, n).rotX(-Math.PI / 2).move(lx, ly, lz);
  kit.add(up([[0, 0], [0.05, 0], [0.052, 0.03], [0.036, 0.04]]), { color: 0xb8412f, gloss: 0.5 });
  kit.add(up([[0.034, 0.038], [0.046, 0.075], [0.034, 0.115]]), { color: 0xffe2a4, head: true, crease: 60 });
  kit.add(up([[0.036, 0.113], [0.044, 0.12], [0.02, 0.15], [0.022, 0.16], [0, 0.165]]), { color: 0xb8412f, gloss: 0.5 });
  kit.add(tube(bend([[lx - 0.054, ly + 0.03, lz], [lx - 0.054, ly + 0.14, lz], [lx, ly + 0.27, lz], [lx + 0.054, ly + 0.14, lz], [lx + 0.054, ly + 0.03, lz]], 0.04, 3), 0.005, 4), steel);
  kit.add(tube([[lx, ly + 0.24, lz], [lx, 2.54, lz]], 0.004, 4), steel);

  // ---- spade and pick on the headboard rack, business end up
  const z = BED0 - 0.055;
  const handle = (x: number, y0: number, y1: number) => kit.add(rod(0.018, y1 - y0, 8).rotX(-Math.PI / 2).move(x, y0, z), wood);
  handle(0.34, 1.5, 2.3);
  kit.add(onFront(panel(poly([[-0.03, 2.26, 0.01], [0.03, 2.26, 0.01], [0.035, 2.34, 0.02], [0.105, 2.37, 0.02], [0.1, 2.54, 0.05], [0, 2.63, 0.04], [-0.1, 2.54, 0.05], [-0.105, 2.37, 0.02], [-0.035, 2.34, 0.02]], 3), { depth: 0.014, bevel: 0.006, back: true }).move(0.34, 0, 0), z + 0.007), steel);
  kit.add(box(0.12, 0.03, 0.03, 0.01).move(0.34, 1.49, z), wood);
  handle(-0.02 + 0.14, 1.5, 2.5);
  kit.add(tube(bend([[0.12 - 0.27, 2.36, z], [0.12 - 0.12, 2.47, z], [0.12, 2.485, z], [0.12 + 0.12, 2.47, z], [0.12 + 0.26, 2.4, z]], 0.1, 4), [0.013, 0.02], 4, [0, 0, 1]), steel);
  kit.add(box(0.06, 0.07, 0.055, 0.01).move(0.12, 2.485, z), steel);
  for (const y of [1.98, 2.24]) kit.add(box(0.42, 0.03, 0.05, 0.006).move(0.24, y, z + 0.01), { color: 0x3a2f35 });

  // ---- air intake up the back corner of the cab, with a mushroom on top
  const px = 0.68, pz = 0.14;
  kit.add(tube(bend([[0.36, 1.1, pz], [px, 1.1, pz], [px, 2.42, pz]], 0.12, 5), 0.048, 12), { ...frame, crease: 60 });
  kit.add(lathe([[0.048, 0], [0.105, 0.02], [0.12, 0.045], [0.12, 0.12], [0.1, 0.15], [0.05, 0.168], [0, 0.17]], 20).rotX(-Math.PI / 2).move(px, 2.4, pz), { ...frame, crease: 45 });
  kit.add(lathe([[0.121, 0.05], [0.125, 0.055], [0.125, 0.08], [0.121, 0.085]], 20).rotX(-Math.PI / 2).move(px, 2.4, pz), { color: 0xc94a35, crease: 45 });
  for (const y of [1.55, 2.0]) kit.add(box(0.13, 0.03, 0.2, 0.006).move(px, y, pz - 0.06), dark);

  // ---- tow rope, coiled over a peg on the tailgate
  const cx = 0.5, cy = 1.575, cz = BED1 + 0.055, coil = new Soup();
  for (let k = 0; k < 4; k++) coil.add(tube(circle(1, 16).map(([a, b]): P3 => [cx + a * (0.115 + k * 0.013), cy - 0.02 + b * (0.15 + k * 0.012) - k * 0.006, cz + (k % 2 ? 0.018 : -0.004) + 0.008 * Math.sin(a * 5 + k)]), 0.0145, 6, [0, 0, 1], true));
  coil.add(tube(bend([[cx + 0.1, cy - 0.12, cz + 0.02], [cx + 0.13, cy - 0.18, cz + 0.03], [cx + 0.12, cy - 0.23, cz + 0.02]], 0.05, 3), 0.0145, 6));
  kit.add(coil, rope);
  kit.add(box(0.05, 0.085, 0.075, 0.012).move(cx, cy + 0.145, cz), { color: 0x9c3b2c });
  kit.add(tube(bend([[cx + 0.12, cy - 0.22, cz + 0.02], [cx + 0.09, cy - 0.27, cz + 0.02], [cx + 0.12, cy - 0.32, cz + 0.02], [cx + 0.15, cy - 0.27, cz + 0.02], [cx + 0.125, cy - 0.23, cz + 0.02]], 0.03, 3), 0.01, 6, [0, 0, 1]), { color: 0xc94a35, crease: 65 });
}

function crate(kit: Kit, x: number, y: number, z: number, w: number, h: number, d: number, turn: number, board = 0.15) {
  const n = Math.max(2, Math.round(h / board)), boards = new Soup(), posts = new Soup(), at = (s: Soup) => s.rotY(turn).move(x, y, z), k = h / n;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) boards.add(box(w, k - 0.012, 0.02, 0.005).move(0, k * (i + 0.5), (s * d) / 2), box(0.02, k - 0.012, d, 0.005).move((s * w) / 2, k * (i + 0.5), 0));
  const m = Math.round(w / (board + 0.02));
  for (let i = 0; i < m; i++) boards.add(box(w / m - 0.01, 0.018, d + 0.02, 0.005).move((i + 0.5) * (w / m) - w / 2, h + 0.005, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.add(box(0.05, h + 0.01, 0.05, 0.007).move(sx * (w / 2 - 0.004), h / 2 + 0.002, sz * (d / 2 - 0.004)));
  kit.add(at(boards), wood);
  kit.add(at(posts), woodDark);
  kit.add(at(box(w - 0.02, h - 0.02, d - 0.02, 0.01).move(0, h / 2, 0)), { color: 0x4b372e });
}
