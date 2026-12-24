import type { Object3D } from 'three/webgpu';
import { bar, dice, solid } from '../../landmarks/build';
import { box, Kit } from '../../truck/geo';

const STONE = [0x77837a, 0x68786f, 0x86897a, 0x5d6e68], GREEN = [0x5f8a3c, 0x4f7a3a];

/** Two pillars of mossy blocks and a cracked lintel. The way through is 4.6 m wide and 4 m high. */
export function createGate(): { root: Object3D; solids: [number, number, number][] } {
  const kit = new Kit(), d = dice(8), stone = STONE, moss = GREEN;
  const block = (w: number, h: number, l: number, x: number, y: number, z: number, turn = 0, tip = 0) => {
    kit.add(box(w, h, l, 0.09).rotZ(tip).rotY(turn).move(x, y, z), { color: d.shade(stone[Math.floor(d.next() * 4)], 0.08) });
    if (d.next() < 0.45) kit.add(box(w * (0.5 + d.next() * 0.45), 0.09, l * (0.55 + d.next() * 0.42), 0.035).rotZ(tip).rotY(turn).move(x + d.jit(0.1), y + h / 2 + 0.02, z + d.jit(0.1)), { color: moss[Math.floor(d.next() * 2)] });
  };
  for (const s of [-1, 1]) {
    let y = -0.9;
    for (let i = 0; i < 6; i++) {
      const h = [1.2, 0.85, 0.8, 0.85, 0.7, 0.55][i], w = [2.0, 1.75, 1.55, 1.6, 1.5, 1.95][i];
      if (s > 0 && i > 4) break; // one side has lost its capital
      block(w, h, w * 1.05, s * (3.25 + d.jit(0.06)), y + h / 2, d.jit(0.08), d.jit(0.07)); y += h;
    }
  }
  block(8.2, 0.75, 1.5, 0.15, 4.35, 0.05, 0.02, -0.055);
  block(3.1, 0.6, 1.25, -1.6, 5.05, -0.05, 0.05, -0.05);
  block(1.2, 0.55, 1.2, -2.2, 5.6, 0, 0.2);
  // what fell off, beside the road
  block(1.5, 0.8, 1.1, 4.5, 0.2, 1.9, 0.7, 0.3); block(1.0, 0.7, 0.9, -4.4, 0.2, -1.8, 0.3, -0.2); block(0.8, 0.5, 0.8, 4.3, 0.1, 3.3, 1.2, 0.1);
  return { root: solid(kit), solids: [[-3.25, 0, 0.95], [3.25, 0, 0.95]] };
}

/** A run of old wall, broken down in steps. Along X, standing on y = 0. */
export function createWall(length: number, seed: number): Object3D {
  const kit = new Kit(), d = dice(seed), stone = STONE;
  for (let row = 0; row < 5; row++) for (let x = -length / 2 + (row % 2) * 0.45; x < length / 2;) {
    const w = d.range(0.75, 1.25), top = 2.4 + 1.7 * Math.sin(x * 0.55 + seed) + d.jit(0.4);
    if (row * 0.5 < top - 0.3) {
      kit.add(box(w - 0.04, 0.48, 0.75 + d.jit(0.08), 0.07).rotY(d.jit(0.04)).move(x + w / 2, row * 0.5 - 0.15, d.jit(0.05)), { color: d.shade(stone[Math.floor(d.next() * 4)], 0.1) });
      if ((row + 1) * 0.5 >= top - 0.3) kit.add(box(w * 0.9, 0.1, 0.7, 0.04).move(x + w / 2, row * 0.5 + 0.12, 0), { color: 0x5f8a3c });
    }
    x += w;
  }
  return solid(kit);
}

