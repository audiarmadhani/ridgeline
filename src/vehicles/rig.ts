import {
  BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, SpotLight, Vector3, type Material,
} from 'three/webgpu';
import { hex } from '../look/palette';
import { daylight } from '../look/lights';
import { map } from '../maps/current';
import { buildAxle, buildLink, buildSpring } from '../truck/chassis';
import { Kit } from '../truck/geo';
import { createBodyMaterial, createGlassMaterial, createUniforms } from '../truck/material';
import type { Parts, Setup, Spec } from './types';
import { bolt, tune, wheelFor } from './workshop';

export interface Truck {
  /** Origin on the ground, midway between the axles. Metres, +Y up, forward is -Z. */
  root: Object3D;
  /** Everything sprung. */
  body: Object3D;
  /** FL, FR, RL, RR. Children of root, origin at the wheel centre, rotation order YXZ (y steers, x spins). */
  wheels: [Object3D, Object3D, Object3D, Object3D];
  /** With everything the workshop changed. */
  spec: Spec;
  setup: Setup;
  /** Fits other parts, keeping the meshes and shaders. */
  refit(setup: Setup): void;
  setHeadlights(on: boolean): void;
  /** Sets the beams to the light of the hour. Call every frame while they are on. */
  shine(): void;
  setBrake(on: boolean): void;
  setMud(amount: number): void;
  /** Pose axles, springs, dampers and prop shafts. Call after moving the wheels or the body. */
  update(): void;
}

function mesh(geometry: BufferGeometry, material: Material, name: string) {
  const m = new Mesh(geometry, material);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  return m;
}
const built = (fill: (kit: Kit) => void) => { const kit = new Kit(); fill(kit); return kit.build(); };
const EMPTY = new BufferGeometry();
/** The same part for the other side, so directional treads point forward on both. */
function mirrored(g: BufferGeometry) {
  const m = g.clone().applyMatrix4(new Matrix4().makeScale(-1, 1, 1)), i = m.index!;
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a); }
  return m;
}

/** Half the angle of a headlight, and how far ahead it points at the ground: wide and soft, so the pool of light starts at the bumper and has no edge. */
const WIDE = 0.72, AHEAD = 13;
/** The two headlights. One pair is handed from vehicle to vehicle, because a new light would recompile every shader in the scene. */
export function createBeams() {
  return [-0.5, 0.5].map((x) => {
    const l = new SpotLight(0xffd9a0, 0, 90, WIDE, 1, 0.25);
    l.target.position.set(x * 7, 0, -AHEAD);
    l.castShadow = false;
    return l;
  });
}

