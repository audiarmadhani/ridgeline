import { bend, box, circle, Kit, lathe, onSide, onTop, panel, poly, rect, rod, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { cabinHalf, col, EAVE, PATCH, ROOF } from './dims';

const black = { color: 0x27242c, crease: 60 }, strap = { color: 0x3a2f35 };
const DECK = ROOF + 0.085, X = 0.63, Z0 = -0.24, Z1 = 1.62;
const TEAL = 0x3f8088;

/** Low platform with a raised lip in front, traction boards, a hard case and a bedroll. */
export function buildRoof(kit: Kit) {
  const plan = (o: number): P2[] => poly([[-X - o + 0.05, Z0 - o, 0.05], [X + o - 0.05, Z0 - o, 0.05], [X + o, Z0 + 0.12, 0.05], [X + o, Z1 + o, 0.05], [-X - o, Z1 + o, 0.05], [-X - o, Z0 + 0.12, 0.05]], 3);
  kit.add(onTop(panel(plan(0), { holes: [plan(-0.05)], depth: 0.04, bevel: 0.01, segments: 2, back: true }), DECK - 0.04), black);
  for (let i = 0; i < 8; i++) kit.add(box(0.105, 0.018, Z1 - Z0 - 0.07, 0.005).move(-0.515 + i * 0.147, DECK - 0.013, (Z0 + Z1) / 2), black);
  for (const z of [0.05, 0.7, 1.35]) {
    kit.add(box(2 * X - 0.04, 0.025, 0.05, 0.006).move(0, DECK - 0.034, z), black);
    const g = cabinHalf(EAVE) + 0.014;
    kit.both(tube(bend([[g, EAVE + 0.012, z], [g + 0.004, EAVE + 0.06, z], [X - 0.02, DECK - 0.028, z]], 0.03, 3), [0.034, 0.008]), black);
    kit.both(box(0.024, 0.032, 0.09, 0.006).move(g + 0.004, EAVE + 0.018, z), black);
  }
  kit.add(tube(bend([[-X + 0.03, DECK - 0.02, Z0 + 0.12], [-X + 0.09, DECK + 0.075, Z0 + 0.03], [X - 0.09, DECK + 0.075, Z0 + 0.03], [X - 0.03, DECK - 0.02, Z0 + 0.12]], 0.05, 4), 0.014, 8), black);

  // Two traction boards nested on the left.
  const board = () => {
    const w = 0.165, l = 0.57, holes: P2[][] = [];
    for (const e of [-1, 1]) holes.push(rect(-0.055, e * 0.49 - 0.022, 0.055, e * 0.49 + 0.022, 0.018));
    const s = onTop(panel(poly([[-w + 0.02, -l, 0.03], [w - 0.02, -l, 0.03], [w, -l + 0.14, 0.03], [w, l - 0.14, 0.03], [w - 0.02, l, 0.03], [-w + 0.02, l, 0.03], [-w, l - 0.14, 0.03], [-w, -l + 0.14, 0.03]], 2), { holes, depth: 0.032, bevel: 0.01, segments: 2, back: true }));
    for (let i = 0; i < 7; i++) for (const x of [-0.09, 0, 0.09]) s.add(box(0.05, 0.022, 0.06, 0.008).move(x + (i % 2 ? 0.018 : -0.018), 0.038, -0.39 + i * 0.13));
    for (const e of [-1, 1]) s.add(box(0.012, 0.03, 2 * l - 0.32, 0.005).move(e * (w - 0.01), 0.034, 0));
    return s;
  };
  kit.add(board().move(-0.4, DECK, 0.53), { color: TEAL });
  kit.add(board().rotY(0.02).move(-0.4, DECK + 0.05, 0.545), { color: 0x4a929a });
  for (const z of [0.29, 0.8]) kit.add(tube([[-0.585, DECK - 0.01, z], [-0.58, DECK + 0.108, z], [-0.22, DECK + 0.108, z], [-0.215, DECK - 0.01, z]], [0.018, 0.004], 4, [1, 0, 0]), strap);

  // Hard case on the right.
  const w = 0.52, d = 0.74, h = 0.23, at = (s: Soup) => s.rotY(-0.015).move(0.28, DECK, 0.42), shell = { color: 0xcbb48c };
  kit.add(at(box(w, h * 0.62, d, 0.03).move(0, h * 0.31, 0)), shell);
  kit.add(at(box(w + 0.012, h * 0.36, d + 0.012, 0.03).move(0, h * 0.82, 0)), shell);
  kit.add(at(box(w - 0.02, 0.012, d - 0.02, 0.003).move(0, h * 0.63, 0)), { color: col.dark });
  const ribs = new Soup();
  for (const x of [-0.17, 0, 0.17]) ribs.add(box(0.07, 0.014, d - 0.12, 0.006).move(x, h + 0.003, 0));
  for (const z of [-0.26, 0.26]) ribs.add(box(w + 0.03, h * 0.5, 0.05, 0.01).move(0, h * 0.3, z));
  kit.add(at(ribs), { color: 0xb8a078 });
  for (const z of [-0.2, 0.2]) for (const e of [-1, 1]) kit.add(at(box(0.024, 0.075, 0.07, 0.008).move(e * (w / 2 + 0.012), h * 0.63, z)), black);
  for (const e of [-1, 1]) kit.add(at(tube(bend([[-0.09, h * 0.42, e * (d / 2)], [-0.09, h * 0.42, e * (d / 2 + 0.035)], [0.09, h * 0.42, e * (d / 2 + 0.035)], [0.09, h * 0.42, e * (d / 2)]], 0.02, 2), 0.011, 6)), black);
  for (const k of [-0.13, 0.13]) kit.add(tube([[0.28 - w / 2 - 0.02, DECK - 0.01, 0.42 + k], [0.28 - w / 2 - 0.012, DECK + h + 0.018, 0.42 + k], [0.28 + w / 2 + 0.012, DECK + h + 0.018, 0.42 + k], [0.28 + w / 2 + 0.02, DECK - 0.01, 0.42 + k]], [0.018, 0.004], 4, [1, 0, 0]), { color: col.hook });

  // Spade clipped along the right rim.
  const sy = DECK - 0.005, sx = X + 0.024, z0 = 0.04;
  kit.add(rod(0.0145, 0.74, 10).move(sx, sy, z0), { color: 0xb98550 });
  kit.add(tube(bend([[sx, sy, z0], [sx, sy - 0.03, z0 - 0.03], [sx, sy - 0.05, z0 - 0.075], [sx, sy + 0.05, z0 - 0.075], [sx, sy + 0.03, z0 - 0.03], [sx, sy, z0]], 0.018, 3), 0.009, 6, [1, 0, 0]), black);
  kit.add(onSide(panel(poly([[z0 + 0.72, sy - 0.018], [z0 + 0.78, sy - 0.07, 0.02], [z0 + 0.93, sy - 0.065, 0.05], [z0 + 1.0, sy, 0.03], [z0 + 0.93, sy + 0.065, 0.05], [z0 + 0.78, sy + 0.07, 0.02], [z0 + 0.72, sy + 0.018]], 3), { depth: 0.014, bevel: 0.005, back: true }), sx - 0.006), { color: 0x8d8790, gloss: 0.5 });
  for (const z of [z0 + 0.12, z0 + 0.58]) kit.add(box(0.05, 0.045, 0.03, 0.006).move(sx - 0.006, sy, z), black);

  // Bedroll and a coiled strap across the back.
  const r = 0.115, len = 1.0, lay = (s: Soup) => onSide(s).rotY(0.03).move(0.05, DECK + r * 0.95, 1.4);
  kit.add(lay(lathe([
    [0, -len / 2], [r * 0.32, -len / 2], [r * 0.36, -len / 2 + 0.012], [r * 0.62, -len / 2 + 0.012], [r * 0.66, -len / 2], [r * 0.9, -len / 2], [r, -len / 2 + 0.014],
    [r, len / 2 - 0.014], [r * 0.9, len / 2], [r * 0.66, len / 2], [r * 0.62, len / 2 - 0.012], [r * 0.36, len / 2 - 0.012], [r * 0.32, len / 2], [0, len / 2]], 20)), { color: 0x5b6a4a });
  for (const k of [-0.27, 0.27]) kit.add(lay(lathe([[r * 0.98, -0.018], [r * 1.05, -0.015], [r * 1.05, 0.015], [r * 0.98, 0.018]], 20).move(0, 0, k)), { color: 0x9c6b42 });
  for (const [q, y] of [[0.12, 0.02], [0.112, 0.045], [0.12, 0.07]]) kit.add(tube(circle(q, 14).map(([a, b]): P3 => [a + 0.34, DECK + y, b + 1.06]), [0.006, 0.014], 4, [0, 1, 0], true), { color: 0xd99a3a });
}

/** A plate with pouches across the left quarter window, and a tool bag on the gate. */
export function buildGear(kit: Kit, fitted: Setup) {
  const g = (y: number) => cabinHalf(y);
  const wall = (s: Soup) => s.map((x, y, z) => [-(g(y) + x), y, z], true);
  const holes: P2[][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) holes.push(rect(0.595 + c * 0.163, 1.35 + r * 0.092, 0.725 + c * 0.163, 1.408 + r * 0.092, 0.012, 1));
  kit.add(wall(onSide(panel(rect(0.53, 1.31, 1.775, 1.725, 0.04), { holes, depth: 0.012, bevel: 0.004, back: true }), 0.006)), black);
  const pouch = (z: number, y: number, w: number, h: number, color: number) => {
    kit.add(wall(onSide(panel(rect(z - w / 2, y, z + w / 2, y + h, 0.03), { depth: 0.075, bevel: 0.022, segments: 3 }), 0.016)), { color });
    kit.add(wall(onSide(panel(rect(z - w / 2 + 0.004, y + h * 0.6, z + w / 2 - 0.004, y + h + 0.004, 0.02), { depth: 0.012, bevel: 0.005 }), 0.086)), { color });
    kit.add(wall(box(0.012, h * 0.5, 0.022, 0.003).move(0.1, y + h * 0.58, z)), strap);
  };
  pouch(0.9, 1.36, 0.26, 0.24, 0xb0563a); pouch(1.21, 1.345, 0.2, 0.17, 0x6b6f52);
  if (!fitted.can) {
    const [px, py, pz] = PATCH;
    const bag = (s: Soup) => s.move(px, py, pz);
    kit.add(bag(box(0.33, 0.34, 0.15, 0.045).move(0, 0.2, 0.08)), { color: 0x8c7a55, crease: 70 });
    kit.add(bag(box(0.345, 0.15, 0.17, 0.04).move(0, 0.33, 0.085)), { color: 0x9b8860, crease: 70 });
    kit.add(bag(box(0.24, 0.13, 0.04, 0.018).move(0, 0.13, 0.165)), { color: 0x7b6b49, crease: 70 });
    for (const k of [-0.09, 0.09]) { kit.add(bag(box(0.028, 0.3, 0.012, 0.004).move(k, 0.22, 0.176)), strap); kit.add(bag(box(0.04, 0.03, 0.016, 0.004).move(k, 0.2, 0.182)), { color: col.chrome, gloss: 1 }); }
    kit.add(bag(tube(bend([[-0.07, 0.395, 0.08], [-0.05, 0.445, 0.08], [0.05, 0.445, 0.08], [0.07, 0.395, 0.08]], 0.03, 3), 0.01, 6)), strap);
  }
}
