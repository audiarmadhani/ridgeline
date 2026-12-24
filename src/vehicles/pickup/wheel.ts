import { circle, Kit, lathe, onSide, panel, type P2, Soup } from '../../truck/geo';
import { buildWheel } from '../../truck/wheel';
import { c, RADIUS, WIDTH } from './dims';

/** Eight-stud steel wheel: a plain painted disc with eight round windows, chrome nuts and a tall hub. */
export function wheel(kit: Kit, spare: boolean, rim: number) {
  buildWheel(kit, { spare, radius: RADIUS, width: WIDTH, rimColor: rim, disc: false });
  const k = RADIUS / 0.4, fit = (s: Soup) => onSide(s).map((x, y, z) => [x * (WIDTH / 0.27), y * k, z * k]);
  const paint = { color: rim, gloss: 0.5 }, chrome = { color: c.chrome, gloss: 1 };
  const around = (r: number, i: number, turn = 0): P2 => [r * Math.cos((i * Math.PI) / 4 + turn), r * Math.sin((i * Math.PI) / 4 + turn)];
  const windows = Array.from({ length: 8 }, (_, i) => circle(0.0265, 9, ...around(0.152, i, Math.PI / 8)));
  kit.add(fit(panel(circle(0.198, 28), { holes: windows, depth: 0.03, bevel: 0.007 }).move(0, 0, 0.034)), paint);
  kit.add(fit(lathe([[0.121, 0.06], [0.113, 0.08], [0.1, 0.086], [0, 0.086]], 28)), { ...paint, crease: 60 });
  for (let i = 0; i < 8; i++) { const [x, y] = around(0.086, i); kit.add(fit(lathe([[0.0115, 0.08], [0.0115, 0.1], [0, 0.104]], 6).move(x, y, 0)), chrome); }
  if (spare) kit.add(fit(lathe([[0.052, 0.087], [0.05, 0.0875], [0, 0.0875]], 16)), { color: c.dark });
  else {
    kit.add(fit(lathe([[0.056, 0.08], [0.055, 0.112], [0.047, 0.12], [0.043, 0.12], [0.041, 0.138], [0.035, 0.144], [0, 0.144]], 18)), { ...chrome, crease: 50 });
    kit.add(fit(lathe([[0.027, 0.142], [0.025, 0.15], [0, 0.151]], 12)), { color: 0xc94a35 });
  }
}
