import { circle, Kit, lathe, onSide, panel, poly, Soup, type Corner, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { colors } from './dims';

const RIM = 0x47434a, FACE = 0x4c4850;

/** Gunmetal alloy: ten straight blades between square windows, and a flat round cap. */
export function wheel(kit: Kit, radius: number, width: number) {
  buildWheel(kit, { radius, width, disc: false, rimColor: RIM });
  const k = radius / 0.4, w = width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const paint = { color: FACE, gloss: 0.5 };
  const windows: P2[][] = [];
  for (let i = 0; i < 10; i++) {
    const t = (i * 2 * Math.PI) / 10, at = (r: number, d: number, q: number): Corner => [r * Math.cos(t) - d * Math.sin(t), r * Math.sin(t) + d * Math.cos(t), q];
    windows.push(poly([at(0.094, -0.018, 0.006), at(0.177, -0.041, 0.012), at(0.177, 0.041, 0.012), at(0.094, 0.018, 0.006)], 1));
  }
  // The blades stand a little prouder towards the rim.
  put(panel(circle(0.198, 30), { holes: windows, depth: 0.04, bevel: 0.008 }).map((x, y, z) => [x, y, z + 0.05 + 0.02 * Math.min(1, Math.hypot(x, y) / 0.19)]), paint);
  put(lathe([[0.2, 0.1], [0.196, 0.113], [0.188, 0.113], [0.184, 0.104]], 30), { color: 0x9b9694, gloss: 0.5, crease: 60 });
  put(lathe([[0.08, 0.085], [0.074, 0.098], [0.045, 0.1]], 20), paint);
  for (let i = 0; i < 6; i++) {
    const t = (i * 2 * Math.PI) / 6;
    put(lathe([[0.011, 0.09], [0.011, 0.108], [0, 0.111]], 6).move(0.061 * Math.cos(t), 0.061 * Math.sin(t), 0), { color: colors.dark });
  }
  put(lathe([[0.043, 0.095], [0.042, 0.115], [0.036, 0.121], [0, 0.123]], 16), { color: colors.dark, crease: 40 });
}
