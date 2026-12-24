import { Color, Group, InstancedMesh, Matrix4, type Object3D } from 'three/webgpu';
import type { Model } from './index';

/** Preview helper: ?lod=0|1|2 or ?lod=all shows the lods side by side. ?only=n picks one variant, ?tint=hex colours it. */
export function lineup(models: Model[], gap: number, tint: (i: number) => number = () => 0xffffff): Object3D {
  const q = new URLSearchParams(location.search);
  const only = q.get('only'), lod = q.get('lod') ?? '0', forced = q.get('tint');
  console.log(JSON.stringify(models.map((m) => m.lods.map((l) => l.index!.count / 3))));
  const shown = models.map((m, i) => ({ m, i })).filter(({ i }) => only === null || i === Number(only));
  const cells = shown.flatMap(({ m, i }) => (lod === 'all' ? m.lods.map((_, l) => l) : [Math.min(m.lods.length - 1, Number(lod))]).map((l) => ({ m, i, l })));
  const g = new Group();
  cells.forEach(({ m, i, l }, k) => g.add(place(m, l, [{ x: (k - (cells.length - 1) / 2) * gap, z: 0, tint: forced ? parseInt(forced, 16) : tint(i) }])));
  return g;
}

export interface Spot { x: number; z: number; y?: number; turn?: number; scale?: number; tint?: number }

/** Draws the way the game does: InstancedMesh plus setColorAt. */
export function place(m: Model, lod: number, spots: Spot[]) {
  const mesh = new InstancedMesh(m.lods[lod], m.material, spots.length);
  spots.forEach((s, i) => {
    const k = s.scale ?? 1;
    mesh.setMatrixAt(i, new Matrix4().makeRotationY(s.turn ?? 0).scale({ x: k, y: k, z: k } as never).setPosition(s.x, s.y ?? 0, s.z));
    mesh.setColorAt(i, new Color(s.tint ?? 0xffffff));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
