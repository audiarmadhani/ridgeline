import type { Vector3 } from 'three/webgpu';
import type { Vehicle } from '../drive/vehicle';
import type { Settings } from '../game/save';
import { map } from '../maps/current';
import type { Spec } from '../vehicles/types';
import { heightAt, wadeAt } from '../world/height';
import { createMix, type Cue, type Scene } from './mix';

/** Steps of the volume buttons, 0 to 5, as loudness. */
export const loud = (step: number) => (step / 5) ** 1.7 * 1.35;

/** Sound for the page: starts at the first key or click, as browsers require, and rests while the tab is hidden. */
export function createSound(settings: Settings) {
  let ctx: AudioContext | null = null, mix: ReturnType<typeof createMix> | null = null, car = 'wagon', asked = 0;
  const near = new Float32Array(12);
  let shore = 0, over = false;
  function wake() {
    if (over) return;
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) void ctx.resume(); return; }
    if (typeof AudioContext === 'undefined') return;
    ctx = new AudioContext({ latencyHint: 'interactive' }); mix = createMix(ctx, map); mix.become(car); mix.volumes(loud(settings.sound), loud(settings.music));
  }
  for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, wake, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); else void ctx?.resume(); });
  return {
    /** Silence for good. */
    hush() { over = true; void ctx?.close(); ctx = mix = null; },
    get running() { return ctx?.state === 'running'; },
    become(spec: Spec) { car = spec.id; mix?.become(car); },
    volumes(s: Settings) { mix?.volumes(loud(s.sound), loud(s.music)); },
    cue(c: Cue) { if (ctx?.state === 'running') mix?.cue(c); },
    update(v: Vehicle, s: Omit<Scene, 'shore'> & { eye: Vector3 }, dt: number) {
      // a pad cannot unlock sound by itself in every browser, but some let it
      if (!ctx && !s.opening && (navigator as any).userActivation?.hasBeenActive) wake();
      if (!mix || ctx?.state !== 'running') return;
      // look for water around the camera, one direction per frame
      const i = asked++ % 12, a = (i / 6) * Math.PI * 2, r = i < 6 ? 9 : 24, x = s.eye.x + Math.sin(a) * r, z = s.eye.z + Math.cos(a) * r;
      near[i] = wadeAt(x, z) > heightAt(x, z) + 0.05 ? 1 : 0;
      shore += (near.reduce((n, q, k) => n + q * (k < 6 ? 2 : 1), 0) / 18 - shore) * Math.min(1, dt * 0.8);
      mix.update(v, { ...s, shore }, dt);
    },
  };
}
