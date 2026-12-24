/**
 * Shared bits for the landmarks: timber helpers on top of the truck's modelling kit, and the one opaque
 * material they all use. Per-vertex `fx` = (steel, flag, lit, unused).
 */
import { Color, Group, Matrix4, Mesh, MeshLambertNodeMaterial, Vector3, type BufferGeometry, type Node, type NodeBuilder, type Object3D } from 'three/webgpu';
import {
  attribute, cameraPosition, clamp, dot, float, max, mix, normalGeometry, normalWorld, normalize, oneMinus, output, positionGeometry, positionLocal,
  positionWorld, pow, reflect, sin, cos, smoothstep, step, transformNormalToView, uniform, vec3, vec4, normalLocal,
} from 'three/tsl';
import { box, Kit, lathe, Soup, type P2, type P3 } from '../truck/geo';

type N = any;

export const wood = {
  dark: 0x6b4636, beam: 0x85573d, plank: 0xa87350, honey: 0xc98f5c, pale: 0xe2b98a, bark: 0x5f4438,
  cream: 0xf2e6cf, red: 0xd23a2a, iron: 0x35323c, steel: 0xb9b6c2, concrete: 0xb3a7ae, brass: 0xd9a441, warm: 0xffb454,
} as const;

/** Small seeded generator: landmarks look the same on every load. */
export function dice(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const jit = (a: number) => (next() * 2 - 1) * a;
  /** The same hue, a touch lighter or darker, so neighbouring boards separate. */
  const shade = (hex: number, amount = 0.08) => new Color(hex).multiplyScalar(1 + jit(amount)).getHex();
  return { next, jit, shade, range: (a: number, b: number) => a + (b - a) * next() };
}

/** Chamfered timber from a to b. `h` is measured along `up`, `w` across it. */
export function beam(a: P3, b: P3, w: number, h: number, bevel = 0.025, up: P3 = [0, 1, 0]): Soup {
  const A = new Vector3(...a), B = new Vector3(...b);
  const z = B.clone().sub(A), len = z.length();
  z.normalize();
  const u = new Vector3(...up);
  if (Math.abs(u.dot(z)) > 0.98) u.set(z.y, z.z, z.x);
  const x = u.cross(z).normalize(), y = z.clone().cross(x);
  return box(w, h, len, bevel).matrix(new Matrix4().makeBasis(x, y, z).setPosition(A.add(B).multiplyScalar(0.5)));
}

