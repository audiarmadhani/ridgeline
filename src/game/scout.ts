import type { Vector3 } from 'three/webgpu';
import type { Vehicle } from '../drive/vehicle';
import type { createWinch } from '../drive/winch';
import { heightAt, obstacles } from '../world/height';
import { local, world } from '../world/obstacles';

/** Calls out what lies ahead: the name of each obstacle the first time the truck comes near, and when the winch would help. */
export function createScout(say: (text: string, seconds?: number) => void, winch: ReturnType<typeof createWinch>) {
  const told = new Set<number>();
  /** Until when the last word should be left standing, in seconds of play. */
  let clock = 0, quiet = 0, hint = -60, struggle = 0;
  return {
    get speaking() { return clock < quiet; },
    /** Which obstacle the truck is in, if any. */
    inside(p: Vector3) { return obstacles.find((o) => { const { u, v } = local(o, p.x, p.z); return Math.abs(u) < o.a && Math.abs(v) < o.b; }); },
    update(v: Vehicle, trying: boolean, dt: number) {
      clock += dt;
      const p = v.position;
      // wheels turning beside a post without getting anywhere
      struggle = trying && Math.abs(v.forwardSpeed) < 0.5 && !v.winch ? struggle + dt : 0;
      if (struggle > 1.2 && winch.post && clock - hint > 12) { hint = clock; quiet = clock + 4; say('F hooks the winch to the post', 5); return; }
      if (clock < quiet) return;
      for (const o of obstacles) {
        if (!o.name || told.has(o.index) || Math.hypot(o.x - p.x, o.z - p.z) > o.a + 15) continue;
        if (o.kind === 'bridge') { const lip = world(o, o.a + 1, 0); if (Math.abs(heightAt(lip.x, lip.z) - p.y) > 5) continue; } // passing underneath is not crossing it
        told.add(o.index); quiet = clock + 4.5;
        say(o.tip ? `${o.name}. ${o.tip}` : o.name, 5.5);
        return;
      }
    },
  };
}
