import { hex } from '../look/palette';
import { colors, EAVE } from './dims';
import { bend, box, circle, Kit, lathe, onRear, onSide, panel, poly, rect, rod, Soup, tube, type P3 } from './geo';

const DECK = EAVE + 0.205; // top of the rack slats
const X = 0.68, Z0 = -0.5, Z1 = 2.02;

/** The rack. Its own lamps make way for a lamp rail from the workshop. */
export function buildRack(kit: Kit, lamps = true) {
  const black = { color: 0x24212a, crease: 60 };
  // Feet on the gutter.
  for (const z of [-0.3, 0.35, 1.0, 1.65]) {
    kit.both(tube(bend([[0.77, EAVE + 0.012, z], [0.78, EAVE + 0.06, z], [X, DECK - 0.03, z]], 0.03, 2), [0.03, 0.01]), black);
    kit.add(onSide(rod(0.017, 2 * X, 8)).move(-X, DECK - 0.03, z), black);
  }
  // Deck slats, lengthways.
  for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) kit.add(box(0.075, 0.016, Z1 - Z0, 0.004).move(x, DECK - 0.008, (Z0 + Z1) / 2), black);
  // Two rails round the outside, open along the top so gear can hang over.
  const loop = (y: number, o = 0): P3[] => {
    const p = poly([[-X - o, Z0 - o, 0.1], [X + o, Z0 - o, 0.1], [X + o, Z1 + o, 0.1], [-X - o, Z1 + o, 0.1]], 4);
    return p.map(([x, z]) => [x, y, z]);
  };
  kit.add(tube(loop(DECK - 0.02), 0.018, 8, [0, 1, 0], true), black);
  kit.add(tube(loop(DECK + 0.115, 0.012), 0.016, 8, [0, 1, 0], true), black);
  for (const z of [-0.38, 0.1, 0.58, 1.06, 1.54, 1.9]) kit.both(tube([[X, DECK - 0.02, z], [X + 0.012, DECK + 0.115, z]], 0.011, 6), black);
  for (const x of [-0.55, -0.18, 0.18, 0.55]) for (const [z, o] of [[Z0, -0.012], [Z1, 0.012]]) kit.add(tube([[x, DECK - 0.02, z], [x, DECK + 0.115, z + o]], 0.011, 6), black);
  // Lamps along the front, wearing yellow covers.
  if (lamps) for (const x of [-0.48, -0.16, 0.16, 0.48]) {
    const at = (s: Soup) => s.map((a, b, d) => [a + x, b + DECK + 0.075, Z0 - 0.045 - d], true);
    kit.add(at(lathe([[0, -0.05], [0.045, -0.045], [0.08, -0.005], [0.084, 0.02], [0.077, 0.03]], 18)), { color: colors.dark, crease: 60 });
    kit.add(at(lathe([[0.078, 0.025], [0.066, 0.037], [0.033, 0.045], [0, 0.047]], 18)), { color: hex.leafYellow, gloss: 0.5, crease: 60 });
  }
}

/** Puts a piece of luggage somewhere: it is modelled standing on y = 0. */
type Place = (s: Soup) => Soup;
const strap = { color: 0x3a2f35 };

