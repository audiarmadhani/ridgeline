// node tools/checkpoints.mjs [mapId ...]
// Lists each map's checkpoints and flags the ones a truck cannot stand at, or that are too far apart. Exits 1 if any is bad.
import { chromium } from 'playwright-core';
const ids = process.argv.slice(2);
let bad = 0;
for (const id of ids.length ? ids : ['valley', 'forest', 'jungle', 'snow', 'desert']) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1&chase=1&off=grass,shadow,water,post${process.env.CAR ? `&car=${process.env.CAR}` : ''}`, { timeout: 200000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
  const rows = await page.evaluate(() => {
    const g = window.__game, v = g.driver.vehicle, still = { steer: 0, throttle: 0, brake: 0, handbrake: false }; g.stop();
    let before = g.map.start;
    return g.trail.checkpoints.slice(0, -1).map((c, i) => {
      v.place(c.x, c.z, c.heading);
      for (let k = 0; k < 180; k++) g.driver.update(still, 1 / 60);
      const up = v.position.clone().set(0, 1, 0).applyQuaternion(v.rotation).y, moved = Math.hypot(v.position.x - c.x, v.position.z - c.z), gap = Math.hypot(c.x - before.x, c.z - before.z);
      before = c;
      return { i: i + 1, x: Math.round(c.x), z: Math.round(c.z), gap: Math.round(gap), tilt: Math.round(Math.acos(Math.min(1, up)) * 57.3), moved: +moved.toFixed(1) };
    });
  });
  const wrong = rows.filter((r) => r.tilt > 32 || r.moved > 1.5 || r.gap > 80);
  bad += wrong.length;
  console.log(`${id}: ${rows.length} checkpoints, gaps ${Math.min(...rows.map((r) => r.gap))} to ${Math.max(...rows.map((r) => r.gap))} m, steepest ${Math.max(...rows.map((r) => r.tilt))} degrees${wrong.length ? `, BAD ${JSON.stringify(wrong)}` : ''}`);
  await browser.close();
}
process.exit(bad ? 1 : 0);
