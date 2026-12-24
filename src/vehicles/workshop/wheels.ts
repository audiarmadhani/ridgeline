import { hex } from '../../look/palette';
import { colors } from '../../truck/dims';
import { circle, Kit, lathe, onSide, panel, poly, Soup, type Corner, type P2 } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import type { Parts, Setup, Spec } from '../types';

/** Everything below is drawn on the wagon's 0.4 x 0.27 wheel and scaled. */
type Piece = [Soup, Parameters<Kit['add']>[1]];

function alloy(): Piece[] {
  const face = { color: 0xb9bcc4, gloss: 0.5 }, out: Piece[] = [], windows: P2[][] = [];
  for (let i = 0; i < 5; i++) {
    const t = ((i + 0.5) * 2 * Math.PI) / 5, at = (r: number, k: number, q: number): Corner => [r * Math.cos(t + k), r * Math.sin(t + k), q];
    windows.push(poly([at(0.072, -0.3, 0.008), at(0.166, -0.46, 0.014), at(0.176, 0, 0.09), at(0.166, 0.46, 0.014), at(0.072, 0.3, 0.008)], 2));
  }
  out.push([panel(circle(0.197, 40), { holes: windows, depth: 0.045, bevel: 0.012, segments: 2 }).map((x, y, z) => [x, y, z + 0.075 - 0.035 * (1 - Math.hypot(x, y) / 0.197)]), face]);
  out.push([lathe([[0.036, 0.07], [0.034, 0.108], [0.026, 0.114], [0, 0.115]], 18), { color: 0x3a3842, crease: 40 }]);
  for (let i = 0; i < 5; i++) { const t = (i * 2 * Math.PI) / 5; out.push([lathe([[0.01, 0.09], [0.01, 0.104], [0, 0.106]], 6).move(0.056 * Math.cos(t), 0.056 * Math.sin(t), 0), { color: colors.chrome, gloss: 1 }]); }
  return out;
}

function beadlock(): Piece[] {
  const black = { color: 0x2c2a33, gloss: 0.5 }, out: Piece[] = [], windows: P2[][] = [];
  for (let i = 0; i < 8; i++) { const t = (i * 2 * Math.PI) / 8; windows.push(circle(0.03, 14, 0.137 * Math.cos(t), 0.137 * Math.sin(t))); }
  out.push([panel(circle(0.197, 40), { holes: windows, depth: 0.03, bevel: 0.008 }).move(0, 0, 0.04), black]);
  out.push([lathe([[0.24, 0.11], [0.243, 0.132], [0.236, 0.14], [0.2, 0.14], [0.192, 0.132], [0.19, 0.06]], 40), { color: hex.leafOrange, gloss: 0.5, crease: 50 }]);
  for (let i = 0; i < 20; i++) { const t = (i * 2 * Math.PI) / 20; out.push([lathe([[0.009, 0.138], [0.009, 0.148], [0, 0.149]], 6).move(0.217 * Math.cos(t), 0.217 * Math.sin(t), 0), { color: colors.chrome, gloss: 1 }]); }
  out.push([lathe([[0.075, 0.06], [0.066, 0.1], [0.05, 0.108], [0, 0.108]], 20), { ...black, crease: 40 }]);
  out.push([lathe([[0.03, 0.105], [0.028, 0.12], [0, 0.122]], 14), { color: hex.paintRed }]);
  return out;
}

/** The chosen rim in the chosen tyre. */
export function shodWheel(kit: Kit, parts: Parts, spec: Spec, s: Setup, spare: boolean) {
  const mud = s.tyres === 'mud', kr = mud ? 1.08 : 1, kw = mud ? 1.1 : 1;
  // a scaled view of the kit, so any wheel can be drawn at any size
  const sized = (r: number, w: number) => ({ add(p: Soup, style: Parameters<Kit['add']>[1]) { kit.add(p.map((x, y, z) => [x * w, y * r, z * r]), style); return this; } }) as unknown as Kit;
  const grown = sized(kr, kw), unit = sized((spec.radius / 0.4) * kr, (spec.width / 0.27) * kw);
  if (s.wheels === 'stock') parts.wheel(grown, spare);
  else if (s.wheels === 'white' || s.wheels === 'black') buildWheel(unit, { spare, rimColor: s.wheels === 'white' ? 0xf4f0e6 : 0x2c2a33, hubColor: s.wheels === 'white' ? 0x8c8a92 : hex.paintRed });
  else {
    buildWheel(unit, { spare, disc: false, rimColor: s.wheels === 'alloy' ? 0xb9bcc4 : 0x2c2a33 });
    for (const [p, style] of s.wheels === 'alloy' ? alloy() : beadlock()) unit.add(onSide(p), style);
  }
  if (!mud) return;
  // mud tyres: big side biters round both shoulders
  for (let i = 0; i < 15; i++) for (const side of [1, -1]) {
    const a = ((i + (side > 0 ? 0 : 0.5)) * 2 * Math.PI) / 15;
    const lug = panel(poly([[-0.036, 0.316, 0.006], [0.036, 0.316, 0.006], [0.046, 0.386, 0.006], [-0.046, 0.386, 0.006]], 1), { depth: 0.026, bevel: 0.007, back: true }).move(0, 0, 0.124).rotZ(a);
    const p = onSide(lug);
    unit.add(side > 0 ? p : p.mirrored(), { color: colors.rubber });
  }
}
