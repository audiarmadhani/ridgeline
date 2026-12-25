import { Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, PlaneGeometry, Vector3, type Frustum, type Object3D, type Scene } from 'three/webgpu';
import { Fn, color, dFdx, dFdy, cameraFar, cameraNear, cameraPosition, cameraViewMatrix, linearDepth, screenUV, vec4, viewportDepthTexture, dot, exp, float, max, mix, normalize, positionWorld, reflect, reflector, smoothstep, texture, time, vec2, vec3 } from 'three/tsl';
import { daylight, sunNode } from '../look/lights';
import { map } from '../maps/current';
import { palette } from '../look/palette';
import { skyTint } from '../look/skytint';
import { groundHeight, leanToSun, noiseTex } from './ground';
import { heightAt, insideMap, pools } from './height';

type N = any;

const water = map.water!;

/** The lake. Its depth is known from the height map, so shallows and shoreline need no depth buffer. */
export function createWater(scene: Scene, hideFromReflection: () => Object3D[], simple: (on: boolean) => void) {
  const mirror = reflector({ resolutionScale: 0.5, bounces: false }) as N;
  mirror.target.rotateX(-Math.PI / 2);
  scene.add(mirror.target);

  // Grass is too small to matter in the reflection and expensive to draw twice.
  const base = mirror.reflector, original = base.updateBefore.bind(base);
  base.updateBefore = (frame: unknown) => {
    if (base.skip) return;
    const hidden = hideFromReflection().filter((o) => o.visible);
    hidden.forEach((o) => { o.visible = false; }); if (!base.full) simple(true);
    const result = original(frame);
    simple(false);
    hidden.forEach((o) => { o.visible = true; });
    return result;
  };

  const m = water.frozen ? iceMaterial(mirror) : new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  if (!water.frozen) m.colorNode = Fn(() => {
    const p = positionWorld as N, depth = groundHeight(p.xz).negate().add(water.level).toVar() as N;
    const a = texture(noiseTex, p.xz.div(19).add(vec2(0.012, 0.007).mul(time))) as N, b = texture(noiseTex, p.xz.div(11).sub(vec2(0.009, 0.014).mul(time))) as N;
    const slope = vec2(a.g.sub(b.b), a.b.sub(b.g)).toVar() as N;
    const eye = normalize(cameraPosition.sub(p)) as N;
    const dist = cameraPosition.sub(p).length() as N;
    const calm = smoothstep(700, 20, dist).mul(0.75).add(0.25) as N;
    const n = normalize(vec3(slope.x.mul(0.16).mul(calm), 1, slope.y.mul(0.16).mul(calm))) as N;

    // milky water: its own colour first, the mirror only at a low angle
    const body = mix(palette.waterShallow, palette.waterDeep, float(1).sub(exp(depth.div(-3.4)))).mul(a.b.sub(0.5).mul(0.12).add(1)).mul(daylight) as N;
    mirror.uvNode = mirror.uvNode.add(slope.mul(vec2(0.03, 0.055)).mul(calm));
    const fresnel = float(0.04).add(max(dot(eye, n), 0).oneMinus().pow(4).mul(0.62)) as N;
    let c: N = mix(body, mirror.rgb.min(1.05), fresnel);

    // the sun breaks into many small glints: a fine, fast ripple decides where, the broad one how many
    const f1 = texture(noiseTex, p.xz.div(3.1).add(vec2(0.05, 0.03).mul(time))) as N, f2 = texture(noiseTex, p.xz.div(2.3).sub(vec2(0.04, 0.06).mul(time))) as N;
    const fine = vec2(f1.b.sub(f2.g), f1.a.sub(f2.b)) as N;
    const r = reflect(eye.negate(), normalize(vec3(slope.x.mul(0.2).add(fine.x.mul(0.55)), 1, slope.y.mul(0.2).add(fine.y.mul(0.55))))) as N;
    const glint = smoothstep(0.9965, 0.9990, dot(r, sunNode)) as N;
    c = c.add(palette.fogSun.mul(glint.mul(0.6).mul(daylight)));

    // foam hugs whatever breaks the surface: the shore, rocks, and the truck. The gap to what lies behind tells how close it is.
    const gap = (linearDepth(viewportDepthTexture(screenUV)) as N).sub(linearDepth()).mul(cameraFar.sub(cameraNear)) as N;
    const near = depth.min(gap.mul(eye.y.max(0.12))).max(0).toVar() as N;
    // Shallow is not enough: a stone just under the surface would turn white all over. How steeply it gets deeper tells how far off the edge itself is.
    const px = dFdx(p.xz).toVar() as N, py = dFdy(p.xz).toVar() as N, nx = dFdx(near) as N, ny = dFdy(near) as N, det = px.x.mul(py.y).sub(px.y.mul(py.x)) as N;
    const steep = vec2(nx.mul(py.y).sub(ny.mul(px.y)), ny.mul(px.x).sub(nx.mul(py.x))).length().div(det.abs().max(1e-6)) as N;
    const edge = near.max(near.div(steep.max(0.02)).mul(0.45)) as N;
    const lap = edge.add(a.a.sub(0.5).mul(0.12)).add(time.mul(0.7).add(a.r.mul(9)).sin().mul(0.03)) as N;
    const foam = smoothstep(0.15, 0.08, lap).mul(smoothstep(0.36, 0.52, b.b).mul(0.85).add(0.15)).add(smoothstep(0.07, 0.0, lap.sub(0.36).abs()).mul(smoothstep(0.52, 0.60, b.g)).mul(smoothstep(0.05, 0.12, near)).mul(0.6)).min(1) as N;
    c = mix(c, vec3(1.0, 0.99, 0.97).mul(daylight.mul(0.85).add(0.15)), foam.mul(0.8));
    return vec4(c, smoothstep(0.0, 0.05, near).mul(smoothstep(0.0, 1.1, near).mul(0.45).add(0.55)));
  })();

  const mesh = new Mesh(new PlaneGeometry(water.width, water.depth), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(water.x, water.level, water.z);
  mesh.receiveShadow = !!water.frozen;
  scene.add(mesh);

  // Behind a hill the lake still costs a whole second picture for its reflection. So look for it: points on the water, each tried
  // now and then with a line from the camera over the land. Lines may pass a little below the ground, so it never comes too late.
  const spots: Vector3[] = [], STEP = 9, across = Math.floor(water.width / STEP), along = Math.floor(water.depth / STEP);
  for (let i = 0; i <= across; i++) for (let j = 0; j <= along; j++) {
    const x = water.x - water.width / 2 + 2 + i * STEP, z = water.z - water.depth / 2 + 2 + j * STEP;
    if ((insideMap(x, z) || (i % 5 === 0 && j % 5 === 0)) && heightAt(x, z) < water.level) spots.push(new Vector3(x, water.level, z)); // far out a few will do
  }
  const clear = (e: Vector3, p: Vector3) => {
    const d = e.distanceTo(p), n = Math.min(40, Math.ceil(d / 6));
    for (let i = 1; i < n; i++) { const t = (i / n) ** 1.4; if (heightAt(e.x + (p.x - e.x) * t, e.z + (p.z - e.z) * t) > e.y + (p.y - e.y) * t + 1.2) return false; }
    return true;
  };
  const before = new Vector3(1e9, 0, 0);
  let turn = 0, found = 0, clock = 0;
  return { mesh, mirror, /** Shows the lake only while some of it is in sight. */ look(eye: Vector3, frustum: Frustum) {
    clock++;
    const jump = before.distanceTo(eye) > 5, tries = jump ? spots.length : Math.ceil(spots.length / 12); before.copy(eye);
    if (jump) found = -99;
    for (let i = 0; i < tries; i++) { const p = spots[(turn = (turn + 1) % spots.length)]; if (frustum.containsPoint(p) && clear(eye, p)) { found = clock; if (jump) break; } }
    mesh.visible = clock - found < 30 || !spots.length;
  } };
}

/** Black ice under drifts of snow, with cracks that catch the light. Lit like the ground, so it dims at night and takes shadows. */
function iceMaterial(mirror: N) {
  const m = new MeshLambertNodeMaterial();
  const surface = Fn(() => {
    const p = positionWorld as N, depth = groundHeight(p.xz).negate().add(water.level).toVar() as N;
    // three fields turned against each other, so no tile lines up with the next
    const turned = vec2(p.x.mul(0.81).add(p.z.mul(0.59)), p.z.mul(0.81).sub(p.x.mul(0.59))) as N;
    const a = texture(noiseTex, p.xz.div(47)) as N, b = texture(noiseTex, turned.div(13)) as N, c = texture(noiseTex, p.xz.div(3.7)) as N, wide = texture(noiseTex, turned.div(163)) as N;
    const body = mix(palette.waterShallow, palette.waterDeep, smoothstep(0.1, 4, depth.add(b.b.sub(0.5).mul(2)))) as N;
    // cracks are where two noise fields cross their middle value
    const crack = (n: N, w: number) => smoothstep(w, 0, n.sub(0.5).abs()) as N;
    const cracks = max(crack(a.b.add(c.b.sub(0.5).mul(0.05)), 0.004), crack(b.g.add(c.g.sub(0.5).mul(0.06)), 0.010).mul(0.5)) as N;
    const drift = smoothstep(0.50, 0.66, a.g.mul(0.45).add(b.b.mul(0.3)).add(wide.g.mul(0.25)).add(wide.b.sub(0.5).mul(0.35)).add(smoothstep(0.7, 0.0, depth).mul(0.4))) as N;
    return vec4(mix(mix(body, palette.fieldA, cracks.mul(0.6)), palette.fieldA.mul(0.93), drift), drift);
  })().toVar() as N;
  const eye = normalize(cameraPosition.sub(positionWorld)) as N;
  const fresnel = float(0.10).add(max(eye.y, 0).oneMinus().pow(4).mul(0.6)).mul(surface.w.oneMinus()) as N;
  const ripple = texture(noiseTex, (positionWorld as N).xz.div(3.7)) as N;
  mirror.uvNode = mirror.uvNode.add(vec2(ripple.g.sub(0.5), ripple.b.sub(0.5)).mul(0.012));
  m.colorNode = surface.xyz.mul(fresnel.oneMinus());
  m.normalNode = (cameraViewMatrix as N).transformDirection(leanToSun(vec3(0, 1, 0))) as N;
  m.emissiveNode = mirror.rgb.min(1.05).mul(fresnel); // what it mirrors is already lit
  return m;
}

/** Standing water in the holes along the way: brown, still, and only as clear as it is shallow. One material for all of them. */
export function createPools(scene: Scene): Mesh[] {
  if (!pools.length) return [];
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.colorNode = Fn(() => {
    const p = positionWorld as N, depth = p.y.sub(groundHeight(p.xz)).toVar() as N;
    const a = texture(noiseTex, p.xz.div(7).add(vec2(0.010, 0.006).mul(time))) as N, b = texture(noiseTex, p.xz.div(4.3).sub(vec2(0.008, 0.012).mul(time))) as N;
    const slope = vec2(a.g.sub(b.b), a.b.sub(b.g)) as N, eye = normalize(cameraPosition.sub(p)) as N;
    const n = normalize(vec3(slope.x.mul(0.10), 1, slope.y.mul(0.10))) as N;
    const silt = (map.pool === undefined ? mix(palette.dirt.mul(0.62), palette.waterDeep.mul(0.8), 0.34) : color(map.pool)) as N;
    const body = mix(silt.mul(1.1), silt.mul(0.5), smoothstep(0, 0.55, depth)).mul(daylight) as N;
    const fresnel = float(0.04).add(max(dot(eye, n), 0).oneMinus().pow(4).mul(0.6)) as N;
    let c: N = mix(body, skyTint(reflect(eye.negate(), n)), fresnel);
    const gap = (linearDepth(viewportDepthTexture(screenUV)) as N).sub(linearDepth()).mul(cameraFar.sub(cameraNear)) as N;
    const near = depth.min(gap.mul(eye.y.max(0.12))).max(0) as N;
    c = mix(c, vec3(1, 0.98, 0.94).mul(daylight), smoothstep(0.03, 0.0, near.add(a.a.sub(0.5).mul(0.05)).sub(0.03).abs()).mul(0.22));
    return vec4(c, smoothstep(0.0, 0.05, near).mul(smoothstep(0.0, 0.4, near).mul(0.35).add(0.6)));
  })();
  return pools.map((p) => {
    const mesh = new Mesh(new PlaneGeometry(p.b * 2 + 0.6, p.a * 2 + 0.6).rotateX(-Math.PI / 2), m);
    mesh.position.set(p.x, p.water, p.z); mesh.rotation.y = p.turn; mesh.renderOrder = 1;
    scene.add(mesh);
    return mesh;
  });
}
