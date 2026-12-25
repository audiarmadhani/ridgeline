import { CylinderGeometry, Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, TorusGeometry, Vector3, type Scene } from 'three/webgpu';
import type { Solid } from './solid';
import type { Vehicle } from './vehicle';

const REACH = 34, UP = new Vector3(0, 1, 0);

/** Hooks the bumper winch to the best post or tree ahead and reels the truck toward it. */
export function createWinch(scene: Scene, vehicle: Vehicle, solid: Solid) {
  const cable = new Mesh(new CylinderGeometry(0.014, 0.014, 1, 5), new MeshLambertNodeMaterial({ color: 0xe8dcc8 }));
  cable.visible = false; cable.frustumCulled = false; cable.castShadow = true;
  // a ring turning over the post that F would take
  const marker = new Mesh(new TorusGeometry(0.34, 0.075, 10, 28), new MeshBasicNodeMaterial({ color: 0xffb52e }));
  marker.visible = false; marker.frustumCulled = false;
  scene.add(cable, marker);
  const hook = new Vector3(), nose = new Vector3(), to = new Vector3(), stakes = new Set(solid.stakes.map((s) => `${s.x},${s.z}`));
  const planted = (a: Vector3) => stakes.has(`${a.x},${a.z}`);
  let clock = 0, offered: Vector3 | null = null, mired = false;
  const bogged = () => vehicle.wheels.some((w) => w.grounded && (w.surface.soft > 0.17 || w.surface.cover === 'mud' || w.surface.cover === 'water'));

  /** Best anchor in front of the bumper. A winch post beats any tree, then straight ahead beats close by. */
  function find() {
    vehicle.hook(hook); nose.set(0, 0, -1).applyQuaternion(vehicle.rotation).setY(0).normalize();
    let best: Vector3 | null = null, score = Infinity;
    for (const a of solid.anchors) {
      const far = to.subVectors(a, hook).lengthSq(); if (far > REACH * REACH) continue; // most of thousands
      const d = Math.sqrt(far), post = planted(a);
      if (d < (post ? 3.8 : 5)) continue;
      const ahead = to.setY(0).normalize().dot(nose);
      if (ahead < (post ? 0.5 : 0.72)) continue;
      const s = d * 0.35 + (1 - ahead) * (post ? 30 : 60) - (a.y - hook.y) * 0.5 - (post ? 40 : 0);
      if (s < score) { score = s; best = a; }
    }
    return best;
  }
  return {
    find,
    /** The winch post within reach right now, if there is one. */
    get post() { return offered; },
    toggle() {
      if (vehicle.winch) { vehicle.winch = null; return true; }
      const anchor = find();
      if (!anchor) return false;
      vehicle.winch = { anchor: anchor.clone(), length: vehicle.hook(hook).distanceTo(anchor), tension: 0 }; mired = bogged();
      return true;
    },
    update(dt = 1 / 60) {
      const w = vehicle.winch;
      clock += dt;
      const best = w ? null : find(); offered = best && planted(best) ? best : null;
      const over = w && planted(w.anchor) ? w.anchor : offered;
      marker.visible = !!over;
      if (over) { marker.position.copy(over).setY(over.y + 1.75 + Math.sin(clock * 2.4) * 0.08); marker.rotation.y = clock * 1.6; }
      cable.visible = !!w;
      if (!w) return;
      vehicle.hook(hook); to.subVectors(w.anchor, hook);
      const d = to.length();
      nose.set(0, 0, -1).applyQuaternion(vehicle.rotation);
      const stuck = bogged(); mired ||= stuck;
      // reached, already driving past it, or out of the mud and close: any further would only turn it off the way
      if (d < 3.4 || (d < 8 && mired && !stuck && planted(w.anchor)) || (d < 12 && to.dot(nose) < d * 0.12)) { vehicle.winch = null; cable.visible = false; return; }
      cable.position.copy(hook).addScaledVector(to, 0.5); cable.scale.y = d; cable.quaternion.setFromUnitVectors(UP, to.divideScalar(d));
    },
  };
}
