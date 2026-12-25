import { BufferAttribute, BufferGeometry, MeshLambertNodeMaterial, Vector3 } from 'three/webgpu';
import { normalWorldGeometry, positionWorld, smoothstep, texture, vec2, mix } from 'three/tsl';
import { BOULDER, createBoulders, type RockModel } from '../../flora';
import { carve, type RockForm } from '../../flora/rock';
import { palette } from '../../look/palette';
import { noiseTex, steepShade } from '../../world/ground';
import { map } from '../current';
import { clamp01, lerp, noise, smooth } from '../../world/noise';
import { BRIDGE } from './land';

type N = any;

/** The rock of the land, for models: the same two tones and the same bands at the same heights, so a slab and the cliff behind it are one stone. */
const material = new MeshLambertNodeMaterial({ vertexColors: true });
{
  const p = positionWorld as N, broad = texture(noiseTex, p.xz.div(41)) as N, fine = texture(noiseTex, p.xz.div(9)) as N;
  const band = (texture(noiseTex, vec2(p.y.div(31).add(broad.g.mul(0.08)), 0.37)) as N).b.sub(0.5);
  material.colorNode = mix(palette.rock, palette.rockWarm, smoothstep(0.35, 0.65, broad.g)).mul(fine.g.mul(0.1).add(0.95)).mul(band.mul(map.backdrop.strata * 0.45).add(1)).mul((normalWorldGeometry as N).y.mul(0.15).add(0.85)).mul(steepShade((normalWorldGeometry as N).y));
}

/** Paints a crease of warm shade along the foot and under the belly of each stone. */
function shade(g: BufferGeometry, top: number, foot: number) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = lerp(foot, 1.03, smooth(-0.03, 0.42, p.getY(i) / top)) * lerp(0.72, 1, smooth(-0.7, 0.1, n.getY(i)));
    c.set([Math.pow(t, 0.8), Math.pow(t, 1.1), Math.pow(t, 1.15)], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(c, 3));
}
const sandstone = (models: RockModel[], foot: number) => models.map((m) => { for (const g of m.lods) shade(g, m.height, foot); return { ...m, material }; });

/** `slab`: three long beds, about 2.4 by 1.3 and 0.6 thick. `drum`: three rounder ones for towers. `cap` sits on a tower; `horn` is a tall spire. All stand on y = 0. */
export const STONE = { slab: 0, drum: 3, cap: 6, horn: 7 } as const;
const FORMS: RockForm[] = [
  { seed: 211, bevel: 0.1, stones: [{ size: [1.25, 0.32, 0.68], at: [0, 0.28, 0], cut: 'block', cuts: 4, skew: 7 }] },
  { seed: 223, bevel: 0.09, stones: [{ size: [1.22, 0.3, 0.64], at: [0, 0.27, 0], cut: 'block', cuts: 5, skew: 10, turn: 4 }] },
  { seed: 239, bevel: 0.1, stones: [{ size: [1.2, 0.34, 0.7], at: [0, 0.3, 0], cut: 'block', cuts: 5, skew: 12, turn: -5 }] },
  { seed: 251, bevel: 0.1, stones: [{ size: [1, 0.34, 0.92], at: [0, 0.3, 0], cut: 'block', cuts: 11, skew: 10 }] },
  { seed: 263, bevel: 0.1, stones: [{ size: [0.94, 0.32, 1], at: [0, 0.28, 0], cut: 'block', cuts: 12, skew: 13, turn: 30 }] },
  { seed: 307, bevel: 0.11, stones: [{ size: [1, 0.36, 0.86], at: [0, 0.32, 0], cut: 'block', cuts: 10, skew: 8, turn: 60 }] },
  { seed: 277, bevel: 0.1, stones: [{ size: [0.86, 0.72, 0.78], at: [0, 0.55, 0], cut: 'block', cuts: 9, skew: 17 }] },
  { seed: 281, bevel: 0.08, stones: [{ size: [0.55, 2.0, 0.48], at: [0, 0.9, 0], cut: 'boulder', cuts: 11 }, { size: [0.7, 1.1, 0.6], at: [0.2, 0.3, 0.1], cut: 'boulder', cuts: 9 }] },
];
export const createStone = () => sandstone(carve(FORMS, 13, [620, 210, 64]), 0.62);
/** Domes, eggs and blocks, for heaps and rubble. */
export const createRubble = () => sandstone(createBoulders(), 0.7);
export { BOULDER };

/** The bridge at real size: a slab bowed over the gorge, thin in the middle and thick where it grows out of the rock. */
export function createBridge(): RockModel {
  const L = BRIDGE.half, RISE = 1.5;
  const top = (x: number) => -RISE * (x / L) ** 2, thick = (x: number) => 2.1 + 7.5 * Math.pow(Math.abs(x) / L, 2.1) + 0.35 * noise(x / 5, 1.5), wide = (x: number) => 3.9 + 2.2 * (x / L) ** 2 + 0.4 * noise(x / 6, 7.5);
  const inside = (p: Vector3) => {
    if (Math.abs(p.x) > L) return false;
    const h = thick(p.x) / 2, y = (p.y - top(p.x) + h) / h, z = p.z / wide(p.x);
    return y * y * y * y + z * z * z * z < 1;
  };
  const p = new Vector3(), origin = new Vector3(0, -1, 0); // the middle of the span is the origin of its shape
  const build = (along: number, around: number) => {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= along; i++) for (let k = 0; k < around; k++) {
      const x = ((i / along) * 2 - 1) * L, a = ((k + 0.5) / around) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), h = thick(x) / 2, r = 1 / Math.pow(c ** 4 + s ** 4, 0.25);
      pos.push(x, top(x) - h + s * r * h - origin.y, c * r * wide(x));
      if (i < along) { const q = i * around + k, w = i * around + ((k + 1) % around); idx.push(q, q + around, w, w, q + around, w + around); }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.getAttribute('normal'), col = new Float32Array(pos.length);
    for (let i = 0; i < n.count; i++) { const t = lerp(0.74, 1.02, clamp01(n.getY(i) * 0.6 + 0.6)); col.set([Math.pow(t, 0.8), Math.pow(t, 1.1), Math.pow(t, 1.15)], i * 3); }
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  return {
    lods: [build(18, 16), build(10, 12)], material, height: 1, radius: L,
    radiusAt(dir) {
      let a = 0, b = 20;
      for (let i = 0; i < 13; i++) { const m = (a + b) / 2; if (inside(p.copy(dir).multiplyScalar(m).add(origin))) a = m; else b = m; }
      return a;
    },
  };
}
