import { bend, box, Kit, lathe, onSide, onTop, panel, poly, rect, Soup, tube, type P2, type P3 } from '../../truck/geo';
import type { Setup } from '../types';
import { cabinHalf, EAVE, ROOF, TAIL } from './dims';

/** Lower middle of the can holder on the tailgate, left of the plate. */
export const CAN: P3 = [-0.44, 0.76, TAIL];
const DECK = ROOF + 0.08; // top of the crossbars
const X = 0.655;
const black = { color: 0x27242c }, strap = { color: 0x3a2f35 }, silver = { color: 0x9f9a9b, gloss: 0.5 }, orange = { color: 0xd97a35 };

export function buildRoof(kit: Kit) {
  rails(kit);
  boards(kit);
  coffer(kit);
  rolls(kit);
}
export function buildGear(kit: Kit, fitted: Setup) {
  if (!fitted.awning) awning(kit);
  if (!fitted.can) ladder(kit);
}

/** Raised side rails with five flat crossbars, low over the roof. */
function rails(kit: Kit) {
  kit.both(tube(bend([[X, ROOF - 0.012, -0.36], [X, ROOF + 0.052, -0.2], [X, ROOF + 0.052, 1.8], [X, ROOF - 0.012, 1.96]], 0.07, 4), [0.02, 0.016]), black);
  for (const z of [0.4, 1.12]) kit.both(box(0.036, 0.07, 0.1, 0.008).move(X, ROOF + 0.02, z), black);
  for (let i = 0; i < 5; i++) {
    const z = -0.05 + i * 0.41;
    kit.add(box(2 * X - 0.02, 0.022, 0.066, 0.009).move(0, DECK - 0.011, z), silver);
    kit.both(box(0.07, 0.03, 0.085, 0.008).move(X - 0.02, DECK - 0.014, z), black);
  }
}

/** Two recovery boards, one lying a little askew on the other. */
function boards(kit: Kit) {
  const make = (studs: boolean) => {
    const s = new Soup(), W = 0.155, L = 0.58;
    const slot = (x: number, z: number) => rect(x - 0.045, z - 0.014, x + 0.045, z + 0.014, 0.012, 2);
    s.add(onTop(panel(rect(-W, -L, W, L, 0.05, 4), { holes: [slot(0, -L + 0.05), slot(0, L - 0.05), slot(0, 0)], depth: 0.024, bevel: 0.006, back: true })));
    for (const e of [-1, 1]) {
      s.add(box(0.016, 0.018, 2 * L - 0.2, 0.004).move(e * (W - 0.012), 0.03, 0));
      for (let i = 0; i < 6; i++) for (const x of [-0.07, 0, 0.07]) if (studs) s.add(onTop(panel(rect(x - 0.016, -0.018, x + 0.016, 0.018), { depth: 0.016, bevel: 0.006 }), 0.022).move(0, 0, e * (0.075 + i * 0.072)));
    }
    return s;
  };
  kit.add(make(false).move(-0.42, DECK, 0.5), orange);
  kit.add(make(true).rotY(0.045).move(-0.405, DECK + 0.04, 0.52), { color: 0xc66a2c });
  for (const z of [0.24, 0.8]) kit.add(tube([[-0.59, DECK - 0.02, z], [-0.59, DECK + 0.084, z], [-0.235, DECK + 0.084, z], [-0.235, DECK - 0.02, z]], [0.016, 0.003], 4, [1, 0, 0]), strap);
}

/** Long flat case with a seam, latches and two straps. */
function coffer(kit: Kit) {
  const w = 0.56, d = 1.14, x = 0.27, z = 0.44, body = { color: 0x4f5b60 }, lid = { color: 0x5d6a6f };
  const plan = (o: number) => rect(x - w / 2 - o, z - d / 2 - o, x + w / 2 + o, z + d / 2 + o, 0.06, 4);
  kit.add(onTop(panel(plan(0), { depth: 0.1, bevel: 0.01, back: true }), DECK), body);
  kit.add(onTop(panel(plan(0.008), { depth: 0.08, bevel: 0.03, segments: 3, back: true }), DECK + 0.102), lid);
  for (const k of [-0.17, 0, 0.17]) kit.add(onTop(panel(rect(x + k - 0.045, z - d / 2 + 0.08, x + k + 0.045, z + d / 2 - 0.08, 0.02, 2), { depth: 0.01, bevel: 0.007 }), DECK + 0.18), lid);
  for (const e of [-1, 1]) for (const k of [-0.15, 0.15]) kit.add(box(0.05, 0.05, 0.02, 0.005).move(x + k, DECK + 0.1, z + e * (d / 2 + 0.008)), black);
  for (const k of [-0.3, 0.3]) {
    const a = x - w / 2 - 0.014, b = x + w / 2 + 0.014, h = DECK + 0.196;
    kit.add(tube(bend([[a, DECK - 0.02, z + k], [a, h, z + k], [b, h, z + k], [b, DECK - 0.02, z + k]], 0.035, 3), [0.018, 0.003], 4, [1, 0, 0]), orange);
    kit.add(box(0.05, 0.012, 0.05, 0.004).move(x + 0.12, h + 0.004, z + k), silver);
  }
}

