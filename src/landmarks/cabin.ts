import { Group, type Object3D } from 'three/webgpu';
import { box, Kit, onFront, onRear, panel, rect, Soup, type P2, type P3 } from '../truck/geo';
import { bar, beam, dice, solid, solidMaterial, spin, wood } from './build';

export interface Prop { root: Object3D; solids: { x: number; z: number; r: number }[] }

const HALF = 3.05, RIDGE = 5.7;      // roof line at the walls: half width at y = 0, height of the ridge
const FLOOR = 0.45;
const FRONT = 2.9, BACK = -3.1;      // wall planes
const EAVE_F = 3.75, EAVE_B = -3.6;  // roof ends
const DECK = 5.4;                    // front edge of the deck
/** Half width of the house at a height. */
const wide = (y: number) => HALF * (1 - y / RIDGE);

const roofA = 0x3e6670, roofB = 0x4b7780;

/** Small A-frame, front and deck towards +Z. */
export function createCabin(): Prop {
  const kit = new Kit(), d = dice(21);
  roof(kit, d);
  gable(kit, d, FRONT, true);
  gable(kit, d, BACK, false);
  front(kit, d);
  back(kit);
  deck(kit, d);
  stove(kit);
  firewood(kit, d);
  bench(kit, d);

  const mesh = solid(kit, solidMaterial({ lamps: [
    { at: [0.15, 2.6, FRONT + 0.75], reach: 1.5, power: 0.75 },   // light spilling out of the windows
    { at: LANTERN, reach: 0.75, power: 2.2 },
  ] }));
  const root = new Group();
  root.name = 'cabin';
  root.add(mesh);
  const solids: Prop['solids'] = [];
  for (const x of [-2.2, 0, 2.2]) for (const z of [-2.7, -1.1, 0.5, 2.1, 3.4, 4.5]) if (x !== 0 || z === -2.7 || z === 4.5) solids.push({ x, z, r: 1.05 });
  solids.push({ x: 4.35, z: 1.2, r: 0.4 });
  return { root, solids };
}

type Dice = ReturnType<typeof dice>;

