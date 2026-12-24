import { Color, Mesh, Vector3 } from 'three/webgpu';
import { foliageMaterial } from '../../flora/material';
import { Mesher, tube, WOOD } from '../../flora/mesher';
import { lerp, Rng } from '../../flora/rng';

const STICK = [new Color(0x8a6a50), new Color(0xb39a80), new Color(0x6a4c3a), new Color(0xcdb79a)], BITE = new Color(0xecca92), MUD = new Color(0x4e3a2c);
type Height = (x: number, z: number) => number;

/** One gnawed stick: grey or brown bark, pale points where the teeth went. */
function stick(m: Mesher, rng: Rng, a: Vector3, b: Vector3, r: number) {
  const c = STICK[Math.floor(rng.next() * STICK.length)], p = (s: number) => a.clone().lerp(b, s);
  tube(m, [{ p: p(0), r: 0.012, c: BITE }, { p: p(0.06), r, c: BITE }, { p: p(0.07), r, c }, { p: p(0.5).add(new Vector3(rng.jitter(0.06), rng.jitter(0.05), rng.jitter(0.06))), r: r * 0.95, c }, { p: p(0.93), r: r * 0.85, c }, { p: p(0.94), r: r * 0.85, c: BITE }, { p: p(1), r: 0.012, c: BITE }], 5);
}

/** The lodge: a dome of sticks and mud at (x, z), and the dam: a low wall of them from a to b. One mesh. */
export function createBeavers(height: Height, lodge: { x: number; z: number; r: number }, a: [number, number], b: [number, number]) {
  const m = new Mesher(), rng = new Rng(88), up = new Vector3(0, 1, 0), base = Math.max(0, height(lodge.x, lodge.z)) - 0.25, tall = lodge.r * 0.72;
  // a core of mud so nothing shows through
  const dome = (q: number, t: number) => new Vector3(lodge.x + Math.cos(q) * Math.cos(t) * lodge.r * 0.9, base + Math.sin(t) * tall * 0.93, lodge.z + Math.sin(q) * Math.cos(t) * lodge.r * 0.9);
  const ids = Array.from({ length: 5 }, (_, j) => Array.from({ length: 14 }, (_, i) => { const q = (i / 14) * 6.2832, t = (j / 4) * 1.5; return m.vertex(dome(q, t), new Vector3(Math.cos(q) * Math.cos(t), Math.sin(t) + 0.2, Math.sin(q) * Math.cos(t)), MUD, WOOD); }));
  for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const l = (i + 1) % 14; m.tri(ids[j][i], ids[j + 1][l], ids[j][l]); m.tri(ids[j][i], ids[j + 1][i], ids[j + 1][l]); }
  for (let i = 0; i < 190; i++) {
    const q = i * 2.39996, t = Math.asin(Math.min(1, (i + 0.5) / 190)) * 0.96, c = dome(q, t).lerp(new Vector3(lodge.x, base, lodge.z), -0.06), n = new Vector3(Math.cos(q) * Math.cos(t), Math.sin(t) * 0.8, Math.sin(q) * Math.cos(t)).normalize();
    // lying against the dome, mostly pointing up and inward
    const s = new Vector3().crossVectors(up, n).normalize(), d = new Vector3().crossVectors(n, s).addScaledVector(s, rng.jitter(1.3)).normalize(), len = rng.range(0.7, 1.7);
    stick(m, rng, c.clone().addScaledVector(d, -len * 0.55).addScaledVector(n, 0.05), c.clone().addScaledVector(d, len * 0.45).addScaledVector(n, 0.05 + rng.next() * 0.16), rng.range(0.035, 0.085));
  }
  const from = new Vector3(a[0], 0, a[1]), to = new Vector3(b[0], 0, b[1]), along = to.clone().sub(from), long = along.length(), dir = along.clone().normalize(), across = new Vector3(-dir.z, 0, dir.x);
  const count = Math.round(long * 22);
  for (let i = 0; i < count; i++) {
    const s = rng.next(), h = rng.next(), bow = Math.sin(s * Math.PI) * 1.4, side = rng.jitter(1) * lerp(1.1, 0.25, h), c = from.clone().addScaledVector(along, s).addScaledVector(across, bow + side);
    c.y = lerp(Math.min(0, height(c.x, c.z)), 0.5 + 0.12 * Math.sin(s * 19), h) - Math.abs(side) * 0.25;
    const d = (rng.next() < 0.62 ? dir.clone().addScaledVector(across, rng.jitter(0.7)) : across.clone().addScaledVector(dir, rng.jitter(0.8))).addScaledVector(up, rng.jitter(0.45)).normalize(), len = rng.range(0.6, 1.9);
    stick(m, rng, c.clone().addScaledVector(d, -len / 2), c.clone().addScaledVector(d, len / 2), rng.range(0.03, 0.08));
  }
  const mesh = new Mesh(m.build(() => 0), foliageMaterial({ glow: 0, shadowLift: 0, underside: 1 }));
  mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'beavers';
  return mesh;
}
