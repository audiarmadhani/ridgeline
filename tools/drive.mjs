// node tools/drive.mjs '<json scenario>' [outPrefix]
// Scenario: { at:[x,z,heading], low, locked, steps:[{ t:seconds, steer, throttle, brake, handbrake, shot }], every:seconds, cam:[yaw,pitch,dist] }
// Runs the real game's physics step by step, prints telemetry, and saves a frame wherever `shot` is set.
import { chromium } from 'playwright-core';

const s = JSON.parse(process.argv[2]), out = process.argv[3] ?? 'shots/drive';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('[error]', m.text().slice(0, 600)));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${s.map ?? 'valley'}&car=${s.car ?? 'wagon'}&dpr=1&chase=1&at=${s.at ? s.at.join(',') : ''}`.replace(/&at=$/, ''), { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
await page.evaluate((s) => { const g = window.__game, v = g.driver.vehicle; g.stop(); g.follow(); v.lowRange = !!s.low; v.locked = !!s.locked; if (s.at) v.place(...s.at); if (s.cam) g.chase.aim(...s.cam); }, s);
let time = 0, n = 0;
for (const step of s.steps) {
  const every = s.every ?? 0.5;
  for (let left = step.t; left > 1e-6; left -= every) {
    const span = Math.min(every, left); time += span;
    const row = await page.evaluate(([step, span]) => {
      const g = window.__game, v = g.driver.vehicle, input = { steer: 0, throttle: 0, brake: 0, handbrake: false, ...step };
      const a = performance.now(), frames = Math.round(span * 60);
      let slip = 0;
      for (let i = 0; i < frames; i++) { g.driver.update(input, 1 / 60); g.chase.update(g.driver.view, [0, 0], 1 / 60); g.trail.update(v, g.driver.view.position, g.camera, true, false, 1 / 60); slip = Math.max(slip, ...v.wheels.map((w) => w.slip)); }
      const ms = (performance.now() - a) / frames;
      const up = v.position.clone().set(0, 1, 0).applyQuaternion(v.rotation);
      const f = (x, d = 1) => +x.toFixed(d);
      return `x ${f(v.position.x)} z ${f(v.position.z)} y ${f(v.position.y, 2)}  km/h ${f(v.forwardSpeed * 3.6)}  gear ${v.gear} rpm ${f(v.rpm, 0)}  tilt ${f(Math.acos(Math.min(1, up.y)) * 57.3)}  travel ${v.wheels.map((w) => (w.grounded ? '' : '*') + f(w.travel, 2)).join(' ')}  slip ${f(slip)}  ${v.wheels[0].surface.cover}  ${f(ms, 2)}ms`;
    }, [step, span]);
    console.log(`t ${time.toFixed(1)}  ${row}`);
  }
  if (step.shot) { await page.evaluate(async () => { window.__game.hud.update(window.__game.driver.view, window.__game.camera, 1, window.__game.trail); window.__game.draw(); await new Promise((r) => setTimeout(r, 150)); window.__game.draw(); }); await page.screenshot({ path: `${out}-${n}.png` }); console.log(`${out}-${n++}.png`); }
}
await browser.close();