function roof(kit: Kit, d: Dice) {
  const slope = Math.hypot(HALF, RIDGE), nx = RIDGE / slope, ny = HALF / slope;
  /** Point on the right-hand slope: t from 0 at the eave to 1 at the ridge, `out` metres off the wall line. */
  const at = (t: number, out: number, z: number): P3 => { const y = 0.12 + (RIDGE - 0.12) * t; return [wide(y) + nx * out, y + ny * out, z]; };
  const both = (s: Soup, color: number, crease = 50) => { kit.add(s, { color, crease }); };
  const rows = 11;
  for (const side of [1, -1]) {
    const put = (s: Soup) => (side > 0 ? s : s.mirrored());
    // Boarding underneath, then shingle courses that overlap like scales.
    const base = new Soup();
    const a0 = at(0, 0, EAVE_B), a1 = at(0, 0, EAVE_F), b0 = at(1, 0, EAVE_B), b1 = at(1, 0, EAVE_F);
    base.quad(a0, a1, b1, b0);
    both(put(base.clone()), wood.honey);
    both(put(base.flip().move(nx * 0.04, ny * 0.04, 0)), 0x2c4a53);
    both(put(beam(at(0.004, 0.08, EAVE_B), at(0.004, 0.08, EAVE_F), 0.2, 0.14, 0.02)), wood.beam);
    for (let i = 0; i < rows; i++) {
      const t0 = i / rows, t1 = (i + 1) / rows;
      let z = EAVE_B;
      // Each course is broken into boards of uneven length, each with its own shade and a slightly ragged lower edge.
      while (z < EAVE_F - 0.01) {
        let z1 = Math.min(EAVE_F, z + d.range(0.7, 1.5));
        if (EAVE_F - z1 < 0.4) z1 = EAVE_F;
        const drop = i === 0 ? 0 : d.range(-0.008, 0.012), lift = d.range(0.17, 0.2);
        const s = new Soup(), lo = t0 - drop, g = 0.008;
        const p = (t: number, o: number, zz: number) => at(t, o, zz);
        const e = 0.022, A = z + g, B = z1 - g;
        const te = lo + 0.006;
        // Lower lip, chamfer, face, and the two ends.
        s.quad(p(lo, 0.05, B), p(lo, 0.05, A), p(lo, lift - e, A), p(lo, lift - e, B));
        s.quad(p(lo, lift - e, B), p(lo, lift - e, A), p(te, lift, A + e), p(te, lift, B - e));
        s.quad(p(te, lift, B - e), p(te, lift, A + e), p(t1, 0.12, A + e), p(t1, 0.12, B - e));
        s.quad(p(lo, lift - e, A), p(t1, 0.1, A), p(t1, 0.12, A + e), p(te, lift, A + e));
        s.quad(p(t1, 0.1, B), p(lo, lift - e, B), p(te, lift, B - e), p(t1, 0.12, B - e));
        s.quad(p(lo, 0.0, A), p(t1, 0.0, A), p(t1, 0.1, A), p(lo, lift - e, A));
        s.quad(p(t1, 0.0, B), p(lo, 0.0, B), p(lo, lift - e, B), p(t1, 0.1, B));
        both(put(s), d.shade(d.next() < 0.5 ? roofA : roofB, 0.08));
        z = z1;
      }
    }
    // Barge boards front and back, with the rafter ends crossing above the ridge.
    for (const [z, o] of [[EAVE_F + 0.03, 1], [EAVE_B - 0.03, -1]]) {
      both(put(beam(at(-0.035, 0.06, z), at(1.085, 0.06, z + o * side * 0.035), 0.1, 0.34, 0.025, [nx, ny, 0])), wood.honey);
    }
  }
  kit.add(beam([0, RIDGE + 0.17, EAVE_B - 0.02], [0, RIDGE + 0.17, EAVE_F + 0.02], 0.3, 0.14, 0.04), { color: 0x35565f });
  // Foundation: stone sills that run down into the ground.
  for (const s of [-1, 1]) kit.add(box(0.42, 1.2, FRONT - BACK, 0.05).move(s * (wide(0.2) - 0.3), -0.4, (FRONT + BACK) / 2), { color: 0x9a8f9e });
}

/** Wall of vertical boards cut to the roof line. */
function gable(kit: Kit, d: Dice, z: number, forward: boolean) {
  const n = 18, w = (2 * wide(0.1)) / n;
  for (let i = 0; i < n; i++) {
    const x0 = -wide(0.1) + i * w + 0.008, x1 = x0 + w - 0.016;
    const top = (x: number) => RIDGE * (1 - Math.abs(x) / HALF) + 0.02;
    const c: P2[] = [[x0, 0.1], [x1, 0.1], [x1, Math.max(0.16, top(x1))], [x0, Math.max(0.16, top(x0))]];
    if (x0 < 0 && x1 > 0) c.splice(3, 0, [0, RIDGE]);
    const s = panel(c, { depth: 0.08, bevel: 0.014 });
    kit.add(forward ? onRear(s, z - 0.08) : onFront(s, z + 0.08), { color: d.shade(0xb4744a, 0.09) });
  }
  const s = panel([[-wide(0), 0], [wide(0), 0], [0, RIDGE]], { depth: 0.02 });
  kit.add(forward ? onRear(s, z - 0.09) : onFront(s, z + 0.09), { color: wood.dark });
}

