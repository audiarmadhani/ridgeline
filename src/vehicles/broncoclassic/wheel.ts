import { circle, Kit, lathe, onSide, panel, poly, type Corner, type P2, type Soup } from '../../truck/geo';
import { buildWheel as buildTyre } from '../../truck/wheel';
import { col } from './shape';
import spec from './spec';

/** Silver steel wheel under a bright cap with ten fins and a red centre. */
export function buildWheel(kit: Kit) {
  const silver = { color: 0xaeabb2, gloss: 0.5 }, chrome = { color: col.chrome, gloss: 1, crease: 50 };
  buildTyre(kit, { radius: spec.radius, width: spec.width, rimColor: 0xaeabb2, disc: false });
  const w = spec.width / 0.27;
  const put = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s).scale(w, 1, 1), style);
  const cone = (s: Soup) => s.map((x, y, z) => [x, y, z + 0.052 * (1 - Math.min(1, Math.hypot(x, y) / 0.175))]);
  const slots: P2[][] = [];
  for (let i = 0; i < 10; i++) {
    const t = (i * 2 * Math.PI) / 10, at = (r: number, a: number, q: number): Corner => [r * Math.cos(t + a), r * Math.sin(t + a), q];
    slots.push(poly([at(0.09, -0.1, 0.004), at(0.158, -0.16, 0.007), at(0.158, 0.16, 0.007), at(0.09, 0.1, 0.004)], 1));
  }
  put(panel(circle(0.197, 32), { depth: 0.02, bevel: 0.006 }).move(0, 0, 0.036), silver);
  put(lathe([[0.18, 0.05], [0.18, 0.068], [0.174, 0.076], [0.166, 0.074]], 32), chrome);
  put(cone(panel(circle(0.1755, 30), { holes: slots, depth: 0.018, bevel: 0.004 })).move(0, 0, 0.058), silver);
  put(cone(panel(circle(0.17, 30), { depth: 0.002 })).move(0, 0, 0.06), { color: col.trim });
  put(lathe([[0.072, 0.095], [0.07, 0.116], [0.062, 0.124], [0.046, 0.126], [0.043, 0.121]], 24), chrome);
  put(lathe([[0.045, 0.12], [0.04, 0.128], [0.02, 0.134], [0, 0.135]], 20), { color: col.hook, gloss: 0.5, crease: 60 });
}
