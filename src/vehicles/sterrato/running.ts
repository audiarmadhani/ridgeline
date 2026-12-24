import { hex } from '../../look/palette';
import { box, type Corner, type Kit, lathe, onSide, panel, poly, type Soup, tube, type P3, type Style } from '../../truck/geo';
import { col, lerp } from './shape';
import spec from './spec';

const LUGS = 25, R = spec.radius;

/** All-terrain tyre on a dark five-twin-spoke wheel. The shared tyre is too tall in the sidewall for this car. */
export function buildWheel(kit: Kit, pinstripe: number) {
  const rubber = { color: hex.rubber }, rim = { color: 0x413d49, gloss: 0.5 };
  const put = (s: Soup, style: Style) => kit.add(onSide(s), style);
  put(lathe([[0.234, -0.092], [0.25, -0.112], [0.285, -0.121], [0.318, -0.118], [0.337, -0.105], [0.344, -0.08], [0.344, 0.08], [0.337, 0.105], [0.318, 0.118], [0.285, 0.121], [0.25, 0.112], [0.234, 0.092]], 40), { ...rubber, crease: 40 });
  put(lathe([[0.3, 0.1165], [0.298, 0.125], [0.288, 0.1255], [0.284, 0.119]], 40), { color: 0x35313b, crease: 40 });
  const wrap = (o: Corner[], base: number, turn: number, back: boolean) => panel(poly(o), { depth: R - 0.0015 - base, bevel: 0.006, back })
    .map((a, h, d) => { const t = turn + a / R, r = base + d; return [r * Math.cos(t), r * Math.sin(t), h]; });
  const pitch = (2 * Math.PI) / LUGS;
  for (let i = 0; i < LUGS; i++) for (const s of [1, -1]) {
    const a = i * pitch + (s < 0 ? pitch / 2 : 0), long = i % 2 ? 0.122 : 0.128;
    const shoulder: Corner[] = [[-0.03, 0.066 * s], [0.03, 0.06 * s], [0.034, long * s], [-0.034, long * s]];
    put(wrap(shoulder, 0.315, a, true), rubber);
    put(wrap([[-0.036, 0.006 * s], [0.026, 0.01 * s], [0.037, 0.05 * s], [-0.022, 0.054 * s]], 0.335, a + pitch / 2, false), rubber);
  }
  put(lathe([[0.226, 0.078], [0.242, 0.094], [0.246, 0.106], [0.241, 0.113], [0.23, 0.111], [0.224, 0.095], [0.218, 0.04]], 40), { ...rim, crease: 60 });
  put(lathe([[0.2445, 0.1085], [0.241, 0.1155], [0.234, 0.1145]], 40), { color: pinstripe, gloss: 0.5, crease: 60 });
  put(lathe([[0.218, 0.04], [0.216, -0.06], [0, -0.06]], 28), col.dark);
  // brake disc
  put(lathe([[0.168, -0.03], [0.168, -0.012], [0.164, -0.009], [0.09, -0.009], [0.088, 0.004], [0, 0.004]], 28), { color: 0x8d878f, gloss: 0.5 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const t = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const spoke = panel([[0.03, s * 0.012], [0.105, s * 0.02], [0.226, s * 0.044], [0.226, s * 0.068], [0.105, s * 0.043], [0.03, s * 0.034]], { depth: 0.03, bevel: 0.007 });
    put(spoke.map((x, y, z) => [x, y, z + lerp(0.034, 0.078, Math.min(1, x / 0.226))]).rotZ(t), rim);
  }
  put(lathe([[0.076, 0.03], [0.072, 0.06], [0.06, 0.071], [0.036, 0.072]], 20), rim);
  put(lathe([[0.036, 0.06], [0.034, 0.086], [0.026, 0.092], [0, 0.093]], 16), { ...col.dark, crease: 40 });
  for (let i = 0; i < 5; i++) { const t = Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / 5; put(lathe([[0.0095, 0.06], [0.0095, 0.08], [0, 0.083]], 6).move(0.054 * Math.cos(t), 0.054 * Math.sin(t), 0), col.bare); }
  // seen from inside
  put(lathe([[0, -0.09], [0.13, -0.09], [0.16, -0.075], [0.165, -0.03]], 20), col.steel);
  put(lathe([[0.165, -0.05], [0.222, -0.055], [0.236, -0.094]], 28), col.dark);
}

/** Double wishbones, a drive shaft and an orange coil-over on each side. Everything climbs towards the middle and ends inside the body. */
export function buildAxle(kit: Kit) {
  const hub = spec.track - 0.115, arm = { ...col.steel, crease: 60 };
  kit.both(box(0.05, 0.17, 0.1, 0.015).move(hub, 0, 0), col.steel);
  kit.both(tube([[hub, 0, 0], [0.34, 0.14, 0]], 0.019, 8), arm);
  kit.both(tube([[hub - 0.04, 0.012, 0], [hub - 0.12, 0.043, 0]], 0.034, 8), { ...col.plastic, crease: 60 });
  for (const z of [-1, 1]) {
    kit.both(tube([[hub, -0.075, z * 0.02], [0.36, 0.1, z * 0.19]], 0.016, 7), arm);
    kit.both(tube([[hub, 0.075, z * 0.02], [0.38, 0.19, z * 0.15]], 0.013, 7), arm);
  }
  const lo: P3 = [0.585, 0, 0.075], hi: P3 = [0.42, 0.29, 0.06], turns = 5, n = turns * 9;
  kit.both(tube([lo, hi], 0.021, 8), { color: 0x8f8992, gloss: 0.5, crease: 60 });
  const coil = Array.from({ length: n + 1 }, (_, i): P3 => { const u = lerp(0.18, 0.95, i / n), t = (i / 9) * 2 * Math.PI; return [lerp(lo[0], hi[0], u) + 0.042 * Math.cos(t), lerp(lo[1], hi[1], u), lerp(lo[2], hi[2], u) + 0.042 * Math.sin(t)]; });
  kit.both(tube(coil, 0.0085, 5), { ...col.orange, crease: 65 });
}