/** Framed, lit window on the front wall: outline in x, y. */
function window(kit: Kit, outline: P2[], bars: [P2, P2][], frame = 0.1, z = FRONT) {
  const grown = shrink(outline, -frame);
  kit.add(onRear(panel(outline, { depth: 0.012 }), z), { color: 0xffab4d, head: true });
  kit.add(onRear(panel(grown, { holes: [outline], depth: 0.09, bevel: 0.02 }), z), { color: wood.cream });
  for (const [a, b] of bars) kit.add(beam([...a, z + 0.035], [...b, z + 0.035], 0.05, 0.055, 0.012, [0, 0, 1]), { color: wood.cream });
}
function shrink(p: P2[], k: number): P2[] {
  // Move every edge of a convex, counter-clockwise outline inwards by k.
  return p.map((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const u: P2 = [c[0] - a[0], c[1] - a[1]], v: P2 = [b[0] - c[0], b[1] - c[1]];
    const ul = Math.hypot(...u), vl = Math.hypot(...v), n0: P2 = [-u[1] / ul, u[0] / ul], n1: P2 = [-v[1] / vl, v[0] / vl];
    const f = k / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [c[0] + (n0[0] + n1[0]) * f, c[1] + (n0[1] + n1[1]) * f];
  });
}

const DOOR = { x: -0.62, w: 0.92, h: 2.02 };
const LANTERN: P3 = [0.1, 2.02, FRONT + 0.36];

function front(kit: Kit, d: Dice) {
  // The big gable window, split by a post and a rail.
  const y0 = 2.95, inset = 0.46, k = HALF / RIDGE;
  const x = (y: number) => wide(y) - inset;
  window(kit, [[0.07, y0], [x(y0), y0], [0.07, (x(0) - 0.07) / k]], [[[0.07, 3.72], [x(3.72), 3.72]], [[0.62, y0], [0.62, (x(0) - 0.62) / k]]]);
  window(kit, [[-0.07, y0], [-0.07, (x(0) - 0.07) / k], [-x(y0), y0]], [[[-0.07, 3.72], [-x(3.72), 3.72]], [[-0.62, y0], [-0.62, (x(0) - 0.62) / k]]]);
  // Tie beam between storeys.
  kit.add(beam([-wide(2.72) - 0.05, 2.72, FRONT + 0.05], [wide(2.72) + 0.05, 2.72, FRONT + 0.05], 0.14, 0.2, 0.03), { color: wood.beam });

  // Window over the bench.
  window(kit, rect(0.42, 1.38, 1.38, 2.3) as P2[], [[[0.9, 1.38], [0.9, 2.3]], [[0.42, 1.9], [1.38, 1.9]]]);
  kit.add(box(1.34, 0.06, 0.16, 0.02).move(0.9, 1.31, FRONT + 0.05), { color: wood.cream });
  // Flower box.
  kit.add(box(1.0, 0.18, 0.2, 0.02).move(0.9, 1.12, FRONT + 0.15), { color: wood.beam });
  kit.add(box(0.94, 0.1, 0.17, 0.04).move(0.9, 1.22, FRONT + 0.15), { color: 0x4f8a4a });
  for (let i = 0; i < 9; i++) {
    const s = spin([[0, -0.07], [0.045, -0.03], [0.05, 0.02], [0, 0.05]], 6, d.next()).move(0.46 + i * 0.11, 1.3 + d.jit(0.025), FRONT + 0.2 + d.jit(0.04));
    kit.add(s, { color: i % 3 === 1 ? 0xf6c23c : i % 3 ? 0xd8412f : 0x5f8f4a, crease: 20 });
  }

  // Door with a small lit pane.
  const { x: dx, w, h } = DOOR, z = FRONT;
  const pane = rect(dx - 0.24, FLOOR + 1.2, dx + 0.24, FLOOR + 1.72) as P2[];
  kit.add(onRear(panel(rect(dx - w / 2 - 0.12, FLOOR - 0.12, dx + w / 2 + 0.12, FLOOR + h + 0.13), { holes: [rect(dx - w / 2, FLOOR + 0.02, dx + w / 2, FLOOR + h)], depth: 0.1, bevel: 0.02 }), z), { color: wood.cream });
  kit.add(onRear(panel(rect(dx - w / 2 + 0.015, FLOOR + 0.03, dx + w / 2 - 0.015, FLOOR + h - 0.015), { holes: [pane], depth: 0.05, bevel: 0.012 }), z), { color: wood.red });
  kit.add(onRear(panel(pane, { depth: 0.012 }), z), { color: 0xffab4d, head: true });
  kit.add(beam([dx, FLOOR + 1.2, z + 0.03], [dx, FLOOR + 1.72, z + 0.03], 0.035, 0.03, 0.008, [0, 0, 1]), { color: wood.red });
  for (const s of [-1, 1]) kit.add(onRear(panel(rect(dx + s * 0.19 - 0.15, FLOOR + 0.2, dx + s * 0.19 + 0.15, FLOOR + 1.02), { depth: 0.025, bevel: 0.012 }), z + 0.045), { color: 0xc23326 });
  kit.add(bar([dx + 0.36, FLOOR + 1.0, z + 0.03], [dx + 0.36, FLOOR + 1.0, z + 0.13], 0.035, 8), { color: wood.brass, gloss: 1 });
  kit.add(box(0.95, 0.03, 0.5, 0.01).move(dx, FLOOR + 0.02, z + 0.45), { color: 0x4b7780 });

  // Lantern on a bracket between door and window.
  const [lx, ly, lz] = LANTERN;
  kit.add(beam([lx, ly + 0.34, FRONT], [lx, ly + 0.34, lz + 0.05], 0.03, 0.03, 0.006), { color: wood.iron });
  kit.add(beam([lx, ly + 0.14, FRONT + 0.02], [lx, ly + 0.34, FRONT + 0.22], 0.025, 0.025, 0.005), { color: wood.iron });
  kit.add(bar([lx, ly + 0.17, lz], [lx, ly + 0.34, lz], 0.01, 5, 0.002), { color: wood.iron });
  kit.add(spin([[0, -0.15], [0.1, -0.15], [0.11, -0.13], [0.09, -0.1], [0, -0.1]], 8).move(lx, ly, lz), { color: wood.iron });
  kit.add(spin([[0, 0.1], [0.12, 0.1], [0.12, 0.12], [0.05, 0.18], [0, 0.18]], 8).move(lx, ly, lz), { color: wood.iron });
  kit.add(spin([[0, -0.1], [0.07, -0.1], [0.085, 0], [0.07, 0.1], [0, 0.1]], 8).move(lx, ly, lz), { color: 0xffd38a, head: true, crease: 60 });
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, c = Math.cos(a) * 0.092, s = Math.sin(a) * 0.092; kit.add(beam([lx + c, ly - 0.12, lz + s], [lx + c, ly + 0.12, lz + s], 0.014, 0.014, 0.003), { color: wood.iron }); }
}

