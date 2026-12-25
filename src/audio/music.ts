/** Sparse, slow music: a held chord that breathes and a few plucked notes over it, then a long rest. D major pentatonic, like the cues. */
export function createMusic(ctx: BaseAudioContext, out: AudioNode, bell: (f: number, loud: number, time: number, wait?: number, bus?: AudioNode) => void) {
  const D = 146.83, step = (n: number) => D * 2 ** (n / 12);
  const CHORDS = [[0, 7, 14, 18], [-3, 9, 12, 16], [-7, 5, 9, 16], [-5, 7, 14, 21]], SCALE = [12, 14, 16, 19, 21, 24, 26, 28];
  const echo = new DelayNode(ctx, { delayTime: 0.56, maxDelayTime: 1 }), again = new GainNode(ctx, { gain: 0.36 }), dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1700 }), side = new GainNode(ctx, { gain: 0.4 }), dry = new GainNode(ctx, { gain: 1 });
  dry.connect(out); dry.connect(side).connect(echo).connect(dull).connect(again).connect(echo); dull.connect(out);
  let wait = 5, bars = 0, chord = 0, place = 3;
  function pad(notes: number[], time: number, dark: boolean) {
    const t = ctx.currentTime;
    for (const n of notes) for (const cents of [-5, 5]) {
      const o = new OscillatorNode(ctx, { type: 'triangle', frequency: step(n), detune: cents }), f = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: dark ? 480 : 720, Q: 0.3 }), g = new GainNode(ctx, { gain: 0 });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + time * 0.4); g.gain.linearRampToValueAtTime(0, t + time);
      o.connect(f).connect(g).connect(dry); o.start(t); o.stop(t + time + 0.05); o.onended = () => g.disconnect();
    }
  }
  return {
    update(dt: number, time: 'day' | 'dusk' | 'night') {
      if ((wait -= dt) > 0) return;
      const dark = time !== 'day', length = dark ? 9.6 : 8.4;
      if (bars === 0) bars = 6 + Math.floor(Math.random() * 5);
      chord = (chord + 1 + Math.floor(Math.random() * 2)) % CHORDS.length;
      pad(CHORDS[chord], length * 1.35, dark);
      // a phrase wanders by small steps and leaves gaps
      const beat = length / 8;
      for (let i = 0; i < 8; i++) if (Math.random() < (i % 2 ? 0.28 : 0.55)) {
        place = Math.min(SCALE.length - 1, Math.max(0, place + Math.round(Math.random() * 4 - 2)));
        bell(step(SCALE[place]) * (dark ? 1 : 2), 0.03 + Math.random() * 0.022, 2.4, i * beat + Math.random() * 0.05, dry);
      }
      bars--;
      wait = bars ? length : 25 + Math.random() * 35; // then only the hills for a while
    },
  };
}