/** Wooden crate with corner posts and boards, 0.44 x 0.52 and 0.3 high. */
export function crate(kit: Kit, at: Place) {
  const boards = new Soup(), posts = new Soup(), w = 0.44, h = 0.3, d = 0.52;
  for (let i = 0; i < 3; i++) {
    const y = 0.05 + i * 0.1;
    for (const s of [-1, 1]) boards.add(box(w, 0.088, 0.02, 0.006).move(0, y, s * d / 2), box(0.02, 0.088, d, 0.006).move(s * w / 2, y, 0));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.add(box(0.05, h + 0.02, 0.05, 0.008).move(sx * (w / 2 - 0.002), h / 2 + 0.005, sz * (d / 2 - 0.002)));
  for (let i = 0; i < 4; i++) boards.add(box(0.1, 0.018, d + 0.02, 0.005).move(-0.165 + i * 0.11, h + 0.005, 0));
  kit.add(at(boards), { color: 0xc08a55 });
  kit.add(at(posts), { color: 0x99683f });
  kit.add(at(box(w - 0.04, h - 0.04, d - 0.04, 0.01).move(0, h / 2, 0)), { color: 0x5b4238 });
}

/** Duffel bag of length `len` along z. */
export function duffel(kit: Kit, at: Place, len: number, r: number, color: number) {
  const body = lathe([[0, 0], [r * 0.6, 0.005], [r * 0.9, 0.03], [r, 0.09], [r * 1.02, len / 2], [r, len - 0.09], [r * 0.9, len - 0.03], [r * 0.6, len - 0.005], [0, len]], 18)
    .move(0, 0, -len / 2).map((x, y, z) => [x * 1.08, Math.max(y, -r * 0.8) + r * 0.8, z]);
  kit.add(at(body), { color, crease: 60 });
  const straps = new Soup();
  for (const k of [-0.24, 0.24]) straps.add(lathe([[r * 0.98, -0.02], [r * 1.045, -0.018], [r * 1.045, 0.018], [r * 0.98, 0.02]], 18).map((a, b, c) => [a * 1.08, Math.max(b, -r * 0.8) + r * 0.8, c + k * len]));
  straps.add(tube(bend([[0, r * 1.8, -0.24 * len], [0, r * 2.15, -0.1 * len], [0, r * 2.15, 0.1 * len], [0, r * 1.8, 0.24 * len]], 0.06, 3), [0.018, 0.006]));
  kit.add(at(straps), strap);
}

/** Jerrycan, 0.15 thick, 0.34 long and 0.47 high with its handles. */
export function jerrycan(kit: Kit, at: Place, color: number) {
  const body = onSide(panel(poly([[-0.17, 0, 0.035], [0.17, 0, 0.035], [0.17, 0.36, 0.05], [0.09, 0.43, 0.03], [-0.17, 0.43, 0.035]], 3), { depth: 0.075, bevel: 0.02, segments: 2 }));
  const press = onSide(panel(poly([[-0.12, 0.05], [0, 0.185], [0.12, 0.05], [0.13, 0.06], [0.015, 0.2], [0.13, 0.335], [0.12, 0.345], [0, 0.215], [-0.12, 0.345], [-0.13, 0.335], [-0.015, 0.2], [-0.13, 0.06]]), { depth: 0.01, bevel: 0.004 }), 0.073);
  const s = new Soup().add(body, body.mirrored(), press, press.mirrored());
  for (const k of [-0.035, 0, 0.035]) s.add(tube(bend([[k, 0.42, -0.12], [k, 0.475, -0.1], [k, 0.475, 0.03], [k, 0.42, 0.05]], 0.02, 2), 0.009, 6));
  kit.add(at(s), { color });
  kit.add(at(rod(0.03, 0.05, 10).rotX(-Math.PI / 2).rotX(0.65).move(0, 0.385, 0.135)), { color: colors.dark });
}

/** Rolled mat lying across, 0.56 wide. */
export function matRoll(kit: Kit, at: Place, color: number) {
  const roll = lathe([[0, -0.28], [0.025, -0.28], [0.028, -0.272], [0.05, -0.272], [0.053, -0.28], [0.075, -0.28], [0.082, -0.273], [0.082, 0.273], [0.075, 0.28], [0.053, 0.28], [0.05, 0.272], [0.028, 0.272], [0.025, 0.28], [0, 0.28]], 18);
  kit.add(at(onSide(roll).move(0, 0.082, 0)), { color });
  const ties = new Soup();
  for (const k of [-0.16, 0.16]) ties.add(onSide(lathe([[0.08, -0.012], [0.087, -0.01], [0.087, 0.01], [0.08, 0.012]], 18)).move(k, 0.082, 0));
  kit.add(at(ties), strap);
}

export function buildCargo(kit: Kit) {
  const at = (x: number, y: number, z: number, turn = 0): Place => (s) => s.rotY(turn).move(x, DECK + y, z);
  crate(kit, at(0.39, 0, -0.08, 0.05));
  duffel(kit, at(0.42, 0, 0.55, 0.08), 0.62, 0.155, hex.paintRed);
  duffel(kit, at(0.44, 0, 1.68, 1.45), 0.56, 0.135, 0x4d7a72);
  jerrycan(kit, at(0.3, 0, 1.17, Math.PI / 2 + 0.03), 0x6b7a3c);
  jerrycan(kit, at(0.31, 0, 1.35, Math.PI / 2 - 0.02), 0x6b7a3c);
  matRoll(kit, at(0.37, 0.316, -0.17, 0.12), hex.leafOrange);

  // Shovel strapped along the right rail.
  const shovel = onSide(rod(0.015, 1.15, 8), 0).map((x, y, z) => [z, y, x]).flip();
  kit.add(shovel.move(X + 0.045, DECK + 0.07, 0.35), { color: 0xc08a55 });
  const blade = onSide(panel(poly([[0, -0.03, 0.01], [0.06, -0.085, 0.02], [0.2, -0.08, 0.03], [0.28, 0, 0.03], [0.2, 0.08, 0.03], [0.06, 0.085, 0.02], [0, 0.03, 0.01]], 3), { depth: 0.012, bevel: 0.005, back: true }));
  kit.add(blade.move(X + 0.04, DECK + 0.07, 1.46), { color: colors.steel });
  kit.add(box(0.028, 0.1, 0.03, 0.008).move(X + 0.045, DECK + 0.07, 0.34), { color: hex.paintRed });
  for (const z of [0.6, 1.3]) kit.add(box(0.05, 0.05, 0.035, 0.006).move(X + 0.035, DECK + 0.07, z), strap);

  // Foam blocks under the canoe.
  for (const z of [-0.05, 1.2]) kit.add(box(0.8, 0.075, 0.09, 0.015).move(-0.27, DECK + 0.16, z), strap);
  buildCanoe(kit);
}

/** Overturned canoe on the left of the rack, a touch skewed and hanging over both ends. */
function buildCanoe(kit: Kit) {
  const L = 1.62, B = 0.37, H = 0.33, N = 22, M = 10;
  const beam = (t: number) => B * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), 0.72);
  const sheer = (t: number) => -0.075 * Math.pow(Math.abs(t), 3); // bow and stern rise, so they dip when upside down
  const keel = (t: number) => H - 0.09 * Math.pow(Math.abs(t), 3);
  const stem = (t: number, v: number) => Math.sign(t) * Math.pow(Math.abs(t), 8) * 0.1 * (1 - (2 * v - 0.75) ** 2); // rounded stems
  const at = (i: number, k: number, inset: number): P3 => {
    const t = (i / N) * 2 - 1, a = (k / M) * Math.PI, w = Math.max(0.012, beam(t)) - inset;
    const c = Math.cos(a), s = Math.sin(a);
    const x = Math.max(0.004, w) * Math.sign(c) * Math.pow(Math.abs(c), 0.62), v = Math.pow(s, 0.72);
    return [x, sheer(t) + (keel(t) - inset - sheer(t)) * v, t * (L - inset) + stem(t, v)];
  };
  const hull = new Soup(), lining = new Soup();
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
    hull.quad(at(i, k, 0), at(i, k + 1, 0), at(i + 1, k + 1, 0), at(i + 1, k, 0));
    lining.quad(at(i, k, 0.014), at(i + 1, k, 0.014), at(i + 1, k + 1, 0.014), at(i, k + 1, 0.014));
  }
  for (const [i, f] of [[0, false], [N, true]] as const) for (let k = 1; k < M; k++) {
    const q = [at(i, 0, 0), at(i, k, 0), at(i, k + 1, 0)];
    if (f) hull.tri(q[0], q[1], q[2]); else hull.tri(q[0], q[2], q[1]);
  }
  const rim: P3[] = [];
  for (let i = 0; i <= N; i++) rim.push(at(i, 0, 0));
  for (let i = N; i >= 0; i--) rim.push(at(i, M, 0));
  const gunwale = tube(rim, [0.016, 0.02], 4, [0, 1, 0], true);
  const thwarts = new Soup();
  for (const t of [-0.55, 0, 0.55]) thwarts.add(box(2 * beam(t) - 0.02, 0.018, 0.07, 0.005).move(0, 0.012 + sheer(t), t * L));

  const place = (s: Soup) => s.rotX(0.012).rotY(0.045).move(-0.27, DECK + 0.2, 0.62);
  kit.add(place(hull), { color: hex.canoe, gloss: 0.5, crease: 60 });
  kit.add(place(lining), { color: 0x8a5f42, crease: 60 });
  kit.add(place(gunwale), { color: 0x5b3426 });
  kit.add(place(thwarts), { color: 0x8a5f42 });
  // Straps over the hull.
  for (const z of [-0.05, 1.2]) {
    const t = (z - 0.62) / L, i = ((t + 1) / 2) * N;
    const pts: P3[] = Array.from({ length: M + 1 }, (_, k) => { const [x, y] = at(i, k, -0.005); return [x, y, t * L]; });
    pts.unshift([pts[0][0] + 0.01, -0.17, t * L]);
    pts.push([pts[pts.length - 1][0] - 0.01, -0.17, t * L]);
    kit.add(place(tube(pts, [0.02, 0.003], 4, [1, 0, 0])), { color: hex.paintRed, crease: 60 });
  }
}

/** Spare wheel bracket on the tailgate. */
export const buildSpareMount = (kit: Kit, x: number, y: number, z: number) => {
  kit.add(onRear(panel(circle(0.12, 6, x, y), { depth: 0.12, bevel: 0.01 }), z), { color: colors.dark });
  kit.add(onRear(panel(rect(x - 0.03, y - 0.3, x + 0.45, y - 0.24, 0.01), { depth: 0.03, bevel: 0.006 }), z), { color: colors.dark });
};