function back(kit: Kit) {
  // Built on the front plane, then turned round to the back wall.
  const turn = (s: Soup) => s.rotY(Math.PI).move(0, 0, BACK + FRONT);
  const pane = rect(-0.55, 1.9, 0.55, 2.8) as P2[];
  kit.add(turn(onRear(panel(pane, { depth: 0.012 }), FRONT)), { color: 0xffab4d, head: true });
  kit.add(turn(onRear(panel(shrink(pane, -0.1), { holes: [pane], depth: 0.09, bevel: 0.02 }), FRONT)), { color: wood.cream });
  for (const [a, b] of [[[0, 1.9], [0, 2.8]], [[-0.55, 2.4], [0.55, 2.4]]] as [P2, P2][])
    kit.add(turn(beam([...a, FRONT + 0.035], [...b, FRONT + 0.035], 0.05, 0.055, 0.012, [0, 0, 1])), { color: wood.cream });
  kit.add(turn(beam([-wide(1.55), 1.55, FRONT + 0.05], [wide(1.55), 1.55, FRONT + 0.05], 0.14, 0.18, 0.03)), { color: wood.beam });
}

const STEPS = { x: -0.62, w: 1.5 };

function deck(kit: Kit, d: Dice) {
  const x1 = 2.85, len = DECK - FRONT + 0.05, w = (2 * x1) / 22;
  for (let i = 0; i < 22; i++) kit.add(box(w - 0.02, 0.06, len, 0.012).move(-x1 + (i + 0.5) * w, FLOOR - 0.03, (DECK + FRONT) / 2), { color: d.shade(wood.honey, 0.09) });
  kit.add(box(2 * x1 + 0.04, 0.24, 0.09, 0.02).move(0, FLOOR - 0.17, DECK), { color: wood.beam });
  for (const s of [-1, 1]) {
    kit.add(box(0.09, 0.24, len, 0.02).move(s * x1, FLOOR - 0.17, (DECK + FRONT) / 2), { color: wood.beam });
    for (const z of [DECK - 0.12, (DECK + FRONT) / 2 + 0.1]) kit.add(box(0.2, 1.4, 0.2, 0.03).move(s * (x1 - 0.14), -0.42, z), { color: wood.dark });
  }
  kit.add(box(0.2, 1.4, 0.2, 0.03).move(0.4, -0.42, DECK - 0.12), { color: wood.dark });
  // Railing, open at the steps.
  const rail = (a: P3, b: P3) => {
    kit.add(beam([a[0], FLOOR + 0.92, a[2]], [b[0], FLOOR + 0.92, b[2]], 0.13, 0.07, 0.02), { color: wood.honey });
    for (const y of [0.32, 0.62]) kit.add(beam([a[0], FLOOR + y, a[2]], [b[0], FLOOR + y, b[2]], 0.045, 0.09, 0.012), { color: d.shade(wood.honey, 0.05) });
  };
  const post = (x: number, z: number, h = 0.95) => kit.add(box(0.12, h + 0.3, 0.12, 0.022).move(x, FLOOR + h / 2 - 0.15, z), { color: d.shade(wood.beam, 0.05) });
  const zr = DECK - 0.03, xr = x1 - 0.04, s0 = STEPS.x - STEPS.w / 2 - 0.06, s1 = STEPS.x + STEPS.w / 2 + 0.06;
  rail([-xr, 0, zr], [s0, 0, zr]); rail([s1, 0, zr], [xr, 0, zr]);
  for (const s of [-1, 1]) { rail([s * xr, 0, zr], [s * xr, 0, FRONT + 0.95]); post(s * xr, zr, 1.02); post(s * xr, FRONT + 0.95); }
  post(s0, zr, 1.02); post(s1, zr, 1.02); post((s1 + xr) / 2, zr);
  // Steps.
  kit.add(box(STEPS.w, 0.07, 0.36, 0.016).move(STEPS.x, 0.27, DECK + 0.22), { color: wood.honey });
  for (const s of [-1, 1]) kit.add(box(0.1, 1.2, 0.34, 0.02).move(STEPS.x + s * (STEPS.w / 2 - 0.12), -0.36, DECK + 0.22), { color: wood.beam });
  kit.add(box(STEPS.w + 0.3, 0.5, 0.55, 0.05).move(STEPS.x, -0.17, DECK + 0.62), { color: 0x9a8f9e });
}

