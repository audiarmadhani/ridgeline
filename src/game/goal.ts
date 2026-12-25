import { MathUtils, Vector3, type PerspectiveCamera, type Scene } from 'three/webgpu';
import { createLookout } from '../landmarks/lookout';
import { map, MAP_IDS } from '../maps/current';
import { heightAt } from '../world/height';

const KEY = 'ridgeline.lit';
export const litMaps = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]').filter((id: string) => MAP_IDS.includes(id)); } catch { return []; } };

/** The lookout stands at the end of the map. Reaching it wakes the beacon, and the camera takes a slow turn around the view. */
export function createGoal(scene: Scene, trunks: { x: number; z: number }[], onArrive: (allLit: boolean) => void) {
  const { x, z, turn } = map.lookout, tower = createLookout();
  tower.root.position.set(x, heightAt(x, z), z); tower.root.rotation.y = turn;
  scene.add(tower.root);
  let glow = 0, awake = false, clock = 0, scene_ = -1, calm = false;
  tower.setBeacon(0);
  const eye = new Vector3(), aim = new Vector3(), mid = new Vector3();
  /** The arrival shot turns from the first angle to the second, seen from the tower and counted from the truck. */
  const TURNS = [[0.95, -0.15], [-0.95, 0.15], [0.7, -0.4], [-0.7, 0.4], [1.15, 0.2], [-1.15, -0.2]] as const;
  let turning: readonly [number, number] = TURNS[0];
  const pose = (truck: Vector3, t: number, [from, to]: readonly [number, number], far = 1) => {
    const a = Math.atan2(truck.x - x, truck.z - z) + MathUtils.lerp(from, to, t), r = MathUtils.lerp(32, 42, t) * far;
    mid.set(x, heightAt(x, z), z).lerp(truck, 0.45);
    eye.set(x + Math.sin(a) * r, 0, z + Math.cos(a) * r);
    eye.y = Math.max(heightAt(eye.x, eye.z) + 1.5, mid.y + MathUtils.lerp(4, 12, MathUtils.smoothstep(t, 0, 1)));
  };
  /** How often the truck is behind a tree or a rise during a turn. */
  const covered = (truck: Vector3, turn: readonly [number, number]) => {
    let n = 0;
    const near = trunks.filter((p) => Math.hypot(p.x - x, p.z - z) < 60 && Math.hypot(p.x - x, p.z - z) > 7);
    for (let t = 0; t <= 1; t += 0.1) {
      pose(truck, t, turn);
      const dx = eye.x - truck.x, dz = eye.z - truck.z, l = Math.hypot(dx, dz);
      if (near.some((p) => { const s = ((p.x - truck.x) * dx + (p.z - truck.z) * dz) / (l * l); return s > 0.06 && s < 1.03 && Math.abs((p.x - truck.x) * dz - (p.z - truck.z) * dx) / l < 1.2 + 1.6 * (1 - s); })) n++;
      for (let s = 0.15; s < 0.95; s += 0.1) if (heightAt(truck.x + dx * s, truck.z + dz * s) > MathUtils.lerp(truck.y + 1, eye.y, s)) { n++; break; }
    }
    return n;
  };
  const legs = tower.legs.map((l) => ({ x: x + l.x * Math.cos(turn) + l.z * Math.sin(turn), z: z - l.x * Math.sin(turn) + l.z * Math.cos(turn), r: l.r }));
  return {
    legs,
    get arrived() { return awake; },
    get playing() { return scene_ >= 0; },
    /** Any key ends the arrival shot early. */
    skip(now = false) { if (now || scene_ > 2.5) scene_ = -1; },
    /** Pedals and steering end it too, but only once they were let go: most people arrive with a foot down. */
    drive(busy: boolean) { if (scene_ < 0) return; if (!busy) calm = true; else if (calm) this.skip(); },
    /** Puts the beacon out again, for another drive up. */
    rearm() { awake = false; glow = 0; scene_ = -1; tower.setBeacon(0); document.body.classList.remove('arrived'); },
    update(truck: Vector3, dt: number) {
      clock += dt;
      if (!awake && Math.hypot(truck.x - x, truck.z - z) < 18 && Math.abs(truck.y - tower.root.position.y) < 6) {
        awake = true; scene_ = 0; calm = false;
        const cost = TURNS.map((t) => covered(truck, t)); turning = TURNS[cost.indexOf(Math.min(...cost))];
        const lit = [...new Set([...litMaps(), map.id])];
        try { localStorage.setItem(KEY, JSON.stringify(lit)); } catch { /* private window: the beacon still lights */ }
        onArrive(lit.length === MAP_IDS.length && lit.length > 1);
      }
      if (awake && glow < 1) tower.setBeacon(glow = Math.min(1, glow + dt / 2.2));
      tower.update(clock);
      if (scene_ >= 0 && (scene_ += dt) > 15) scene_ = -1;
      document.body.classList.toggle('shot', scene_ >= 0);
    },
    /** Poses the camera for the arrival shot. */
    shoot(camera: PerspectiveCamera, truck: Vector3) {
      pose(truck, scene_ / 15, turning, MathUtils.clamp(1.5 / camera.aspect, 1, 1.8)); // further back on a tall screen
      camera.position.copy(eye); camera.lookAt(aim.copy(mid).setY(mid.y + 4.5));
    },
  };
}
