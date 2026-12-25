// node tools/crowns.mjs <mapId> <out prefix>
// Puts the truck along the way with the chase camera behind it, and pictures the places where a plant had to stand aside for the camera.
import { chromium } from 'playwright-core';
const [id, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1&chase=1`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
const stand = (i) => page.evaluate(async (i) => {
  const g = window.__game, r = g.map.route; g.stop(); g.follow();
  const a = r[i], b = r[i + 1]; g.driver.vehicle.place(a.x, a.z, Math.atan2(-(b.x - a.x), -(b.z - a.z))); g.driver.snap(); g.chase.settle();
  for (let k = 0; k < 20; k++) { g.driver.update({ steer: 0, throttle: 0, brake: 0, handbrake: true }, 1 / 60); g.chase.update(g.driver.view, [0, 0], 1 / 60); }
  g.camera.updateMatrixWorld(); g.scatter.update(g.camera.position, g.camera.getWorldDirection(g.camera.position.clone()), window.__f ??= new (class { intersectsSphere() { return true; } })(), g.driver.view.position);
  return g.scatter.hidden;
}, i);
const n = await page.evaluate(() => window.__game.map.route.length), step = Math.max(1, Math.floor(n / 60)), hits = [];
for (let i = 0; i < n - 1; i += step) { const h = await stand(i); if (h) hits.push([h, i]); }
console.log(`${id}: ${n} points, plants stood aside at ${hits.length} of ${Math.ceil((n - 1) / step)}`);
for (const [h, i] of hits.sort((a, b) => b.x - a.x).slice(0, 2)) {
  await stand(i); await page.evaluate(async () => { for (let k = 0; k < 3; k++) { window.__game.draw(); await new Promise((r) => setTimeout(r, 90)); } });
  await page.screenshot({ path: `${out}-${id}-${i}.jpg`, type: 'jpeg', quality: 86 }); console.log(`${out}-${id}-${i}.jpg ${h} aside`);
}
await browser.close();