function stove(kit: Kit) {
  const x = 1.25, z = -1.5, y = RIDGE * (1 - x / HALF);
  // Flashing plate on the slope, and a collar where the pipe comes through.
  kit.add(box(0.72, 0.05, 0.62, 0.015).rotZ(-Math.atan2(RIDGE, HALF)).move(x + 0.19, y + 0.1, z), { color: wood.iron });
  kit.add(spin([[0.24, y - 0.1], [0.24, y + 0.42], [0.17, y + 0.52]], 12).move(x, 0, z), { color: wood.iron });
  kit.add(spin([[0.15, y], [0.15, 6.0], [0.175, 6.01], [0.175, 6.07], [0.15, 6.08], [0.15, 6.42], [0.1, 6.42], [0.1, 6.3], [0, 6.3]], 12).move(x, 0, z), { color: 0x8f8b99, gloss: 0.7, crease: 60 });
  for (let i = 0; i < 3; i++) { const a = i * 2.1; kit.add(bar([x + Math.cos(a) * 0.12, 6.38, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.12, 6.6, z + Math.sin(a) * 0.12], 0.015, 5, 0.003), { color: wood.iron }); }
  kit.add(spin([[0, 6.55], [0.27, 6.55], [0.28, 6.57], [0.08, 6.72], [0, 6.73]], 12).move(x, 0, z), { color: wood.iron, crease: 40 });
}

