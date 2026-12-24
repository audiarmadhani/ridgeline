import { hex } from '../../look/palette';
import { bend, box, circle, Kit, lathe, onFront, onRear, onSide, onTop, panel, poly, rect, rod, Soup, tube, type Corner, type P2, type P3 } from '../../truck/geo';
import { BELT, c, FLOOR } from './dims';

const dark = { color: c.dark, crease: 60 }, black = { color: 0x26232b, crease: 60 }, strap = { color: 0x3a2f35 }, chrome = { color: c.chrome, gloss: 1, crease: 60 };
const RAIL = BELT + 0.004;

/** Everything a week in the hills needs, tied down in the bed. */
export function gear(kit: Kit) {
  chaseRack(kit);
  toolbox(kit);
  tarp(kit);
  spareGear(kit);
  firewood(kit);
  coolBox(kit);
  jack(kit);
}

/** Bar behind the cab with a guard for the window and two work lamps facing back over the load. */
function chaseRack(kit: Kit) {
  const z = 0.455, top = 2.09;
  const hoop: P3[] = bend([[-0.875, RAIL, z], [-0.72, top, z], [0.72, top, z], [0.875, RAIL, z]], 0.12, 6);
  kit.add(tube(hoop, 0.03, 10), black);
  for (const y of [1.62, 1.8]) { const w = 0.875 - ((y - RAIL) * 0.155) / (top - RAIL); kit.add(tube([[-w, y, z], [w, y, z]], 0.014, 8), black); }
  for (const x of [-0.4, 0, 0.4]) kit.add(tube([[x, 1.62, z], [x, top, z]], 0.012, 6), black);
  // Stays running back to the rails.
  kit.both(tube(bend([[0.745, 1.97, z], [0.8, 1.8, z + 0.25], [0.875, RAIL + 0.01, z + 0.98]], 0.12, 4), 0.024, 9), black);
  for (const a of [z, z + 0.98]) kit.both(box(0.085, 0.014, 0.13, 0.005).move(0.875, RAIL + 0.004, a), dark);
  for (const x of [-0.5, 0.5]) {
    const at = (s: Soup) => onRear(s.move(x, top + 0.1, 0), z);
    kit.add(at(lathe([[0, -0.07], [0.045, -0.062], [0.076, -0.01], [0.08, 0.022], [0.073, 0.034]], 20)), dark);
    kit.add(at(lathe([[0.076, 0.024], [0.073, 0.036], [0.066, 0.036], [0.064, 0.02]], 20)), chrome);
    kit.add(at(lathe([[0.067, 0.022], [0.054, 0.032], [0.026, 0.038], [0, 0.04]], 20)), { color: 0xf5efe0, gloss: 0.5, crease: 60 });
    kit.add(box(0.035, 0.06, 0.035, 0.006).move(x, top + 0.03, z), dark);
  }
}

/** Bright steel box from rail to rail, with two gull-wing lids. */
function toolbox(kit: Kit) {
  const z0 = 0.53, z1 = 0.99, y = RAIL + 0.012, plate = { color: 0xb3aeb8, gloss: 0.5 };
  kit.add(box(1.68, 0.44, z1 - z0 - 0.06, 0.012).move(0, y - 0.21, (z0 + z1) / 2), plate);
  kit.add(onTop(panel(rect(-0.925, z0, 0.925, z1, 0.02, 2), { depth: 0.03, bevel: 0.008, back: true }), y), plate);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -0.915 : 0.012, x1 = s < 0 ? -0.012 : 0.915;
    kit.add(onTop(panel(rect(x0, z0 + 0.008, x1, z1 - 0.008, 0.025, 3), { depth: 0.07, bevel: 0.02, segments: 3 }), y + 0.032), plate);
    // tread pattern: low studs, alternately turned
    const studs = new Soup();
    for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) {
      const x = x0 + 0.07 + (i * (x1 - x0 - 0.14)) / 10, z = z0 + 0.075 + (j * (z1 - z0 - 0.15)) / 4;
      const a = (i + j) % 2 ? 0.8 : -0.8, l = 0.024, w = 0.009, h = 0.007;
      const at = (u: number, v: number, k: number): P3 => [x + u * Math.cos(a) - v * Math.sin(a), y + 0.102 + k, z + u * Math.sin(a) + v * Math.cos(a)];
      const p = [at(-l, 0, 0), at(0, w, 0), at(l, 0, 0), at(0, -w, 0)], t = at(0, 0, h);
      for (let k = 0; k < 4; k++) studs.tri(p[k], p[(k + 1) % 4], t);
    }
    kit.add(studs, { color: 0xd2cdd6, gloss: 0.5 });
    kit.add(onRear(panel(rect(s * 0.46 - 0.055, y - 0.105, s * 0.46 + 0.055, y - 0.03, 0.012, 2), { depth: 0.018, bevel: 0.006 }), z1 - 0.032), dark);
  }
}

