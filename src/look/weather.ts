import { InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, DoubleSide, Mesh, MeshBasicNodeMaterial, type Scene } from 'three/webgpu';
import { Fn, attribute, cameraPosition, cross, fract, instancedBufferAttribute, normalize, sin, smoothstep, time, varying, vec2, vec3, vec4 } from 'three/tsl';
import { map } from '../maps/current';
import { daylight } from './lights';
import { palette } from './palette';

type N = any;
interface Fall { count: number; box: [number, number, number]; velocity: [number, number, number]; size: [number, number]; sway: number; opacity: number; color: N; round: boolean }

/**
 * Rain, snow, leaves and blown dust: quads in a box that travels with the camera. Each one wraps around the box,
 * so the whole thing is a single draw with no work on the CPU.
 */
export function addWeather(scene: Scene) {
  const w = map.weather, blow = w.wind;
  const add = (f: Fall) => {
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = f.count;
    const seeds = new InstancedBufferAttribute(new Float32Array(f.count * 4).map(() => Math.random()), 4), seed = instancedBufferAttribute(seeds, 'vec4') as N;
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
    const box = vec3(...f.box), fall = vec3(...f.velocity), fade = varying(vec3(0) as any, 'wFade') as N;
    m.positionNode = Fn(() => {
      const c = attribute('position', 'vec3') as N, speed = seed.w.mul(0.5).add(0.75) as N;
      const at = fract(seed.xyz.add(fall.mul(time).mul(speed).div(box)).sub(cameraPosition.div(box))).sub(0.5).mul(box).add(cameraPosition).toVar() as N;
      at.addAssign(vec3(sin(time.mul(1.7).add(seed.x.mul(40))), sin(time.mul(1.1).add(seed.y.mul(40))).mul(0.4), sin(time.mul(1.3).add(seed.z.mul(40)))).mul(f.sway));
      const view = at.sub(cameraPosition).toVar() as N, d = view.length() as N;
      // streaks follow the fall, everything else turns freely
      const spin = time.mul(2.4).mul(seed.w.sub(0.5)).add(seed.x.mul(20)) as N;
      const along = f.round ? normalize(vec3(sin(spin), sin(spin.mul(0.7).add(1.6)), sin(spin.add(1.6)))) as N : normalize(fall) as N;
      const across = normalize(cross(along, view)) as N;
      fade.assign(vec3(smoothstep(1.2, 4, d).mul(smoothstep(f.box[0] * 0.5, f.box[0] * 0.28, d)), c.x, c.y));
      return at.add(across.mul(c.x.mul(f.size[0]))).add(along.mul(c.y.mul(f.size[1]))).add(cameraPosition.mul(0));
    })();
    const edge = f.round ? smoothstep(0.5, 0.36, vec2(fade.y, fade.z).length()) as N : smoothstep(0.5, 0.1, fade.y.abs()).mul(smoothstep(0.5, 0.2, fade.z.abs())) as N;
    m.colorNode = vec4(f.color.mul(daylight.mul(0.8).add(0.2)), edge.mul(fade.x).mul(f.opacity));
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false; mesh.renderOrder = 8;
    scene.add(mesh);
  };
  const soft = palette.skyHorizon as N;
  if (w.rain) add({ count: Math.round(9000 * w.rain), box: [44, 26, 44], velocity: [2.2 * blow, -19, 1.4 * blow], size: [0.012, 0.75], sway: 0, opacity: 0.34, color: soft.mul(1.1), round: false });
  if (w.snow) add({ count: Math.round(7000 * w.snow), box: [48, 26, 48], velocity: [1.9 * blow, -1.5, 1.1 * blow], size: [0.045, 0.045], sway: 0.3, opacity: 0.9, color: vec3(1, 1, 1), round: true });
  if (w.leaves) add({ count: Math.round(420 * w.leaves), box: [60, 18, 60], velocity: [2.1 * blow, -0.7, 1.3 * blow], size: [0.07, 0.1], sway: 0.7, opacity: 1, color: vec3(0.86, 0.42, 0.12), round: true });
  if (w.dust) add({ count: Math.round(2200 * w.dust), box: [60, 14, 60], velocity: [7 * blow, 0.1, 4 * blow], size: [0.02, 0.35], sway: 0.25, opacity: 0.35, color: palette.shore, round: false });
}
