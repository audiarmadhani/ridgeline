import { BufferAttribute, BufferGeometry, Color, DoubleSide, IndirectStorageBufferAttribute, Matrix4, Mesh, MeshLambertNodeMaterial, Vector2, Vector3, Vector4, type Camera, type Scene, type WebGPURenderer } from 'three/webgpu';
import { Fn, If, abs, atomicAdd, atomicStore, attribute, cameraPosition, cos, dot, float, hash, instanceIndex, instancedArray, int, max, mix, normalize, positionWorld, sin, smoothstep, storage, texture, time, transformNormalToView, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { map } from '../maps/current';
import { sunNode } from '../look/lights';
import { fieldColor, groundCover, groundHeight, groundNormal, leanToSun, trailOffset, trailWear, noiseTex } from './ground';
import { HALF } from './height';
import { pressedNode } from './soft';

type N = any;

/** One blade in the XY plane, 1 m tall and 1 m wide at the root; the shader scales and bends it. */
function blade(segs: number) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < segs; i++) { const t = i / segs, w = 0.5 * Math.pow(1 - t, 0.75); pos.push(-w, t, 0, w, t, 0); }
  pos.push(0, 1, 0);
  for (let i = 0; i < segs - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const a = (segs - 1) * 2; idx.push(a, a + 1, a + 2);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

export interface GrassRing { segs: number; size: number; spacing: number; width: number; tall: number; near: [number, number]; far: [number, number] }
const RINGS: GrassRing[] = [
  { segs: 4, size: 38, spacing: 0.09, width: 0.021, tall: 1.0, near: [-2, -1], far: [20, 30] },
  { segs: 2, size: 136, spacing: 0.25, width: 0.07, tall: 1.05, near: [16, 28], far: [84, 112] },
  { segs: 1, size: 440, spacing: 1.0, width: 0.34, tall: 1.12, near: [76, 106], far: [250, 370] },
];

export const wind = { strength: uniform(map.weather.wind) };
const bladeColor = uniform(new Color(map.grass.color ?? 0xffffff));

/**
 * Every frame a compute pass walks a grid of candidate blades around the camera, drops the ones that are
 * off screen, bare or faded out, and packs the rest for an indirect draw. The vertex shader only bends them.
 */
export function createGrass(scene: Scene) {
  // Where the truck stands: xz centre, and its forward direction. Blades inside its footprint lie flat.
  const truckAt = uniform(new Vector4(0, 0, 0, -1));
  const viewProjection = uniform(new Matrix4()), eye = uniform(new Vector3());

  const rings = RINGS.map((ring) => {
    const n = Math.floor(ring.size / ring.spacing), total = n * n;
    const origin = uniform(new Vector2());
    const rootHeight = instancedArray(total, 'vec4') as N, faceLean = instancedArray(total, 'vec4') as N;
    const colorWidth = instancedArray(total, 'vec4') as N, normals = instancedArray(total, 'vec4') as N;

    const geometry = blade(ring.segs);
    const args = new IndirectStorageBufferAttribute(new Uint32Array([geometry.index!.count, 0, 0, 0, 0]), 1);
    geometry.setIndirect(args);
    const drawArgs = (storage(args, 'uint') as N).toAtomic();

    const reset = Fn(() => { atomicStore(drawArgs.element(1), 0); })().compute(1);
    const cull = Fn(() => {
      // Each candidate is one cell of a grid that follows the camera in whole cells, so blades never swim.
      const cell = vec2(int(instanceIndex).mod(int(n)), int(instanceIndex).div(int(n))).add(origin) as N;
      const seed = int(cell.x).add(40000).mul(73).add(int(cell.y).add(40000).mul(80021)) as N;
      const r1 = hash(seed) as N, r2 = hash(seed.add(1013)) as N;
      const xz = cell.add(vec2(r1, r2)).mul(ring.spacing).toVar() as N;
      const dist = xz.sub(eye.xz).length() as N;
      const keep = smoothstep(ring.near[0], ring.near[1], dist).mul(smoothstep(ring.far[1], ring.far[0], dist)).toVar() as N;
      const pressed = pressedNode(xz).toVar() as N;
      const y = groundHeight(xz).sub(pressed).toVar() as N;
      const clip = viewProjection.mul(vec4(xz.x, y.add(0.4), xz.y, 1)).toVar() as N;
      const edge = clip.w.add(1.2) as N;
      const seen = clip.w.greaterThan(-0.5).and(abs(clip.x).lessThan(edge)).and(abs(clip.y).lessThan(edge.add(0.6))).and(max(abs(xz.x), abs(xz.y)).lessThan(HALF - 1)) as N;

      If(seen.and(keep.greaterThan(0.01)), () => {
        const r3 = hash(seed.add(7919)) as N, r4 = hash(seed.add(3571)) as N;
        const cover = groundCover(xz).toVar() as N;
        const thick = cover.r.mul(trailWear(xz).oneMinus()).toVar() as N;
        const grows = smoothstep(r3.mul(0.75), r3.mul(0.75).add(0.18), thick) as N;
        const clump = (texture(noiseTex, xz.div(6.5)) as N).level(0) as N;

        const rel = xz.sub(truckAt.xy) as N;
        const along = abs(dot(rel, truckAt.zw)) as N, across = abs(rel.x.mul(truckAt.w).sub(rel.y.mul(truckAt.z))) as N;
        const under = max(smoothstep(1.9, 2.6, along), smoothstep(0.75, 1.2, across)) as N;
        const beside = smoothstep(0.5, 3.2, trailOffset(xz)).mul(0.6).add(0.4) as N;

        const height = mix(map.grass.short, map.grass.tall, clump.g.mul(0.75).add(r4.mul(0.4))).mul(mix(0.35, 1, thick)).mul(beside).mul(ring.tall)
          .mul(keep).mul(grows).mul(smoothstep(0.05, 0.008, pressed).mul(0.75).add(0.25)).mul(under.mul(0.85).add(0.15)).toVar() as N;

        If(height.greaterThan(0.035), () => {
          // gusts roll across the field; each blade also shivers a little on its own
          const gust = (texture(noiseTex, xz.div(58).sub(vec2(0.045, 0.028).mul(time))) as N).level(0).g as N;
          const push = gust.sub(0.32).mul(1.25).add(sin(time.mul(2.6).add(r1.mul(6.28)).add(xz.x.mul(0.7))).mul(0.07)).mul(wind.strength) as N;
          const ang = r2.mul(6.2832) as N;
          // widest side turned halfway toward the camera, which hides how thin blades are
          const toCam = normalize(eye.xz.sub(xz)) as N;
          const face = normalize(mix(vec2(cos(ang), sin(ang)), vec2(toCam.y.negate(), toCam.x), 0.6)) as N;
          const lean = vec2(cos(ang.mul(3)), sin(ang.mul(3))).mul(0.24).add(vec2(0.80, 0.52).mul(push)) as N;

          const i = (atomicAdd(drawArgs.element(1), 1) as N).toVar() as N;
          rootHeight.element(i).assign(vec4(xz.x, y, xz.y, height));
          faceLean.element(i).assign(vec4(face, lean));
          colorWidth.element(i).assign(vec4((mix(fieldColor(xz, cover.g), bladeColor, map.grass.tint ?? 0) as N).mul(mix(float(0.95), float(1.05), r3)), r4.mul(0.7).add(0.65).mul(ring.width).mul(smoothstep(0, 0.1, height))));
          normals.element(i).assign(vec4(leanToSun(groundNormal(xz)), 0));
        });
      });
    })().compute(total);

    const material = new MeshLambertNodeMaterial({ side: DoubleSide });
    const vColor = varying(vec3(0), 'gColor') as N, vNormal = varying(vec3(0), 'gNormal') as N, vT = varying(float(0), 'gT') as N;
    material.positionNode = Fn(() => {
      const a = rootHeight.element(instanceIndex).toVar() as N, b = faceLean.element(instanceIndex).toVar() as N, c = colorWidth.element(instanceIndex).toVar() as N;
      const t = attribute('position', 'vec3') as N, height = a.w, face = b.xy, lean = b.zw;
      const off = face.mul(t.x.mul(c.w)).add(lean.mul(t.y.mul(t.y).mul(height))) as N;
      vColor.assign(c.rgb);
      vT.assign(t.y);
      vNormal.assign(normals.element(instanceIndex).xyz.add(vec3(face.x, 0, face.y).mul(t.x.mul(0.22))).add(vec3(lean.x, 0, lean.y).mul(t.y.mul(0.12))));
      return vec3(a.x.add(off.x), a.y.add(t.y.mul(height).mul(float(1).sub(dot(lean, lean).mul(0.22)))).sub(0.02), a.z.add(off.y));
    })();
    material.colorNode = Fn(() => {
      // roots match the ground, tips are lighter; low sun shining through the blades makes them glow
      const view = normalize((positionWorld as N).sub(cameraPosition)) as N;
      const through = max(dot(view, sunNode), 0).pow(3) as N;
      const shade = mix(0.86, 1.10, smoothstep(0.0, 0.9, vT)) as N;
      return vColor.mul(shade).mul(through.mul(vT).mul(0.35).add(1));
    })();
    material.normalNode = transformNormalToView(normalize(vNormal));

    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false;
    scene.add(mesh);
    return { mesh, origin, ring, n, passes: [reset, cull] };
  });

  const f = new Vector3();
  return {
    meshes: rings.map((m) => m.mesh),
    truckAt,
    /** Call after the camera has moved and before rendering. */
    update(renderer: WebGPURenderer, camera: Camera) {
      camera.getWorldDirection(f); f.y = 0; f.normalize();
      eye.value.copy(camera.position);
      viewProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      for (const { origin, ring, n } of rings) {
        const ahead = ring.size * 0.36;
        origin.value.set(Math.floor((camera.position.x + f.x * ahead) / ring.spacing) - (n >> 1), Math.floor((camera.position.z + f.z * ahead) / ring.spacing) - (n >> 1));
      }
      renderer.compute(rings.flatMap((r) => r.passes));
    },
  };
}
