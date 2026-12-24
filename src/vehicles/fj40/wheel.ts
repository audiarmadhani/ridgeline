import { circle, Kit, lathe, onSide, panel, poly, type Corner, type P2 } from '../../truck/geo';
import { buildWheel as buildTyre } from '../../truck/wheel';
import { col } from './shape';
import spec from './spec';

/** White pressed-steel wheel with a chrome dog-dish cap. */
export function buildWheel(kit: Kit, spare: boolean) {
  buildTyre(kit, { spare, radius: spec.radius, width: spec.width, rimColor: col.white, disc: false });
  const w = spec.width / 0.27, white = { color: col.white, gloss: 0.5 }, chrome = { color: col.chrome, gloss: 1, crease: 60 };
  const put = (s: ReturnType<typeof lathe>, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).scale(w, 1, 1), style);
  const slots: P2[][] = [];
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4 + 0.3, at = (r: number, k: number, q: number): Corner => [r * Math.cos(t + k), r * Math.sin(t + k), q];
    slots.push(poly([at(0.148, -0.15, 0.009), at(0.172, -0.16, 0.009), at(0.172, 0.16, 0.009), at(0.148, 0.15, 0.009)], 1));
  }
  put(panel(circle(0.197, 32), { holes: slots, depth: 0.028, bevel: 0.007 }).move(0, 0, 0.04), white);
  // the pressing swells before it dips under the cap
  put(lathe([[0.139, 0.066], [0.134, 0.08], [0.122, 0.086], [0.108, 0.08]], 26), { ...white, crease: 60 });
  put(lathe([[0.116, 0.078], [0.117, 0.09], [0.11, 0.104], [0.098, 0.112], [0.09, 0.112], [0.084, 0.118], [0.06, 0.131], [0.03, 0.137], [0, 0.139]], 26), chrome);
}
