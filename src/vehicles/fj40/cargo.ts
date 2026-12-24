import { bend, box, circle, Kit, lathe, onRear, onSide, panel, poly, rod, Soup, tube, type P3 } from '../../truck/geo';
import { cabin, col, EAVE, HALF, TAIL } from './shape';

export const SPARE: P3 = [0.18, 1.1, TAIL + 0.205];
const DECK = 2.03, X = 0.56, Z0 = -0.02, Z1 = 1.22;

/** Small tubular rack with a rolled tent and a coil of rope. */
export function buildRack(kit: Kit) {
  const black = { color: 0x26232b, crease: 60 }, strap = { color: col.leather }, zinc = { color: col.zinc, gloss: 0.5 };

  // ---- rack --------------------------------------------------------------------------------------
  const loop = (y: number, o = 0): P3[] =>
    poly([[-X - o, Z0 - o, 0.11], [X + o, Z0 - o, 0.11], [X + o, Z1 + o, 0.11], [-X - o, Z1 + o, 0.11]], 5).map(([x, z]) => [x, y, z]);
  kit.add(tube(loop(DECK), 0.016, 6, [0, 1, 0], true), black);
  kit.add(tube(loop(DECK + 0.095, 0.012), 0.014, 6, [0, 1, 0], true), black);
  const gutter = cabin(EAVE) + 0.016;
  for (const z of [0.13, 0.6, 1.07]) {
    kit.both(tube(bend([[gutter, EAVE + 0.01, z], [gutter + 0.004, EAVE + 0.09, z], [X, DECK, z]], 0.05, 3), 0.013, 6), black);
    kit.both(box(0.034, 0.03, 0.07, 0.007).move(gutter, EAVE + 0.018, z), black);
    kit.add(onSide(rod(0.013, 2 * X, 6)).move(-X, DECK, z), black);
  }
  for (const x of [-0.34, -0.115, 0.115, 0.34]) kit.add(rod(0.01, Z1 - Z0, 6, 0.002).move(x, DECK + 0.012, Z0), black);
  for (const z of [0.13, 0.6, 1.07]) kit.both(tube([[X, DECK, z], [X + 0.012, DECK + 0.095, z]], 0.01, 6), black);
  for (const x of [-0.3, 0.3]) for (const [z, o] of [[Z0, -0.012], [Z1, 0.012]]) kit.add(tube([[x, DECK, z], [x, DECK + 0.095, z + o]], 0.01, 6), black);

  // ---- rolled tent -------------------------------------------------------------------------------
  const R = 0.135, L = 0.47, sag = (s: Soup) => s.map((x, y, z) => [x, Math.max(y, -R * 0.82) + R * 0.82, z * 1.06]);
  const lay = (s: Soup) => sag(onSide(s)).rotY(0.05).move(-0.02, DECK + 0.022, 0.98);
  // the canvas is wound up: its ends show the turns
  const end: [number, number][] = [[0, L - 0.012], [0.022, L - 0.012], [0.026, L], [0.05, L], [0.054, L - 0.012], [0.078, L - 0.01], [0.082, L + 0.004], [0.106, L + 0.004], [0.11, L - 0.008], [R - 0.012, L - 0.004], [R, L - 0.02]];
  const roll: [number, number][] = [...end.map(([r, z]): [number, number] => [r, -z]), [R * 1.03, -0.2], [R, 0], [R * 1.03, 0.2], ...end.slice().reverse()];
  kit.add(lay(lathe(roll, 22)), { color: col.canvas, crease: 45 });
  const flapEdge = lathe([[R * 1.005, -L + 0.05], [R * 1.05, -L + 0.052], [R * 1.05, L - 0.052], [R * 1.005, L - 0.05]], 22);
  flapEdge.p = flapEdge.p.filter((_, i, p) => { const t = Math.floor(i / 9) * 9, a = Math.atan2(p[t + 1] + p[t + 4] + p[t + 7], p[t] + p[t + 3] + p[t + 6]); return a > -0.6 && a < 0.75; });
  kit.add(lay(flapEdge), { color: 0xb3874a });
  for (const x of [-0.27, 0.27]) {
    kit.add(lay(lathe([[R * 1.0, -0.018], [R * 1.085, -0.016], [R * 1.085, 0.016], [R * 1.0, 0.018]], 22).move(0, 0, x)), strap);
    kit.add(lay(box(0.05, 0.012, 0.045, 0.005).rotZ(Math.PI * 0.72 - Math.PI / 2).move(R * 1.09 * Math.cos(Math.PI * 0.72), R * 1.09 * Math.sin(Math.PI * 0.72), x)), zinc);
  }
  // Poles in a bundle in front of it.
  for (const [dy, dz, len] of [[0, 0, 0.92], [0.004, 0.034, 0.88], [0.03, 0.017, 0.9]]) kit.add(onSide(rod(0.0155, len, 8)).rotY(0.05).move(-0.47, DECK + 0.036 + dy, 0.735 + dz), { color: col.wood });
  for (const x of [-0.3, 0.26]) kit.add(box(0.03, 0.066, 0.078, 0.014).move(x, DECK + 0.05, 0.75 - x * 0.05), strap);
  // Coil of rope.
  for (const [r, y] of [[0.115, 0.03], [0.108, 0.052], [0.116, 0.074]]) kit.add(tube(circle(r, 14).map(([a, b]): P3 => [a + 0.25, DECK + y, b + 0.33]), 0.0125, 5, [0, 1, 0], true), { color: col.rope, crease: 65 });
  kit.add(box(0.05, 0.075, 0.035, 0.01).move(0.25, DECK + 0.052, 0.33 + 0.112), strap);

}

