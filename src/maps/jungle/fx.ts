import { AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, PlaneGeometry, Vector3 } from 'three/webgpu';
import { Fn, attribute, cameraPosition, cross, float, fract, hash, instancedBufferAttribute, mix, normalize, positionWorld, smoothstep, texture, time, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { daylight, sunDirection } from '../../look/lights';
import { palette } from '../../look/palette';
import { groundHeight, noiseTex } from '../../world/ground';
import { flatness, HALF, heightAt } from '../../world/height';
import { lerp, smooth } from '../../world/noise';

type N = any;
const tex = (at: N): N => texture(noiseTex, at) as N;
/** Metres the drawn point hangs above the land. (A depth texture cannot be used here: these are also drawn in the river's reflection.) */
const above = () => { const p = positionWorld as N, out = smoothstep(HALF - 40, HALF - 2, p.x.abs().max(p.z.abs())) as N; return p.y.sub(groundHeight(p.xz)).add(out.mul(60)) as N; };

/**
 * Running water laid over the land along a line of points: a waterfall where it is steep, a stream where it is not.
 * Down a cliff it lies `lift` metres off the slope, so bumps do not poke through. On gentle ground it is level from bank to bank and
 * wider than the water should be: the land cuts its edge, and it fades out where it gets shallow.
 */
export function createRibbon(points: [number, number][], width: (t: number) => number, lift: number, speed: number, { level = 0.03, muddy = 0 } = {}) {
  const rows: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7);
    for (let k = 0; k < n; k++) rows.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]);
  }
  rows.push(points[points.length - 1]);
  // round off the corners
  for (let pass = 0; pass < 8; pass++) for (let i = 1; i < rows.length - 1; i++) rows[i] = [(rows[i - 1][0] + 2 * rows[i][0] + rows[i + 1][0]) / 4, (rows[i - 1][1] + 2 * rows[i][1] + rows[i + 1][1]) / 4];
  // the surface only ever falls, so water stands behind whatever crosses its bed, like the way at its ford
  const bed = rows.map(([x, z]) => heightAt(x, z)), top = bed.map((y) => Math.max(level, y + 0.1));
  for (let i = rows.length - 2; i >= 0; i--) top[i] = Math.max(top[i], Math.min(top[i + 1], bed[i] + 0.45));
  const COLS = 8, pos: number[] = [], uvs: number[] = [], steep: number[] = [], idx: number[] = [];
  let along = 0;
  rows.forEach(([x, z], i) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    const p = Math.max(0, i - 3), q = Math.min(rows.length - 1, i + 3), grade = Math.abs(bed[p] - bed[q]) / (Math.hypot(rows[q][0] - rows[p][0], rows[q][1] - rows[p][1]) || 1), fall = smooth(0.2, 0.5, grade), w = width(i / (rows.length - 1)) * lerp(2, 1, fall);
    if (i) along += Math.hypot(x - rows[i - 1][0], heightAt(x, z) - heightAt(rows[i - 1][0], rows[i - 1][1]), z - rows[i - 1][1]);
    for (let c = 0; c <= COLS; c++) {
      const s = (c / COLS - 0.5) * w, px = x - dz * s, pz = z + dx * s, e = 1.2;
      const nx = heightAt(px - e, pz) - heightAt(px + e, pz), nz = heightAt(px, pz - e) - heightAt(px, pz + e), nl = Math.hypot(nx, 2 * e, nz), f = flatness(px, pz, 1.5);
      const off = lift * lerp(1, 0.35, f) * fall;
      pos.push(px + (nx / nl) * off, lerp(top[i], Math.max(level, heightAt(px, pz)) + ((2 * e) / nl) * off, fall), pz + (nz / nl) * off);
      uvs.push(s, along); steep.push((1 - f) * fall);
      if (i && c) { const k = i * (COLS + 1) + c; idx.push(k, k - 1, k - COLS - 2, k, k - COLS - 2, k - COLS - 1); }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setAttribute('across', new BufferAttribute(new Float32Array(steep.map((_, i) => ((i % (COLS + 1)) / COLS) * 2 - 1)), 1));
  g.setAttribute('steep', new BufferAttribute(new Float32Array(steep), 1));
  g.setIndex(idx);
  return flowing(g, along, speed, muddy);
}

/**
 * Water falling free through the air: a sheet along a line of points, each x, height above zero, z. It starts at the lip and ends in the pool.
 */
export function createFall(points: [number, number, number][], width: (t: number) => number, speed: number) {
  const rows: Vector3[] = [], v = points.map((p) => new Vector3(...p)), curve = new CatmullRomCurve3(v, false, 'centripetal'), n = Math.max(12, Math.ceil(curve.getLength() / 0.9));
  for (let i = 0; i <= n; i++) rows.push(curve.getPointAt(i / n));
  const out = new Vector3().subVectors(v[v.length - 1], v[0]).setY(0).normalize(), side = new Vector3(-out.z, 0, out.x);
  const COLS = 10, pos: number[] = [], uvs: number[] = [], across: number[] = [], steep: number[] = [], idx: number[] = [];
  let along = 0;
  rows.forEach((p, i) => {
    if (i) along += p.distanceTo(rows[i - 1]);
    const t = i / n, w = width(t);
    for (let c = 0; c <= COLS; c++) {
      const k = (c / COLS) * 2 - 1, s = (k * w) / 2, bulge = 0.10 * w * (1 - k * k); // the sheet bows outward a little
      pos.push(p.x + side.x * s + out.x * bulge * t, p.y, p.z + side.z * s + out.z * bulge * t);
      uvs.push(s, along); across.push(k); steep.push(0.6);
      if (i && c) { const q = i * (COLS + 1) + c; idx.push(q, q - 1, q - COLS - 2, q, q - COLS - 2, q - COLS - 1); }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  g.setAttribute('across', new BufferAttribute(new Float32Array(across), 1)); g.setAttribute('steep', new BufferAttribute(new Float32Array(steep), 1));
  g.setIndex(idx);
  return flowing(g, along, speed, 0);
}

function flowing(g: BufferGeometry, total: number, speed: number, muddy: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  m.colorNode = Fn(() => {
    const p = uv() as N, fall = smoothstep(0.12, 0.45, attribute('steep', 'float') as N) as N, across = (attribute('across', 'float') as N).abs() as N;
    const run = time.mul(speed) as N;
    // long falling threads, broken by broad pulses; short ripples where it only runs
    const ripple = tex(vec2(p.x.div(4.7), p.y.sub(run.mul(0.5)).div(17))).b as N;
    const thread = mix(ripple, tex(vec2(p.x.div(5.5), p.y.sub(run.mul(1.7)).div(110))).a.mul(0.55).add(tex(vec2(p.x.div(2.6).add(0.4), p.y.sub(run.mul(2.2)).div(76))).b.mul(0.45)), fall) as N;
    const pulse = tex(vec2(p.x.div(26), p.y.sub(run).div(31))).g as N;
    const white = smoothstep(0.44, 0.60, thread.add(pulse.sub(0.5).mul(0.35)).add(fall.mul(0.05))) as N;
    const calm = mix(mix(palette.waterShallow, palette.waterDeep, 0.55), palette.dirt.mul(0.75), muddy) as N;
    const c = mix(calm, mix(vec3(0.94, 1, 0.98), palette.shore.mul(1.15), muddy * 0.7), white.mul(mix(0.12, 0.92, fall))).mul(daylight.mul(0.85).add(0.15)) as N;
    const edge = smoothstep(1.0, 0.7, across.add(thread.sub(0.5).mul(1.1)).add(pulse.sub(0.5).mul(0.5))) as N;
    // a stream ends where it gets shallow, with a thin broken line of foam, and gives way to the river
    const deep = above() as N, shore = smoothstep(0.0, 0.1, deep.add(ripple.sub(0.5).mul(0.07))).mul(smoothstep(1.0, 0.75, across)) as N, body = mix(0.42, 0.82, smoothstep(0.02, 0.3, deep)) as N;
    const calmer = shore.mul(body).mul(smoothstep(-0.5, -0.05, (positionWorld as N).y.sub(deep))) as N;
    const foam = smoothstep(0.045, 0.0, deep.add(ripple.sub(0.5).mul(0.07)).sub(0.05).abs()).mul(smoothstep(0.42, 0.6, pulse.add(thread).mul(0.5))).mul(fall.oneMinus()).mul(0.6) as N;
    return vec4(mix(c, vec3(0.94, 1, 0.98).mul(daylight.mul(0.85).add(0.15)), foam), edge.mul(mix(calmer.max(foam.mul(shore)), mix(0.62, 0.94, white), fall)).mul(smoothstep(0, Math.min(3, total * 0.1), p.y)).mul(smoothstep(total, total - Math.min(9, total * 0.15), p.y)));
  })();
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 3;
  return mesh;
}

/** Rings where raindrops hit still water, 0..1. */
const rings = (xz: N): N => {
  const layer = (scale: number, shift: number) => {
    const p = xz.mul(scale).add(shift) as N, cell = p.floor() as N, id = cell.x.add(4000).add(cell.y.add(4000).mul(911)) as N, a = hash(id) as N, b = hash(id.add(77)) as N;
    const age = fract(time.mul(1.1).add(a)) as N, d = p.sub(cell).sub(0.5).sub(vec2(a.sub(0.5), b.sub(0.5)).mul(0.36)).length() as N;
    return smoothstep(0.055, 0.0, d.sub(age.mul(0.32)).abs()).mul(age.oneMinus()) as N;
  };
  return layer(1.7, 0).add(layer(2.6, 31.7)).add(layer(1.1, 12.3).mul(0.8)).min(1) as N;
};

/** Rain rings on open water, close to the camera. */
export function createRainRings(x: number, z: number, width: number, depth: number, level: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  m.colorNode = Fn(() => {
    const p = positionWorld as N, d = cameraPosition.sub(p).length() as N;
    return vec4(vec3(0.9, 1, 0.98).mul(daylight.mul(0.8).add(0.2)), rings(p.xz).mul(smoothstep(55, 12, d)).mul(0.5));
  })();
  const mesh = new Mesh(new PlaneGeometry(width, depth), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, level, z); mesh.renderOrder = 4;
  return mesh;
}

export interface Puff { x: number; y: number; z: number; w: number; h: number; a: number }
/** Low cloud: wide soft cards that always face the camera and dissolve where they meet the land. One draw. */
export function createMist(puffs: Puff[], drift = 1) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = puffs.length;
  const at = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(puffs.flatMap((p) => [p.x, p.y, p.z, p.a])), 4), 'vec4') as N;
  const size = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(puffs.flatMap((p, i) => [p.w, p.h, (i * 0.618) % 1])), 3), 'vec3') as N;
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false });
  const v = varying(vec4(0) as any, 'mCorner') as N, seed = varying(float(0) as any, 'mSeed') as N;
  m.positionNode = Fn(() => {
    const c = attribute('position', 'vec3') as N, centre = at.xyz.add(vec3(time.mul(0.05).add(size.z.mul(30)).sin().mul(14 * drift), 0, 0)).toVar() as N;
    const to = centre.sub(cameraPosition) as N, side = normalize(cross(vec3(0, 1, 0), to)) as N;
    v.assign(vec4(c.x, c.y, at.w, to.length())); seed.assign(size.z);
    return centre.add(side.mul(c.x.mul(size.x))).add(vec3(0, c.y.mul(size.y), 0));
  })();
  m.colorNode = Fn(() => {
    const e = vec2(v.x, v.y) as N, n = tex(e.mul(vec2(0.42, 0.2)).add(vec2(seed.mul(7.3).add(time.mul(0.0018)), seed.mul(3.1)))) as N;
    const r = e.mul(2).length().add(n.g.sub(0.5).mul(0.9)).add(n.b.sub(0.5).mul(0.35)) as N;
    const soft = smoothstep(1.0, 0.15, r).mul(smoothstep(0.5, 0.30, e.x.abs())).mul(smoothstep(0.5, 0.34, e.y.abs())) as N;
    const near = smoothstep(14, 60, v.w) as N;
    const color = mix(palette.fogFar, palette.cloud, smoothstep(-0.25, 0.4, v.y).mul(0.75)) as N;
    return vec4(color, soft.mul(v.z).mul(near).mul(smoothstep(0.5, 16, above())));
  })();
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return mesh;
}