/** Canvas tarp rolled round its poles, buckled to the toolbox lids. */
function tarp(kit: Kit) {
  const y = RAIL + 0.113, r = 0.098, len = 1.22, z = 0.77;
  const put = (s: Soup) => onSide(s).rotY(0.04).move(-0.13, y + r * 0.93, z);
  const roll = lathe([[0, 0.03], [0.028, 0.03], [0.034, 0.012], [0.052, 0.012], [0.058, 0.03], [0.074, 0.03], [0.08, 0], [r - 0.004, 0.004], [r, 0.03], [r * 1.03, len * 0.3], [r * 0.985, len / 2], [r * 1.03, len * 0.72], [r, len - 0.03], [r - 0.004, len - 0.004], [0.08, len], [0.074, len - 0.03], [0.058, len - 0.03], [0.052, len - 0.012], [0.034, len - 0.012], [0.028, len - 0.03], [0, len - 0.03]], 20)
    .map((a, b, d) => [a, b, d - len / 2]);
  kit.add(put(roll), { color: 0xcf8a3a, crease: 55 });
  for (const k of [-0.36, 0.36]) {
    kit.add(put(lathe([[r, -0.02], [r * 1.09, -0.017], [r * 1.09, 0.017], [r, 0.02]], 20).move(0, 0, k)), { color: 0x5b3426, crease: 60 });
    kit.add(put(box(0.012, 0.05, 0.05, 0.004).rotZ(Math.PI / 2).move(0, r * 1.1, k)), { color: c.chrome, gloss: 0.5 });
  }
  // A pair of poles poking out of the end.
  kit.add(put(rod(0.013, len + 0.24, 8).move(0.012, 0.004, -len / 2 - 0.12)), { color: 0xc08a55 });
}

/** Rope coiled on the spare, straps over it, and a round fuel can beside it. */
function spareGear(kit: Kit) {
  const x = -0.12, z = 1.46, top = FLOOR + 0.012 + 0.27;
  const loops: P3[] = [], turns = 5, n = 16;
  for (let i = 0; i <= turns * n; i++) {
    const a = (i / n) * 2 * Math.PI, layer = i / n, r = 0.225 + 0.022 * Math.sin(layer * 2.4) + 0.008 * Math.sin(a * 3 + layer);
    loops.push([x + 0.015 + r * Math.cos(a), top + 0.02 + 0.024 * layer * 0.8 + 0.006 * Math.sin(a * 2 + layer * 2), z - 0.01 + r * Math.sin(a)]);
  }
  loops.push([x + 0.3, top + 0.05, z + 0.12], [x + 0.36, top - 0.02, z + 0.2]);
  kit.add(tube(loops, 0.0165, 5), { color: 0xe2c078, crease: 70 });
  for (const a of [0.5, 2.6, 4.6]) kit.add(lathe([[0.05, -0.016], [0.058, -0.014], [0.058, 0.014], [0.05, 0.016]], 12).rotY(-a).map((u, v, w) => [u, v * 1.15, w]).move(x + 0.015 + 0.226 * Math.cos(a), top + 0.066, z - 0.01 + 0.226 * Math.sin(a)), { color: 0xc94a35, crease: 60 });

  const fuel = (s: Soup) => s.rotX(-Math.PI / 2).move(0.44, FLOOR + 0.01, 1.24);
  kit.add(fuel(lathe([[0, 0], [0.13, 0], [0.138, 0.01], [0.134, 0.022], [0.134, 0.1], [0.139, 0.11], [0.134, 0.12], [0.134, 0.24], [0.139, 0.25], [0.134, 0.26], [0.134, 0.335], [0.125, 0.36], [0.06, 0.395], [0.03, 0.4], [0.03, 0.43], [0, 0.43]], 22)), { color: 0xb8392b, gloss: 0.5, crease: 50 });
  kit.add(fuel(lathe([[0.1335, 0.14], [0.1365, 0.142], [0.1365, 0.218], [0.1335, 0.22]], 22)), { color: 0xe9b949, crease: 50 });
  kit.add(tube(bend([[0.35, FLOOR + 0.38, 1.24], [0.37, FLOOR + 0.5, 1.24], [0.51, FLOOR + 0.5, 1.24], [0.53, FLOOR + 0.38, 1.24]], 0.04, 4), 0.008, 6), dark);
  // Water jug behind it.
  kit.add(box(0.24, 0.3, 0.3, 0.05).move(0.45, FLOOR + 0.17, 1.62), { color: 0x4f86a8, crease: 60 });
  kit.add(rod(0.035, 0.05, 12, 0.008).rotX(-Math.PI / 2).move(0.45, FLOOR + 0.315, 1.7), { color: 0xf2e6cf });
  kit.add(tube(bend([[0.45, FLOOR + 0.31, 1.5], [0.45, FLOOR + 0.38, 1.52], [0.45, FLOOR + 0.38, 1.62], [0.45, FLOOR + 0.31, 1.64]], 0.03, 3), 0.012, 6), { color: 0x4f86a8 });
}

