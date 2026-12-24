import { Color } from 'three/webgpu';
import type { Model } from './index';
import { clamp01, smooth } from './rng';

const SNOW = new Color(0xe9f4ff), RIME = new Color(0x9cc8ea);

/**
 * Copies of the models under snow. Snow settles where the surface looks up and thickens toward the tips; everything else
 * gets a breath of blue rime. The tips are found by colour: in all foliage here the vertices grow lighter outward.
 */
export function frosted<T extends Model>(models: T[]): T[] {
  return models.map((m) => ({
    ...m,
    lods: m.lods.map((g) => {
      const out = g.clone(), color = out.getAttribute('color'), normal = out.getAttribute('normal'), plant = out.getAttribute('plant'), c = new Color();
      const bright = Array.from({ length: color.count }, (_, i) => c.fromBufferAttribute(color as never, i).getHSL({ h: 0, s: 0, l: 0 }).l);
      const sorted = bright.filter((_, i) => !plant || plant.getX(i) > 0.5).sort((a, b) => a - b), lo = sorted[Math.floor(sorted.length * 0.03)] ?? 0, hi = sorted[Math.floor(sorted.length * 0.97)] ?? 1;
      for (let i = 0; i < color.count; i++) {
        c.fromBufferAttribute(color as never, i);
        const up = normal.getY(i), leaf = plant ? plant.getX(i) > 0.5 : false;
        if (leaf) {
          const tip = clamp01((bright[i] - lo) / Math.max(1e-4, hi - lo)), snow = smooth(0.15, 0.95, tip * 0.8 + up * 0.35);
          c.lerp(RIME, 0.5 + 0.3 * tip).lerp(SNOW, snow);
        } else c.lerp(RIME, 0.12).lerp(SNOW, smooth(0.42, 0.72, up));
        color.setXYZ(i, c.r, c.g, c.b);
      }
      return out;
    }),
  }));
}
