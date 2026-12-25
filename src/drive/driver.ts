import { Quaternion, Vector3, type Scene } from 'three/webgpu';
import type { Truck } from '../vehicles/rig';
import type { Setup } from '../vehicles/types';
import { wadeAt } from '../world/height';
import type { Solid } from './solid';
import { STEP, Vehicle, type Input } from './vehicle';
import { createDust } from './dust';

/** Runs the vehicle at its fixed step and poses the truck model from it, blending between steps. */
export function createDriver(scene: Scene, first: Truck, solid: Solid, grassAt: { value: { set(x: number, y: number, z: number, w: number): unknown } }) {
  let truck = first;
  const vehicle = new Vehicle(solid, truck.spec), dust = createDust(scene), nose = new Vector3();
  const dry = { x: 0, z: 0, heading: 0 }, keepDry = () => { nose.set(0, 0, -1).applyQuaternion(vehicle.rotation); dry.x = vehicle.position.x; dry.z = vehicle.position.z; dry.heading = Math.atan2(-nose.x, -nose.z); };
  // what is drawn: a blend of the last two physics steps, so motion is smooth at any refresh rate
  const view = { position: new Vector3(), rotation: new Quaternion(), forwardSpeed: 0 }, from = { position: new Vector3(), rotation: new Quaternion() };
  let owed = 0, mud = 0, sunk = 0, fished = 0;
  scene.add(truck.root);

  function pose() {
    const blend = owed / STEP;
    view.position.lerpVectors(from.position, vehicle.position, blend); view.rotation.slerpQuaternions(from.rotation, vehicle.rotation, blend); view.forwardSpeed = vehicle.forwardSpeed;
    truck.root.position.copy(view.position); truck.root.quaternion.copy(view.rotation);
    vehicle.wheels.forEach((w, i) => {
      truck.wheels[i].position.set(w.rest.x, w.rest.y + w.travel, w.rest.z);
      truck.wheels[i].rotation.y = i < 2 ? -vehicle.steer : 0;
      truck.wheels[i].rotation.x = w.angle;
    });
    truck.update();
    nose.set(0, 0, -1).applyQuaternion(view.rotation).setY(0).normalize();
    grassAt.value.set(view.position.x, view.position.z, nose.x, nose.z);
  }

  return {
    vehicle, view, pose,
    /** How often it had to be fished out of deep water. */
    get fished() { return fished; },
    get truck() { return truck; },
    /** Trades the truck for another one, on the nearest spot where it fits. */
    swap(next: Truck) {
      scene.remove(truck.root);
      truck.root.traverse((o: any) => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); }); // or it stays in graphics memory
      truck = next; scene.add(truck.root);
      const { rotation } = vehicle, low = vehicle.lowRange, locked = vehicle.locked;
      vehicle.become(truck.spec); vehicle.rotation.copy(rotation); vehicle.recover(); vehicle.lowRange = low; vehicle.locked = locked;
      truck.setMud(mud); this.snap();
    },
    /** Fits other workshop parts without moving it. */
    refit(setup: Setup) { truck.refit(setup); vehicle.retune(truck.spec); pose(); },
    /** Fresh out of the wash. */
    clean() { mud = 0; truck.setMud(0); },
    /** Call after the vehicle was moved by hand, so it does not smear across the jump. */
    snap() { if (wadeAt(vehicle.position.x, vehicle.position.z) - vehicle.position.y < 1) keepDry(); from.position.copy(vehicle.position); from.rotation.copy(vehicle.rotation); pose(); },
    update(input: Input, dt: number) {
      owed = Math.min(owed + dt, 0.1);
      while (owed >= STEP) { from.position.copy(vehicle.position); from.rotation.copy(vehicle.rotation); vehicle.step(input); owed -= STEP; }
      // too deep to drive: after a moment, back to the last dry spot
      const depth = wadeAt(vehicle.position.x, vehicle.position.z) - vehicle.position.y;
      sunk = depth > 1.25 + (vehicle.spec.wade ?? 0) ? sunk + dt : 0;
      if (depth < 0.1 && vehicle.wheels.every((w) => w.grounded)) keepDry();
      if (sunk > 1.6) { vehicle.place(dry.x, dry.z, dry.heading); from.position.copy(vehicle.position); from.rotation.copy(vehicle.rotation); sunk = 0; fished++; }

      const dirty = vehicle.wheels.reduce((n, w) => n + (!w.grounded ? 0 : w.surface.cover === 'mud' ? 5 : w.surface.cover === 'dirt' ? 1 : 0), 0) / 4;
      const washing = vehicle.wheels.some((w) => w.surface.cover === 'water') ? 0.12 : 0;
      const before = mud;
      mud = Math.min(0.9, Math.max(0, mud + (dirty * Math.min(7, Math.abs(vehicle.forwardSpeed)) * 0.0022 - washing) * dt));
      if (Math.abs(mud - before) > 1e-5) truck.setMud(mud);
      truck.setBrake((vehicle.gear > 0 ? input.brake : input.throttle) > 0.05 || input.handbrake);
      // the map ends gently: past the last 30 m a growing headwind turns the truck back
      for (const k of ['x', 'z'] as const) { const over = Math.abs(vehicle.position[k]) - 478; if (over > 0) vehicle.velocity[k] -= Math.sign(vehicle.position[k]) * Math.min(over * 1.1, 22) * dt; }
      dust.update(vehicle, dt);
      pose();
    },
  };
}
