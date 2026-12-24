import { circle, Kit, lathe, onSide, panel, Soup, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { colors } from './dims';

const RIM = 0xe4ddd0;

/** White pressed-steel wheel: a deep dish, ten round holes and a black cap. */
export function wheel(kit: Kit, radius: number, width: number) {
  buildWheel(kit, { radius, width, disc: false, rimColor: RIM });
  const k = radius / 0.4, w = width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const paint = { color: RIM, gloss: 0.5 };

  const holes: P2[][] = [];
  for (let i = 0; i < 10; i++) { const t = (i * Math.PI) / 5; holes.push(circle(0.026, 8, 0.156 * Math.cos(t), 0.156 * Math.sin(t))); }
  put(panel(circle(0.198, 26), { holes, depth: 0.032, bevel: 0.007 }).move(0, 0, 0.032), paint);
  // Raised step and the flat that takes the nuts.
  put(lathe([[0.126, 0.058], [0.118, 0.078], [0.106, 0.086], [0.06, 0.086], [0.052, 0.08]], 24), paint);
  for (let i = 0; i < 5; i++) {
    const t = (i * 2 * Math.PI) / 5 + 0.3;
    put(lathe([[0.0125, 0.08], [0.0125, 0.106], [0, 0.109]], 6).move(0.084 * Math.cos(t), 0.084 * Math.sin(t), 0), { color: colors.steel });
  }
  put(lathe([[0.053, 0.076], [0.052, 0.1], [0.046, 0.107], [0, 0.109]], 14), { color: colors.dark, crease: 40 });
}
