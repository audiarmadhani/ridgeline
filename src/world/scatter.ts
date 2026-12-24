import { Color, InstancedMesh, Matrix4, Object3D, Quaternion, Sphere, Vector3, type Frustum, type Scene } from 'three/webgpu';
import type { Model, RockModel } from '../flora';
import { map, mapId } from '../maps/current';
import { dress } from './dressing';
import { flatness, HALF, heightAt, insideMap, inObstacle, stakes, trailAt } from './height';
import { seeded } from './noise';

export interface Item { model: number; matrix: Matrix4; color: Color; sphere: Sphere }
export interface Kind { models: Model[]; items: Item[]; near: number; mid: number; reach: number; shadows: boolean; solid: 'trunk' | 'rock' | 'none' }
export interface PutOptions {
  model?: number; turn?: number;
  /** Largest random lean, in radians. */
  tilt?: number;
  /** Share of its scale to bury. */
  sink?: number; stretch?: Vector3;
  /** False for a stone whose height is worked out by the map: it stays exactly there. Others go down until nothing hangs in the air. */
  settle?: boolean;
}

export interface ScatterKit {
  /** Seeded, so a map looks the same every time. */
  rnd(): number;
  /**
   * Registers a family of instanced models. `near`/`mid` are the distances where lods 1 and 2 take over, `reach` where they vanish.
   * `solid` 'trunk' blocks the truck as an upright post and can hold the winch, 'rock' (models with radiusAt) can be driven over.
   */
  kind(models: Model[], opts: { near: number; mid: number; reach: number; shadows?: boolean; solid?: 'trunk' | 'none' }): Kind;
  kind(models: RockModel[], opts: { near: number; mid: number; reach: number; shadows?: boolean; solid: 'rock' }): Kind;
  put(kind: Kind, x: number, z: number, scale: number, color: Color, opts?: PutOptions): void;
  /** Free of the trail, the start and the lookout, for something `r` metres wide. */
  clear(x: number, z: number, r: number): boolean;
  /** Adds a one-off object, standing on the ground. */
  add(object: Object3D, x: number, z: number, turn?: number, sink?: number): Object3D;
  /** Makes an upright post solid. `anchor` lets the winch hold on to it; `foot` is its height when it stands on a bridge. */
  post(x: number, z: number, radius: number, anchor?: boolean, foot?: number): void;
  /** Makes a lying cylinder solid, between two points given as x, height of its axis above ground, z. The truck can climb over it. */
  log(a: [number, number, number], b: [number, number, number], radius: number): void;
  sphere(x: number, y: number, z: number, r: number): Sphere;
}

const files = import.meta.glob<{ scatter(kit: ScatterKit): void }>('../maps/*/scatter.ts');
const { scatter: fill } = await files[`../maps/${mapId}/scatter.ts`]();
const UP = new Vector3(0, 1, 0);
const reserved = [...stakes.map((s) => ({ x: s.x, z: s.z, r: 1.1 })), ...(map.finds ?? []).map((f) => ({ x: f.x, z: f.z, r: 2 }))];
/** Kept free for an obstacle, a winch post or a crate. */
const taken = (x: number, z: number, r: number) => inObstacle(x, z, r) || reserved.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2);
/** Metres of view that shadows cover. */
export const SHADOWS = 340;

