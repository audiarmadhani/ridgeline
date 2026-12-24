import type { BufferGeometry, Material } from 'three/webgpu';

export interface Model {
  /** [0] near, [1] mid (20 to 70 m), [2] far (past 70 m). Small filler may stop at two. */
  lods: BufferGeometry[];
  /** Shared by all lods. Multiplies in the instance colour. */
  material: Material;
  height: number;
  radius: number;
  trunkRadius?: number;
}

export { createPines, createLarches } from './pine';
export { createBroadleaf } from './broadleaf';
export { createBushes } from './bush';
export { createPlants, PLANT } from './plants';
export { createRocks, type RockModel } from './rock';
export { createBoulders, BOULDER } from './boulder';
export { createPalms } from './palm';
export { createJungle } from './jungle';
export { createGiants } from './giant';
export { createDeadTrees, createStumps } from './deadwood';
export { frosted } from './frost';
