import { Group } from 'three/webgpu';
import { BOULDER, createBoulders, createPines, createPlants, PLANT } from './index';
import { place } from './lineup';
import { Rng } from './rng';

/** Boulders at the size and depth the game uses: a cliff, a field of overlapping stones, and domes to drive on. */
export const preview = () => {
  const g = new Group(), b = createBoulders(), rng = new Rng(5), lod = Number(new URLSearchParams(location.search).get('lod') ?? 0);
  const { dome, whaleback, round, egg, slab, cliff } = BOULDER;
  const put = (k: number, x: number, z: number, scale: number, turn: number, sink = 0.2) => g.add(place(b[k], lod, [{ x, z, y: -sink * scale, scale, turn }]));
  for (let i = 0; i < 8; i++) put(cliff, -13 + i * 3.6, -13 - Math.sin(i * 1.7) * 1.2, rng.range(3.6, 5.2), rng.range(-0.25, 0.25) + (i % 2 ? Math.PI : 0), 0.15);
  put(egg, -15, -6, 4, 1.2); put(round, 14, -7, 4.6, 2.2); put(slab, 7.5, -9, 3.6, 0.5);
  put(dome, -9, 1, 5, 0.6); put(whaleback, 1, -3, 4.2, 2.6); put(dome, 5, 6, 3.8, 2.4); put(round, -3, 4, 1.6, 1); put(egg, -1.4, 5.4, 1.1, 3); put(slab, -14, 8, 2.6, 2); put(round, 10, 1.5, 1.8, 4); put(round, 12.2, 2.8, 1.1, 2);
  const tuft = createPlants();
  g.add(place(tuft[PLANT.tuft], 0, Array.from({ length: 1400 }, () => ({ x: rng.range(-24, 24), z: rng.range(-14, 20), turn: rng.next() * 6, scale: rng.range(0.7, 1.2), tint: 0xe0a040 }))));
  g.add(place(tuft[PLANT.stalks], 0, Array.from({ length: 60 }, () => ({ x: rng.range(-18, 18), z: rng.range(-8, 14), turn: rng.next() * 6, scale: rng.range(0.9, 1.5) }))));
  g.add(place(tuft[PLANT.lupin], 0, Array.from({ length: 26 }, () => ({ x: rng.range(4, 14), z: rng.range(8, 14), turn: rng.next() * 6, scale: rng.range(0.9, 1.4) }))));
  createPines().slice(0, 3).forEach((m, i) => g.add(place(m, 0, [{ x: -20 - i * 4, z: -10 + i * 3 }, { x: 21 + i * 3, z: -9 + i * 5, turn: 2 }])));
  return g;
};
