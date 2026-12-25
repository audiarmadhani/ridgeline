import { BufferAttribute, BufferGeometry, InstancedMesh, Matrix4, MeshLambertNodeMaterial, Sphere, Vector3, type Frustum, type Scene } from 'three/webgpu';
import { Fn, float, max, positionLocal, positionWorld, transformNormalToView, vec3, attribute } from 'three/tsl';
import { groundColor, groundHeight, groundNormal, leanToSun } from './ground';
import { PATCH, patchCentre } from './patch';
import { HALF, heightGrid, GRID, SIZE } from './height';

const CHUNK = 64, SIDE = SIZE / CHUNK;
const LODS = [{ segs: 64, to: 90 }, { segs: 32, to: 190 }, { segs: 16, to: 380 }, { segs: 8, to: Infinity }];

/** Flat grid from 0..CHUNK with a skirt; the vertex shader lifts it onto the height map. */
function gridGeometry(segs: number) {
  const pos: number[] = [], skirt: number[] = [], idx: number[] = [], n = segs + 3;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
    const c = (v: number) => (Math.min(segs, Math.max(0, v - 1)) / segs) * CHUNK;
    pos.push(c(i), 0, c(j)); skirt.push(edge ? 1 : 0);
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    (i + j) % 2 ? idx.push(a, c, b, b, c, d) : idx.push(a, c, d, a, d, b);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('skirt', new BufferAttribute(new Float32Array(skirt), 1));
  g.setIndex(idx);
  return g;
}

export function createTerrain(scene: Scene) {
  const material = new MeshLambertNodeMaterial();
  // Instances are pure translations, so positionLocal is already in map space after instancing.
  material.positionNode = Fn(() => {
    const p = positionLocal;
    const drop = (attribute('skirt', 'float') as any).mul(3);
    return vec3(p.x, groundHeight(p.xz).sub(drop), p.z);
  })();
  const n = groundNormal(positionWorld.xz);
  material.colorNode = groundColor(positionWorld.xz, positionWorld.y, n, float(0));
  // the detailed patch under the truck takes over inside its square
  const from = (positionWorld as any).xz.sub(patchCentre).abs();
  material.maskNode = max(from.x, from.y).greaterThan(PATCH / 2 - 0.4);
  material.normalNode = transformNormalToView(leanToSun(n));

  const meshes = LODS.map(({ segs }) => {
    const m = new InstancedMesh(gridGeometry(segs), material, SIDE * SIDE);
    m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.count = 0; m.renderOrder = 0.5; // its shader is the dearest: whatever stands on it goes first and hides most of it
    scene.add(m);
    return m;
  });

  const chunks = Array.from({ length: SIDE * SIDE }, (_, k) => {
    const x = (k % SIDE) * CHUNK - HALF, z = Math.floor(k / SIDE) * CHUNK - HALF;
    let lo = Infinity, hi = -Infinity;
    for (let j = 0; j <= CHUNK; j += 4) for (let i = 0; i <= CHUNK; i += 4) {
      const h = heightGrid[(z + HALF + j) * GRID + (x + HALF + i)]; lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    const c = new Vector3(x + CHUNK / 2, (lo + hi) / 2, z + CHUNK / 2);
    return { matrix: new Matrix4().makeTranslation(x, 0, z), sphere: new Sphere(c, Math.hypot(CHUNK / 2, CHUNK / 2, (hi - lo) / 2 + 3)) };
  });

  return {
    update(camera: Vector3, frustum: Frustum) {
      const counts = LODS.map(() => 0);
      for (const c of chunks) {
        if (!frustum.intersectsSphere(c.sphere)) continue;
        const d = Math.max(0, camera.distanceTo(c.sphere.center) - CHUNK * 0.7);
        const l = LODS.findIndex((o) => d < o.to);
        meshes[l].setMatrixAt(counts[l]++, c.matrix);
      }
      meshes.forEach((m, i) => { m.count = counts[i]; m.visible = counts[i] > 0; m.instanceMatrix.needsUpdate = true; });
    },
  };
}
