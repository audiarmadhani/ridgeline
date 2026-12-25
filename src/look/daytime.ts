import { Color, Vector3 } from 'three/webgpu';
import { map } from '../maps/current';
import type { PaletteKey, TimeOfDay } from '../maps/types';
import { daylight, stars, sunDirection, type addLights } from './lights';
import { palette } from './palette';

export type TimeName = 'day' | 'dusk' | 'night';
const LIGHTING: PaletteKey[] = ['sun', 'ambientSky', 'ambientGround', 'skyZenith', 'skyMid', 'skyHorizon', 'cloud', 'fogNear', 'fogFar', 'fogSun'];
const [sx, , sz] = map.sun;

/** Every map has a day of its own; dusk and night start from these and a map may override any part. */
const DEFAULTS: Record<'dusk' | 'night', TimeOfDay> = {
  dusk: {
    sun: [sx, 0.13 * Math.hypot(sx, sz), sz], sunIntensity: 3.3, ambientIntensity: 1.9,
    palette: { sun: 0xffa07a, ambientSky: 0xa07ad0, ambientGround: 0x8a4a78, skyZenith: 0x9a6fc0, skyMid: 0xf07a9c, skyHorizon: 0xffb48a, cloud: 0xff9a8a, fogNear: 0xd8708f, fogFar: 0xf58a94, fogSun: 0xffb070 },
  },
  night: {
    sun: [-sx * 0.8, 0.62, -sz - 0.35], sunIntensity: 1.3, ambientIntensity: 1.5,
    palette: { sun: 0x6f8cff, ambientSky: 0x3a4fd6, ambientGround: 0x3b3786, skyZenith: 0x141a42, skyMid: 0x2c2c68, skyHorizon: 0x5a4a8c, cloud: 0x3c3a78, fogNear: 0x2a2f66, fogFar: 0x453f82, fogSun: 0x6a6ab8 },
  },
};

export function createDaytime(lights: ReturnType<typeof addLights>) {
  const day: TimeOfDay = { sun: map.sun, sunIntensity: map.sunIntensity, ambientIntensity: map.ambientIntensity, palette: map.palette };
  const pick = (name: TimeName) => {
    if (name === 'day') return day;
    const base = DEFAULTS[name], own = map.times?.[name];
    return { ...base, ...own, palette: { ...base.palette, ...own?.palette } };
  };
  const state = (name: TimeName) => {
    const t = pick(name);
    return {
      colors: Object.fromEntries(LIGHTING.map((k) => [k, new Color(t.palette[k] ?? map.palette[k])])) as Record<PaletteKey, Color>,
      sun: new Vector3(...t.sun).normalize(), numbers: [t.sunIntensity, t.ambientIntensity, name === 'night' ? 0.2 : name === 'dusk' ? 0.8 : 1, name === 'night' ? 1 : name === 'dusk' ? 0.12 : 0],
    };
  };
  const states = { day: state('day'), dusk: state('dusk'), night: state('night') };
  let now: TimeName = 'day', from = states.day, blend = 1;
  const numbers = [...states.day.numbers];
  const apply = () => {
    const to = states[now], k = blend * blend * (3 - 2 * blend);
    for (const c of LIGHTING) palette[c].value.lerpColors(from.colors[c], to.colors[c], k);
    // the sun and the moon swap below the horizon, not by racing across the sky
    const swap = from.sun.dot(to.sun) < 0.5;
    if (swap) sunDirection.copy(k < 0.5 ? from.sun : to.sun); else sunDirection.lerpVectors(from.sun, to.sun, k).normalize();
    to.numbers.forEach((n, i) => { numbers[i] = from.numbers[i] + (n - from.numbers[i]) * k; });
    lights.sun.intensity = swap ? (k < 0.5 ? from.numbers[0] * (1 - k * 2) : to.numbers[0] * (k * 2 - 1)) : numbers[0];
    lights.ambient.intensity = numbers[1]; daylight.value = numbers[2]; stars.value = numbers[3];
    lights.sun.position.copy(sunDirection).multiplyScalar(200);
  };
  return {
    get now() { return now; },
    set(name: TimeName, instant = false) {
      from = { colors: Object.fromEntries(LIGHTING.map((c) => [c, palette[c].value.clone()])) as Record<PaletteKey, Color>, sun: sunDirection.clone(), numbers: [...numbers] };
      now = name; blend = instant ? 1 : 0; apply();
    },
    next(): TimeName { const n = now === 'day' ? 'dusk' : now === 'dusk' ? 'night' : 'day'; this.set(n); return n; },
    /** True while the light is changing. */
    update(dt: number) { if (blend >= 1) return false; blend = Math.min(1, blend + dt / 4); apply(); return true; },
  };
}
