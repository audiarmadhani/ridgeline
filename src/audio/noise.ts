/** Buffers of shaped noise and small helpers. Everything the game plays is made here from noise and plain tones: there are no recordings. */
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** A one-pole lowpass as a function. */
export const pole = (rate: number, hz: number) => { const k = 1 - Math.exp((-TAU * hz) / rate); let y = 0; return (x: number) => (y += (x - y) * k); };

/**
 * A loop without a seam: the shaping runs over the end of the noise first, so it starts in the state it will finish in.
 * Every loop comes out at the same strength (0.2 RMS), so levels in the mix can be compared.
 */
export function loop(rate: number, seconds: number, shape: (white: number, t: number, i: number) => number): AudioBuffer {
  const n = Math.round(rate * seconds), buffer = new AudioBuffer({ length: n, sampleRate: rate }), d = buffer.getChannelData(0), w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
  for (let i = n - Math.round(rate / 2); i < n; i++) shape(w[i], i / n, i);
  for (let i = 0; i < n; i++) d[i] = shape(w[i], i / n, i);
  let mean = 0, power = 0;
  for (const v of d) mean += v / n;
  for (const v of d) power += (v - mean) ** 2 / n;
  const g = 0.2 / Math.sqrt(power || 1);
  for (let i = 0; i < n; i++) d[i] = clamp((d[i] - mean) * g, -1, 1);
  return buffer;
}

/** Grains: short decaying ticks at random moments, `rate` per second, for gravel, snow and rain. */
export function grains(rate: number, seconds: number, often: number, ring: number, tone: number): AudioBuffer {
  let level = 0, kind = 0;
  const dull = pole(rate, tone), fall = Math.exp(-1 / (ring * rate));
  return loop(rate, seconds, (w) => { if (Math.random() < often / rate) { level = 0.25 + Math.random() ** 3 * 1.6; kind = Math.random(); } level *= fall; return dull(w * level * (0.6 + kind * 0.8)); });
}

/** A waveform from the strengths of its harmonics. */
export const wave = (ctx: BaseAudioContext, parts: number[]) => new PeriodicWave(ctx, { real: new Float32Array(parts.length + 1), imag: new Float32Array([0, ...parts]), disableNormalization: true });
