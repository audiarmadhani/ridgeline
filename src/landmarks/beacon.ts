/**
 * The rotating lamp: a drum with a bull's-eye lens on either side, and two light cones.
 * The cones are thin additive shells that fade towards their silhouette, so they read as light in haze.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, SphereGeometry } from 'three/webgpu';
import { attribute, cameraPosition, clamp, dot, float, max, modelWorldMatrix, modelWorldMatrixInverse, normalWorld, normalize, oneMinus, positionLocal, positionWorld, pow, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, lathe, type P2 } from '../truck/geo';
import { spin, wood } from './build';

type N = any;
const LENGTH = 70, NEAR = 0.3, FAR = 5.2;

export function createBeacon() {
  const amount = uniform(0);
  const root = new Group();
  const warm = new Color(0xffcf86), tint = vec3(warm.r, warm.g, warm.b);
  // How directly one of the two beams points at the camera.
  const axis = modelWorldMatrix.mul(vec4(1, 0, 0, 0)).xyz.normalize() as N;
  const centre = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz as N;
  const aim = dot(axis, normalize(cameraPosition.sub(centre))).abs() as N;
  const flash = pow(aim, 60) as N;

  const kit = new Kit();
  // Stacked prisms of the drum, then the two bull's-eyes.
  const drum: P2[] = [[0, -0.4]];
  for (let i = 0; i < 5; i++) { const y = -0.36 + i * 0.145; drum.push([0.36, y], [0.43, y + 0.07], [0.36, y + 0.14]); }
  drum.push([0, 0.38]);
  kit.add(spin(drum, 16), { color: 0xf4e3c4, head: true, crease: 30 });
  for (const s of [0, Math.PI]) {
    kit.add(lathe([[0.2, 0.3], [0.38, 0.32], [0.4, 0.36], [0.4, 0.46], [0.36, 0.48], [0.33, 0.46]], 18).rotY(Math.PI / 2 + s), { color: wood.iron });
    kit.add(lathe([[0.34, 0.45], [0.25, 0.51], [0.13, 0.545], [0, 0.555]], 18).rotY(Math.PI / 2 + s), { color: 0xfff1d2, head: true, tail: true, crease: 60 });
  }
  const lensMaterial = new MeshLambertNodeMaterial();
  const fx = attribute('fx', 'vec4') as N, base = attribute('color', 'vec3') as N;
  lensMaterial.colorNode = vec4(base, 1);
  lensMaterial.emissiveNode = tint.mul(fx.z.mul(1.1).add(fx.w.mul(3)).add(fx.z.mul(flash).mul(7))).mul(amount);
  const lens = new Mesh(kit.build(), lensMaterial);
  lens.castShadow = lens.receiveShadow = true;

  const light = new Mesh(coneGeometry(), new MeshBasicNodeMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
  const beam = attribute('beam', 'vec2') as N; // distance along the cone, 1 = halo
  const toCamera = cameraPosition.sub(positionWorld) as N;
  const facing = clamp(dot(normalWorld, normalize(toCamera)).abs(), 0, 1) as N;
  const cone = pow(oneMinus(beam.x), 2.2).mul(smoothstep(0, 0.012, beam.x)).mul(pow(facing, 1.6)).mul(0.34) as N;
  const halo = pow(facing, 3).mul(flash.mul(0.8).add(0.15)) as N;
  const strength = cone.mul(oneMinus(beam.y)).add(halo.mul(beam.y)).mul(smoothstep(1, 9, toCamera.length()));
  light.material.colorNode = vec4(tint.mul(max(strength, float(0))).mul(amount), 1);
  // The halo sits a little towards the camera, so the roof under the lamp does not cut a line through it.
  const local = (modelWorldMatrixInverse as N).mul(vec4(cameraPosition, 1)).xyz.normalize();
  light.material.positionNode = (positionLocal as N).add(local.mul(3.6).mul(beam.y));
  light.visible = false;
  light.renderOrder = 2;
  root.add(lens, light);

  return {
    root,
    set(a: number) { amount.value = a; light.visible = a > 0.001; },
    turn(time: number) { root.rotation.y = time * 0.7; },
  };
}

function coneGeometry() {
  const sides = 28, rows = [0, 1];
  const pos: number[] = [], nor: number[] = [], beam: number[] = [], index: number[] = [];
  const slope = (FAR - NEAR) / LENGTH;
  for (const s of [1, -1]) {
    const start = pos.length / 3;
    for (const t of rows) for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * 2 * Math.PI, r = NEAR + (FAR - NEAR) * t;
      pos.push(s * (0.5 + LENGTH * t), r * Math.cos(a), r * Math.sin(a));
      nor.push(-s * slope, Math.cos(a), Math.sin(a));
      beam.push(t, 0);
    }
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < sides; i++) {
      const a = start + k * (sides + 1) + i, b = a + sides + 1;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const cones = new BufferGeometry();
  cones.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  cones.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  cones.setAttribute('beam', new BufferAttribute(new Float32Array(beam), 2));
  cones.setIndex(index);
  const halo = new SphereGeometry(1.7, 18, 10);
  halo.deleteAttribute('uv');
  halo.setAttribute('beam', new BufferAttribute(new Float32Array(halo.attributes.position.count * 2).fill(1), 2));
  return mergeGeometries([cones, halo]);
}
