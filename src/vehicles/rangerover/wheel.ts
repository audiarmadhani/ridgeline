import { circle, Kit, lathe, onSide, panel, poly, rod, Soup, type Corner, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { colors } from './dims';

const RIM = 0xb9b3b2;

/** Period sports wheel in pressed steel: five wide openings between raised silver ribs, their edges painted black. */
export function wheel(kit: Kit, radius: number, width: number) {
  buildWheel(kit, { radius, width, disc: false, rimColor: RIM });
  const k = radius / 0.4, w = width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const paint = { color: RIM, gloss: 0.5 }, black = { color: 0x232128, gloss: 0.5 };

  const holes = (g: number) => Array.from({ length: 5 }, (_, i): P2[] => {
    const t = (i * 2 * Math.PI) / 5 + Math.PI / 2;
    const at = (r: number, a: number, q: number): Corner => [r * Math.cos(t + a), r * Math.sin(t + a), q];
    return poly([at(0.098 - g, -0.24, 0.012), at(0.166 + g, -0.4 - g * 5, 0.02), at(0.182 + g, 0, 0.06), at(0.166 + g, 0.4 + g * 5, 0.02), at(0.098 - g, 0.24, 0.012)], 2);
  });
  put(panel(circle(0.198, 30), { holes: holes(0), depth: 0.024, bevel: 0.005 }).move(0, 0, 0.034), black);
  put(panel(circle(0.197, 30), { holes: holes(0.009), depth: 0.018, bevel: 0.007 }).move(0, 0, 0.056), paint);
  put(lathe([[0.084, 0.072], [0.074, 0.09], [0.046, 0.09]], 24), paint);
  for (let i = 0; i < 5; i++) {
    const t = (i * 2 * Math.PI) / 5 + Math.PI / 2 + Math.PI / 5;
    put(lathe([[0.012, 0.08], [0.012, 0.104], [0, 0.108]], 6).move(0.064 * Math.cos(t), 0.064 * Math.sin(t), 0), { color: colors.chrome, gloss: 1 });
  }
  put(lathe([[0.044, 0.08], [0.042, 0.112], [0.034, 0.121], [0, 0.123]], 16), { color: colors.trim, crease: 40 });
  put(rod(0.017, 0.006, 10, 0.002).move(0, 0, 0.12), { color: colors.chrome, gloss: 1 });
}
