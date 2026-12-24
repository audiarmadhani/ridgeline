import { BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import { Fn, attribute, cameraPosition, instancedBufferAttribute, mix, normalize, sin, smoothstep, time, varying, vec2, vec3, vec4 } from 'three/tsl';
import { palette } from '../../look/palette';

type N = any;
export interface Puff { x: number; y: number; z: number; width: number; height: number; strength: number }

/** Pools of ground mist: broad soft veils that turn to face the camera and drift a little. One draw, in the fog's own colour. */
export function createMist(puffs: Puff[]) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = puffs.length;
  const at = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(puffs.flatMap((p) => [p.x, p.y, p.z, p.width])), 4), 'vec4') as N;
  const kind = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(puffs.flatMap((p, i) => [p.height, p.strength, (i * 0.618) % 1])), 3), 'vec3') as N;
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  m.fog = false;
  const v = varying(vec4(0) as any, 'mist') as N;
  m.positionNode = Fn(() => {
    const c = attribute('position', 'vec3') as N, drift = sin(time.mul(0.07).add(kind.z.mul(40))).mul(1.6) as N;
    const foot = at.xyz.add(vec3(drift, 0, drift.mul(0.6))) as N, view = foot.sub(cameraPosition) as N, dist = vec2(view.x, view.z).length() as N;
    const across = normalize(vec3(view.z.negate(), 0, view.x)) as N;
    // never right in front of the lens, and gone where the real fog has taken over
    v.assign(vec4(c.x, c.y, kind.y.mul(smoothstep(9, 26, dist)).mul(smoothstep(190, 110, dist)), dist));
    return foot.add(across.mul(c.x.mul(at.w))).add(vec3(0, c.y.mul(kind.x), 0));
  })();
  const soft = smoothstep(0.5, 0.0, v.x.abs()) as N, rise = smoothstep(0, 0.35, v.y).mul(smoothstep(1, 0.3, v.y)) as N;
  m.colorNode = vec4(mix(palette.fogNear, palette.fogFar, smoothstep(20, 150, v.w).mul(0.5).add(0.35)), soft.mul(soft).mul(rise).mul(v.z));
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'mist';
  return mesh;
}