function firewood(kit: Kit, d: Dice) {
  // Against the wall left of the door, following the slope of the roof.
  const z0 = FRONT + 0.06, r = 0.092;
  for (let row = 0; row < 6; row++) {
    const y = FLOOR + 0.12 + row * r * 1.76;
    for (let i = 0; i < 6; i++) {
      const x = -1.32 - i * r * 2.03 - (row % 2) * r;
      if (Math.abs(x) + r > wide(y + r) - 0.16) continue;
      const len = 0.46 + d.jit(0.035), rr = r * d.range(0.92, 1.02), turn = d.next() * 3;
      kit.add(spin([[rr, 0], [rr, len - 0.012]], 8, turn).rotX(Math.PI / 2).move(x, y, z0), { color: d.shade(wood.bark, 0.14), crease: 30 });
      kit.add(spin([[rr, len - 0.012], [rr - 0.012, len], [0, len]], 8, turn).rotX(Math.PI / 2).move(x, y, z0), { color: d.shade(wood.pale, 0.1), crease: 30 });
    }
  }
  kit.add(box(1.0, 0.05, 0.4, 0.012).move(-1.82, FLOOR + 0.025, z0 + 0.22), { color: wood.dark });
  // Chopping block with an axe, beside the house.
  const bx = 4.35, bz = 1.2;
  kit.add(spin([[0.34, -0.5], [0.33, 0.1], [0.3, 0.46]], 10).move(bx, 0, bz), { color: wood.bark, crease: 25 });
  kit.add(spin([[0.3, 0.46], [0.28, 0.49], [0, 0.49]], 10).move(bx, 0, bz), { color: wood.pale, crease: 25 });
  kit.add(beam([bx + 0.02, 0.6, bz], [bx + 0.52, 0.98, bz + 0.1], 0.035, 0.05, 0.012), { color: wood.honey });
  const head: P2[] = [[-0.05, -0.05], [0.05, -0.05], [0.09, -0.2], [-0.09, -0.2]];
  kit.add(onRear(panel([...head].reverse(), { depth: 0.045, bevel: 0.012, back: true })).move(0, 0.05, -0.022).rotZ(-0.35).move(bx + 0.05, 0.62, bz), { color: wood.red });
  for (const [x, z, t] of [[4.75, 0.55, 0.5], [4.95, 0.95, 1.2], [3.95, 1.95, 2.3]]) kit.add(bar([-0.2, 0.05, 0], [0.2, 0.05, 0], 0.08, 7).rotY(t).move(x, 0, z), { color: d.shade(wood.pale, 0.1), crease: 30 });
}

function bench(kit: Kit, d: Dice) {
  const x = 0.98, z = FRONT + 0.42;
  for (let i = 0; i < 3; i++) kit.add(box(1.5, 0.05, 0.13, 0.014).move(x, FLOOR + 0.45, z - 0.14 + i * 0.145), { color: d.shade(0x4b7780, 0.05) });
  for (const s of [-1, 1]) {
    kit.add(box(0.08, 0.42, 0.38, 0.016).move(x + s * 0.58, FLOOR + 0.21, z), { color: 0x35565f });
  }
  // A mug, still warm.
  kit.add(spin([[0, 0], [0.045, 0], [0.05, 0.1], [0.042, 0.1], [0.04, 0.03], [0, 0.03]], 10).move(x + 0.4, FLOOR + 0.475, z - 0.02), { color: wood.cream });
}