/** Split logs stacked across the right rear corner, cut ends to the tail, with an axe in the top one. */
function firewood(kit: Kit) {
  const L = 0.46, z = 2.37, x0 = 0.02, bark = new Soup(), cut = new Soup();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const log = (x: number, y: number, r: number, turn: number, kind: number) => {
    const outline: Corner[] = kind === 0
      ? circle(r, 9, 0, 0, turn).map(([a, b]): Corner => [a * (0.94 + 0.12 * rnd()), b * (0.94 + 0.12 * rnd())])
      : [[0, 0], ...Array.from({ length: 6 }, (_, i): Corner => { const a = -0.8 + (i * 1.6) / 5; return [r * 1.75 * Math.cos(a), r * 1.75 * Math.sin(a)]; })].map(([a, b]): Corner => [(a - r) * Math.cos(turn) - b * Math.sin(turn), (a - r) * Math.sin(turn) + b * Math.cos(turn)]);
    const dz = (rnd() - 0.5) * 0.07, l = L * (0.94 + rnd() * 0.12), skew = (rnd() - 0.5) * 0.1;
    const put = (s: Soup) => s.rotY(skew).move(x, y, z + dz);
    const p: P2[] = outline.map(([a, b]) => [a, b]), body = panel(p, { depth: l, cap: false }).move(0, 0, -l / 2);
    put(body);
    if (kind === 0) bark.add(body);
    else { // split faces are pale, the round back keeps its bark
      for (let i = 0; i < body.p.length; i += 9) {
        const q = body.p.slice(i, i + 9), mid = Math.floor(i / 18);
        (mid === 0 || mid === p.length - 1 ? cut : bark).p.push(...q);
      }
    }
    cut.add(put(panel(p, { depth: 0.001 }).move(0, 0, l / 2)), put(panel(p, { depth: 0.001 }).scale(1, 1, -1).move(0, 0, -l / 2)));
  };
  const rows = [6, 6, 6, 5, 3];
  rows.forEach((n, j) => {
    for (let i = 0; i < n; i++) {
      const r = 0.054 + rnd() * 0.012, wide = 0.118;
      log(x0 + 0.075 + i * wide + (j % 2) * 0.05 + (rows[0] - n) * 0.03 + (rnd() - 0.5) * 0.012, FLOOR + 0.07 + j * 0.108, r, rnd() * 6.28, (i + j * 2) % 3 === 0 ? 0 : 1);
    }
  });
  kit.add(bark, { color: 0x6b4a3a, crease: 40 });
  kit.add(cut, { color: 0xd9a86c });
  // Strap over the stack.
  const s: P3[] = bend([[x0 - 0.02, FLOOR + 0.02, z], [x0 - 0.015, FLOOR + 0.42, z], [x0 + 0.17, FLOOR + 0.57, z], [x0 + 0.5, FLOOR + 0.57, z], [x0 + 0.76, FLOOR + 0.4, z], [x0 + 0.79, FLOOR + 0.02, z]], 0.06, 3);
  kit.add(tube(s, [0.02, 0.004]), { color: 0xc94a35 });
  // Axe, sunk into the pile.
  const tilt = (q: Soup) => q.rotX(-0.5).rotY(0.5).move(x0 + 0.3, FLOOR + 0.6, z - 0.12);
  kit.add(tilt(tube(bend([[0, 0.02, 0.03], [0, 0.03, 0.3], [0, 0.0, 0.62]], 0.2, 4), [0.012, 0.018])), { color: 0xc08a55 });
  kit.add(tilt(onSide(panel(poly([[-0.03, -0.085, 0.01], [0.055, -0.07, 0.01], [0.045, 0.045, 0.01], [-0.02, 0.045, 0.01]]), { depth: 0.028, bevel: 0.01, back: true }), -0.014)), { color: 0xb8392b });
}

