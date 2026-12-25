// node tools/sound.mjs [map] [out folder]  Renders a short scripted drive through the real mix, offline, and prints how loud each part is. Saves a WAV to listen to.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const [map = 'valley', out = 'shots/sound', car = 'wagon'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const WEATHER = { valley: { leaves: 0.45, wind: 1 }, forest: { leaves: 0.18, wind: 0.5 }, jungle: { rain: 0.8, wind: 0.8 }, snow: { snow: 0.35, wind: 0.6 }, desert: { dust: 0.12, wind: 0.8 } };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/src/audio/mix.ts`, { timeout: 200000 });
const r = await page.evaluate(async ({ id, weather, car }) => {
  const { createMix } = await import('/src/audio/mix.ts');
  // name, seconds, throttle, speed, surface, extras
  const plan = [['parked', 3, 0, 0, 'grass'], ['pull away', 3, 0.8, 2, 'dirt'], ['dirt, high range', 4, 0.5, 5.4, 'dirt'], ['grass', 3, 0.5, 4, 'grass'], ['rock crawl', 4, 0.6, 1.2, 'rock', { low: 1, bumps: 1 }], ['bridge', 3, 0.35, 1.8, 'rock', { wood: 1 }],
    ['mud, spinning', 4, 1, 0.5, 'mud', { low: 1, slip: 3 }], ['winch', 4, 0.4, 0.7, 'mud', { low: 1, winch: 1 }], ['ford', 3, 0.5, 2, 'water', { shore: 1 }], ['snow', 3, 0.5, 3, 'snow'], ['checkpoint', 2, 0.4, 3, 'dirt', { cue: 'checkpoint' }], ['crate', 2, 0, 0, 'dirt', { cue: 'crate' }], ['horn', 1.5, 0, 0, 'dirt', { cue: 'horn' }], ['lever', 1, 0, 0, 'dirt', { cue: 'lever' }], ['hit', 1.5, 0.3, 2, 'dirt', { impact: 3 }], ['beacon', 6, 0, 0, 'dirt', { cue: 'beacon' }], ['paused', 2, 0, 0, 'dirt', { paused: 1 }]];
  const total = plan.reduce((n, p) => n + p[1], 0), ctx = new OfflineAudioContext(2, Math.ceil(total * 44100), 44100), mix = createMix(ctx, { id, weather }), dt = 1 / 30;
  mix.become(car); mix.volumes((4 / 5) ** 1.7 * 1.35, (3 / 5) ** 1.7 * 1.35);
  const wheel = () => ({ grounded: true, spin: 0, slip: 0, surface: { cover: 'dirt' }, compression: 0 }), v = { rpm: 800, throttle: 0, forwardSpeed: 0, lowRange: false, gear: 1, impact: 0, winch: null, spec: { radius: 0.4 }, wheels: [wheel(), wheel(), wheel(), wheel()] };
  let t = 0;
  for (const [, seconds, thr, sp, cover, x = {}] of plan) {
    const from = t;
    for (let k = 0; k * dt < seconds - 1e-6; k++) {
      const when = from + k * dt, first = k === 0;
      const tick = () => {
        v.throttle += (thr - v.throttle) * 0.12; v.forwardSpeed += (sp - v.forwardSpeed) * 0.06; v.lowRange = !!x.low; v.gear = sp > 3 ? 2 : 1;
        v.rpm = Math.max(800 + 1500 * v.throttle, (v.forwardSpeed + (x.slip ?? 0)) * (x.low ? 700 : 420)); v.impact = first && x.impact ? x.impact : v.impact * 0.8; v.winch = x.winch ? { tension: 9000 } : null;
        for (const w of v.wheels) { w.surface.cover = cover; w.slip = x.slip ?? 0; w.spin = (v.forwardSpeed + w.slip) / 0.4; w.compression = x.bumps && Math.random() < 0.05 ? Math.random() * 0.09 : w.compression * 0.6; }
        if (first && x.cue) mix.cue(x.cue);
        mix.update(v, { paused: !!x.paused, workshop: false, opening: false, wood: !!x.wood, time: 'day', shore: x.shore ?? 0 }, dt);
      };
      if (when === 0) tick(); else void ctx.suspend(when).then(() => { tick(); ctx.resume(); });
    }
    t += seconds;
  }
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), Rr = buf.getChannelData(1), rows = []; let at = 0;
  for (const [name, seconds] of plan) {
    const a = Math.round((at + (seconds > 2.5 ? 0.8 : 0)) * 44100), b = Math.round((at + seconds) * 44100); let sum = 0, peak = 0, zero = 0, jump = 0;
    for (let i = a; i < b; i++) { const s = L[i]; sum += s * s; peak = Math.max(peak, Math.abs(s), Math.abs(Rr[i])); if (i > a) { if (s * L[i - 1] < 0) zero++; jump = Math.max(jump, Math.abs(s - L[i - 1])); } }
    const db = (x) => (20 * Math.log10(x + 1e-9)).toFixed(1); rows.push(`${name.padEnd(18)} rms ${db(Math.sqrt(sum / (b - a)))} dB  peak ${db(peak)} dB  brightness ${Math.round((zero / (b - a)) * 22050)} Hz  biggest jump ${jump.toFixed(2)}`); at += seconds;
  }
  let bad = 0; for (const s of L) if (!Number.isFinite(s)) bad++;
  const pcm = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, Rr[i])) * 32767; }
  const bytes = new Uint8Array(pcm.buffer); let str = ''; for (let i = 0; i < bytes.length; i += 32768) str += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { rows, bad, wav: btoa(str) };
}, { id: map, weather: WEATHER[map], car });
console.log(`${map}, ${car}${r.bad ? `  ${r.bad} BROKEN SAMPLES` : ''}`); for (const x of r.rows) console.log(x);
const pcm = Buffer.from(r.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
writeFileSync(`${out}/${map}-${car}.wav`, Buffer.concat([h, pcm])); console.log(`${out}/${map}-${car}.wav`); await browser.close();
