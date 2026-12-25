import { Color, Vector3 } from 'three/webgpu';
import { Mesher, WOOD } from './mesher';
import { clamp01, lerp, Rng, smooth } from './rng';

/** An ellipsoid of leaves. A crown or a bush is a handful of these overlapping. */
export interface Clump { c: Vector3; r: Vector3 }

export interface Leaves {
  count: number;
  /** Radius of a leaf disc in metres. */
  size: number;
  /** Fewest and most corners of a disc. */
  sides: [number, number];
  /** How much one leaf differs in brightness from the next. */
  contrast: number;
  /** How far leaves stray from the shell of their clump, as a share of its radius. This is what makes the edge airy. */
  loose: number;
  /** Length over width. 1 is round. */
  long?: number;
  /** Leaves with a stem and a tip that hangs down, instead of discs. As many triangles and as much area, so a crown stays as dense. */
  pointed?: boolean;
  /** Body inside each clump that closes the gaps between leaves. `tone` below 1 keeps it in the shade of its leaves. */
  body: { rings: number; sides: number; size: number; tone: number };
}

/** Multiplies the leaf colour: near white in the light, a deeper version of itself in the shade. */
export interface Shade { lit: Color; dim: Color }

const depthIn = (cl: Clump, p: Vector3) => Math.hypot((p.x - cl.c.x) / cl.r.x, (p.y - cl.c.y) / cl.r.y, (p.z - cl.c.z) / cl.r.z);

/**
 * Grows the leaves of a crown. Leaves are placed in an order that covers each clump evenly from the first one on, so a lod
 * with fewer, larger leaves is the same crown with every leaf after the first few hundred left out.
 */
