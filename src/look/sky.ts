import { Fn, cameraPosition, dot, exp, float, hash, max, mix, normalize, positionWorld, positionWorldDirection, smoothstep, vec2, vec3, texture, fog as fogNode } from 'three/tsl';
import type { Scene } from 'three/webgpu';
import { map } from '../maps/current';
import { palette } from './palette';
import { daylight, stars, sunNode as sunDir } from './lights';
import { skyTint } from './skytint';
import { noiseTex } from '../world/ground';

type N = any;

/** Colour of the sky along a direction. Water reflects this too. */
export const skyColor = Fn(([dir]: [N]) => {
  const c = skyTint(dir), s = max(dot(dir, sunDir), 0) as N;
  // long streaks of cloud, stretched along the horizon
  const uv = dir.xz.div(dir.y.max(0.03).add(0.22));
  const cl = (texture(noiseTex, uv.mul(vec3(0.10, 0.34, 0).xy)) as N).level(0).g.mul(0.65).add((texture(noiseTex, uv.mul(vec3(0.28, 0.9, 0).xy)) as N).level(0).b.mul(0.35));
  const cloud = smoothstep(0.54, 0.78, cl.add((map.clouds - 0.55) * 0.35)).mul(smoothstep(0.03, 0.18, dir.y)).mul(smoothstep(0.95, 0.4, dir.y));
  return mix(c, palette.cloud.mul(float(1.0).add(s.pow(4).mul(0.12))), cloud.mul(Math.min(0.95, map.clouds)));
}) as unknown as (dir: N) => N;

export function addSky(scene: Scene) {
  scene.backgroundNode = Fn(() => {
    const d = normalize(positionWorldDirection) as N;
    const s = max(dot(d, sunDir), 0) as N;
    // a big soft sun, a smaller moon
    const disc = smoothstep(mix(0.9991, 0.99965, stars), mix(0.9993, 0.99972, stars), s) as N;
    const sky = skyColor(d) as N;
    // stars: the brightest specks of a fine noise, thicker along a tilted band
    const st = d.xz.div(d.y.abs().add(0.35)) as N;
    // one candidate star per cell of a grid on the sky, most of them too faint to see
    const cell = st.mul(46).floor() as N, r = hash(cell.x.add(500).mul(911).add(cell.y.add(500))) as N, r2 = hash(cell.y.add(700).mul(577).add(cell.x.add(900))) as N;
    const spot = st.mul(46).fract().sub(vec2(r, r2).mul(0.6).add(0.2)).length() as N;
    const band = smoothstep(0.42, 0.0, d.x.mul(0.62).add(d.z.mul(0.45)).add(d.y.mul(-0.35)).abs()) as N;
    const cloudy = band.mul((texture(noiseTex, st.mul(0.35)) as N).level(0).g) as N;
    const night = vec3(0.9, 0.92, 1).mul(smoothstep(0.11, 0.03, spot).mul(smoothstep(band.mul(-0.22).add(0.86), 1, hash(r.mul(9973).add(r2.mul(7919)))))).add(vec3(0.34, 0.26, 0.62).mul(cloudy.mul(0.45))).mul(stars).mul(smoothstep(0.02, 0.3, d.y)) as N;
    return mix(sky.add(night), vec3(1.0, 0.95, 0.82).mul(mix(1.15, 0.95, stars)), disc.mul(daylight.max(stars)));
  })();

  // Fog does most of the painting: rose in the middle distance, sky-coloured far away, golden toward the sun.
  const toPoint = (positionWorld as N).sub(cameraPosition);
  const dist = toPoint.length();
  const dir = toPoint.div(dist);
  const s = max(dot(dir, sunDir), 0) as N;
  const low = exp((positionWorld as N).y.sub(map.water?.level ?? 0).max(0).div(-map.fog.fade)).mul(0.72).add(0.28);
  const amount = float(1).sub(exp(dist.div(map.fog.distance).pow(1.1).mul(low).negate()));
  const color = mix(mix(palette.fogNear, palette.fogFar, smoothstep(map.fog.near, map.fog.far, dist)), palette.fogSun, s.pow(4).mul(0.6).mul(daylight));
  scene.fogNode = fogNode(color, amount);
}