/** Spade on the left, axe on the right, a water can on the rear corner. */
export function buildGear(kit: Kit) {
  const black = { color: 0x26232b }, strap = { color: col.leather }, steel = { color: col.steel }, zinc = { color: col.zinc, gloss: 0.5 };
  // ---- spade on the left -------------------------------------------------------------------------
  const sy = 1.13, sx = HALF + 0.03;
  const left = (s: Soup) => s.mirrored();
  kit.add(left(rod(0.0145, 1.0, 10).move(sx, sy, 0.56)), { color: col.wood });
  kit.add(left(tube(bend([[sx, sy, 0.565], [sx, sy - 0.03, 0.53], [sx, sy - 0.05, 0.485], [sx, sy + 0.05, 0.485], [sx, sy + 0.03, 0.53], [sx, sy, 0.565]], 0.018, 3), 0.009, 6, [1, 0, 0])), steel);
  kit.add(left(onSide(panel(poly([[1.5, sy - 0.018], [1.56, sy - 0.03, 0.01], [1.585, sy - 0.085, 0.02], [1.73, sy - 0.078, 0.05], [1.8, sy, 0.03], [1.73, sy + 0.078, 0.05], [1.585, sy + 0.085, 0.02], [1.56, sy + 0.03, 0.01], [1.5, sy + 0.018]], 3), { depth: 0.014, bevel: 0.005, back: true }), sx - 0.006).map((x, y, z) => [z > 1.7 ? x - (z - 1.7) * 0.12 : x, y, z])), zinc);
  // ---- axe on the right --------------------------------------------------------------------------
  const haft: P3[] = [[sx, sy - 0.01, 0.68], [sx, sy + 0.006, 0.8], [sx, sy + 0.004, 1.05], [sx, sy, 1.4]];
  kit.add(tube(haft, [0.011, 0.018]), { color: col.wood });
  kit.add(onSide(panel(poly([[1.31, sy + 0.035, 0.004], [1.31, sy - 0.03, 0.03], [1.27, sy - 0.1, 0.004], [1.44, sy - 0.1, 0.004], [1.39, sy - 0.03, 0.03], [1.39, sy + 0.035, 0.004]], 3), { depth: 0.03, bevel: 0.009, back: true }), sx - 0.015).map((x, y, z) => [y < sy - 0.05 ? sx + (x - sx) * 0.4 : x, y, z]), { color: 0xb9b3b4, gloss: 0.5 });
  // Brackets that hold both.
  const clip = (z: number) => new Soup().add(box(0.05, 0.05, 0.028, 0.006).move(HALF + 0.022, sy, z));
  for (const z of [0.7, 1.42]) kit.add(left(clip(z)), strap);
  for (const z of [0.78, 1.18]) kit.add(clip(z), strap);

  // ---- water can on the left rear corner ---------------------------------------------------------
  const cx = -0.722, cz = TAIL + 0.2, cy = 0.672;
  for (const y of [0, -0.045]) kit.add(box(0.12, 0.03, 0.1, 0.006).move(cx + 0.05, cy + y + 0.02, TAIL), black); // bolted to the body
  kit.add(box(0.19, 0.016, 0.36, 0.005).move(cx, cy - 0.006, cz), black);
  for (const s of [-1, 1]) kit.add(box(0.19, 0.05, 0.012, 0.004).move(cx, cy + 0.012, cz + s * 0.176), black);
  for (const s of [-1, 1]) kit.add(box(0.01, 0.05, 0.36, 0.004).move(cx + s * 0.09, cy + 0.012, cz), black);
  const side = onSide(panel(poly([[-0.165, 0, 0.035], [0.165, 0, 0.035], [0.165, 0.35, 0.05], [0.085, 0.42, 0.03], [-0.165, 0.42, 0.035]], 3), { depth: 0.075, bevel: 0.02, segments: 2 }));
  const press = onSide(panel(poly([[-0.12, 0.05], [0, 0.18], [0.12, 0.05], [0.13, 0.06], [0.015, 0.195], [0.13, 0.325], [0.12, 0.335], [0, 0.21], [-0.12, 0.335], [-0.13, 0.325], [-0.015, 0.195], [-0.13, 0.06]]), { depth: 0.01, bevel: 0.004 }), 0.073);
  const can = new Soup().add(side, side.mirrored(), press, press.mirrored());
  for (const k of [-0.035, 0, 0.035]) can.add(tube(bend([[k, 0.41, -0.12], [k, 0.462, -0.1], [k, 0.462, 0.03], [k, 0.41, 0.05]], 0.02, 2), 0.009, 6));
  kit.add(can.move(cx, cy + 0.004, cz), { color: col.can });
  kit.add(rod(0.028, 0.045, 12).rotX(-Math.PI / 2 + 0.7).move(cx, cy + 0.375, cz + 0.125), { color: col.dark });
  // strap round the can to the body
  kit.add(tube(poly([[cx - 0.081, cz - 0.17, 0.02], [cx + 0.081, cz - 0.17, 0.02], [cx + 0.081, cz + 0.171, 0.02], [cx - 0.081, cz + 0.171, 0.02]], 3).map(([x, z]): P3 => [x, cy + 0.26, z]), [0.003, 0.014], 4, [0, 1, 0], true), strap);
}

