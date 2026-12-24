import { MathUtils, Vector3, type PerspectiveCamera } from 'three/webgpu';
import { WATER_LEVEL } from '../world/height';
import type { Solid } from './solid';
import type { Quaternion } from 'three/webgpu';

/** What the camera follows. */
export interface Followed { position: Vector3; rotation: Quaternion; forwardSpeed: number }
const PITCH = 0.25;

/** A slow, long-lens chase camera. Drag to look around; it drifts back behind the truck once you drive on. */
export function createChase(camera: PerspectiveCamera, dom: HTMLElement, solid: Solid) {
  let yaw = 0, pitch = PITCH, distance = 12.5, idle = 10, heading = 0, zoom = 12.5, touched = false;
  const focus = new Vector3(), want = new Vector3(), nose = new Vector3(), aim = new Vector3();
  let started = false, size = 1, aside = 0, panel = 0;
  /** A view being held for the workshop: yaw, pitch, distance. Dragging moves it. */
  let held: [number, number, number] | null = null;
  dom.addEventListener('pointerdown', (e) => dom.setPointerCapture(e.pointerId));
  dom.addEventListener('pointermove', (e) => { if (e.buttons) { touched = true; yaw -= e.movementX * 0.005; pitch = MathUtils.clamp(pitch + e.movementY * 0.004, -0.12, 1.2); idle = 0; if (held) { held[0] = yaw; held[1] = pitch; } } });
  dom.addEventListener('wheel', (e) => { e.preventDefault(); touched = true; if (held) { held[2] = MathUtils.clamp(held[2] * (1 + e.deltaY * 0.0012), 5, 16); return; } zoom = MathUtils.clamp(zoom * (1 + e.deltaY * 0.0012), 5, 60); }, { passive: false });

  return {
    focus,
    /** Stands back and aims higher for a bigger vehicle; 1 is the wagon. */
    fit(scale: number) { size = scale; },
    aim(y: number, p: number, d: number) { yaw = y; pitch = p; zoom = distance = d; idle = 0; started = false; },
    /** Holds a close view beside a panel `width` pixels wide on the right. null goes back to the chase. */
    show(view: [number, number, number] | null, width: number) { held = view && [...view]; panel = width; idle = held ? 0 : 10; if (!held) pitch = PITCH; },
    /** True once the player has dragged or scrolled. */
    get touched() { return touched; },
    update(v: Followed, look: [number, number], dt: number) {
      nose.set(0, 0, -1).applyQuaternion(v.rotation);
      const target = Math.atan2(-nose.x, -nose.z), speed = Math.abs(v.forwardSpeed);
      if (look[0] || look[1]) { yaw -= look[0] * dt * 2.4; pitch = MathUtils.clamp(pitch + look[1] * dt * 1.4, -0.12, 1.2); idle = 0; if (held) { held[0] = yaw; held[1] = pitch; } }
      idle += dt;
      if (!started) { heading = target; focus.copy(v.position); focus.y += 1.35 * size; started = true; }
      const turn = MathUtils.euclideanModulo(target - heading + Math.PI, Math.PI * 2) - Math.PI;
      heading += turn * (1 - Math.exp(-dt * MathUtils.lerp(0.9, 2.4, Math.min(1, speed / 6))));
      if (idle > 2.5 && speed > 1.2) {
        const back = 1 - Math.exp(-dt * 0.9);
        yaw += (MathUtils.euclideanModulo(-yaw + Math.PI, Math.PI * 2) - Math.PI) * back; pitch += (PITCH - pitch) * back;
      }
      if (held) {
        const ease = 1 - Math.exp(-dt * 4);
        yaw += (MathUtils.euclideanModulo(held[0] - yaw + Math.PI, Math.PI * 2) - Math.PI) * ease; pitch += (held[1] - pitch) * ease;
        distance += (held[2] * size - distance) * ease;
      } else distance += (zoom * size * (1 + Math.min(speed, 25) * 0.012) - distance) * (1 - Math.exp(-dt * 3));
      want.copy(v.position); want.y += 1.35 * size;
      // vertical motion is smoothed more, so bumps show in the truck and not in the camera
      const flat = 1 - Math.exp(-dt * 14), vert = 1 - Math.exp(-dt * 5);
      focus.x += (want.x - focus.x) * flat; focus.z += (want.z - focus.z) * flat; focus.y += (want.y - focus.y) * vert;
      const a = heading + yaw, c = Math.cos(pitch) * distance;
      camera.position.set(focus.x + Math.sin(a) * c, focus.y + Math.sin(pitch) * distance, focus.z + Math.cos(a) * c);
      // beside the workshop's panel the vehicle stands in the middle of what is left of the screen
      aside += (panel / Math.max(1, innerWidth) - aside) * (1 - Math.exp(-dt * 4));
      const shift = aside * distance * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      camera.position.x += Math.cos(a) * shift; camera.position.z -= Math.sin(a) * shift;
      // stay out of tree trunks, and above ground, rocks and water
      const p = camera.position;
      for (const t of solid.trunksNear(p.x, p.z)) { if (t.y !== undefined && t.y > p.y + 0.5) continue; const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), r = t.r + 1.1; if (d < r && d > 1e-3) { p.x = t.x + (dx / d) * r; p.z = t.z + (dz / d) * r; } }
      solid.limit(p.y + 0.6); // a bridge overhead stays overhead
      p.y = Math.max(p.y, Math.max(solid.height(p.x, p.z), WATER_LEVEL) + 0.75);
      solid.limit(Infinity);
      // aim a little over the roof, so the ground ahead and the horizon stay in view
      aim.copy(focus).setY(focus.y + (held ? -0.2 : distance * 0.055)); aim.x += Math.cos(a) * shift; aim.z -= Math.sin(a) * shift;
      camera.lookAt(aim);
    },
  };
}
