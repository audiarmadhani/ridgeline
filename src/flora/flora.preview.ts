import { Group, Vector3 } from 'three/webgpu';
import { hex } from '../look/palette';
import { createBroadleaf, createBushes, createPines, createRocks, type Model } from './index';
import { place, type Spot } from './lineup';
import { Rng } from './rng';

/** A small wood around a clearing. ?lod=0|1|2 forces one lod, ?lod=auto (default) picks by distance to the camera. */
export const preview = () => {
  const q = new URLSearchParams(location.search), lod = q.get('lod') ?? 'auto', rng = new Rng(77);
  const rad = Math.PI / 180, az = Number(q.get('az') ?? 35) * rad, dist = Number(q.get('dist') ?? 12) * Math.cos(Number(q.get('el') ?? 12) * rad);
  const eye = new Vector3(Math.sin(az) * dist, 0, Math.cos(az) * dist);
  const pick = (s: Spot) => { const d = Math.hypot(s.x - eye.x, s.z - eye.z); return lod !== 'auto' ? Number(lod) : d < 20 ? 0 : d < 70 ? 1 : 2; };

  const g = new Group();
  const plant = (models: Model[], spots: (Spot & { kind: number })[]) => models.forEach((m, k) => [0, 1, 2].forEach((l) => {
    const mine = spots.filter((s) => s.kind % models.length === k && pick(s) === l);
    if (mine.length) g.add(place(m, l, mine));
  }));
  const ring = (n: number, r0: number, r1: number, smin: number, smax: number, tint: () => number) => Array.from({ length: n }, (_, i) => {
    const a = rng.next() * 6.283, r = Math.sqrt(rng.range(r0 * r0, r1 * r1));
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 0, turn: rng.next() * 6.28, scale: rng.range(smin, smax), tint: tint(), kind: i };
  });
  const grey = () => { const v = Math.round(rng.range(222, 255)); return (v << 16) | (v << 8) | Math.round(v * rng.range(0.94, 1)); };
  const leaves = [hex.leafOrange, hex.leafRed, hex.leafYellow, hex.leafYellow, hex.leafOrange];
  plant(createPines(), ring(46, 9, 46, 0.7, 1.05, grey));
  plant(createBroadleaf(), ring(34, 8, 44, 0.8, 1.1, () => leaves[Math.floor(rng.next() * leaves.length)]));
  plant(createBushes(), ring(40, 4, 40, 0.7, 1.4, grey));
  plant(createRocks(), [
    { kind: 0, x: -2.2, z: 0.4, scale: 1.5, turn: 0.4 }, { kind: 2, x: 1.2, z: -1.4, scale: 2, turn: 2.4 }, { kind: 3, x: 3.9, z: -0.8, scale: 1.3, turn: 1 },
    { kind: 5, x: -3.6, z: -2.4, scale: 1.5, turn: 3 }, { kind: 1, x: 0.4, z: 1.9, scale: 0.7, turn: 5 }, ...ring(26, 7, 42, 0.4, 2.2, grey),
  ]);
  return g;
};