/** Swing-out carrier: a post on the right rear corner, two arms and a plate for the spare. */
export function buildCarrier(kit: Kit) {
  const tubeStyle = { color: col.trim, crease: 60 }, zinc = { color: col.zinc, gloss: 0.5 };
  const [sx, sy, sz] = SPARE, px = 0.715, pz = TAIL + 0.055, back = sz - 0.12;
  kit.add(rod(0.022, 0.56, 12).rotX(-Math.PI / 2).move(px, 0.655, pz), tubeStyle);
  for (const y of [0.7, 1.17]) {
    kit.add(box(0.075, 0.045, 0.07, 0.008).move(px - 0.005, y, TAIL + 0.015), zinc);
    kit.add(rod(0.029, 0.04, 12).rotX(-Math.PI / 2).move(px, y - 0.02, pz), zinc);
  }
  kit.add(tube(bend([[px, 1.12, pz], [0.45, 1.12, back], [sx - 0.1, 1.12, back], [sx - 0.1, 0.68, back], [px, 0.68, pz]], 0.07, 4), 0.019, 10), tubeStyle);
  kit.add(tube([[sx - 0.1, 0.7, back], [-0.12, 0.69, TAIL + 0.05]], 0.016, 8), tubeStyle); // to the latch on the left
  kit.add(box(0.05, 0.08, 0.06, 0.008).move(-0.12, 0.69, TAIL + 0.03), zinc);
  kit.add(onRear(panel(circle(0.13, 20, sx, sy), { depth: 0.03, bevel: 0.006, back: true }), back - 0.01), tubeStyle);
  kit.add(onRear(rod(0.03, 0.12, 12).move(sx, sy, 0), back), tubeStyle);
}