/** A liana slung between two points, sagging by `sag` metres. */
export interface Rope { a: [number, number, number]; b: [number, number, number]; sag: number; r: number }
export const ropeAt = ({ a, b, sag }: Rope, t: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)];

/** Hanging creepers: a thin cord each, hung with drop-shaped leaves. `points` are the upper ends relative to the mesh, with a length. `ropes` are the thick lianas they hang from. */
export function createVines(points: [number, number, number, number][], rnd: () => number, ropes: Rope[] = []) {
  const pos: number[] = [], col: number[] = [], sway: number[] = [], dark = new Color(0x2f5a2a), light = new Color(0x86b848), c = new Color();
  const tri = (a: number[], b: number[], d: number[], shade: number, s: number) => { c.copy(dark).lerp(light, shade); for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); sway.push(s); } };
  const bark = new Color(0x6a4f3a), mossy = new Color(0x557a35);
  for (const rope of ropes) {
    const n = 16, sides = 5, dir = new Vector3(rope.b[0] - rope.a[0], 0, rope.b[2] - rope.a[2]).normalize(), ring = (i: number, k: number) => {
      const p = ropeAt(rope, i / n), a = (k / sides) * 6.2832 + i * 0.5, r = rope.r * (1 + 0.18 * Math.sin(i * 2.1 + k)); // twisted as it grows
      return [p[0] - dir.z * Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + dir.x * Math.cos(a) * r];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) for (const t of [[ring(i, k), ring(i, k + 1), ring(i + 1, k + 1)], [ring(i, k), ring(i + 1, k + 1), ring(i + 1, k)]]) for (const p of t) { c.copy(bark).lerp(mossy, k === 1 || k === 2 ? 0.8 : 0.1); pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); sway.push(0); }
  }
  for (const [x, y, z, len] of points) {
    const w = 0.028, bend = (rnd() - 0.5) * 0.7, n = 6, turn = rnd() * 6.28, cx = Math.cos(turn) * w, cz = Math.sin(turn) * w;
    const p = (t: number) => [x + bend * t * t, y - len * t, z + bend * 0.6 * Math.sin(t * 3)];
    for (let i = 0; i < n; i++) {
      const a = p(i / n), b = p((i + 1) / n);
      for (const [ux, uz] of [[cx, cz], [-cz, cx]]) { tri([a[0] - ux, a[1], a[2] - uz], [a[0] + ux, a[1], a[2] + uz], [b[0] + ux, b[1], b[2] + uz], 0.25, i / n); tri([a[0] - ux, a[1], a[2] - uz], [b[0] + ux, b[1], b[2] + uz], [b[0] - ux, b[1], b[2] - uz], 0.25, i / n); }
    }
    for (let i = 0; i < len * 7; i++) {
      const t = 0.04 + 0.96 * rnd(), q = p(t), a = rnd() * 6.28, s = 0.12 + rnd() * 0.16, ox = Math.cos(a), oz = Math.sin(a), shade = 0.35 + rnd() * 0.65;
      const l = [q[0] + ox * s * 0.6 - oz * s * 0.5, q[1] - s * 0.3, q[2] + oz * s * 0.6 + ox * s * 0.5], r = [q[0] + ox * s * 0.6 + oz * s * 0.5, q[1] - s * 0.3, q[2] + oz * s * 0.6 - ox * s * 0.5];
      tri(q, l, r, shade, t); tri(l, [q[0] + ox * s, q[1] - s * 1.5, q[2] + oz * s], r, shade, t);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('sway', new BufferAttribute(new Float32Array(sway), 1));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.map((_, i) => [0.3, 0.9, 0.3][i % 3])), 3));
  const m = new MeshLambertNodeMaterial({ side: DoubleSide });
  m.colorNode = attribute('color', 'vec3') as N;
  m.positionNode = Fn(() => {
    const p = attribute('position', 'vec3') as N, s = attribute('sway', 'float') as N;
    return p.add(vec3(time.mul(1.1).add(p.x).sin(), 0, time.mul(0.8).add(p.z.mul(1.3)).sin()).mul(s.mul(s).mul(0.16)));
  })();
  const mesh = new Mesh(g, m);
  mesh.castShadow = true;
  return mesh;
}

