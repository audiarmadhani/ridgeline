import { circle, Kit, lathe, onSide, panel, poly, type Corner, type P2 } from '../../truck/geo';
import { buildWheel as buildTyre } from '../../truck/wheel';
import { col } from './shape';
import spec from './spec';

/** Ten slim spokes in five pairs, cut back to bright metal over a dark barrel. */
export function buildWheel(kit: Kit, spare: boolean) {
  buildTyre(kit, { spare, radius: spec.radius, width: spec.width, rimColor: 0x45424d, disc: false });
  const k = spec.radius / 0.4, w = spec.width / 0.27, metal = { color: 0xaeabb3, gloss: 0.5 }, darkMetal = { color: 0x45424d, gloss: 0.5 };
  const put = (s: ReturnType<typeof lathe>, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const windows: P2[][] = [];
  for (let i = 0; i < 5; i++) {
    const t = (i * 2 * Math.PI) / 5 + Math.PI / 2, at = (a: number) => (r: number, q: number, c: number): Corner => [r * Math.cos(t + a + q), r * Math.sin(t + a + q), c];
    const wide = at(Math.PI / 5), slim = at(0);
    windows.push(poly([wide(0.082, -0.16, 0.012), wide(0.17, -0.31, 0.014), wide(0.179, 0, 0.09), wide(0.17, 0.31, 0.014), wide(0.082, 0.16, 0.012)], 2));
    windows.push(poly([slim(0.098, -0.07, 0.005), slim(0.172, -0.13, 0.008), slim(0.172, 0.13, 0.008), slim(0.098, 0.07, 0.005)], 2));
  }
  // the face is dished towards the hub
  put(panel(circle(0.197, 28), { holes: windows, depth: 0.04, bevel: 0.009 }).map((x, y, z) => [x, y, z + 0.07 - 0.03 * (1 - Math.hypot(x, y) / 0.197)]), metal);
  put(lathe([[0.05, 0.07], [0.048, 0.094], [0.04, 0.1], [0, 0.1]], 18), { ...darkMetal, crease: 40 });
  put(lathe([[0.031, 0.098], [0.029, 0.108], [0, 0.11]], 14), { color: spare ? 0x2a2830 : col.hook });
  for (let i = 0; i < 5; i++) { const t = ((i + 0.5) * 2 * Math.PI) / 5 + Math.PI / 2; put(lathe([[0.0095, 0.078], [0.0095, 0.096], [0, 0.098]], 6).move(0.066 * Math.cos(t), 0.066 * Math.sin(t), 0), { color: col.chrome, gloss: 1 }); }
}
