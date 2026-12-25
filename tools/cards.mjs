// node tools/cards.mjs [mapId ...]  Takes the pictures on the map cards from each map's opening view: public/maps/<mapId>.jpg
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
mkdirSync('public/maps', { recursive: true });
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : ['valley', 'forest', 'jungle', 'snow', 'desert']) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 450, height: 496 }, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=2`, { timeout: 200000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
  await page.addStyleTag({ content: '.hud, #loading { display: none !important; }' });
  await page.screenshot({ path: `public/maps/${id}.jpg`, type: 'jpeg', quality: 82 });
  console.log(`public/maps/${id}.jpg`);
  await browser.close();
}
