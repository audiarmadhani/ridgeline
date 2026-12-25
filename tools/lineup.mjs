// node tools/lineup.mjs <out prefix> <vehicle...>  Rear three-quarter view of each vehicle, <prefix>-<id>.png
import { chromium } from 'playwright-core';
const [out, ...ids] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 420 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => m.type() === 'warning' && /triangles/.test(m.text()) && console.log(m.text()));
for (const id of ids) for (const [k, az, el] of [['a', 218, 10], ['b', 35, 16]]) {
  await page.goto(`http://localhost:5317/viewer.html?asset=garage&car=${id}&az=${az}&el=${el}&dist=8.6&y=1.05&fov=30`, { timeout: 200000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await page.screenshot({ path: `${out}-${id}-${k}.png` });
}
await browser.close();