/** Light falling through a gap in the canopy: soft slanted beams along the sun, from `y` upward, fainter under a low sun but never lying flat. One draw. */
export function createShafts(shafts: { x: number; y: number; z: number; length: number; width: number; a: number }[]) {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = shafts.length;
  const at = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(shafts.flatMap((s) => [s.x, s.y, s.z, s.a])), 4), 'vec4') as N;
  const size = instancedBufferAttribute(new InstancedBufferAttribute(new Float32Array(shafts.flatMap((s, i) => [s.width, s.length, (i * 0.618) % 1])), 3), 'vec3') as N;
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, fog: false, blending: AdditiveBlending });
  const v = varying(vec4(0) as any, 'sCorner') as N, seed = varying(float(0) as any, 'sSeed') as N, sun = uniform(sunDirection) as N;
  m.positionNode = Fn(() => {
    const c = attribute('position', 'vec3') as N, flat = sun.xz.mul(0.6) as N, line = normalize(vec3(flat.x, sun.y.max(flat.length().mul(1.2)), flat.y)) as N, p = at.xyz.add(line.mul(c.y.mul(size.y))).toVar() as N;
    const to = p.sub(cameraPosition) as N;
    v.assign(vec4(c.x, c.y, at.w, to.length())); seed.assign(size.z);
    return p.add(normalize(cross(line, to)).mul(c.x.mul(size.x).mul(c.y.mul(-0.35).add(1.15))));
  })();
  m.colorNode = Fn(() => {
    const n = tex(vec2(v.x.mul(0.33).add(seed.mul(9.7)).add(time.mul(0.004)), seed)) as N; // streaks inside each beam, drifting
    const soft = smoothstep(0.5, 0.05, v.x.abs()).mul(smoothstep(0, 0.12, v.y)).mul(smoothstep(1, 0.45, v.y)) as N;
    const near = smoothstep(5, 18, v.w).mul(smoothstep(170, 70, v.w)) as N;
    return vec4(palette.sun.mul(daylight).mul(smoothstep(0.1, 0.6, sun.y).mul(0.55).add(0.45)), soft.mul(near).mul(v.z).mul(smoothstep(0.25, 0.7, n.b).mul(0.75).add(0.25)));
  })();
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  return mesh;
}