/** Puts a vehicle's parts on wheels: materials, axles, springs, dampers and lamps. */
export function assemble(stock: Spec, model: (paint: Spec['paints'][number]) => Parts, start: Setup, beams = createBeams()): Truck {
  let setup = start, spec = tune(stock, setup), parts = model(stock.paints[setup.paint] ?? stock.paints[0]);
  const base = stock.axle, { springX, springY } = parts;
  const uniforms = createUniforms(parts.stripe ?? 0xffffff);
  const material = createBodyMaterial(uniforms, false, parts.stripeNode, stock.radius);
  const wheelMaterial = createBodyMaterial(uniforms, true, undefined, stock.radius);

  const root = new Group(), body = new Group();
  root.name = 'truck';
  body.name = 'truck-body';
  root.add(body);

  // The shell only changes with the paint, everything bolted on is a second mesh.
  const shell = mesh(EMPTY, material, 'shell'), bolted = mesh(EMPTY, material, 'bolted'), glass = mesh(EMPTY, createGlassMaterial(parts.glassFrom, parts.glassTo), 'glass');
  glass.castShadow = false;
  body.add(shell, bolted, glass);
  const wheels = ['FL', 'FR', 'RL', 'RR'].map((name) => {
    const w = mesh(EMPTY, wheelMaterial, `wheel-${name}`);
    w.rotation.order = 'YXZ';
    root.add(w);
    return w;
  }) as unknown as Truck['wheels'];
  const spares = (parts.spares ?? []).map(({ position, rotation }) => {
    const w = mesh(EMPTY, wheelMaterial, 'spare');
    w.position.copy(position); w.quaternion.copy(rotation);
    body.add(w);
    return w;
  });
  const swap = (m: Mesh, g: BufferGeometry) => { if (m.geometry !== EMPTY && m.geometry !== g) m.geometry.dispose(); m.geometry = g; };

  function fit(before: Setup | null) {
    const was = <K extends keyof Setup>(...keys: K[]) => !before || keys.some((k) => before[k] !== setup[k]);
    spec = tune(stock, setup);
    if (was('paint')) {
      parts = model(stock.paints[setup.paint] ?? stock.paints[0]);
      swap(shell, built((kit) => parts.body(kit)));
      swap(glass, built((kit) => kit.add(parts.glass(), { color: hex.glass })));
    }
    if (!before || Object.keys(setup).some((k) => !['wheels', 'tyres'].includes(k) && was(k as keyof Setup))) swap(bolted, built((kit) => bolt(kit, parts, setup)));
    if (was('wheels', 'tyres', 'paint')) {
      const right = built((kit) => wheelFor(kit, parts, stock, setup, false)), left = mirrored(right);
      (wheels as unknown as Mesh[]).forEach((w, i) => { if (i < 2 && w.geometry !== EMPTY) w.geometry.dispose(); w.geometry = i % 2 ? right : left; w.position.set((i % 2 ? 1 : -1) * spec.track, spec.radius, i < 2 ? -base : base); });
      if (spares.length) { const g = built((kit) => wheelFor(kit, parts, stock, setup, true)); spares.forEach((m, i) => { if (!i && m.geometry !== EMPTY) m.geometry.dispose(); m.geometry = g; }); }
    }
    body.position.y = spec.lift ?? 0;
  }

  // ---- running gear
  const axles = [true, false].map((front) => {
    const a = mesh(built((kit) => (parts.axleMesh ? parts.axleMesh(kit, front) : buildAxle(kit, front, { track: stock.track, radius: stock.radius, springX }))), material, front ? 'axle-front' : 'axle-rear');
    root.add(a);
    return a;
  });
  const instanced = (g: BufferGeometry, count: number, name: string) => {
    const m = new InstancedMesh(g, material, count);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false; // instances move, its bounds do not
    body.add(m);
    return m;
  };
  const springs = instanced(built(buildSpring), 4, 'springs');
  const links = instanced(built(buildLink), 6, 'dampers');

  // ---- lamps
  // Beams skimming flat ground barely light it, so the light itself comes from above and behind the cab.
  beams.forEach((l, i) => { l.position.set(i ? 0.5 : -0.5, spec.roof + 3.2, 0.5); l.intensity = 0; body.add(l, l.target); });

  const inverse = new Matrix4(), toBody = new Matrix4(), m4 = new Matrix4(), q = new Quaternion();
  const across = new Vector3(), a = new Vector3(), b = new Vector3(), s = new Vector3();
  const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1);
  const identity = new Quaternion();
  const link = (i: number, from: Vector3, to: Vector3, r: number) => {
    b.copy(to).sub(from);
    const l = b.length();
    q.setFromUnitVectors(Z, b.divideScalar(l));
    links.setMatrixAt(i, m4.compose(from, q, s.set(r, r, l)));
  };
  const from = new Vector3(), to = new Vector3();

  const update = () => {
    body.updateMatrix();
    inverse.copy(body.matrix).invert();
    axles.forEach((axle, k) => {
      const l = wheels[k * 2].position, r = wheels[k * 2 + 1].position;
      axle.position.addVectors(l, r).multiplyScalar(0.5);
      axle.quaternion.setFromUnitVectors(X, across.subVectors(r, l).normalize());
      axle.updateMatrix();
      toBody.multiplyMatrices(inverse, axle.matrix);
      const front = k === 0, ex = springX, ey = springY, ez = front ? -base : base, k0 = stock.radius / 0.4;
      for (const side of [-1, 1]) {
        const i = k * 2 + (side > 0 ? 1 : 0);
        a.set(side * ex, 0.085 * k0, 0).applyMatrix4(toBody);
        springs.setMatrixAt(i, m4.compose(from.set(side * ex, ey, ez + (a.z - ez)), identity, s.set(1, Math.max(0.02, ey - a.y), 1)));
        const lean = front ? 0.16 : -0.16;
        from.set(side * (springX - 0.08), springY + 0.28, ez + lean);
        to.set(side * (springX - 0.11), -0.02, lean * 0.35).applyMatrix4(toBody);
        link(i, from, to, 0.03);
      }
      from.set(front ? 0.14 : 0, springY - 0.14, front ? -0.2 : 0.06);
      to.set(front ? 0.2 : -0.06, 0, front ? 0.22 : -0.22).applyMatrix4(toBody);
      link(4 + k, from, to, 0.032);
    });
    springs.instanceMatrix.needsUpdate = true;
    links.instanceMatrix.needsUpdate = true;
  };
  let shining = false;
  /** Lamps hardly show in full sun, so they come up as the day goes. */
  function shine() {
    const more = ((spec.glow ?? 1) - 1) / 2, dark = (1 - daylight.value) / 0.8; // added lamps mostly reach further and wider
    for (const l of beams) {
      l.intensity = shining ? 14 * (0.14 + 0.86 * dark) * (map.beams ?? 1) * (1 + 0.6 * more) : 0; // intensity, not visibility: changing the light count recompiles shaders
      l.target.position.z = -AHEAD - 13 * more; l.angle = WIDE + 0.08 * more; l.distance = 90 + 50 * more;
    }
  }
  fit(null);
  update();

  return {
    root, body, wheels, update,
    get spec() { return spec; }, get setup() { return setup; },
    refit(next) { const before = setup; setup = { ...next }; fit(before); update(); },
    setHeadlights(on) { shining = on; uniforms.head.value = on ? 1 : 0; shine(); },
    shine,
    setBrake(on) { uniforms.brake.value = on ? 1 : 0; },
    setMud(amount) { uniforms.mud.value = Math.min(1, Math.max(0, amount)); },
  };
}
