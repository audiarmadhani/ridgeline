import { circle, Kit, lathe, onSide, panel, poly, Soup, type Corner, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { col } from './dims';
import spec from './spec';

/** Dark alloy: six forked spokes behind a bolted outer ring. */
export function wheel(kit: Kit) {
  const RIM = 0x34313a, face = { color: RIM, gloss: 0.5 }, cut = { color: 0x7d7a83, gloss: 0.5 };
  buildWheel(kit, { radius: spec.radius, width: spec.width, disc: false, rimColor: RIM });
  const k = spec.radius / 0.4, w = spec.width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const dish = (s: Soup) => s.map((x, y, z) => [x, y, z + 0.075 - 0.03 * (1 - Math.min(1, Math.hypot(x, y) / 0.19))]);
  const holes: P2[][] = [], N = 6;
  for (let i = 0; i < N; i++) {
    const t = (i * 2 * Math.PI) / N, at = (r: number, a: number, q: number): Corner => [r * Math.cos(t + a), r * Math.sin(t + a), q];
    holes.push(poly([at(0.078, -0.26, 0.008), at(0.173, -0.36, 0.012), at(0.18, 0, 0.08), at(0.173, 0.36, 0.012), at(0.078, 0.26, 0.008)], 2)); // between the spokes
    const u = t + Math.PI / N, fork = (r: number, a: number, q: number): Corner => [r * Math.cos(u + a), r * Math.sin(u + a), q];
    holes.push(poly([fork(0.118, -0.045, 0.003), fork(0.172, -0.085, 0.005), fork(0.172, 0.085, 0.005), fork(0.118, 0.045, 0.003)], 1)); // the slot in each spoke
  }
  put(dish(panel(circle(0.197, 40), { holes, depth: 0.034, bevel: 0.008 })), face);
  // The clamp ring with its bolts.
  put(lathe([[0.228, 0.116], [0.229, 0.13], [0.223, 0.137], [0.202, 0.137], [0.196, 0.13], [0.193, 0.09]], 32), { ...cut, crease: 50 });
  for (let i = 0; i < 12; i++) { const t = (i * 2 * Math.PI) / 12; put(lathe([[0.0075, 0.135], [0.0075, 0.143], [0, 0.144]], 6).move(0.2125 * Math.cos(t), 0.2125 * Math.sin(t), 0), { color: col.trim }); }
  for (let i = 0; i < 6; i++) { const t = ((i + 0.5) * 2 * Math.PI) / 6; put(lathe([[0.0105, 0.075], [0.0105, 0.1], [0, 0.103]], 6).move(0.058 * Math.cos(t), 0.058 * Math.sin(t), 0), { color: col.chrome, gloss: 1 }); }
  put(lathe([[0.04, 0.06], [0.038, 0.105], [0.03, 0.112], [0, 0.113]], 20), { color: col.trim, crease: 40 });
  put(lathe([[0.022, 0.111], [0.02, 0.116], [0, 0.117]], 16), { color: col.hook });
}
