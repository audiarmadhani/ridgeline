import type { Vehicle } from '../drive/vehicle';
import type { MapDef } from '../maps/types';
import { createMusic } from './music';
import { clamp, grains, loop, pole, smooth, TAU, wave } from './noise';

export type Cue = 'checkpoint' | 'crate' | 'beacon' | 'tick' | 'lever' | 'switch' | 'horn';
export interface Scene { paused: boolean; workshop: boolean; opening: boolean; /** On a wooden bridge. */ wood: boolean; time: 'day' | 'dusk' | 'night'; /** 0..1, how much water lies around the camera. */ shore: number }

/** How an engine sounds: firings per turn of the crank, how deep and how rough. `hum` makes it electric. */
interface Voice { fire: number; deep: number; rough: number; level: number; hum?: boolean }
const V8: Voice = { fire: 2, deep: 1, rough: 0.55, level: 1 }, SIX: Voice = { fire: 1.5, deep: 0.8, rough: 0.35, level: 0.9 }, DIESEL: Voice = { fire: 1, deep: 1.25, rough: 1, level: 0.95 };
const VOICES: Record<string, Voice> = {
  wagon: V8, gclass: DIESEL, fj40: SIX, pickup: { ...V8, rough: 0.7 }, unimog: { fire: 1, deep: 1.5, rough: 1.3, level: 1.05 }, fjcruiser: SIX, gmodern: { ...V8, deep: 1.15, rough: 0.45 },
  sterrato: { fire: 2.5, deep: 0.5, rough: 0.25, level: 0.95 }, broncoclassic: { ...V8, rough: 0.8 }, bronco: SIX, defender: DIESEL, rangerover: { ...V8, rough: 0.3, level: 0.8 }, wrangler: SIX,
  r1t: { fire: 6, deep: 0.3, rough: 0.05, level: 0.5, hum: true }, lc250: { ...DIESEL, rough: 0.7 },
};

