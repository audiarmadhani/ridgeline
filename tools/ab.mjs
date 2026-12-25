// node tools/ab.mjs <mapId> '<name = js run on window.__game as g, with k 0 or 1>' ['<another>' ...]
// GPU milliseconds per frame with each change off and on, taken in turns in one page, from three chase views along the way (VIEWS=n for more).
// Off and on are interleaved, so a busy machine blurs both alike.
import { chromium } from 'playwright-core';
const [id, ...changes] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => { console.log('[pageerror]', e.message); process.exit(1); });
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1.5&chase=1${process.env.Q ?? ''}`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
const rows = await page.evaluate(async ([changes, views]) => {
  const g = window.__game, r = g.map.route, still = { steer: 0, throttle: 0, brake: 0, handbrake: true }, all = changes.map((c) => { const [, name, js] = /^\s*([^=]+?)\s*=\s*([\s\S]+)$/.exec(c); return { name, set: new Function('g', 'k', js), got: [[], []] }; }); g.stop(); g.follow();
  g.kids = (test, k) => g.scene.traverse((o) => { if (o.isMesh && test(o)) { o.was ??= o.layers.mask; o.layers.mask = k ? 0 : o.was; } });
  for (let v = 0; v < views; v++) {
    const i = Math.round(((v + 0.5) / views) * (r.length - 2)), a = r[i], b = r[i + 1];
    g.driver.vehicle.place(a.x, a.z, Math.atan2(-(b.x - a.x), -(b.z - a.z))); g.driver.snap(); g.chase.settle();
    for (let k = 0; k < 20; k++) { g.driver.update(still, 1 / 60); g.chase.update(g.driver.view, [0, 0], 1 / 60); }
    await g.bench();
    for (const c of all) { const t = [[], []]; for (let k = 0; k < 4; k++) { c.set(g, k % 2); if (k < 2) g.draw(); t[k % 2].push((await g.bench()).gpuBest); } c.set(g, 0); t.forEach((l, k) => c.got[k].push(Math.min(...l))); }
  }
  return all.map((c) => [c.name, ...c.got]);
}, [changes.length ? changes : ['nothing = 0'], +(process.env.VIEWS ?? 3)]);
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
for (const [name, off, on] of rows) console.log(`${id}  ${name}: ${mean(off).toFixed(1)} -> ${mean(on).toFixed(1)} ms  (${off.map((x, i) => `${x}/${on[i]}`).join('  ')})`);
await browser.close();
