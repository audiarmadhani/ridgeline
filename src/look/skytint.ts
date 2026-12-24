import { Fn, dot, max, mix, smoothstep } from 'three/tsl';
import { daylight, sunNode } from './lights';
import { palette } from './palette';

type N = any;
/** The sky's gradient and sun glow along a direction, without clouds. */
export const skyTint = Fn(([dir]: [N]) => {
  const y = max(dir.y, 0) as N, s = max(dot(dir, sunNode), 0) as N;
  const c = mix(mix(palette.skyHorizon, palette.skyMid, smoothstep(0.0, 0.20, y)), palette.skyZenith, smoothstep(0.12, 0.62, y)) as N;
  // a broad pale bloom around the sun, as if the air itself were lit
  return c.add(palette.fogSun.mul(s.pow(4).mul(0.12).add(s.pow(24).mul(0.18)).add(s.pow(400).mul(0.3))).mul(daylight));
}) as unknown as (dir: N) => N;
