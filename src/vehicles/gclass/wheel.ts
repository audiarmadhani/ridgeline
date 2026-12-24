import { circle, Kit, lathe, onSide, panel, poly, rod, Soup, type Corner, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { colors } from './dims';

const RIM = 0xa39f9b;

/** Plain pressed-steel wheel: a ring of ten slots, a raised centre and a bare hub. */
export function wheel(kit: Kit, radius: number, width: number) {
  buildWheel(kit, { radius, width, disc: false, rimColor: RIM });
  const k = radius / 0.4, w = width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const paint = { color: RIM, gloss: 0.5 };

  const slots: P2[][] = [];
  for (let i = 0; i < 10; i++) {
    const t = (i * 2 * Math.PI) / 10, at = (r: number, a: number, q: number): Corner => [r * Math.cos(t + a), r * Math.sin(t + a), q];
    slots.push(poly([at(0.137, -0.13, 0.01), at(0.171, -0.15, 0.012), at(0.171, 0.15, 0.012), at(0.137, 0.13, 0.01)], 2));
  }
  put(panel(circle(0.197, 40), { holes: slots, depth: 0.03, bevel: 0.007 }).move(0, 0, 0.042), paint);
  put(lathe([[0.126, 0.066], [0.112, 0.092], [0.085, 0.1], [0.05, 0.1]], 28), paint);
  for (let i = 0; i < 5; i++) {
    const t = (i * 2 * Math.PI) / 5 + 0.3;
    put(lathe([[0.0125, 0.09], [0.0125, 0.113], [0, 0.117]], 6).move(0.083 * Math.cos(t), 0.083 * Math.sin(t), 0), { color: colors.steel });
  }
  put(lathe([[0.058, 0.09], [0.056, 0.128], [0.048, 0.137], [0.036, 0.137], [0.034, 0.146], [0, 0.148]], 18), { color: colors.dark, crease: 40 });
  put(rod(0.012, 0.012, 6, 0.003).move(0, 0, 0.143), { color: colors.steel });
}