/** Everything standing on the land. The map decides what goes where; this keeps it cheap to draw. */
export function createScatter(scene: Scene) {
  const rnd = seeded(20), all: Kind[] = [];
  const trunks: { x: number; z: number; r: number; y?: number }[] = [], anchors: Vector3[] = [];
  const logs: { ax: number; ay: number; az: number; bx: number; by: number; bz: number; r: number }[] = [];

  // Nothing may grow into the line from the opening camera to the lookout: seeing the goal is the point of that shot.
  const [ex, eh, ez] = map.opening.from, L = map.lookout, eye = new Vector3(ex, heightAt(ex, ez) + eh, ez), goal = new Vector3(L.x, heightAt(L.x, L.z) + 9, L.z), sight = goal.clone().sub(eye);
  const blocks = (x: number, z: number, y: number, height: number, radius: number) => {
    const t = ((x - eye.x) * sight.x + (z - eye.z) * sight.z) / (sight.x * sight.x + sight.z * sight.z);
    return t > 0 && t < 1 && Math.hypot(eye.x + sight.x * t - x, eye.z + sight.z * t - z) < radius + 1 + 6 * t && y + height > eye.y + sight.y * t - 7 * t;
  };

  const kit: ScatterKit = {
    rnd,
    kind(models: Model[], opts: { near: number; mid: number; reach: number; shadows?: boolean; solid?: Kind['solid'] }) {
      const k: Kind = { models, items: [], near: opts.near, mid: opts.mid, reach: opts.reach, shadows: opts.shadows ?? true, solid: opts.solid ?? 'none' };
      all.push(k);
      return k;
    },
    put(kind, x, z, scale, color, opts = {}) {
      const model = opts.model ?? Math.floor(rnd() * kind.models.length), m = kind.models[model];
      const q = new Quaternion().setFromAxisAngle(UP, opts.turn ?? rnd() * Math.PI * 2);
      if (opts.tilt) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(rnd() - 0.5, 0, rnd() - 0.5).normalize(), rnd() * opts.tilt));
      const s = new Vector3(scale, scale, scale); if (opts.stretch) s.multiply(opts.stretch);
      // on a slope the foot goes down to the lowest ground under it, so nothing hangs in the air on the downhill side
      const wide = opts.settle === false ? 0 : (kind.solid === 'trunk' ? (m.trunkRadius ?? 0.18) * 1.4 : kind.solid === 'rock' ? m.radius * 0.6 : 0) * scale, y = heightAt(x, z);
      const fall = wide && y - Math.min(heightAt(x + wide, z), heightAt(x - wide, z), heightAt(x, z + wide), heightAt(x, z - wide)), drop = Math.min(wide * 1.2, m.height * s.y * 0.45, fall);
      if (kind.solid === 'rock' && opts.settle !== false && m.radius * scale < 1.3 && (fall > wide * 1.2 || flatness(x, z, 1) < 0.64)) return; // a loose stone would not stay on a wall
      const p = new Vector3(x, y - Math.max(0, drop) - (opts.sink ?? 0) * scale, z);
      if (taken(x, z, kind.solid === 'trunk' ? (m.trunkRadius ?? 0.18) * scale + 0.4 : kind.solid === 'rock' ? m.radius * scale * 0.75 : 0)) return;
      if (blocks(x, z, p.y, m.height * scale, m.radius * scale)) return;
      kind.items.push({ model, color, matrix: new Matrix4().compose(p, q, s), sphere: new Sphere(new Vector3(x, p.y + m.height * scale * 0.5, z), Math.max(m.height, m.radius * 2) * scale * 0.6) });
      if (kind.solid === 'trunk' && insideMap(x, z)) {
        const r = (m.trunkRadius ?? 0.18) * scale;
        trunks.push({ x, z, r }); if (r > 0.09) anchors.push(new Vector3(x, p.y + 0.9, z));
      }
    },
    clear: (x, z, r) => trailAt(x, z) > r && !taken(x, z, r) && Math.hypot(x - map.start.x, z - map.start.z) > 11 + r && Math.hypot(x - map.lookout.x, z - map.lookout.z) > 13 + r,
    add(object, x, z, turn = 0, sink = 0) {
      object.position.set(x, heightAt(x, z) - sink, z); object.rotation.y = turn;
      scene.add(object);
      return object;
    },
    post(x, z, r, anchor = false, y) { trunks.push({ x, z, r, y }); if (anchor) anchors.push(new Vector3(x, heightAt(x, z) + 0.9, z)); },
    log(a, b, r) { logs.push({ ax: a[0], ay: heightAt(a[0], a[2]) + a[1], az: a[2], bx: b[0], by: heightAt(b[0], b[2]) + b[1], bz: b[2], r }); },
    sphere: (x, y, z, r) => new Sphere(new Vector3(x, y, z), r),
  } as ScatterKit;
  fill(kit);
  dress(scene, kit, all);

  const kinds = all.filter((k) => k.items.length).map((kind) => ({
    ...kind,
    // one mesh per detail level, and a last one for things beyond the reach of shadows, which need no shadow pass
    meshes: kind.models.map((m, mi) => [...m.lods, m.lods[m.lods.length - 1]].map((g, li, list) => {
      const n = Math.max(1, kind.items.filter((i) => i.model === mi).length);
      const mesh = new InstancedMesh(g, m.material, n);
      mesh.setColorAt(0, new Color(1, 1, 1));
      mesh.frustumCulled = false; mesh.castShadow = kind.shadows && li < list.length - 1; mesh.receiveShadow = true; mesh.count = 0;
      scene.add(mesh);
      return mesh;
    })),
  }));

  const last = new Vector3(1e9, 0, 0), lastDir = new Vector3(), dir = new Vector3(), probe = new Sphere();
  return {
    counts: () => kinds.map((k) => k.items.length),
    rocks: all.filter((k) => k.solid === 'rock').map((k) => ({ models: k.models as RockModel[], items: k.items.filter((i) => Math.abs(i.sphere.center.x) < HALF + 9 && Math.abs(i.sphere.center.z) < HALF + 9) })),
    trunks, logs, anchors, stakes: stakes.map((s) => new Vector3(s.x, heightAt(s.x, s.z) + 0.9, s.z)),
    /** Re-sorts everything into detail levels. Skipped until the camera has moved or turned enough to matter. */
    update(eye: Vector3, forward: Vector3, frustum: Frustum) {
      if (last.distanceTo(eye) < 2 && lastDir.dot(forward) > 0.9995) return;
      last.copy(eye); lastDir.copy(forward);
      for (const k of kinds) {
        for (const lods of k.meshes) for (const m of lods) m.count = 0;
        for (const it of k.items) {
          const d = dir.subVectors(it.sphere.center, eye).length();
          if (d > k.reach) continue;
          // keep a margin so shadows and reflections of things just out of view survive
          probe.center.copy(it.sphere.center); probe.radius = it.sphere.radius + (d < 160 ? 30 : 12);
          if (!frustum.intersectsSphere(probe)) continue;
          const lods = k.meshes[it.model], last = lods.length - 1, mesh = lods[d > SHADOWS ? last : Math.min(last - 1, d < k.near ? 0 : d < k.mid ? 1 : 2)];
          mesh.setMatrixAt(mesh.count, it.matrix); mesh.setColorAt(mesh.count++, it.color);
        }
        for (const lods of k.meshes) for (const m of lods) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
      }
    },
  };
}
