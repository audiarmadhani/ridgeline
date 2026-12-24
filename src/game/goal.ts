import { MathUtils, Vector3, type PerspectiveCamera, type Scene } from 'three/webgpu';
import { createLookout } from '../landmarks/lookout';
import { map, MAP_IDS } from '../maps/current';
import { heightAt } from '../world/height';

const KEY = 'ridgeline.lit';
export const litMaps = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]').filter((id: string) => MAP_IDS.includes(id)); } catch { return []; } };

/** The lookout stands at the end of the map. Reaching it wakes the beacon, and the camera takes a slow turn around the view. */
export function createGoal(scene: Scene, onArrive: (allLit: boolean) => void) {
  const { x, z, turn } = map.lookout, tower = createLookout();
  tower.root.position.set(x, heightAt(x, z), z); tower.root.rotation.y = turn;
  scene.add(tower.root);
  let glow = 0, awake = false, clock = 0, scene_ = -1;
  tower.setBeacon(0);
  const eye = new Vector3(), aim = new Vector3(), mid = new Vector3();
  const legs = tower.legs.map((l) => ({ x: x + l.x * Math.cos(turn) + l.z * Math.sin(turn), z: z - l.x * Math.sin(turn) + l.z * Math.cos(turn), r: l.r }));
  return {
    legs,
    get arrived() { return awake; },
    get playing() { return scene_ >= 0; },
    /** Any key ends the arrival shot early. */
    skip() { if (scene_ > 2.5) scene_ = -1; },
    update(truck: Vector3, dt: number) {
      clock += dt;
      if (!awake && Math.hypot(truck.x - x, truck.z - z) < 18 && Math.abs(truck.y - tower.root.position.y) < 6) {
        awake = true; scene_ = 0;
        const lit = [...new Set([...litMaps(), map.id])];
        try { localStorage.setItem(KEY, JSON.stringify(lit)); } catch { /* private window: the beacon still lights */ }
        onArrive(lit.length === MAP_IDS.length && lit.length > 1);
      }
      if (awake && glow < 1) tower.setBeacon(glow = Math.min(1, glow + dt / 2.2));
      tower.update(clock);
      if (scene_ >= 0 && (scene_ += dt) > 15) scene_ = -1;
    },
    /** Poses the camera for the arrival shot. */
    shoot(camera: PerspectiveCamera, truck: Vector3) {
      const t = scene_ / 15, a = Math.atan2(truck.x - x, truck.z - z) + 0.75 - t * 1.5, r = MathUtils.lerp(23, 36, t);
      mid.set(x, heightAt(x, z), z).lerp(truck, 0.25);
      eye.set(x + Math.sin(a) * r, 0, z + Math.cos(a) * r);
      eye.y = Math.max(heightAt(eye.x, eye.z) + 1.5, mid.y + MathUtils.lerp(2.5, 14, MathUtils.smoothstep(t, 0, 1)));
      camera.position.copy(eye); camera.lookAt(aim.copy(mid).setY(mid.y + 6.5));
    },
  };
}