/** Cool box with a pale lid, on a pallet in the left rear corner. */
function coolBox(kit: Kit) {
  const x = -0.44, z = 2.4, y = FLOOR + 0.085, wood = { color: 0xb07c4a };
  for (const k of [-0.24, 0, 0.24]) kit.add(box(0.07, 0.05, 0.46, 0.006).move(x + k, FLOOR + 0.035, z), wood);
  for (const k of [-0.18, 0, 0.18]) kit.add(box(0.66, 0.018, 0.1, 0.004).move(x, FLOOR + 0.07, z + k), wood);
  kit.add(box(0.62, 0.34, 0.38, 0.035).move(x, y + 0.17, z), { color: 0xc94a35, gloss: 0.5 });
  kit.add(onRear(panel(rect(x - 0.26, y + 0.1, x + 0.26, y + 0.2, 0.02), { depth: 0.006, bevel: 0.003 }), z + 0.189), { color: hex.paintCream, gloss: 0.5 });
  kit.add(onTop(panel(rect(x - 0.32, z - 0.2, x + 0.32, z + 0.2, 0.035), { depth: 0.09, bevel: 0.03, segments: 3, back: true }), y + 0.335), { color: hex.paintCream, gloss: 0.5 });
  kit.add(onTop(panel(rect(x - 0.24, z - 0.12, x + 0.24, z + 0.12, 0.03), { depth: 0.012, bevel: 0.01 }), y + 0.424), { color: hex.paintCream, gloss: 0.5 });
  for (const s of [-1, 1]) kit.add(tube(bend([[x + s * 0.312, y + 0.24, z - 0.1], [x + s * 0.35, y + 0.3, z - 0.1], [x + s * 0.35, y + 0.3, z + 0.1], [x + s * 0.312, y + 0.24, z + 0.1]], 0.03, 3), 0.011, 6), chrome);
  kit.add(onFront(panel(rect(x - 0.03, y + 0.28, x + 0.03, y + 0.37, 0.008, 2), { depth: 0.014, bevel: 0.004 })).scale(1, 1, -1).move(0, 0, z + 0.2), { color: c.chrome, gloss: 0.5 });
  kit.add(tube(bend([[x - 0.36, FLOOR + 0.03, z], [x - 0.335, y + 0.44, z], [x + 0.335, y + 0.44, z], [x + 0.36, FLOOR + 0.03, z]], 0.03, 3), [0.018, 0.004]), strap);
}

/** Farm jack clamped along the left rail. */
function jack(kit: Kit) {
  const x = -0.862, y = RAIL + 0.045, z0 = 1.56, L = 1.02, red = { color: 0xb8392b }, steel = { color: 0x77717f };
  const holes = Array.from({ length: 11 }, (_, i) => circle(0.0085, 6, z0 + 0.12 + i * 0.078, y));
  kit.add(onSide(panel(rect(z0, y - 0.02, z0 + L, y + 0.02), { holes, depth: 0.018, bevel: 0.003, back: true }), x - 0.009), steel);
  kit.add(box(0.07, 0.11, 0.13, 0.012).move(x + 0.01, y + 0.02, z0 + 0.26), red);
  kit.add(box(0.1, 0.03, 0.06, 0.008).move(x + 0.04, y + 0.045, z0 + 0.17), red);
  kit.add(box(0.12, 0.09, 0.016, 0.005).move(x, y + 0.005, z0 + L), red);
  kit.add(tube([[x + 0.022, y + 0.045, z0 + 0.3], [x + 0.022, y + 0.05, z0 + 0.92]], 0.011, 7), steel);
  for (const z of [z0 + 0.08, z0 + 0.8]) kit.add(box(0.05, 0.03, 0.04, 0.006).move(x, RAIL + 0.012, z), dark);
}
