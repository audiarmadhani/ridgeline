import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, type Material } from 'three/webgpu';
import { attribute, cameraPosition, dot, Fn, float, max, mix, normalize, positionWorld, reflect, smoothstep, texture, time, uv, vec2, vec3, vec4 } from 'three/tsl';
import { bar, plainMaterial, wood } from '../../landmarks/build';
import { daylight } from '../../look/lights';
import { skyTint } from '../../look/skytint';
import { box, Kit } from '../../truck/geo';
import { noiseTex } from '../../world/ground';
import { heightAt, pools } from '../../world/height';
import { noise, smooth } from '../../world/noise';
import { MELTS } from './land';

type N = any;

/** Open meltwater: turquoise where it is shallow, dark over the deep, with the sky in it at a low angle. `color` holds its own colour. */
function meltMaterial() {
  const m = new MeshBasicNodeMaterial({ side: 2 });
  m.colorNode = Fn(() => {
    const p = positionWorld as N, a = texture(noiseTex, p.xz.div(9).add(vec2(0.010, 0.006).mul(time))) as N, b = texture(noiseTex, p.xz.div(5.3).sub(vec2(0.008, 0.012).mul(time))) as N;
    const eye = normalize(cameraPosition.sub(p)) as N, n = (normalize as N)(vec3(a.g.sub(b.b).mul(0.12), 1, a.b.sub(b.g).mul(0.12))) as N;
    const fresnel = float(0.05).add(max(dot(eye, n), 0).oneMinus().pow(5).mul(0.42)) as N;
    const body = (attribute('color', 'vec3') as N).mul(a.b.sub(0.5).mul(0.2).add(1)).mul(daylight.mul(0.9).add(0.1)) as N;
    return vec4(mix(body, skyTint(reflect(eye.negate(), n)), fresnel) as N, 1);
  })();
  return m;
}

const SHALLOW = new Color(0x74dcdf), MID = new Color(0x2fa9c4), DEEP = new Color(0x166f97), RIME = new Color(0xe6f5fc);

/** Rounds of water, each given as rings of points from its middle outward with a colour per ring. */
class Sheets {
  private pos: number[] = [];
  private col: number[] = [];
  private idx: number[] = [];
  round(x: number, y: number, z: number, rings: { r: number; c: Color }[], at: (a: number, r: number) => [number, number], sides = 44) {
    const first = this.pos.length / 3;
    this.pos.push(x, y, z); this.col.push(rings[0].c.r, rings[0].c.g, rings[0].c.b);
    rings.forEach(({ r, c }) => { for (let k = 0; k < sides; k++) { const [px, pz] = at((k / sides) * Math.PI * 2, r); this.pos.push(px, y, pz); this.col.push(c.r, c.g, c.b); } });
    for (let k = 0; k < sides; k++) {
      const l = (k + 1) % sides;
      this.idx.push(first, first + 1 + l, first + 1 + k);
      for (let i = 0; i + 1 < rings.length; i++) { const a = first + 1 + i * sides, b = a + sides; this.idx.push(a + k, a + l, b + k, a + l, b + l, b + k); }
    }
  }
  /** A strip across `rows`, each a list of points with colours, all of the same length. */
  strip(rows: { x: number; y: number; z: number; c: Color }[][]) {
    const first = this.pos.length / 3, n = rows[0].length;
    for (const row of rows) for (const p of row) { this.pos.push(p.x, p.y, p.z); this.col.push(p.c.r, p.c.g, p.c.b); }
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < n; k++) { const a = first + i * n + k, b = a + n; this.idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  build(material: Material) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(this.idx);
    return new Mesh(g, material);
  }
}

/** Holes in the lake ice: middle and half sizes. */
export const HOLES = [{ x: 34, z: 104, rx: 15, rz: 7 }, { x: 62, z: 38, rx: 16, rz: 8 }, { x: -8, z: 8, rx: 11, rz: 5 }, { x: -78, z: 58, rx: 10, rz: 7 }, { x: 104, z: 76, rx: 11, rz: 6 }];
export const holeEdge = (o: { x: number; rx: number; rz: number }, a: number) => 1 + 0.2 * noise(Math.cos(a) * 1.6 + o.x, Math.sin(a) * 1.6 + o.rx) + 0.07 * noise(Math.cos(a) * 6 + o.x, Math.sin(a) * 6);

