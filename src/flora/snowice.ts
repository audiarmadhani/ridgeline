import { Color } from 'three/webgpu';
import type { RockModel } from './rock';

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const DEEP = new Color(0x3f9fd2), CLEAR = new Color(0x9ad9f0), RIM = new Color(0xd8f1fb), SNOW = new Color(0xeaf5ff);

/**
 * Boulders turned to glacier ice: deep blue at the foot, clearer toward the top, with pale seams across them.
 * `cap` lays snow on whatever looks up. Shape and collision stay those of the boulder.
 */
export function iceOf(models: RockModel[], cap: boolean): RockModel[] {
  const c = new Color();
  return models.map((m, k) => ({
    ...m,
    lods: m.lods.map((g) => {
      const out = g.clone(), p = out.getAttribute('position'), n = out.getAttribute('normal'), color = out.getAttribute('color').clone();
      out.setAttribute('color', color);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / m.height, seam = Math.sin(p.getY(i) * 9 + p.getX(i) * 2.1 + Math.sin(p.getZ(i) * 3 + k) * 1.4);
        c.copy(DEEP).lerp(CLEAR, smooth(-0.1, 0.85, y + 0.12 * n.getX(i))).lerp(RIM, 0.45 * smooth(0.72, 0.98, seam) + 0.35 * smooth(0.8, 1.05, y));
        if (cap) c.lerp(SNOW, smooth(0.5, 0.72, n.getY(i)));
        color.setXYZ(i, c.r, c.g, c.b);
      }
      return out;
    }),
  }));
}
