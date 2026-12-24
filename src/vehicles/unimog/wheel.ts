import { circle, type Kit, lathe, onSide, panel, poly, rod, Soup, type Corner } from '../../truck/geo';
import { chrome, cream, dark, oval, red, rubber, slice, steel } from './dims';

const LUGS = 14;

/** Farm tyre: long slanted bars meeting in a V along the middle. Outside faces +X. */
export function buildWheel(kit: Kit, spare: boolean) {
  const add = (s: Soup, style: Parameters<Kit['add']>[1]) => kit.add(onSide(s), style);
  add(lathe([
    [0.3, -0.12], [0.33, -0.148], [0.385, -0.163], [0.432, -0.158], [0.456, -0.138], [0.472, -0.07],
    [0.472, 0.07], [0.456, 0.138], [0.432, 0.158], [0.385, 0.163], [0.33, 0.148], [0.3, 0.12],
  ], 32), { ...rubber, crease: 45 });
  for (const r of [0.36]) add(lathe([[r + 0.006, 0.152], [r + 0.003, 0.1665], [r - 0.004, 0.1645], [r - 0.007, 0.148]], 32), { color: 0x3a3540, crease: 45 });

  const pitch = (2 * Math.PI) / LUGS;
  const bar: Corner[] = [[-0.03, -0.014], [0.036, -0.014], [0.022, 0.03], [-0.098, 0.172], [-0.176, 0.172], [-0.06, 0.03]];
  const lugs = new Soup();
  for (let i = 0; i < LUGS; i++) for (const side of [1, -1]) {
    const turn = i * pitch + (side < 0 ? pitch / 2 : 0);
    const s = slice(panel(poly(bar), { depth: 0.078, bevel: 0.009 }), 0, [-0.07]);
    lugs.add(s.map((a, h, d) => {
      const t = turn + a / 0.5, r = 0.442 + d - 0.02 * (h / 0.17) ** 2;
      return [r * Math.cos(t), r * Math.sin(t), h * side];
    }, side < 0));
  }
  add(lugs, rubber);

  // Rolled lip and deep barrel, then a dished disc with eight slots.
  add(lathe([[0.27, 0.115], [0.298, 0.138], [0.294, 0.154], [0.277, 0.153], [0.262, 0.125], [0.254, 0.02]], 30), { ...cream, crease: 60 });
  add(lathe([[0.254, 0.02], [0.252, -0.03], [0, -0.03]], 24), dark);
  const slots = Array.from({ length: 8 }, (_, i) => { const t = (i * Math.PI) / 4; return oval(0.204 * Math.cos(t), 0.204 * Math.sin(t), 0.02, 0.038, 8, t); });
  const disc = panel(circle(0.257, 28), { holes: [circle(0.12, 24), ...slots], depth: 0.016, bevel: 0.006 });
  add(disc.map((x, y, z) => { const r = Math.hypot(x, y); return [x, y, z + 0.075 - 0.045 * Math.max(0, (r - 0.15) / 0.107)]; }), cream);
  add(lathe([[0.15, 0.085], [0.146, 0.1], [0.132, 0.108], [0.09, 0.108], [0, 0.108]], 24), { ...cream, crease: 40 });
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * Math.PI) / 4;
    add(lathe([[0.012, 0.1], [0.012, 0.12], [0, 0.124]], 6).move(0.118 * Math.cos(t), 0.118 * Math.sin(t), 0), chrome);
  }
  if (spare) add(rod(0.03, 0.05, 10).move(0, 0, 0.1), steel);
  else {
    // The last gear of the portal axle fills the middle of the wheel.
    add(lathe([[0.088, 0.1], [0.086, 0.128], [0.072, 0.142], [0.05, 0.146], [0, 0.146]], 20), { ...red, gloss: 0.5, crease: 40 });
    add(lathe([[0.03, 0.14], [0.028, 0.162], [0, 0.165]], 6), steel);
  }
  add(lathe([[0, -0.085], [0.15, -0.085], [0.185, -0.07], [0.192, -0.02]], 20), steel);
  add(lathe([[0.192, -0.05], [0.262, -0.055], [0.268, -0.125], [0.3, -0.13]], 28), dark);
}