export function crown(m: Mesher, clumps: Clump[], leaves: Leaves, shade: Shade, seed: number) {
  const lo = Math.min(...clumps.map((k) => k.c.y - k.r.y)), hi = Math.max(...clumps.map((k) => k.c.y + k.r.y));
  const mid = new Vector3();
  let mass = 0;
  for (const k of clumps) { const v = k.r.x * k.r.y * k.r.z; mid.addScaledVector(k.c, v); mass += v; }
  mid.divideScalar(mass);
  const wide = Math.max(...clumps.map((k) => Math.hypot(k.c.x - mid.x, k.c.z - mid.z) + k.r.x));

  const n = new Vector3(), round = new Vector3(), tone = new Color();
  /** Soft normal: partly the clump, partly the whole crown, so light falls over the tree in broad steps. */
  const soft = (dir: Vector3, p: Vector3) => {
    round.set((p.x - mid.x) / wide, ((p.y - mid.y) / (hi - lo)) * 2, (p.z - mid.z) / wide);
    return n.copy(dir).multiplyScalar(0.75).addScaledVector(round, 0.7).normalize();
  };
  /** 0 dark, 1 light. Tops of clumps are light, their undersides and the bottom of the crown dark. */
  const light = (dir: Vector3, p: Vector3) => smooth(-0.75, 0.6, dir.y) * 0.52 + smooth(lo, lerp(lo, hi, 0.85), p.y) * 0.48;
  const paint = (k: number, vary: number) => tone.copy(shade.dim).lerp(shade.lit, clamp01(k)).multiplyScalar(vary);

  const area = clumps.map((k) => k.r.x * k.r.y + k.r.y * k.r.z + k.r.x * k.r.z), total = area.reduce((a, b) => a + b);
  const dir = new Vector3(), p = new Vector3(), out = new Vector3(), along = new Vector3(), across = new Vector3(), q = new Vector3();
  clumps.forEach((k, ci) => {
    const rng = new Rng(seed * 100 + ci), step = rng.jitter(0.09);
    body(m, k, leaves.body, soft, (d, at) => paint(light(d, at) + step - (1 - leaves.body.tone) * 0.3, leaves.body.tone));

    const want = Math.round((leaves.count * area[ci]) / total), spin = rng.next() * 6.28;
    for (let i = 0, tries = 0; i < want && tries < want * 8; tries++) {
      // R2 low discrepancy sequence: even cover of the shell without rows or bald spots.
      const y = ((tries * 0.7548777 + 0.5) % 1) * 2 - 1, a = tries * 0.5698403 * Math.PI * 2 + spin, h = Math.sqrt(1 - y * y);
      const stray = rng.next(), turn = rng.next() * 6.283, tip = rng.jitter(1), big = rng.range(0.72, 1.28), vary = rng.jitter(leaves.contrast), phase = rng.next();
      dir.set(Math.cos(a) * h, y, Math.sin(a) * h);
      // Most leaves sit on the shell; a few float well outside it and let the sky in.
      const depth = 0.94 + leaves.loose * (stray < 0.75 ? (stray / 0.75 - 0.72) * 0.8 : (stray - 0.75) * 4);
      p.set(k.c.x + dir.x * k.r.x * depth, k.c.y + dir.y * k.r.y * depth, k.c.z + dir.z * k.r.z * depth);
      if (clumps.some((o) => o !== k && depthIn(o, p) < 0.78)) continue;
      i++;
      // Turned nearly at random, or the discs along the outline would all be seen edge on.
      const flat = Math.sqrt(1 - tip * tip);
      out.set(Math.cos(turn) * flat, tip, Math.sin(turn) * flat);
      if (out.dot(dir) < 0) out.negate();
      out.addScaledVector(dir, 0.45).normalize();
      along.set(-0.3, -1, 0.2).addScaledVector(dir, 0.4);
      along.addScaledVector(out, -along.dot(out)).normalize();
      across.crossVectors(out, along);
      const nn = soft(dir, p).clone(), c = paint(light(dir, p) + step, 1 + vary).clone(), s = leaves.size * big, long = leaves.long ?? 1;
      const sides = leaves.sides[0] + (tries % (leaves.sides[1] - leaves.sides[0] + 1)), ids: number[] = [];
      for (let j = 0; j < sides; j++) {
        const an = ((j + (leaves.pointed ? 0 : 0.5)) / sides) * Math.PI * 2, up = leaves.pointed ? 0.3 * Math.sin(an) ** 2 : 0; // widest above the middle
        q.copy(p).addScaledVector(along, (Math.cos(an) - up) * s * long).addScaledVector(across, (Math.sin(an) * s) / long);
        ids.push(m.vertex(q, nn, c, { leaf: 1, sway: 0, flutter: 0.03, phase }));
      }
      for (let j = 1; j + 1 < sides; j++) m.tri(ids[0], ids[j], ids[j + 1]);
    }
  });
}

function body(
  m: Mesher, k: Clump, { rings, sides, size }: Leaves['body'],
  soft: (d: Vector3, p: Vector3) => Vector3, paint: (d: Vector3, p: Vector3) => Color,
) {
  // The poles would stick out as points.
  const pole = rings === 1 ? 0.8 : 0.92;
  const put = (y: number, a: number) => {
    const h = Math.sqrt(1 - y * y), d = new Vector3(Math.cos(a) * h, y, Math.sin(a) * h);
    const p = new Vector3(d.x * k.r.x, d.y * k.r.y, d.z * k.r.z).multiplyScalar(size * (h ? 1 : pole)).add(k.c);
    return m.vertex(p, soft(d, p), paint(d, p), { ...WOOD, leaf: 1 });
  };
  const top = put(1, 0), bottom = put(-1, 0);
  const rows = Array.from({ length: rings }, (_, i) => {
    const y = Math.cos(((i + 1) / (rings + 1)) * Math.PI);
    return Array.from({ length: sides }, (_, j) => put(y, ((j + i * 0.5) / sides) * Math.PI * 2));
  });
  for (let j = 0; j < sides; j++) {
    const l = (j + 1) % sides;
    m.tri(top, rows[0][l], rows[0][j]);
    m.tri(bottom, rows[rings - 1][j], rows[rings - 1][l]);
    for (let i = 0; i + 1 < rings; i++) {
      m.tri(rows[i][j], rows[i][l], rows[i + 1][j]);
      m.tri(rows[i][l], rows[i + 1][l], rows[i + 1][j]);
    }
  }
}