/** All the open water that is only there to be looked at, and the water in the lead, as one mesh. */
export function createMelt(lead: { x: number; z: number; turn: number; gap: number; reach: number }) {
  const s = new Sheets();
  // the ponds end where the land rises through them
  for (const o of MELTS) s.round(o.x, o.level, o.z, [{ r: 0.45, c: DEEP.clone().lerp(MID, 0.45) }, { r: 0.75, c: MID }, { r: 0.96, c: SHALLOW }, { r: 1.2, c: SHALLOW }], (a, r) => [o.x + Math.cos(a) * o.rx * r, o.z + Math.sin(a) * o.rz * r]);
  // a hole in the ice drops straight to the deep, with a rim of rime
  for (const o of HOLES) s.round(o.x, 0.045, o.z, [{ r: 0.5, c: DEEP }, { r: 0.88, c: MID }, { r: 0.955, c: SHALLOW }, { r: 0.965, c: RIME }, { r: 1.05, c: RIME }], (a, r) => { const e = holeEdge(o, a) * r; return [o.x + Math.cos(a) * o.rx * e, o.z + Math.sin(a) * o.rz * e]; });
  // the pools on the way get the same water: it lies a finger over the engine's own, which is brown
  for (const p of pools) { const sn = Math.sin(p.turn), cs = Math.cos(p.turn); s.round(p.x, p.water + 0.012, p.z, [{ r: 0.3, c: DEEP.clone().lerp(MID, 0.6) }, { r: 0.62, c: MID }, { r: 0.84, c: SHALLOW }, { r: 1.05, c: SHALLOW }], (a, r) => { const q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72, u = Math.sin(a), v = Math.cos(a), du = q(u) * p.a * r, dv = q(v) * p.b * r; return [p.x - du * sn + dv * cs, p.z - du * cs - dv * sn]; }); }
  const sin = Math.sin(lead.turn), cos = Math.cos(lead.turn), rows = [];
  for (let b = -lead.reach; b <= lead.reach; b += 1.5) {
    const w = (lead.gap + 0.9) * Math.sqrt(Math.max(0.0004, 1 - Math.abs(b / lead.reach) ** 5)) + 0.4 * noise(b / 3, 1.5);
    rows.push([[-1, RIME], [-0.93, SHALLOW], [-0.6, MID], [0, DEEP], [0.6, MID], [0.93, SHALLOW], [1, RIME]].map(([k, c]) => { const a = (k as number) * w; return { x: lead.x - a * sin + b * cos, y: 0.045, z: lead.z - a * cos - b * sin, c: c as Color }; }));
  }
  s.strip(rows);
  return s.build(meltMaterial());
}

/** Old tyre marks: two shallow blue lines pressed into the snow, drawn a finger above it. Breaks where the list has a gap. */
export function createTracks(runs: { x: number; z: number; turn: number }[][]) {
  const pos: number[] = [], alpha: number[] = [], idx: number[] = [];
  for (const run of runs) for (const side of [-1, 1]) {
    const first = pos.length / 3;
    run.forEach((p, i) => {
      const wander = 0.22 * noise(i / 17, 3.1), cos = Math.cos(p.turn), sin = Math.sin(p.turn), ends = Math.min(1, i / 6, (run.length - 1 - i) / 6);
      for (const [o, a] of [[-0.24, 0], [-0.15, 1], [0.15, 1], [0.24, 0]]) {
        const v = side * 0.78 + wander + o, x = p.x + v * cos, z = p.z - v * sin;
        pos.push(x, heightAt(x, z) + 0.035, z); alpha.push(a * ends * smooth(-0.75, -0.1, noise(i / 11, side * 4 + 9)));
      }
      if (i) for (let k = 0; k < 3; k++) { const a = first + (i - 1) * 4 + k, b = a + 4; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('alpha', new BufferAttribute(new Float32Array(alpha), 1));
  g.setIndex(idx);
  const m = new MeshLambertNodeMaterial({ color: 0x9ccbea, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: 2 });
  m.opacityNode = (attribute('alpha', 'float') as N).mul(0.72);
  const mesh = new Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

/** Wands with a red flag that mark the way over ice and snow, all in one draw. */
export function createWands(at: { x: number; y: number; z: number; turn: number }[]) {
  const kit = new Kit();
  kit.add(bar([0, -0.5, 0], [0, 1.75, 0], 0.032, 6), { color: wood.beam });
  kit.add(box(0.5, 0.3, 0.018, 0.005).move(0.27, 1.55, 0), { color: wood.red });
  const mesh = new InstancedMesh(kit.build(), plainMaterial(), at.length), m = new Matrix4(), lean = new Matrix4();
  at.forEach((p, i) => mesh.setMatrixAt(i, m.makeRotationY(p.turn).multiply(lean.makeRotationZ(0.08 * Math.sin(i * 2.3))).setPosition(p.x, p.y, p.z)));
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return mesh;
}

/** Lamplight from the cabin on the snow before its door. Faint by day, warm once the sun is low. */
export function createGlow(radius: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const d = (uv() as N).sub(0.5).length().mul(2) as N;
  m.colorNode = vec4(vec3(1.0, 0.55, 0.22).mul(smoothstep(1, 0, d).pow(1.6)).mul(float(1.18).sub(daylight)).mul(0.85), 1);
  m.fog = false;
  return new Mesh(new CircleGeometry(radius, 40).rotateX(-Math.PI / 2), m);
}
