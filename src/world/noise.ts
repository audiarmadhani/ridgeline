/** Seeded 2D gradient noise for baking on the CPU. Values are roughly -1..1. */
const perm = new Uint8Array(512);
{
  let s = 1337;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const GX = new Float32Array(256), GY = new Float32Array(256);
for (let i = 0; i < 256; i++) { GX[i] = Math.cos((i / 256) * Math.PI * 2); GY[i] = Math.sin((i / 256) * Math.PI * 2); }

export function noise(x: number, y: number, period = 256) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const wrap = (v: number) => ((v % period) + period) % period;
  const x0 = wrap(xi), x1 = wrap(xi + 1), y0 = wrap(yi), y1 = wrap(yi + 1);
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (ix: number, iy: number, dx: number, dy: number) => { const h = perm[perm[ix] + iy]; return GX[h] * dx + GY[h] * dy; };
  const a = g(x0, y0, fx, fy), b = g(x1, y0, fx - 1, fy), c = g(x0, y1, fx, fy - 1), d = g(x1, y1, fx - 1, fy - 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.45;
}

export function fbm(x: number, y: number, octaves: number, gain = 0.5) {
  let sum = 0, amp = 1, norm = 0;
  for (let i = 0; i < octaves; i++) { sum += amp * noise(x + i * 17.3, y - i * 9.1); norm += amp; amp *= gain; const nx = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6; x = nx; }
  return sum / norm;
}

/** Sharp crests, broad valleys. 0..1. Each octave is weighted by the one before, which keeps valleys smooth. */
export function ridged(x: number, y: number, octaves: number) {
  let sum = 0, amp = 0.5, prev = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise(x + i * 31.7, y + i * 11.9)); n *= n;
    sum += n * amp * prev; norm += amp; prev = Math.min(1, n * 1.3); amp *= 0.5;
    const nx = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6; x = nx;
  }
  return sum / norm;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
