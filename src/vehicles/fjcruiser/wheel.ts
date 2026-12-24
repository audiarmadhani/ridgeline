import { circle, Kit, lathe, onSide, panel, poly, type Corner, type P2 } from '../../truck/geo';
import { buildWheel as buildTyre } from '../../truck/wheel';
import { col } from './shape';
import spec from './spec';

const RIM = 0xb4b1b4;
/** Six wide spokes in pale alloy, a dark pocket between each pair. */
export function buildWheel(kit: Kit, spare: boolean) {
  buildTyre(kit, { spare, radius: spec.radius, width: spec.width, rimColor: RIM, disc: false });
  const k = spec.radius / 0.4, w = spec.width / 0.27, paint = { color: RIM, gloss: 0.5 };
  const put = (s: ReturnType<typeof lathe>, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const pockets: P2[][] = [];
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3 + Math.PI / 6, at = (r: number, a: number, q: number): Corner => [r * Math.cos(t + a), r * Math.sin(t + a), q];
    pockets.push(poly([at(0.102, -0.2, 0.012), at(0.17, -0.27, 0.018), at(0.177, 0, 0.09), at(0.17, 0.27, 0.018), at(0.102, 0.2, 0.012)], 1));
  }
  put(panel(circle(0.197, 32), { holes: pockets, depth: 0.045, bevel: 0.011 }).map((x, y, z) => [x, y, z + 0.058 - 0.022 * (1 - Math.hypot(x, y) / 0.197)]), paint);
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    put(lathe([[0.0115, 0.08], [0.0115, 0.1], [0, 0.103]], 5).move(0.07 * Math.cos(t), 0.07 * Math.sin(t), 0), { color: col.steel, gloss: 0.5 });
  }
  put(lathe([[0.05, 0.075], [0.047, 0.108], [0.039, 0.116], [0.03, 0.116], [0.027, 0.111], [0, 0.112]], 14), { color: col.dark, crease: 40 });
}
