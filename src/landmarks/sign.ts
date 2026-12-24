import type { Object3D } from 'three/webgpu';
import { box, Kit, onFront, onRear, panel, poly, Soup, tube, type P2, type P3 } from '../truck/geo';
import { beam, dice, pyramid, solid, wood } from './build';

/** Stroke letters on a grid 4 wide and 6 high. Strokes are separated by spaces, each point is two digits: x then y. */
const LETTERS: Record<string, string> = {
  A: '0004264440 0242', B: '00063645443303 3342413000', C: '45361605011030 3041', D: '000626440000 ', E: '46060040 0333', F: '460600 0333',
  G: '45361605011030414323', H: '0006 4640 0343', I: '2026 1636 1030', J: '4641301001', K: '0006 4603 1340', L: '060040', M: '0006234640', N: '00064046',
  O: '1030414536160501 0110', P: '0006364544330303', Q: '1030414536160501 0110 2240', R: '0006364544330303 2340', S: '4536160504134342301001', T: '0646 2620',
  U: '060110304146', V: '062046', W: '0610233046', X: '0046 0640', Y: '062346 2320', Z: '06460040',
  0: '1030414536160501 0110', 1: '152620 1030', 2: '05163645440040', 3: '0516364544330333 3342413010', 4: '30360242', 5: '4606034342301001', 6: '453616050110304142331302', 7: '064610',
  8: '133342413010010213040516364544 4433', 9: '01103041453616050413334 ', '-': '1333', '.': '2021', "'": '2624', '/': '0046', '&': '40044516251301102042', ':': '2122 2425', '!': '2622 2120',
};
/** Points of the D and similar rounded letters read better with real corners, so a few are spelled out here. */
const FIXED: Record<string, string> = {
  D: '00062644422000', B: '0006364544330 0333 3342413000', 9: '011030414536160504133343', O: '103041453616050110', 0: '103041453616050110', Q: '103041453616050110 2240', 3: '05163645443313 3342413010 01', U: '060110304146',
};

const PAINT = 0xfffaf0;
const strokes = (ch: string): P2[][] => (FIXED[ch] ?? LETTERS[ch] ?? '').trim().split(' ').filter((s) => s.length >= 4)
  .map((s) => (s.match(/\d\d/g) ?? []).map((q): P2 => [Number(q[0]), Number(q[1])]));

/** Raised letters lying in the XY plane, centred on the origin, facing +Z. */
function lettering(text: string, height: number, weight: number) {
  const s = new Soup(), k = height / 6;
  let x = 0;
  for (const ch of text) {
    if (ch === ' ') { x += 3 * k; continue; }
    const lines = strokes(ch);
    const xs = lines.flat().map(([a]) => a), lo = Math.min(...xs, 4), hi = Math.max(...xs, 0);
    if (!lines.length) continue;
    for (const line of lines) {
      const p = line.map(([a, b]): P3 => [x + (a - lo) * k, b * k, 0]);
      const n = p.length - 1;
      if (n > 2 && p[0][0] === p[n][0] && p[0][1] === p[n][1]) {
        s.add(tube(p.slice(0, n), [weight, 0.006], 4, [0, 0, 1], true));
        continue;
      }
      const ends = (i: number, j: number) => {
        // Square ends reach half a stroke past the grid point, so corners close.
        const l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) || 1;
        return [p[i][0] + ((p[i][0] - p[j][0]) / l) * weight, p[i][1] + ((p[i][1] - p[j][1]) / l) * weight, 0] as P3;
      };
      const a = ends(0, 1), b = ends(n, n - 1);
      p[0] = a; p[n] = b;
      s.add(tube(p, [weight, 0.006], 4, [0, 0, 1]));
    }
    x += (hi - lo + 1.75) * k;
  }
  const width = Math.max(0, x - 1.75 * k);
  return { soup: s.move(-width / 2, -height / 2, 0), width };
}

/** Trailhead signpost. The board faces +Z and -Z and points along +X. */
export function createSign(text: string): Object3D {
  const kit = new Kit(), d = dice(text.length * 7 + 2);
  const label = text.toUpperCase(), h = 0.19;
  const front = lettering(label, h, 0.017);
  const half = Math.max(0.5, front.width / 2 + 0.13), y = 1.62, H = 0.21;

  // Post with a weathered cap, a stone collar at its foot.
  kit.add(beam([0, -1, 0], [0, 2.02, 0], 0.17, 0.17, 0.025, [0, 0, 1]), { color: wood.beam });
  kit.add(pyramid([[0, 2.0], [0.12, 2.0], [0.13, 2.015], [0.13, 2.05], [0, 2.15]]), { color: wood.red, crease: 30 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + d.jit(0.2), r = d.range(0.1, 0.135);
    kit.add(box(r * 2, r * 2.4, r * 1.7, r * 0.45).rotX(d.jit(0.3)).rotY(-a + d.jit(0.4)).move(Math.cos(a) * 0.2, 0.0, Math.sin(a) * 0.2), { color: d.shade([0x9a8f9e, 0xb59a94, 0x857b8c][i % 3], 0.05), crease: 60 });
  }
  // Arrow board, two planks thick in look: a dark edge behind and a lighter face on both sides.
  const arrow = (g: number) => poly([[-half - g, -H - g], [half - 0.02, -H - g], [half + 0.27 + g * 1.3, 0], [half - 0.02, H + g], [-half - g, H + g], [-half + 0.07 - g, 0]], 1);
  const z = 0.115;
  const tilt = (s: Soup) => s.rotZ(0.025).move(0.12, y, 0);
  kit.add(tilt(onRear(panel(arrow(0), { depth: z - 0.05, bevel: 0.014, back: false }), 0.05)), { color: 0x8f5f43 });
  kit.add(tilt(onFront(panel(arrow(0), { depth: z - 0.05, bevel: 0.014, back: false }), -0.05)), { color: 0x8f5f43 });
  kit.add(tilt(onRear(panel(arrow(-0.006), { depth: 0.1 }), -0.05)), { color: wood.dark });
  // A pale painted line follows the edge of the board.
  const line = arrow(-0.045).map(([a, b]): P3 => [a, b, z]);
  kit.add(tilt(tube(line, [0.007, 0.004], 4, [0, 0, 1], true)), { color: wood.cream });
  kit.add(tilt(front.soup.clone().move(0.02, 0, z)), { color: PAINT, crease: 30 });
  // On the back the letters are turned round, so they read correctly from there too.
  kit.add(tilt(front.soup.clone().rotY(Math.PI).move(0.02, 0, -z)), { color: PAINT, crease: 30 });
  kit.add(tilt(tube(line.map(([a, b]): P3 => [a, b, -z]), [0.007, 0.004], 4, [0, 0, 1], true)), { color: wood.cream });
  // Trail blaze: a small yellow diamond under the board, on both faces.
  for (const s of [1, -1]) {
    const m = panel([[0, -0.085], [0.06, 0], [0, 0.085], [-0.06, 0]], { depth: 0.015, bevel: 0.005 });
    kit.add((s > 0 ? onRear(m, 0.084) : onFront(m, -0.084)).move(0, 1.12, 0), { color: 0xf6c23c });
  }
  const mesh = solid(kit);
  mesh.name = 'sign';
  return mesh;
}
