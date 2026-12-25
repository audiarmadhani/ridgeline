// node tools/look.mjs <mapId> <out prefix> '<json list of [name, "x,h,z", "x,h,z", fov?]>' [extra query]
// Several views of one map from a single page load. Heights are above the ground. `name` may also be ["name","chase","x,z,heading"].
import { chromium } from 'playwright-core';
const [id, out, list, extra = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('[error]', m.text().slice(0, 600)));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1&chase=1${process.env.CAR ? `&car=${process.env.CAR}` : ''}${extra}`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
for (const [name, a, b, fov = 44] of JSON.parse(list)) {
  await page.evaluate(async ([a, b, fov]) => {
    const g = window.__game, V = g.driver.vehicle.position.constructor; g.stop(); g.follow();
    if (a === 'chase') {
      const [x, z, h] = b.split(',').map(Number); g.driver.vehicle.place(x, z, h); g.driver.snap(); g.chase.aim(0, 0.32, 12);
      for (let i = 0; i < 90; i++) { g.driver.update({ steer: 0, throttle: 0, brake: 0, handbrake: true }, 1 / 60); g.winch.update(1 / 60); g.chase.update(g.driver.view, [0, 0], 1 / 60); }
    } else {
      const at = (s) => { const [x, h, z] = s.split(',').map(Number); return new V(x, g.ground(x, z) + h, z); };
      g.camera.fov = fov; g.camera.updateProjectionMatrix(); g.camera.position.copy(at(a)); g.camera.lookAt(at(b));
    }
    for (let i = 0; i < 3; i++) { g.draw(); await new Promise((r) => setTimeout(r, 90)); }
  }, [a, b, fov]);
  await page.screenshot({ path: `${out}-${name}.jpg`, type: 'jpeg', quality: 86 });
  console.log(`${out}-${name}.jpg`);
}
await browser.close();
