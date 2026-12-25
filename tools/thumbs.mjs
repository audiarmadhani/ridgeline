// node tools/thumbs.mjs <vehicle...>  Cut-out pictures for the garage menu, in public/garage/.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
mkdirSync('public/garage', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 330, height: 216 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
for (const id of process.argv.slice(2)) {
  await page.goto(`http://localhost:5317/viewer.html?asset=garage&car=${id}&bare=1&dpr=2&az=-140&el=13&dist=${process.env.DIST ?? 8.9}&y=1.12&fov=27`, { timeout: 200000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await page.screenshot({ path: `public/garage/${id}.png`, omitBackground: true });
}
await browser.close();
