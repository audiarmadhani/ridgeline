import { BufferAttribute, BufferGeometry, CircleGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, Vector3 } from 'three/webgpu';
import { Fn, attribute, cameraPosition, cross, float, fract, instancedBufferAttribute, mix, normalize, positionWorld, smoothstep, texture, time, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { daylight } from '../look/lights';
import { palette } from '../look/palette';
import { noiseTex } from '../world/ground';

type N = any; // TSL's generated types fight composition; nodes are untyped at this boundary on purpose
const tex = (at: N): N => texture(noiseTex, at) as N;
const lit = (c: N): N => c.mul(daylight.mul(0.85).add(0.15));

/** One row of a stream: its middle, its width, and how much of it is falling, 0..1. */
export interface Row { x: number; y: number; z: number; w: number; fall: number }

/** Running water along a line of rows: clear and quick where it is level, white ropes where it falls. */
export function createValleyStream(rows: Row[], speed: number) {
  const COLS = 6, pos: number[] = [], uvs: number[] = [], fall: number[] = [], idx: number[] = [];
  let run = 0;
  rows.forEach((r, i) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
    if (i) run += Math.hypot(r.x - a.x, r.y - a.y, r.z - a.z);
    for (let c = 0; c <= COLS; c++) {
      const s = (c / COLS) * 2 - 1, belly = r.fall * 0.5 * (1 - s * s); // a falling sheet bulges forward in the middle
      pos.push(r.x - dz * s * r.w * 0.5 + dx * belly, r.y, r.z + dx * s * r.w * 0.5 + dz * belly); uvs.push(s, run); fall.push(r.fall);
      if (i && c) { const k = i * (COLS + 1) + c; idx.push(k, k - 1, k - COLS - 2, k, k - COLS - 2, k - COLS - 1); }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2)); g.setAttribute('fall', new BufferAttribute(new Float32Array(fall), 1));
  g.setIndex(idx);
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  m.colorNode = Fn(() => {
    const p = uv() as N, f = attribute('fall', 'float') as N, t = time.mul(speed) as N;
    // broad ropes of water, and finer ones racing down between them
    const rope = tex(vec2(p.x.mul(0.21), p.y.sub(t.mul(1.5)).div(90))).b as N, thread = tex(vec2(p.x.mul(0.5).add(0.37), p.y.sub(t.mul(2.1)).div(64))).a as N, pulse = tex(vec2(p.x.mul(0.06), p.y.sub(t).div(24))).g as N;
    const white = smoothstep(0.42, 0.58, rope.mul(0.5).add(thread.mul(0.35)).add(pulse.mul(0.25)).sub(0.05).add(f.mul(0.06))) as N;
    const body = mix(palette.waterShallow, palette.waterDeep, f.oneMinus().mul(0.3).add(0.05)) as N, foam = vec3(0.93, 1, 1) as N;
    const edge = smoothstep(1.0, 0.74, p.x.abs().add(thread.sub(0.5).mul(0.5)).add(pulse.sub(0.5).mul(0.3))) as N;
    return vec4(lit(mix(body, foam, white.mul(mix(0.55, 0.95, f)))), edge.mul(mix(0.7, 0.97, white.max(f.mul(0.75)))).mul(smoothstep(0, 4, p.y)));
  })();
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 3;
  return mesh;
}

/** Foam boiling where a fall meets still water: rings of white that spread and thin out. Lies at y = 0 of the mesh. */
export function createValleyFoam(radius: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.colorNode = Fn(() => {
    const p = (positionWorld as N).xz as N, r = (uv() as N).sub(0.5).length().mul(2) as N;
    const a = tex(p.div(9).add(vec2(0.02, 0.013).mul(time))).a as N, b = tex(p.div(5.3).sub(vec2(0.017, 0.026).mul(time))).b as N;
    const ring = fract(r.mul(2.6).sub(time.mul(0.32)).add(a.mul(0.7))) as N, lace = smoothstep(0.55, 0.95, ring).mul(smoothstep(1.0, 0.95, ring)).mul(smoothstep(0.42, 0.55, b)) as N;
    const boil = smoothstep(0.62, 0.2, r.add(a.sub(0.5).mul(0.6))) as N;
    return vec4(lit(vec3(0.93, 1, 1)), boil.mul(0.92).add(lace.mul(0.7)).min(0.95).mul(smoothstep(1, 0.75, r)));
  })();
  const mesh = new Mesh(new CircleGeometry(radius, 40).rotateX(-Math.PI / 2), m);
  mesh.renderOrder = 4;
  return mesh;
}

/** Spray hanging in front of a fall: a few soft cards that face the camera and drift upward. */
export function createValleySpray(at: Vector3[], size: number) {
  const g = new InstancedBufferGeometry(), all = at.flatMap((p, i) => [p.x, p.y, p.z, (i * 0.618) % 1]);
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = at.length;
  const centre = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(all), 4), 'vec4') as N;
  const corner = varying(vec3(0) as N, 'vSpray') as N, age = varying(float(0) as N, 'vSprayAge') as N;
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  m.positionNode = Fn(() => {
    const c = attribute('position', 'vec3') as N, life = fract(time.mul(0.11).add(centre.w)) as N, grow = life.mul(0.8).add(0.6).mul(size) as N;
    const to = centre.xyz.sub(cameraPosition) as N, side = normalize(cross(vec3(0, 1, 0), to)) as N;
    corner.assign(vec3(c.x, c.y, centre.w)); age.assign(life);
    return centre.xyz.add(side.mul(c.x.mul(grow))).add(vec3(0, c.y.mul(grow).add(life.mul(size * 0.5)), 0));
  })();
  m.colorNode = Fn(() => {
    const e = corner.xy as N, n = tex(e.mul(0.4).add(corner.z.mul(5.3)).add(vec2(0, time.mul(-0.01)))) as N;
    const soft = smoothstep(1, 0.1, e.length().mul(2).add(n.g.sub(0.5).mul(0.9))) as N;
    return vec4(lit(vec3(0.95, 0.99, 1)), soft.mul(smoothstep(0, 0.2, age)).mul(smoothstep(1, 0.5, age)).mul(0.3));
  })();
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return mesh;
}