/** Spin a [radius, height] profile around Y; walk it bottom to top for an outside surface. */
export const spin = (profile: P2[], segments: number, phase = 0) => lathe(profile, segments, phase).rotX(-Math.PI / 2);
/** Same, with four sides: the "radius" is half the side length and faces look along X and Z. */
export const pyramid = (profile: P2[]) => spin(profile.map(([r, y]): P2 => [r * Math.SQRT2, y]), 4, Math.PI / 4);
/** Round bar between two points. */
export function bar(a: P3, b: P3, r: number, sides = 8, bevel = 0.01): Soup {
  const A = new Vector3(...a), z = new Vector3(...b).sub(A), len = z.length();
  z.normalize();
  const u = Math.abs(z.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const x = u.cross(z).normalize(), y = z.clone().cross(x);
  return lathe([[0, 0], [r - bevel, 0], [r, bevel], [r, len - bevel], [r - bevel, len], [0, len]], sides, Math.PI / sides)
    .matrix(new Matrix4().makeBasis(x, y, z).setPosition(A));
}

/** Lambert that takes only a share of the scene fog, so a landmark stays readable through the haze. */
export class LandmarkMaterial extends MeshLambertNodeMaterial {
  haze = 1;
  override setupFog(builder: NodeBuilder, outputNode: Node): Node {
    const fogged = super.setupFog(builder, outputNode);
    return this.haze < 1 && fogged !== outputNode ? (mix as N)(output, fogged, this.haze) : fogged;
  }
}

/** Painted light: brightens nearby surfaces that face it, without a real light in the scene. */
export interface Lamp { at: P3; reach: number; power: number; color?: number; /** Lights nothing below this height. */ floor?: number }
export interface Flag { x: number; length: number; time: N }

const rgb = (h: number) => { const c = new Color(h); return vec3(c.r, c.g, c.b); };

export function solidMaterial({ lamps = [], glow = uniform(1), flag, haze = 1 }: { lamps?: Lamp[]; glow?: N; flag?: Flag; haze?: number } = {}) {
  const m = new LandmarkMaterial();
  m.haze = haze;
  const fx = attribute('fx', 'vec4') as N, base = attribute('color', 'vec3') as N;
  const view = normalize(positionWorld.sub(cameraPosition)) as N;
  // Steel: a painted horizon in the reflection, like the truck's chrome.
  const sky = reflect(view, normalWorld).y as N;
  const mirror = mix(rgb(0x8d7f8c), rgb(0xffffff), smoothstep(-0.12, 0.12, sky)).mul(mix(1, 0.78, smoothstep(0.2, 0.9, sky)));
  const rim = pow(oneMinus(clamp(dot(normalWorld, view.negate()), 0, 1)), 4) as N;
  let c: N = mix(base, base.mul(mirror).mul(1.2), fx.x);
  c = mix(c, rgb(0xe9e4f2), rim.mul(fx.x).mul(0.35));
  m.colorNode = vec4(c, 1);

  if (lamps.length) {
    const p = positionGeometry as N;
    let light: N = vec3(0), core: N = float(0);
    for (const l of lamps) {
      const d = vec3(...l.at).sub(p) as N;
      const fall = float(1).div(dot(d, d).div(l.reach * l.reach).add(1)) as N;
      const hit = clamp(dot(normalGeometry, normalize(d)).mul(0.85).add(0.15), 0, 1);
      light = light.add(rgb(l.color ?? wood.warm).mul(hit).mul(fall.mul(fall)).mul(l.power).mul(l.floor === undefined ? 1 : step(l.floor, p.y)));
      core = max(core, fall);
    }
    const lit = base.mul(core.mul(0.75).add(0.5)).mul(fx.z);
    m.emissiveNode = c.mul(light).mul(oneMinus(fx.z)).add(lit).mul(glow);
  }

  if (flag) {
    // Cloth lets the low sun through from either side.
    const cloth = c.mul(fx.y).mul(0.34) as N;
    m.emissiveNode = m.emissiveNode ? (m.emissiveNode as N).add(cloth) : cloth;
    // Travelling wave that grows away from the pole. The normal follows the slope of the wave.
    const p = positionGeometry as N;
    const u = clamp(p.x.sub(flag.x).div(flag.length), 0, 1) as N;
    const phase = p.x.mul(3.6).add(p.y.mul(0.9)).sub(flag.time.mul(5.2)) as N;
    const amp = u.mul(0.24) as N;
    const slope = cos(phase).mul(amp).mul(3.6).add(sin(phase).mul(0.24 / flag.length)) as N;
    m.positionNode = (positionLocal as N).add((vec3 as N)(0, u.mul(u).mul(-0.16), (sin(phase) as N).mul(amp)).mul(fx.y));
    const bent = normalize(vec3(slope.negate(), 0, 1)).mul(normalGeometry.z.sign());
    m.normalNode = (transformNormalToView as N)(normalize((mix as N)(normalLocal, bent, fx.y)));
  }
  return m;
}

let plain: MeshLambertNodeMaterial | undefined;
/** One shared instance for props without lamps, so instancing or batching them stays easy. */
export const plainMaterial = () => (plain ??= solidMaterial());

export function solid(kit: Kit | BufferGeometry, material = plainMaterial()): Mesh {
  const mesh = new Mesh(kit instanceof Kit ? kit.build() : kit, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Preview helper: logs cost, and ?night=1 swaps in moonlight. */
export function show(...items: Object3D[]): Object3D {
  const g = new Group();
  g.add(...items);
  let triangles = 0, draws = 0;
  g.traverse((o) => {
    if (!(o instanceof Mesh) || !o.visible) return;
    draws++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  console.warn(`landmark: ${triangles} triangles, ${draws} draws`);
  if (new URLSearchParams(location.search).get('night') === '1') setTimeout(() => {
    const scene = g.parent as N;
    scene.background = new Color(0x1d3a66);
    for (const o of scene.children) {
      if (o.isDirectionalLight) { o.intensity = 0.7; o.color.set(0x7fa8ff); }
      if (o.isHemisphereLight) { o.intensity = 0.6; o.color.set(0x5f86d8); o.groundColor.set(0x1c2c55); }
    }
  });
  return g;
}
