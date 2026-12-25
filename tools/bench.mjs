// node tools/bench.mjs [mapId ...]
// Load time and GPU time of each map's opening view at 1440x900, pixel ratio 1.5. Only trust it on an idle machine.
import { chromium } from 'playwright-core';
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : ['valley', 'forest', 'jungle', 'snow', 'desert']) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const row = { id };
  for (const off of (process.env.OFF ?? '|shadow|grass|trees|water|post').split('|')) {
    const t = performance.now();
    await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1.5&bench=1${off && `&off=${off}`}`, { timeout: 200000 });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
    if (!off) row.load = Math.round((performance.now() - t) / 100) / 10;
    const { ms } = await page.evaluate(() => window.__stats);
    row[off ? `no ${off}` : 'gpu'] = ms.gpu; if (!off) row.cpu = ms.cpu;
  }
  console.log(JSON.stringify(row));
  await browser.close();
}
