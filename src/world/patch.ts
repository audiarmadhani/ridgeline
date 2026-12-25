import { BufferAttribute, BufferGeometry, Mesh, MeshLambertNodeMaterial, Vector2, type Scene } from 'three/webgpu';
import { Fn, attribute, positionWorld, transformNormalToView, uniform, varying, vec3 } from 'three/tsl';
import { groundColor, groundHeight, leanToSun, pressedNormal } from './ground';
import { moveSoftWindow, pressedNode } from './soft';

type N = any;
/** Side of the square of fine ground that follows the truck, where tyre tracks have real depth. */
export const PATCH = 40;
const SEGS = 250, STEP = PATCH / SEGS;
export const patchCentre = uniform(new Vector2(1e6, 1e6));

export function createPatch(scene: Scene) {
  const n = SEGS + 1, pos = new Float32Array(n * n * 3), idx = new Uint32Array(SEGS * SEGS * 6);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { pos[k++] = i * STEP - PATCH / 2; pos[k++] = 0; pos[k++] = j * STEP - PATCH / 2; }
  for (let j = 0, k = 0; j < SEGS; j++) for (let i = 0; i < SEGS; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.set((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], k); k += 6;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(new BufferAttribute(idx, 1));

  const m = new MeshLambertNodeMaterial(), depth = varying(0 as any, 'pressed') as N;
  m.positionNode = Fn(() => {
    const xz = (attribute('position', 'vec3') as N).xz.add(patchCentre) as N, d = pressedNode(xz).toVar() as N;
    depth.assign(d);
    return vec3(xz.x, groundHeight(xz).sub(d), xz.y);
  })();
  const p = positionWorld as N, normal = pressedNormal(p.xz);
  m.colorNode = groundColor(p.xz, p.y, normal, depth);
  m.normalNode = transformNormalToView(leanToSun(normal));
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 0.4; // after what stands on it, like the terrain
  scene.add(mesh);
  return {
    mesh,
    update(x: number, z: number) {
      // whole steps keep the grid from swimming over the ground
      patchCentre.value.set(Math.round(x / STEP / 4) * STEP * 4, Math.round(z / STEP / 4) * STEP * 4);
      moveSoftWindow(x, z);
    },
  };
}