/** A temple gone back to the forest: four steps of blocks, a stair up the front (+Z) and a broken cell on top. Stands on y = 0. */
export const SHRINE = { half: 5.4, height: 7.6 };
export function createShrine(): Object3D {
  const kit = new Kit(), d = dice(17), tone = () => d.shade(STONE[Math.floor(d.next() * 4)], 0.09);
  const course = (half: number, y: number, h: number, size: number) => { // a square ring of blocks
    for (const side of [0, 1, 2, 3]) for (let s = -half; s < half - 0.05;) {
      const w = Math.min(size * d.range(0.75, 1.3), half - s);
      if (d.next() > 0.05) kit.add(box(w - 0.05, h - 0.03, 0.95, 0.07).move(s + w / 2, y + h / 2, half - 0.5 + d.jit(0.07)).rotY((side * Math.PI) / 2), { color: tone() });
      s += w;
    }
  };
  [[5.4, 1.5], [4.2, 1.35], [3.05, 1.25], [2.0, 0.9]].reduce((y, [half, h]) => {
    kit.add(box(half * 2 - 0.9, h, half * 2 - 0.9, 0.05).move(0, y + h / 2 - 0.02, 0), { color: 0x4c5c56 });
    for (let i = 0; i < 2; i++) course(half, y - 0.25 + (i * (h + 0.25)) / 2, (h + 0.25) / 2, 1.5);
    // moss lies on every terrace, in rags
    for (let i = 0; i < 9; i++) { const a = d.next() * 6.28, r = half * d.range(0.78, 0.96), k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); kit.add(box(d.range(0.8, 1.9), 0.1, d.range(0.7, 1.3), 0.04).rotY(d.jit(0.3)).move((Math.cos(a) / k) * (r - 0.35), y + h + 0.03, (Math.sin(a) / k) * (r - 0.35)), { color: GREEN[i % 2] }); }
    return y + h;
  }, 0);
  for (let i = 0; i < 14; i++) kit.add(box(2.1 + d.jit(0.12), 0.42, 0.62, 0.05).rotY(d.jit(0.02)).move(d.jit(0.06), 0.2 + i * 0.36, 6.4 - i * 0.36), { color: tone() });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) kit.add(box(0.55, 0.9, 1.15, 0.07).move(s * 1.4, 0.4 + i * 1.02, 6.1 - i * 1.02), { color: tone() });
  // the cell: three walls stand, the roof has slid
  for (const [w, h, l, x, y, z] of [[0.6, 1.9, 2.6, -1.25, 5.9, 0], [0.6, 1.3, 2.6, 1.25, 5.6, 0], [2.2, 1.7, 0.6, 0, 5.8, -1.1]]) kit.add(box(w, h, l, 0.08).move(x, y, z), { color: tone() });
  kit.add(box(3.3, 0.45, 3.1, 0.08).rotZ(-0.13).rotY(0.08).move(0.1, 6.95, 0.1), { color: tone() });
  kit.add(box(2.6, 0.12, 2.2, 0.05).rotZ(-0.13).rotY(0.2).move(-0.1, 7.24, 0), { color: GREEN[0] });
  return solid(kit);
}

/** A stone face twice the height of a man, sunk to the chin and capped with moss. Looks along +Z. */
export function createIdol(): Object3D {
  const kit = new Kit(), d = dice(29), tone = (i: number) => d.shade(STONE[i], 0.05), part = (w: number, h: number, l: number, x: number, y: number, z: number, i = 0, tip = 0) => kit.add(box(w, h, l, 0.12).rotX(tip).move(x, y, z), { color: tone(i) });
  part(2.5, 1.5, 2.2, 0, 0.35, 0); part(2.6, 1.3, 2.3, 0, 1.6, -0.02, 1); part(2.4, 1.0, 2.1, 0, 2.65, -0.06);
  part(2.3, 0.34, 0.5, 0, 2.28, 1.12, 2, 0.15); // brow
  part(0.55, 1.05, 0.55, 0, 1.72, 1.2, 2, -0.16); // nose
  for (const s of [-1, 1]) { part(0.7, 0.28, 0.2, s * 0.68, 1.86, 1.12, 3); part(0.35, 1.25, 0.7, s * 1.42, 1.6, 0.1, 2); part(0.5, 0.4, 0.8, s * 1.45, 0.85, 0.1, 1); }
  part(1.25, 0.22, 0.4, 0, 0.92, 1.14, 2); part(1.05, 0.24, 0.42, 0, 0.66, 1.12, 1); // lips
  part(2.0, 0.4, 1.8, 0, 3.25, -0.06, 2);
  for (const [w, l, x, y, z] of [[1.9, 1.6, 0.05, 3.48, -0.1], [0.8, 0.5, -0.75, 2.48, 1.1], [0.5, 0.9, 1.45, 2.26, 0.1]]) kit.add(box(w, 0.13, l, 0.05).rotY(d.jit(0.2)).move(x, y, z), { color: GREEN[0] });
  return solid(kit);
}

/** The torn-up root plate of a fallen giant: earth in the middle, roots reaching out. Its disc stands across X, `r` metres in radius. */
export function createRoots(r: number): Object3D {
  const kit = new Kit(), d = dice(41);
  for (const [s, x, c] of [[0.62, 0, 0x7a4028], [0.45, 0.3, 0x8c4a2c]]) kit.add(bar([x - 0.35, 0, 0], [x + 0.35, 0, 0], r * s, 11, 0.2), { color: c, crease: 30 });
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996, len = r * d.range(0.75, 1.15), y = Math.sin(a), z = Math.cos(a), k = d.range(0.09, 0.17) * (r / 2.4), mid: [number, number, number] = [d.range(-0.3, 0.5), y * len * 0.62, z * len * 0.62];
    kit.add(bar([0, y * r * 0.2, z * r * 0.2], mid, k * 1.5, 7), { color: d.shade(0x6b4a38, 0.1), crease: 50 });
    kit.add(bar(mid, [mid[0] + d.range(0, 0.9), y * len + d.jit(0.3), z * len + d.jit(0.3)], k, 6), { color: d.shade(0x5f4434, 0.1), crease: 50 });
  }
  return solid(kit);
}