type Param = AudioParam;
/** Builds the whole mix on any audio context, live or offline. Call `update` every frame. */
export function createMix(ctx: BaseAudioContext, map: Pick<MapDef, 'id' | 'weather'>) {
  const R = ctx.sampleRate, LOW = 22050;
  const gain = (v: number, to: AudioNode | AudioParam) => { const g = new GainNode(ctx, { gain: v }); g.connect(to as AudioNode); return g; };
  // a limiter that only wakes up when several loud things meet
  const limit = new DynamicsCompressorNode(ctx, { threshold: -8, knee: 6, ratio: 12, attack: 0.003, release: 0.16 }); limit.connect(ctx.destination);
  const master = gain(1, limit), world = gain(1, master), truck = gain(1, world), air = gain(1, world), cues = gain(1, master), tunes = gain(1, master);
  const last = new Map<Param, number>();
  /** Glides to a value, and does nothing when it has hardly moved. */
  const set = (p: Param, v: number, t = 0.05) => { const was = last.get(p); if (was !== undefined && Math.abs(was - v) <= Math.abs(was) * 0.004 + 1e-5) return; last.set(p, v); p.setTargetAtTime(v, ctx.currentTime, t); };

  // ---- loops
  const white = loop(R, 2.1, (w) => w);
  const run = (buffer: AudioBuffer, to: AudioNode, filter?: BiquadFilterOptions, rate = 1) => {
    const src = new AudioBufferSourceNode(ctx, { buffer, loop: true, playbackRate: rate }), level = gain(0, to), f = filter ? new BiquadFilterNode(ctx, filter) : null;
    if (f) src.connect(f).connect(level); else src.connect(level);
    src.start(0, Math.random() * buffer.duration);
    return { level: level.gain, rate: src.playbackRate, tone: f?.frequency };
  };
  const rumble = (() => { const a = pole(LOW, 260), b = pole(LOW, 45); return loop(LOW, 3.1, (w, t) => { const y = a(w); return (y - b(y)) * (1 + 0.25 * Math.sin(TAU * 7 * t) + 0.18 * Math.sin(TAU * 17 * t)); }); })();
  const gravel = grains(R, 2.7, 190, 0.0045, 5200), crunch = grains(R, 2.3, 300, 0.009, 2100), blobs = (() => {
    // mud: slow bubbles that open and close
    let y = 0, v = 0, target = 0; const soft = pole(LOW, 900);
    return loop(LOW, 3.7, (w) => { if (Math.random() < 26 / LOW) target = Math.random() ** 2; y += (target - y) * 0.004; target *= 0.9994; v = soft(w); return v * y; });
  })();
  const splash = (() => { const a = pole(R, 3600), b = pole(R, 260); let y = 0, to = 0.4; return loop(R, 4.1, (w) => { if (Math.random() < 9 / R) to = 0.15 + Math.random(); y += (to - y) * 0.0006; const s = a(w); return (s - b(s)) * y; }); })();
  const gust = (() => { const a = pole(LOW, 520), b = pole(LOW, 80); return loop(LOW, 11.3, (w, t) => { const s = a(w); return (s - b(s)) * (0.62 + 0.24 * Math.sin(TAU * 2 * t) + 0.14 * Math.sin(TAU * 5 * t + 1)); }); })();
  const L = {
    roll: run(rumble, truck, { type: 'lowpass', frequency: 300, Q: 0.4 }), gravel: run(gravel, truck, { type: 'highpass', frequency: 700, Q: 0.3 }), crunch: run(crunch, truck, { type: 'lowpass', frequency: 2600, Q: 0.4 }),
    grass: run(white, truck, { type: 'bandpass', frequency: 2400, Q: 0.5 }), mud: run(blobs, truck), slosh: run(splash, truck, { type: 'lowpass', frequency: 2400, Q: 0.3 }), scrub: run(gravel, truck, { type: 'bandpass', frequency: 900, Q: 0.7 }, 0.7),
    wind: run(gust, air, { type: 'lowpass', frequency: 700, Q: 0.3 }), leaves: run(gust, air, { type: 'highpass', frequency: 420, Q: 0.2 }, 1.9), lap: run(splash, air, { type: 'lowpass', frequency: 950, Q: 0.2 }, 0.45),
  };
  const rain = map.weather.rain ? [run(grains(R, 3.3, 420, 0.003, 6500), air, { type: 'highpass', frequency: 900, Q: 0.2 }), run(white, air, { type: 'lowpass', frequency: 1500, Q: 0.2 })] : [];

  // ---- the engine: one tone for pulling and one for coasting, in step with the crank, roughened so it never sounds like an organ
  const pull = new OscillatorNode(ctx, { frequency: 30, periodicWave: wave(ctx, [1, 0.8, 0.62, 0.5, 0.36, 0.3, 0.2, 0.16, 0.12, 0.09, 0.07, 0.05]) }), ease = new OscillatorNode(ctx, { frequency: 30, periodicWave: wave(ctx, [1, 0.42, 0.2, 0.12, 0.06, 0.03]) });
  const half = new OscillatorNode(ctx, { frequency: 15, periodicWave: wave(ctx, [0.7, 0.2, 0.5, 0.12, 0.28]) }), sing = new OscillatorNode(ctx, { type: 'sine', frequency: 200 });
  const engine = gain(0, truck), corner = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 400, Q: 0.6 }), chest = new BiquadFilterNode(ctx, { type: 'peaking', frequency: 95, Q: 0.9, gain: 5 }), shape = new WaveShaperNode(ctx, { curve: Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) / 512) * 1.7)) });
  shape.connect(chest).connect(corner).connect(engine);
  const uneven = gain(1, shape), pullLevel = gain(0, uneven), easeLevel = gain(0, uneven), halfLevel = gain(0, uneven), singLevel = gain(0, truck);
  pull.connect(pullLevel); ease.connect(easeLevel); half.connect(halfLevel); sing.connect(singLevel);
  const shaky = new AudioBufferSourceNode(ctx, { buffer: white, loop: true }), slow = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 30, Q: 0.5 }), wobble = gain(0, uneven.gain), drift = gain(0, pull.detune);
  drift.connect(ease.detune); drift.connect(half.detune); shaky.connect(slow); slow.connect(wobble); slow.connect(drift);
  const breath = run(white, engine, { type: 'bandpass', frequency: 420, Q: 0.7 });
  // the winch: a small electric motor behind its gears
  const motor = new OscillatorNode(ctx, { type: 'sawtooth', frequency: 90 }), whine = new OscillatorNode(ctx, { type: 'triangle', frequency: 610 }), reel = gain(0, truck), reelTone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1100, Q: 0.7 });
  reelTone.connect(reel); motor.connect(gain(0.5, reelTone)); whine.connect(gain(0.35, reelTone));
  for (const s of [pull, ease, half, sing, shaky, motor, whine]) s.start();

  // ---- things that happen once
  interface Hit { noise?: number; at?: number; to?: number; q?: number; type?: BiquadFilterType; tone?: number; slide?: number; wave?: OscillatorType; loud?: number; time: number; wait?: number; attack?: number; pan?: number; bus?: AudioNode }
  function hit(o: Hit) {
    const t = ctx.currentTime + (o.wait ?? 0), a = o.attack ?? 0.002, end = t + Math.max(o.time, a + 0.01), to = o.bus ?? truck, pan = o.pan ? new StereoPannerNode(ctx, { pan: o.pan }) : null;
    if (pan) pan.connect(to);
    const env = (peak: number) => { const g = new GainNode(ctx, { gain: 0 }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0004, end); g.gain.linearRampToValueAtTime(0, end + 0.01); g.connect(pan ?? to); return g; };
    const play = (s: AudioScheduledSourceNode, off?: number) => { if (s instanceof AudioBufferSourceNode) s.start(t, off); else s.start(t); s.stop(end + 0.02); s.onended = () => { s.disconnect(); pan?.disconnect(); }; };
    if (o.noise) { const s = new AudioBufferSourceNode(ctx, { buffer: white, loop: true }), f = new BiquadFilterNode(ctx, { type: o.type ?? 'bandpass', frequency: o.at ?? 900, Q: o.q ?? 0.8 }); if (o.to) { f.frequency.setValueAtTime(o.at ?? 900, t); f.frequency.exponentialRampToValueAtTime(o.to, end); } s.connect(f).connect(env(o.noise)); play(s, Math.random() * 1.9); }
    if (o.tone) { const s = new OscillatorNode(ctx, { type: o.wave ?? 'sine', frequency: o.tone }); if (o.slide) { s.frequency.setValueAtTime(o.tone, t); s.frequency.exponentialRampToValueAtTime(o.slide, end); } s.connect(env(o.loud ?? 0.2)); play(s); }
  }
  /** A soft wooden bell. The cues and the music share one scale, D major pentatonic, so they never clash. */
  const bell = (f: number, loud: number, time: number, wait = 0, bus: AudioNode = cues) => { hit({ tone: f, loud, time, wait, attack: 0.004, wave: 'triangle', bus }); hit({ tone: f * 4, loud: loud * 0.16, time: time * 0.3, wait, bus }); hit({ noise: loud * 0.25, at: f * 3, q: 2, time: 0.03, wait, bus }); };
  function cue(c: Cue) {
    if (c === 'checkpoint') { bell(587.3, 0.2, 0.9); bell(880, 0.2, 1.3, 0.13); }
    else if (c === 'crate') { hit({ noise: 0.35, at: 420, to: 200, time: 0.12, bus: cues }); for (const [i, f] of [587.3, 740, 880, 1174.7].entries()) bell(f, 0.17, 1, 0.08 + i * 0.09); }
    else if (c === 'beacon') { hit({ noise: 0.5, at: 200, to: 1400, q: 0.5, time: 1.4, attack: 0.5, bus: cues }); for (const [i, f] of [293.7, 440, 587.3, 740, 1174.7].entries()) { bell(f, 0.18, 3.2, 0.35 + i * 0.16); hit({ tone: f / 2, loud: 0.07, time: 4.5, attack: 1.1, wait: 0.3, bus: cues }); } }
    else if (c === 'tick') hit({ noise: 0.1, at: 2300, q: 2, time: 0.025, bus: cues });
    else if (c === 'switch') { hit({ noise: 0.25, at: 2900, q: 3, time: 0.02, bus: cues }); hit({ noise: 0.16, at: 1700, q: 3, time: 0.03, wait: 0.035, bus: cues }); }
    else if (c === 'lever') { hit({ noise: 0.35, at: 1300, q: 1.5, time: 0.04, bus: cues }); hit({ tone: 160, slide: 80, loud: 0.3, time: 0.1, wait: 0.05, bus: cues }); hit({ noise: 0.3, at: 700, time: 0.05, wait: 0.05, bus: cues }); }
    else for (const f of [349.2, 440]) { hit({ tone: f, loud: 0.09, time: 0.55, attack: 0.02, wave: 'sawtooth', bus: cues }); hit({ tone: f * 1.004, loud: 0.07, time: 0.55, attack: 0.02, wave: 'square', bus: cues }); }
  }

  // ---- animals
  const day = map.id === 'valley' || map.id === 'forest';
  let bird = 3, frog = 6, now = 0;
  function animals(dt: number, time: Scene['time'], calm: number) {
    now += dt;
    if ((bird -= dt) < 0 && time !== 'night') {
      const pan = Math.random() * 1.6 - 0.8, far = (0.02 + Math.random() * 0.035) * calm;
      if (map.id === 'snow') { bird = 14 + Math.random() * 22; if (Math.random() < 0.6) for (let i = 0; i < 2; i++) hit({ tone: 1150, slide: 820, loud: far * 0.6, time: 0.3, attack: 0.05, wait: i * 0.42, pan, bus: air, wave: 'triangle' }); }
      else if (map.id === 'desert') { bird = 11 + Math.random() * 18; hit({ tone: 2500, slide: 1500, loud: far * 0.7, time: 1.1, attack: 0.1, pan, bus: air }); } // a hawk, high up
      else {
        bird = (day ? 1.6 : 1.1) + Math.random() * 6;
        const base = map.id === 'jungle' ? 900 + Math.random() * 2300 : 2300 + Math.random() * 2300, n = 2 + Math.floor(Math.random() * 5), gap = 0.09 + Math.random() * 0.1, up = Math.random() < 0.5 ? 1.25 : 0.8;
        for (let i = 0; i < n; i++) hit({ tone: base * (1 + 0.12 * Math.sin(i * 2.4)), slide: base * up, loud: far, time: gap * 0.85, attack: 0.012, wait: i * gap, pan, bus: air });
      }
    }
    if ((frog -= dt) < 0) {
      frog = 0.5 + Math.random() * (time === 'night' ? 1 : 3);
      const pan = Math.random() * 1.8 - 0.9;
      if (map.id === 'jungle') { const f = 3600 + Math.random() * 900; for (let i = 0; i < 7; i++) hit({ tone: f, loud: 0.008 * calm, time: 0.035, wait: i * 0.045, pan, bus: air }); if (time !== 'day' || Math.random() < 0.15) hit({ tone: 480, slide: 390, loud: 0.03 * calm, time: 0.12, wave: 'triangle', pan, bus: air }); }
      else if (map.id !== 'snow' && time !== 'day') { const f = 4100 + Math.random() * 400; for (let i = 0; i < 3; i++) hit({ tone: f, loud: 0.013 * calm, time: 0.05, wait: i * 0.07, pan, bus: air }); } // crickets
    }
  }

  const music = createMusic(ctx, tunes, bell);
  const sprung = [0, 0, 0, 0];
  let voice = V8, load = 0, gear = 1, pulled = false, knocked = 0, squeal = 0, struck = false, plank = 0, wet = 0;
  const feel: Record<string, [roll: number, gravel: number, crunch: number, grass: number]> = {
    dirt: [1, 0.75, 0, 0], grass: [0.7, 0.12, 0, 0.8], sand: [0.6, 0.1, 0.75, 0], snow: [0.4, 0, 1.3, 0], rock: [1.15, 0.28, 0, 0], cliff: [1.1, 0.3, 0, 0], ice: [0.55, 0.1, 0.25, 0], mud: [0.5, 0, 0, 0], water: [0.45, 0.1, 0, 0],
  };

  return {
    cue, music,
    become(id: string) { voice = VOICES[id] ?? V8; },
    volumes(sound: number, tune: number) { set(world.gain, sound, 0.08); set(cues.gain, sound, 0.08); set(tunes.gain, tune, 0.2); },
    update(v: Vehicle, s: Scene, dt: number) {
      const t = ctx.currentTime, speed = Math.abs(v.forwardSpeed), quiet = s.paused ? 0 : 1;
      set(truck.gain, quiet * (s.opening ? 0.55 : s.workshop ? 0.3 : 1), 0.12); set(air.gain, s.paused ? 0.35 : 1, 0.25);
      music.update(dt, s.time);
      if (s.paused) return;

      // the engine. The physics works in gears; the ear wants to hear it labour, so a slow, loaded wheel pulls the note down
      const rpm = clamp(v.rpm, 700, 4600), spread = smooth(800, 4400, rpm);
      load += (clamp(v.throttle) - load) * (1 - Math.exp(-dt * 7));
      const strain = load * smooth(1.2, 0.1, speed), f = voice.hum ? 90 + Math.abs(v.wheels[0].spin + v.wheels[3].spin) * 32 : (rpm / 60) * voice.fire * (1 - strain * 0.1);
      for (const o of [pull, ease]) set(o.frequency, f, 0.03);
      set(half.frequency, f / 2, 0.03); set(pullLevel.gain, voice.hum ? 0 : 0.16 + 0.5 * load); set(easeLevel.gain, voice.hum ? 0.1 : 0.42 - 0.2 * load); set(halfLevel.gain, voice.hum ? 0 : 0.2 * voice.rough + 0.12 * strain);
      set(wobble.gain, 2.2 * voice.rough); set(drift.gain, 90 * voice.rough); set(chest.frequency, 70 + 40 / voice.deep);
      set(corner.frequency, (260 + 900 * spread + 700 * load) / Math.sqrt(voice.deep)); set(engine.gain, voice.level * (0.042 + 0.05 * load + 0.022 * spread)); set(breath.level, 0.25 * load * (0.3 + spread)); set(breath.tone!, 300 + 900 * spread);
      set(sing.frequency, voice.hum ? f * 3 : f * 5.5); set(singLevel.gain, voice.hum ? 0.006 + 0.022 * load + 0.008 * smooth(0, 5, speed) : v.lowRange ? 0.006 * smooth(0.3, 2, speed) : 0.0015 * smooth(1, 5, speed)); // gear whine, louder in low range
      if (v.gear !== gear) { if (!voice.hum && !s.opening) { hit({ noise: 0.1, at: 480, time: 0.05 }); hit({ tone: 105, slide: 60, loud: 0.12, time: 0.09 }); } gear = v.gear; }

      // wheels on the ground
      let roll = 0, gr = 0, cr = 0, gs = 0, mud = 0, water = 0, slip = 0;
      v.wheels.forEach((w, i) => {
        const rate = Math.abs(w.compression - sprung[i]) / Math.max(dt, 0.004); sprung[i] = w.compression;
        if (!w.grounded) return;
        const a = Math.abs(w.spin) * v.spec.radius, k = smooth(0.1, 5.5, a) / 4, [r, g, c, h] = feel[w.surface.cover] ?? feel.dirt;
        roll += r * k; gr += g * k; cr += c * k; gs += h * k;
        if (w.surface.cover === 'mud') mud += (smooth(0.05, 1.6, a) + 0.5 * smooth(0.3, 3, w.slip)) / 4; if (w.surface.cover === 'water') water += (0.3 + smooth(0.1, 3, a)) / 4;
        if (w.surface.cover !== 'mud' && w.surface.cover !== 'water') slip += smooth(0.7, 4, w.slip) / 4;
        // springs and stones: a knock when a wheel is pushed up fast
        if (rate > 1.1 && t - knocked > 0.09) { knocked = t; const p = clamp((rate - 1.1) / 2.6); hit({ tone: 120 + Math.random() * 30, slide: 58, loud: 0.1 + 0.32 * p, time: 0.11, pan: i % 2 ? 0.25 : -0.25 }); hit({ noise: 0.07 + 0.18 * p, at: 620, to: 300, time: 0.07, pan: i % 2 ? 0.25 : -0.25 }); }
      });
      set(L.roll.level, s.wood ? roll * 0.2 : roll * 0.42); set(L.roll.tone!, 170 + speed * 70); set(L.gravel.level, s.wood ? 0 : gr * 0.2); set(L.gravel.rate, 0.75 + speed * 0.05); set(L.crunch.level, cr * 0.3); set(L.crunch.rate, 0.6 + speed * 0.07);
      set(L.grass.level, gs * 0.075); set(L.mud.level, mud * 0.55, 0.09); set(L.mud.rate, 0.75 + speed * 0.12); set(L.slosh.level, water * 0.42, 0.1); set(L.slosh.rate, 0.75 + speed * 0.09); set(L.scrub.level, slip * 0.42, 0.07);
      if (s.wood && speed > 0.3 && (plank += speed * dt) > 0.42) { plank = Math.random() * 0.12; const p = 0.6 + Math.random() * 0.5; hit({ tone: 175 * p, slide: 105 * p, loud: 0.16, time: 0.1, wave: 'triangle' }); hit({ noise: 0.08, at: 900 * p, q: 1.6, time: 0.05 }); if (Math.random() < 0.12) hit({ tone: 210 + Math.random() * 90, slide: 260 + Math.random() * 90, loud: 0.018, time: 0.5, attack: 0.16, wave: 'sawtooth' }); }
      if (water > 0.35 && wet < 0.05 && speed > 0.8) hit({ noise: 0.35, at: 700, to: 2300, q: 0.5, time: 0.5, attack: 0.05 });
      wet += (water - wet) * (1 - Math.exp(-dt * 2));
      if (v.impact < 0.5) struck = false;
      if (v.impact > 0.7 && !struck && t - squeal > 0.25) { struck = true; squeal = t; const p = clamp(v.impact / 4); hit({ tone: 95, slide: 42, loud: 0.25 + 0.4 * p, time: 0.2 }); hit({ noise: 0.16 + 0.4 * p, at: 1500, to: 380, time: 0.16 }); }

      // the winch
      const w = v.winch, on = !!w;
      if (on !== pulled) { pulled = on; if (on) { hit({ noise: 0.4, at: 2100, q: 3, time: 0.05 }); hit({ tone: 640, slide: 600, loud: 0.09, time: 0.35 }); hit({ tone: 1490, loud: 0.05, time: 0.25 }); } else hit({ noise: 0.3, at: 1500, q: 2, time: 0.06 }); }
      const heavy = w ? clamp(w.tension / 16000) : 0;
      set(reel.gain, on ? 0.045 + 0.035 * heavy : 0, 0.06); set(motor.frequency, 118 - 42 * heavy, 0.15); set(whine.frequency, 760 - 260 * heavy, 0.15);

      // the place
      const blow = map.weather.wind; set(L.wind.level, 0.03 + 0.085 * blow, 0.5); set(L.wind.tone!, map.id === 'snow' ? 1100 : 520 + 180 * blow, 0.5);
      set(L.leaves.level, map.id === 'snow' ? 0.02 : map.id === 'desert' ? 0.006 : 0.014 + 0.026 * blow, 0.5); set(L.lap.level, map.id === 'snow' ? 0 : 0.16 * s.shore, 0.8);
      if (rain.length) { set(rain[0].level, 0.09 * map.weather.rain!, 0.5); set(rain[1].level, 0.05 * map.weather.rain!, 0.5); }
      animals(dt, s.time, map.weather.rain ? 0.8 : 1);
    },
    /** For the offline check. */
    nodes: { world, truck, air, cues, tunes },
  };
}
