import { hex } from '../look/palette';
import { circle, Kit, lathe, onSide, panel, poly, rod, Soup, type Corner, type P2 } from './geo';
import { colors, WHEEL_R, WHEEL_W } from './dims';

/** Bend a flat (along, across, up) block around the tyre. */
const wrap = (s: Soup, base: number, turn: number) => s.map((a, h, d) => {
  const t = turn + a / 0.385, r = base + d;
  return [r * Math.cos(t), r * Math.sin(t), h];
});

const LUGS = 18;

export interface WheelOptions {
  spare?: boolean;
  /** The tyre, and with it everything inside, is scaled to these. The rim's edge sits at 0.57 of the radius. */
  radius?: number; width?: number;
  rimColor?: number; hubColor?: number;
  /** false leaves out the painted disc, nuts and hub, for a model that brings its own. The tyre, dark barrel and drum stay. */
  disc?: boolean;
}
/** Right-hand wheel around the X axis, outside facing +X. */
export function buildWheel(kit: Kit, { spare = false, radius = WHEEL_R, width = WHEEL_W, rimColor = colors.cream, hubColor = hex.paintRed, disc: withDisc = true }: WheelOptions = {}) {
  const parts: [Soup, Parameters<Kit['add']>[1]][] = [];
  const rubber = { color: colors.rubber };

  parts.push([lathe([
    [0.205, -0.098], [0.228, -0.118], [0.268, -0.13], [0.318, -0.134], [0.352, -0.126], [0.37, -0.1], [0.373, -0.05],
    [0.373, 0.05], [0.37, 0.1], [0.352, 0.126], [0.318, 0.134], [0.268, 0.13], [0.228, 0.118], [0.205, 0.098],
  ], 36), { ...rubber, crease: 40 }]);
  // raised ring on the sidewall
  parts.push([lathe([[0.296, 0.128], [0.294, 0.1375], [0.284, 0.1375], [0.28, 0.128]], 36), { color: 0x35313b, crease: 40 }]);

  const pitch = (2 * Math.PI) / LUGS;
  for (let i = 0; i < LUGS; i++) {
    const a = i * pitch;
    const long = i % 2 === 0;
    for (const side of [1, -1]) {
      const shoulder: Corner[] = side > 0
        ? [[-0.047, 0.078], [0.03, 0.07], [0.043, long ? 0.143 : 0.136], [-0.04, long ? 0.143 : 0.136]]
        : [[-0.043, -0.136], [0.04, -0.136], [0.047, -0.078], [-0.03, -0.07]];
      const base = long ? 0.322 : 0.338;
      parts.push([wrap(panel(poly(shoulder), { depth: WHEEL_R - 0.0015 - base, bevel: 0.007, back: true }), base, a + (side < 0 ? pitch / 2 : 0)), rubber]);
      const c: Corner[] = side > 0
        ? [[-0.052, 0.006], [0.034, 0.006], [0.05, 0.058], [-0.03, 0.062]]
        : [[-0.05, -0.058], [0.03, -0.062], [0.052, -0.006], [-0.034, -0.006]];
      parts.push([wrap(panel(poly(c), { depth: 0.039, bevel: 0.006 }), 0.36, a + pitch / 2 + (side < 0 ? pitch * 0.45 : 0)), rubber]);
    }
  }

  // Rim: rolled lip, deep barrel, then a dished steel disc with five windows.
  const paint = { color: rimColor, gloss: 0.5 };
  parts.push([lathe([[0.2, 0.09], [0.223, 0.106], [0.228, 0.118], [0.222, 0.126], [0.212, 0.124], [0.203, 0.106], [0.196, 0.07], [0.194, 0.03]], 36), { ...paint, crease: 60 }]);
  parts.push([lathe([[0.194, 0.03], [0.192, -0.03], [0, -0.03]], 28), { color: colors.dark }]);
  if (withDisc) {
    const windows: P2[][] = [];
    for (let i = 0; i < 5; i++) {
      const t = (i * 2 * Math.PI) / 5 + Math.PI / 2, w = 0.37;
      const at = (r: number, k: number, q: number): Corner => [r * Math.cos(t + k * w), r * Math.sin(t + k * w), q];
      windows.push(poly([at(0.104, -0.62, 0.012), at(0.17, -1.12, 0.018), at(0.182, 0, 0.09), at(0.17, 1.12, 0.018), at(0.104, 0.62, 0.012)], 2));
    }
    const disc = panel(circle(0.197, 36), { holes: windows, depth: 0.03, bevel: 0.008 });
    parts.push([disc.move(0, 0, 0.045), paint]);
    parts.push([lathe([[0.092, 0.07], [0.082, 0.088], [0, 0.088]], 20), paint]);
    for (let i = 0; i < 5; i++) {
      const t = (i * 2 * Math.PI) / 5 + Math.PI / 2 + Math.PI / 5;
      parts.push([lathe([[0.0105, 0.08], [0.0105, 0.1], [0, 0.103]], 6).move(0.066 * Math.cos(t), 0.066 * Math.sin(t), 0), { color: colors.chrome, gloss: 1 }]);
    }
    if (!spare) {
      parts.push([lathe([[0.046, 0.08], [0.044, 0.118], [0.037, 0.126], [0.03, 0.126], [0.028, 0.132], [0, 0.132]], 16), { color: colors.steel, crease: 40 }]);
      parts.push([lathe([[0.0265, 0.125], [0.0255, 0.139], [0, 0.141]], 12), { color: hubColor }]);
    } else {
      parts.push([rod(0.02, 0.05, 10).move(0, 0, 0.08), { color: colors.steel }]);
    }
  }
  // Drum, seen from under the truck.
  parts.push([lathe([[0, -0.1], [0.12, -0.1], [0.15, -0.085], [0.155, -0.03]], 20), { color: colors.steel }]);
  parts.push([lathe([[0.155, -0.05], [0.205, -0.055], [0.208, -0.098]], 28), { color: colors.dark }]);

  const k = radius / WHEEL_R, w = width / WHEEL_W;
  for (const [s, style] of parts) kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
}
