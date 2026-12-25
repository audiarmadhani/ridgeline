import { Vector3 } from 'three/webgpu';
import { Rng } from './rng';

/** One convex stone: planes cut out of an ellipsoid. All of them contain the origin. */
interface Stone { planes: { n: Vector3; d: number }[]; hull: Vector3 }

/**
 * A rock is a union of stones, seen from the origin: every direction hits the surface exactly once.
 * That one function gives the mesh, its normals and the collision distance, so they always agree.
 *
 * It works on 1 / distance. A plane is then linear in the direction, "outermost of the cuts" is a max and
 * "union of stones" is a min. The polynomial smooth max is exactly the plain max away from an edge, so
 * facets stay perfectly flat and only the edges get rounded.
 */
export class RockShape {
  constructor(private stones: Stone[], private bevel: number, private crease: number) {}

  radiusAt(dir: Vector3) {
    const l = Math.sqrt(dir.x * dir.x + dir.y * dir.y + dir.z * dir.z) || 1, x = dir.x / l, y = dir.y / l, z = dir.z / l;
    let rock = Infinity;
    for (const s of this.stones) {
      const a = x / s.hull.x, b = y / s.hull.y, c = z / s.hull.z;
      let g = Math.sqrt(a * a + b * b + c * c);
      for (const { n, d } of s.planes) g = smax(g, (n.x * x + n.y * y + n.z * z) / d, this.bevel);
      rock = rock === Infinity ? g : -smax(-rock, -g, this.crease);
    }
    return 1 / rock;
  }

  /** Surface normal along a direction, from the surface itself. */
  normalAt(dir: Vector3, out: Vector3) {
    const u = A.set(Math.abs(dir.y) < 0.9 ? 0 : 1, Math.abs(dir.y) < 0.9 ? 1 : 0, 0).cross(dir).normalize(), v = B.copy(dir).cross(u);
    const e = 0.004;
    const p = (a: number, b: number, o: Vector3) => { o.copy(dir).addScaledVector(u, a).addScaledVector(v, b).normalize(); return o.multiplyScalar(this.radiusAt(o)); };
    p(e, 0, C).sub(p(-e, 0, D));
    p(0, e, E).sub(p(0, -e, D));
    return out.crossVectors(C, E).normalize();
  }
}

const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), E = new Vector3();

function smax(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

export interface StoneSpec {
  /** Half sizes. */
  size: [number, number, number];
  /** Middle of the stone relative to the origin at ground level. */
  at?: [number, number, number];
  /** 'block' cuts six sides plus chipped corners, 'boulder' cuts at random all round. */
  cut: 'block' | 'boulder';
  cuts: number;
  /** Degrees the sides lean away from square. */
  skew?: number;
  /** Turn around the vertical, degrees. */
  turn?: number;
}

export function stone(s: StoneSpec, rng: Rng): Stone {
  const [a, b, c] = s.size, at = new Vector3(...(s.at ?? [0, 0, 0])), turn = ((s.turn ?? 0) * Math.PI) / 180;
  const up = new Vector3(0, 1, 0), planes: Stone['planes'] = [];
  const cut = (n: Vector3, d: number) => {
    n.normalize().applyAxisAngle(up, turn);
    // Move the plane from the middle of the stone to the origin of the rock.
    planes.push({ n, d: Math.max(0.08, d + n.dot(at)) });
  };
  const oval = (n: Vector3) => Math.hypot(n.x * a, n.y * b, n.z * c);
  if (s.cut === 'block') {
    const k = Math.tan(((s.skew ?? 8) * Math.PI) / 180);
    for (const [x, y, z, d] of [[1, 0, 0, a], [-1, 0, 0, a], [0, 1, 0, b], [0, -1, 0, b], [0, 0, 1, c], [0, 0, -1, c]]) {
      cut(new Vector3(x + rng.jitter(k), y + rng.jitter(k), z + rng.jitter(k)), d * rng.range(0.92, 1.05));
    }
    for (let i = 0; i < s.cuts; i++) {
      // Chips across edges and corners, never quite touching the middle of a face.
      const n = new Vector3(rng.jitter(1), rng.range(-0.1, 1), rng.jitter(1)).normalize();
      const corner = Math.abs(n.x) * a + Math.abs(n.y) * b + Math.abs(n.z) * c;
      cut(n, corner * rng.range(0.66, 0.84));
    }
  } else {
    const flip = rng.next() * 6.28;
    for (let i = 0; i < s.cuts; i++) {
      const y = 1 - ((i + 0.5) / s.cuts) * 1.6, an = i * 2.39996 + flip + rng.jitter(0.5), h = Math.sqrt(Math.max(0, 1 - y * y));
      const n = new Vector3(Math.cos(an) * h, y + rng.jitter(0.12), Math.sin(an) * h).normalize();
      cut(n, oval(n) * rng.range(0.74, 0.96));
    }
  }
  const reach = Math.hypot(at.x, at.y, at.z), grow = s.cut === 'block' ? 1.55 : 1.08;
  return { planes, hull: new Vector3(a * grow + reach, b * grow + reach, c * grow + reach) };
}
