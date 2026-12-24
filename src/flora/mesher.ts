import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three/webgpu';

/** What the foliage material needs to know about a vertex. */
export interface Plant {
  /** 1 on leaves and needles, 0 on wood: only leaves take the instance colour and let light through. */
  leaf: number;
  /** How far the wind pushes this vertex, in metres. */
  sway: number;
  /** Extra fast shiver, in metres. */
  flutter: number;
  /** Random per leaf, 0 to 1, so neighbours shiver out of step. */
  phase: number;
}

export const WOOD: Plant = { leaf: 0, sway: 0, flutter: 0, phase: 0 };

/** Grows an indexed geometry vertex by vertex. */
export class Mesher {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private pla: number[] = [];
  private idx: number[] = [];

  get triangles() { return this.idx.length / 3; }

  vertex(p: Vector3, n: Vector3, c: Color, plant: Plant) {
    this.pos.push(p.x, p.y, p.z);
    const l = n.length() || 1;
    this.nor.push(n.x / l, n.y / l, n.z / l);
    this.col.push(c.r, c.g, c.b);
    this.pla.push(plant.leaf, plant.sway, plant.flutter, plant.phase);
    return this.pos.length / 3 - 1;
  }

  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }

  /** Sets the wind from height, so trunk and leaves of one tree always move together. */
  build(sway: (y: number) => number): BufferGeometry {
    for (let i = 0; i < this.pos.length / 3; i++) this.pla[i * 4 + 1] = sway(Math.max(0, this.pos[i * 3 + 1]));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('plant', new BufferAttribute(new Float32Array(this.pla), 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

export interface TubePoint { p: Vector3; r: number; c: Color }

const X = new Vector3(1, 0, 0);

/** A tapering tube through the points: trunks and limbs. */
export function tube(m: Mesher, pts: TubePoint[], sides: number) {
  const rings: number[][] = [];
  const t = new Vector3(), u = new Vector3(), v = new Vector3(), n = new Vector3(), p = new Vector3();
  pts.forEach((pt, i) => {
    t.copy(pts[Math.min(i + 1, pts.length - 1)].p).sub(pts[Math.max(i - 1, 0)].p).normalize();
    u.copy(X).addScaledVector(t, -X.dot(t)).normalize();
    v.crossVectors(u, t);
    const ring: number[] = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      n.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      ring.push(m.vertex(p.copy(pt.p).addScaledVector(n, pt.r), n, pt.c, WOOD));
    }
    rings.push(ring);
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides, a = rings[i][k], b = rings[i][l], c = rings[i + 1][l], d = rings[i + 1][k];
    m.tri(a, c, b);
    m.tri(a, d, c);
  }
}

/** One ring of a column: radius and colour by angle, so roots, ribs and bark bands can stand out of a trunk. */
export interface Ring { p: Vector3; r: (a: number) => number; c: (a: number) => Color }

/** A nearly upright trunk with a free cross section. `cap` closes the top with that colour. */
export function column(m: Mesher, rings: Ring[], sides: number, plant: Plant = WOOD, cap?: Color) {
  const at = rings.map((q) => Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * Math.PI * 2, r = q.r(a);
    return new Vector3(q.p.x + Math.cos(a) * r, q.p.y, q.p.z + Math.sin(a) * r);
  }));
  const along = new Vector3(), up = new Vector3(), n = new Vector3();
  const ids = at.map((ring, i) => ring.map((p, k) => {
    along.subVectors(ring[(k + 1) % sides], ring[(k + sides - 1) % sides]);
    up.subVectors(at[Math.min(i + 1, at.length - 1)][k], at[Math.max(i - 1, 0)][k]);
    return m.vertex(p, n.crossVectors(up, along), rings[i].c((k / sides) * Math.PI * 2), plant);
  }));
  for (let i = 0; i + 1 < ids.length; i++) for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides;
    m.tri(ids[i][k], ids[i + 1][l], ids[i][l]);
    m.tri(ids[i][k], ids[i + 1][k], ids[i + 1][l]);
  }
  if (!cap) return;
  const up1 = new Vector3(0, 1, 0), end = at.length - 1;
  const mid = m.vertex(rings[end].p, up1, cap, plant), rim = at[end].map((p) => m.vertex(p, up1, cap, plant));
  rim.forEach((v, k) => m.tri(mid, rim[(k + 1) % sides], v));
}
