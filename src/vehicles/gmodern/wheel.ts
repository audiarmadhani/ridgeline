import { Kit, lathe, onSide, panel, poly, Soup, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { black, colors } from './dims';

const FACE = { color: 0xc6c8cf, gloss: 0.5 };

/** Big two-tone alloy: five pairs of black spokes with bright cut faces, dished towards the hub. */
export function wheel(kit: Kit, radius: number, width: number) {
  buildWheel(kit, { radius, width, disc: false, rimColor: black.color });
  const k = radius / 0.4, w = width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).map((x, y, z) => [x * w, y * k, z * k]), style);
  const dish = (s: Soup) => s.map((x, y, z) => [x, y, z + 0.05 + 0.04 * Math.min(1, Math.hypot(x, y) / 0.2)]);

  put(lathe([[0.226, 0.119], [0.2215, 0.1275], [0.2125, 0.1255], [0.21, 0.121]], 36), { ...FACE, crease: 60 }); // cut lip
  put(lathe([[0.2, 0.07], [0.196, 0.098], [0.187, 0.098], [0.184, 0.06]], 36), { ...black, crease: 60 });
  put(lathe([[0.165, -0.028], [0.165, 0.002], [0, 0.002]], 22), { color: 0x8a8790, crease: 40 }); // brake disc
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) {
    const spoke = (g: number, r0: number, r1: number): P2[] => poly([[r0, e * 0.017 - 0.0125 - g], [r1, e * 0.042 - 0.013 - g], [r1, e * 0.042 + 0.013 + g], [r0, e * 0.017 + 0.0125 + g]]);
    const t = (i * 2 * Math.PI) / 5 + Math.PI / 2;
    put(dish(panel(spoke(0.005, 0.04, 0.193), { depth: 0.034, bevel: 0.007 })).rotZ(t), black);
    put(dish(panel(spoke(-0.0015, 0.062, 0.187), { depth: 0.004, bevel: 0.0015 }).move(0, 0, 0.033)).rotZ(t), FACE);
  }
  put(lathe([[0.066, 0.03], [0.066, 0.096], [0.06, 0.103], [0.044, 0.104], [0.04, 0.112], [0, 0.114]], 18), { ...black, crease: 40 });
  put(lathe([[0.039, 0.11], [0.037, 0.1165], [0.031, 0.1165], [0.03, 0.112]], 18), { color: colors.chrome, gloss: 1, crease: 60 });
  for (let i = 0; i < 5; i++) {
    const t = ((i + 0.5) * 2 * Math.PI) / 5 + Math.PI / 2;
    put(lathe([[0.008, 0], [0.0075, 0.013], [0, 0.014]], 6).move(0.053 * Math.cos(t), 0.053 * Math.sin(t), 0.098), { color: colors.chrome, gloss: 1 });
  }
}