/** A canvas swag and a thinner mat across the back. */
function rolls(kit: Kit) {
  const roll = (len: number, r: number, color: number, px: number, pz: number, turn: number) => {
    const lay = (s: Soup) => onSide(s).rotY(turn).move(px, DECK + r * 0.95, pz);
    kit.add(lay(lathe([
      [0, -len / 2], [r * 0.3, -len / 2], [r * 0.33, -len / 2 + 0.01], [r * 0.6, -len / 2 + 0.01], [r * 0.63, -len / 2], [r * 0.9, -len / 2], [r, -len / 2 + 0.012],
      [r, len / 2 - 0.012], [r * 0.9, len / 2], [r * 0.63, len / 2], [r * 0.6, len / 2 - 0.01], [r * 0.33, len / 2 - 0.01], [r * 0.3, len / 2], [0, len / 2],
    ], 18)), { color });
    for (const k of [-0.28, 0.28]) kit.add(lay(lathe([[r * 0.97, -0.016], [r * 1.05, -0.013], [r * 1.05, 0.013], [r * 0.97, 0.016]], 18).move(0, 0, k * len)), strap);
  };
  roll(1.06, 0.115, 0x6d7a5e, -0.03, 1.26, 0.03);
  roll(0.84, 0.08, 0xb5533d, 0.1, 1.5, -0.05);
}

/** Slim boxed awning on brackets from the left gutter. */
function awning(kit: Kit) {
  const z0 = -0.2, z1 = 1.78, x = -(cabinHalf(EAVE) + 0.085), y = EAVE + 0.085, mid = (z0 + z1) / 2, L = z1 - z0;
  const section: P2[] = poly([[-0.052, -0.05, 0.02], [0.052, -0.05, 0.02], [0.052, 0.05, 0.02], [-0.02, 0.05, 0.03], [-0.052, 0.02, 0.02]], 3);
  kit.add(panel(section, { depth: L, back: true }).move(x, y, z0), { color: 0x3b3941 });
  for (const [z, s] of [[z0 - 0.018, 1], [z1 + 0.018, -1]]) kit.add((s > 0 ? panel(section, { depth: 0.03, back: true }) : panel(section, { depth: 0.03, back: true }).move(0, 0, -0.03)).scale(1.06, 1.06, 1).move(x, y, z), black);
  kit.add(box(0.006, 0.012, L - 0.06, 0.002).move(x - 0.052, y - 0.012, mid), orange);
  const g = cabinHalf(EAVE) + 0.008;
  for (const z of [0.05, 0.79, 1.53]) kit.add(tube(bend([[-g + 0.03, EAVE + 0.004, z], [-g - 0.018, EAVE + 0.006, z], [-g - 0.02, y - 0.055, z], [x - 0.045, y - 0.055, z]], 0.012, 2), [0.032, 0.006]), black);
}

/** Tube ladder up the tailgate and over the roof's lip, with a small canvas bag buckled to it. */
function ladder(kit: Kit) {
  const x = CAN[0], w = 0.14, z = TAIL + 0.068, tubeStyle = { ...black, crease: 60 };
  for (const e of [-1, 1]) {
    kit.add(tube(bend([[x + e * w, 0.77, z], [x + e * w, ROOF + 0.035, z], [x + e * w, ROOF + 0.035, z - 0.13], [x + e * w, ROOF - 0.008, z - 0.2]], 0.05, 4), 0.014, 8), tubeStyle);
    for (const y of [0.8, 1.235]) kit.add(box(0.034, 0.05, 0.075, 0.006).move(x + e * w, y, TAIL + 0.034), black);
  }
  for (const y of [0.84, 1.08, 1.32, 1.56, 1.8]) kit.add(onSide(lathe([[0, 0], [0.012, 0], [0.012, 2 * w], [0, 2 * w]], 8)).move(x - w, y, z), tubeStyle);
  const bag = { color: 0x7d7a5a }, bz = z + 0.012;
  kit.add(box(0.27, 0.27, 0.12, 0.03).move(x, 0.955, bz + 0.062), { ...bag, crease: 70 });
  kit.add(box(0.285, 0.12, 0.135, 0.028).move(x, 1.05, bz + 0.064), { color: 0x6b694c, crease: 70 });
  for (const e of [-0.075, 0.075]) {
    kit.add(box(0.026, 0.19, 0.006, 0.002).move(x + e, 1.0, bz + 0.134), strap);
    kit.add(box(0.036, 0.026, 0.012, 0.003).move(x + e, 0.955, bz + 0.134), silver);
  }
}
