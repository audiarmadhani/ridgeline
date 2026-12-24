import { AdditiveBlending, BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import { Fn, attribute, cameraPosition, cross, instancedBufferAttribute, max, dot, normalize, sin, smoothstep, time, varying, vec4 } from 'three/tsl';
import { daylight, sunNode } from '../../look/lights';
import { palette } from '../../look/palette';

type N = any;
export interface Shaft { x: number; y: number; z: number; width: number; length: number; strength: number }

/** Beams of sun through the crowns: soft ribbons along the light that turn to face the camera. One draw, gone at night. */
export function createShafts(shafts: Shaft[]) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = shafts.length;
  const foot = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(shafts.flatMap((s) => [s.x, s.y, s.z, s.width])), 4), 'vec4') as N;
  const kind = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(shafts.flatMap((s, i) => [s.length, s.strength, (i * 0.618) % 1])), 3), 'vec3') as N;
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
  m.fog = false;
  const v = varying(vec4(0) as any, 'shaft') as N;
  m.positionNode = Fn(() => {
    const c = attribute('position', 'vec3') as N, at = foot.xyz.add(sunNode.mul(c.y.mul(kind.x))) as N;
    const view = foot.xyz.add(sunNode.mul(kind.x.mul(0.3))).sub(cameraPosition) as N, dist = view.length() as N;
    const across = normalize(cross(sunNode, view)) as N;
    const breathe = sin(time.mul(0.23).add(kind.z.mul(40))).mul(0.25).add(0.75) as N;
    // beams show best when looking toward the light, and never right in front of the lens
    const toward = max(dot(view.div(dist), sunNode), 0).mul(0.9).add(0.35) as N;
    v.assign(vec4(c.x, c.y, kind.y.mul(breathe).mul(toward).mul(smoothstep(7, 22, dist)).mul(smoothstep(230, 90, dist)), 0));
    return at.add(across.mul(c.x.mul(foot.w).mul(c.y.mul(0.35).add(0.8))));
  })();
  const edge = smoothstep(0.5, 0.0, v.x.abs()) as N, fade = smoothstep(0, 0.25, v.y).mul(smoothstep(1, 0.45, v.y)) as N;
  m.colorNode = vec4(palette.fogSun.mul(daylight.sub(0.2).max(0)), edge.mul(edge).mul(fade).mul(v.z));
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  return mesh;
}
