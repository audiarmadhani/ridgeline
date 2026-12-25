import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial,
  Quaternion, Shape, Vector3, type PerspectiveCamera, type Scene,
} from 'three/webgpu';
import { cameraFar, cameraNear, cameraPosition, dot, Fn, float, instanceIndex, mix, normalize, normalLocal, positionGeometry, positionLocal, positionView, positionWorld, sin, smoothstep, time, uniform, uv, vec3, vec4, viewZToPerspectiveDepth } from 'three/tsl';
import type { Vehicle } from '../drive/vehicle';
import type { Solid } from '../drive/solid';
import { daylight } from '../look/lights';
import { map } from '../maps/current';
import { iceAt, inObstacle, stakes, wadeAt } from '../world/height';

type N = any;
export interface Checkpoint { x: number; z: number; heading: number; y?: number }

const REACH = 9, STRAY = 65, GATE = 3.7, UP = new Vector3(0, 1, 0);
const NEXT = 0xffb52e, DONE = 0x9be0a0, AHEAD = 0xf6ead6;

/** The way to the lookout as points 2 m apart, starting where the truck does. */
const path: { x: number; z: number }[] = [];
{
  const stops = [map.start, ...map.route];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 2));
    for (let k = 0; k < n; k++) path.push({ x: MathUtils.lerp(a.x, b.x, k / n), z: MathUtils.lerp(a.z, b.z, k / n) });
  }
  path.push(stops[stops.length - 1]);
}
const headingAt = (i: number) => { const a = path[Math.max(0, i - 2)], b = path[Math.min(path.length - 1, i + 2)]; return Math.atan2(a.x - b.x, a.z - b.z); };

/** One every 70 m, sooner where the trail bends, so a straight arrow to the next never points through a hill. The lookout itself is the last. */
export const checkpoints: Checkpoint[] = [];
{
  let since = 0, bent = 0;
  for (let i = 1; i < path.length; i++) {
    const turn = MathUtils.euclideanModulo(headingAt(i) - headingAt(i - 1) + Math.PI, Math.PI * 2) - Math.PI;
    since += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); bent += turn;
    if ((inObstacle(path[i].x, path[i].z, 4) || stakes.some((s) => Math.hypot(s.x - path[i].x, s.z - path[i].z) < 4.5)) && since < 110) continue; // a ring in a mud hole or on a bridge is no place to rest
    if (since > 70 || (since > 28 && Math.abs(bent) > 0.7)) { checkpoints.push({ x: path[i].x, z: path[i].z, heading: headingAt(i) }); since = bent = 0; }
  }
  while (checkpoints.length && Math.hypot(checkpoints[checkpoints.length - 1].x - map.lookout.x, checkpoints[checkpoints.length - 1].z - map.lookout.z) < 30) checkpoints.pop();
  checkpoints.push({ x: map.lookout.x, z: map.lookout.z, heading: 0 });
}

