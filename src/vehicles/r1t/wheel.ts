import { circle, Kit, lathe, onSide, panel, poly, type Corner, type P2, type Soup } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { RADIUS, WIDTH } from './dims';

/** A nearly closed, flat-faced wheel: five broad blades with slim slots between them, bright on a dark barrel. */
export function wheel(kit: Kit, spare: boolean) {
  buildWheel(kit, { spare, radius: RADIUS, width: WIDTH, rimColor: 0x4a4852, disc: false });
  const k = RADIUS / 0.4, w = WIDTH / 0.27, face = { color: 0xb9bbc3, gloss: 0.5 }, deep = { color: 0x35333c, gloss: 0.5 };
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const windows: P2[][] = [], inlays: P2[][] = [];
  for (let i = 0; i < 5; i++) {
    const t = (i * 2 * Math.PI) / 5 + 0.3, at = (r: number, a: number, q: number): Corner => [r * Math.cos(t + a), r * Math.sin(t + a), q];
    // slots lean into the turn
    windows.push(poly([at(0.07, -0.2, 0.01), at(0.178, 0.02, 0.012), at(0.182, 0.24, 0.03), at(0.174, 0.44, 0.014), at(0.082, 0.2, 0.012)], 2));
    inlays.push(poly([at(0.094, 0.56, 0.006), at(0.172, 0.62, 0.008), at(0.174, 0.88, 0.008), at(0.1, 0.78, 0.006)], 2));
  }
  put(panel(circle(0.198, 34), { holes: windows, depth: 0.036, bevel: 0.009 }).map((x, y, z) => [x, y, z + 0.078 - 0.018 * (1 - Math.hypot(x, y) / 0.198)]), face);
  for (const p of inlays) put(panel(p, { depth: 0.004 }).map((x, y, z) => [x, y, z + 0.1135 - 0.018 * (1 - Math.hypot(x, y) / 0.198)]), deep);
  put(lathe([[0.043, 0.09], [0.041, 0.108], [0.034, 0.113], [0, 0.114]], 18), { ...deep, crease: 40 });
  put(lathe([[0.022, 0.112], [0.02, 0.117], [0, 0.118]], 12), { color: 0xe2ab2e });
}
