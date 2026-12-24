import { DirectionalLight, HemisphereLight, Vector3, type Scene } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { map } from '../maps/current';
import { palette } from './palette';

/** Direction from the ground toward the sun, or the moon at night. Changes with the time of day. */
export const sunDirection = new Vector3(...map.sun).normalize();
/** The same vector for shaders. */
export const sunNode = uniform(sunDirection);
/** 1 by day, lower at night, for things that are not lit by the lights: water, spray, rain. */
export const daylight = uniform(1);
/** 0 by day, 1 at night. */
export const stars = uniform(0);

export function addLights(scene: Scene) {
  const sun = new DirectionalLight(0xffffff, map.sunIntensity);
  sun.color = palette.sun.value; // shared, so the light follows the palette
  scene.add(sun, sun.target);
  // The hemisphere light is what colours the shadows.
  const ambient = new HemisphereLight(0xffffff, 0xffffff, map.ambientIntensity);
  ambient.color = palette.ambientSky.value; ambient.groundColor = palette.ambientGround.value;
  scene.add(ambient);
  sun.position.copy(sunDirection).multiplyScalar(200);
  return { sun, ambient };
}