/** Flags beside the trail, a ring of light at the next pair, and an arrow over the roof that points to it. */
export function createTrail(scene: Scene, solid: Solid, say: (text: string, seconds?: number) => void) {
  const top = (x: number, z: number) => Math.max(solid.height(x, z), wadeAt(x, z), iceAt(x, z));
  const flags: { x: number; y: number; z: number; turn: number; of: number }[] = [];
  for (const c of checkpoints) c.y = top(c.x, c.z);
  checkpoints.slice(0, -1).forEach((c, of) => {
    const y = top(c.x, c.z), rx = Math.cos(c.heading), rz = -Math.sin(c.heading);
    for (const side of [-1, 1]) for (const d of [GATE, GATE - 0.7, GATE + 0.9]) {
      const x = c.x + rx * side * d, z = c.z + rz * side * d, h = top(x, z);
      if (Math.abs(h - y) > 1.4 || wadeAt(x, z) > solid.height(x, z) + 0.7 || solid.trunksNear(x, z).some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.5)) continue;
      flags.push({ x, y: h, z, turn: c.heading, of });
      break;
    }
  });

  const m4 = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1), at = new Vector3(), color = new Color();
  const poles = new InstancedMesh(new CylinderGeometry(0.04, 0.06, 2.7, 8).translate(0, 1.25, 0), new MeshLambertNodeMaterial({ color: 0xfff6e6 }), Math.max(1, flags.length));
  // a pennant from the pole's top, waving more toward its tip
  const cloth = new BufferGeometry(), pts: number[] = [], idx: number[] = [], S = 8;
  for (let i = 0; i <= S; i++) { const t = i / S; pts.push(t * 0.95, 2.52 - t * 0.27, 0, t * 0.95, 1.92 + t * 0.27, 0); if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  cloth.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3)); cloth.setIndex(idx); cloth.computeVertexNormals();
  const wave = new MeshLambertNodeMaterial({ side: DoubleSide });
  wave.positionNode = Fn(() => {
    // positionLocal already stands at the flag's own place; the plain geometry tells how far along the cloth we are
    const t = (positionGeometry as N).x.div(0.95) as N, phase = time.mul(5).sub(t.mul(4.5)).add(float(instanceIndex).mul(1.7)) as N;
    return (positionLocal as N).add((normalLocal as N).mul((sin(phase) as N).mul(0.13).mul(t))).add(vec3(0, (sin(phase.mul(0.6)) as N).mul(0.03).mul(t), 0) as N);
  })();
  const pennants = new InstancedMesh(cloth, wave, Math.max(1, flags.length));
  flags.forEach((f, i) => {
    m4.compose(at.set(f.x, f.y, f.z), q.setFromAxisAngle(UP, f.turn + 0.25), one);
    poles.setMatrixAt(i, m4); pennants.setMatrixAt(i, m4); pennants.setColorAt(i, color.set(AHEAD));
  });
  poles.count = pennants.count = flags.length;
  poles.castShadow = pennants.castShadow = poles.receiveShadow = true; poles.frustumCulled = pennants.frustumCulled = false;
  scene.add(poles, pennants);

  // the ring lies on the ground; its curtain of light can be seen over grass and from a distance
  const show = uniform(0), far = uniform(0), RINGS = 72;
  const glow = new Color(0xffd06a);
  const ring = new BufferGeometry(), ringAt = new BufferAttribute(new Float32Array((RINGS + 1) * 6), 3), ringUv = new Float32Array((RINGS + 1) * 4), ringIdx: number[] = [];
  for (let i = 0; i <= RINGS; i++) { ringUv.set([i / RINGS, 0, i / RINGS, 1], i * 4); if (i < RINGS) ringIdx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
  ring.setAttribute('position', ringAt); ring.setAttribute('uv', new BufferAttribute(ringUv, 2)); ring.setIndex(ringIdx);
  const lit = vec3(glow.r, glow.g, glow.b) as N, dim = daylight.mul(0.45).add(0.55) as N;
  const ringLook = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  ringLook.colorNode = Fn(() => {
    const across = uv().y as N, dash = uv().x.mul(18).sub(time.mul(0.35)).fract() as N;
    const band = smoothstep(0, 0.2, across).mul(smoothstep(1, 0.8, across)).mul(smoothstep(0, 0.06, dash)).mul(smoothstep(0.72, 0.66, dash)) as N;
    return vec4(lit.mul(dim).mul(1.15), band.mul(show).mul(0.95));
  })();
  const halo = new Mesh(ring, ringLook);
  const curtainShape = new CylinderGeometry(GATE - 0.55, GATE - 0.55, 1, 40, 1, true).translate(0, 0.5, 0);
  const curtainLook = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  curtainLook.colorNode = Fn(() => {
    // it thins out toward its sides, so it reads as a glow and not as a glass box; and it is quieter in the dark
    const h = positionLocal.y as N, square = dot(normalize((positionLocal as N).xz), normalize((cameraPosition as N).xz.sub((positionWorld as N).xz))).abs() as N;
    return vec4(lit.mul(dim).mul(1.1), h.oneMinus().pow(2.2).mul(show).mul(smoothstep(0.12, 0.85, square)).mul(mix(0.10, 0.30, far)).mul(daylight.mul(0.6).add(0.4)));
  })();
  const curtain = new Mesh(curtainShape, curtainLook);
  halo.frustumCulled = curtain.frustumCulled = false; halo.renderOrder = 6; curtain.renderOrder = 7;
  scene.add(halo, curtain);

  // the arrow: a thick chevron with a stem, lit by its own normals so it reads at night too
  const s = new Shape([[0, 1], [0.78, 0.06], [0.3, 0.06], [0.24, -0.72], [-0.24, -0.72], [-0.3, 0.06], [-0.78, 0.06]].map(([x, y]) => ({ x, y }) as any));
  const arrowShape = new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, -0.08).rotateX(-Math.PI / 2);
  const arrowLook = new MeshBasicNodeMaterial();
  const astray = uniform(0), base = new Color(NEXT), off = new Color(0xf0603a);
  const tone = mix(vec3(base.r, base.g, base.b), vec3(off.r, off.g, off.b), astray) as N;
  arrowLook.colorNode = tone.mul(smoothstep(-0.2, 0.9, (normalLocal as N).y).mul(0.62).add(0.5)).mul(daylight.mul(0.25).add(0.75));
  arrowLook.depthNode = viewZToPerspectiveDepth((positionView as N).z.mul(0.06), cameraNear, cameraFar); // as if it hung closer, so leaves do not cut it up
  const arrow = new Mesh(arrowShape, arrowLook);
  arrow.castShadow = false; arrow.frustumCulled = false; arrow.visible = false;
  scene.add(arrow);

  const side = new Vector3(), tilt = new Euler(0, 0, 0, 'YXZ');
  let next = 0, clock = 0, yaw = 0, warned = -99, size = 0, first = true;
  function aim() {
    flags.forEach((f, i) => pennants.setColorAt(i, color.set(f.of < next ? DONE : f.of === next ? NEXT : AHEAD)));
    if (pennants.instanceColor) pennants.instanceColor.needsUpdate = true;
    const c = checkpoints[next];
    if (!c || next === checkpoints.length - 1) return; // the lookout has its own light
    for (let i = 0; i <= RINGS; i++) for (const [k, r] of [GATE - 0.75, GATE - 0.35].entries()) {
      const a = (i / RINGS) * Math.PI * 2, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      ringAt.setXYZ(i * 2 + k, x, top(x, z) + 0.09, z);
    }
    ringAt.needsUpdate = true;
    curtain.position.set(c.x, top(c.x, c.z) - 0.5, c.z);
  }
  aim();

  /** Metres to the nearest point of the trail. */
  const offTrail = (x: number, z: number) => Math.sqrt(path.reduce((d, p) => Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2), Infinity));

  return {
    checkpoints,
    get next() { return next; },
    get target(): Checkpoint { return checkpoints[Math.min(next, checkpoints.length - 1)]; },
    /** Where C puts the truck: the last checkpoint passed, or the start. */
    get last(): Checkpoint { return next ? checkpoints[next - 1] : map.start; },
    /** Goes on from a saved trip, or from the start with 0. */
    restore(n: number) { next = MathUtils.clamp(n, 0, checkpoints.length - 1); first = true; show.value = 0; aim(); },
    update(v: Vehicle, position: Vector3, camera: PerspectiveCamera, playing: boolean, arrived: boolean, dt: number) {
      clock += dt;
      const { x, z } = position;
      // any later checkpoint counts too: finding your own way is fine
      if (!arrived) for (let i = next; i < checkpoints.length - 1; i++) if (Math.hypot(checkpoints[i].x - x, checkpoints[i].z - z) < REACH && Math.abs(checkpoints[i].y! - position.y) < 5) { // not the one on the bridge overhead
        next = i + 1; aim(); show.value = 0;
        say(next === checkpoints.length - 1 ? 'Last checkpoint. The lookout is next' : `Checkpoint ${next} reached`, 2.5);
        break;
      }
      const c = checkpoints[next], d = Math.hypot(c.x - x, c.z - z), final = next === checkpoints.length - 1;
      const stray = !arrived && playing ? offTrail(x, z) : 0;
      astray.value = MathUtils.damp(astray.value, stray > STRAY ? 1 : 0, 3, dt);
      if (stray > STRAY && clock - warned > 25) { warned = clock; say('Off the trail. Follow the arrow, or press C to go back to the last checkpoint', 6); }
      const wanted = playing && !arrived;
      show.value = MathUtils.damp(show.value, wanted && !final ? 1 : 0, 2.5, dt); far.value = MathUtils.smoothstep(d, 14, 60);
      halo.visible = curtain.visible = show.value > 0.01;
      if (Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < GATE + 0.6) curtain.visible = false; // from inside it would tint the whole picture
      curtain.scale.y = MathUtils.lerp(3, 9, MathUtils.smoothstep(d, 20, 90));
      // it swings round to the next one instead of jumping, and tips up or down with the climb
      const bearing = Math.atan2(x - c.x, z - c.z);
      if (first) { yaw = bearing; first = false; }
      yaw += (MathUtils.euclideanModulo(bearing - yaw + Math.PI, Math.PI * 2) - Math.PI) * (1 - Math.exp(-dt * 5));
      size = MathUtils.damp(size, wanted ? 1 : 0, 6, dt); arrow.visible = size > 0.02;
      const pitch = MathUtils.clamp(Math.atan2(solid.height(c.x, c.z) - position.y, Math.max(d, 12)), -0.45, 0.45);
      arrow.position.copy(position); arrow.position.y += v.spec.roof + 1.6 + Math.sin(clock * 2.2) * 0.07;
      // seen from low behind it would be a thin line, so the whole arrow leans its face toward the camera
      side.set(1, 0, 0).applyQuaternion(camera.quaternion); at.subVectors(camera.position, arrow.position).normalize();
      const lean = MathUtils.clamp(0.95 - Math.asin(at.y), 0, 0.85);
      arrow.quaternion.setFromAxisAngle(side, lean).multiply(q.setFromEuler(tilt.set(pitch, yaw, 0))); arrow.scale.setScalar(size * 0.62);
    },
  };
}
