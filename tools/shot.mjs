// node tools/shot.mjs <path> <out.png> [width] [height]
// Needs `npm run dev` running. Waits for window.__ready, prints page errors and window.__stats.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [path = '/', out = 'shots/shot.png', w = '1280', h = '720'] = process.argv.slice(2);
mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=metal', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
let bad = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { bad++; if (bad < 12) console.log(`[${m.type()}]`, m.text().slice(0, 1500)); } });
page.on('pageerror', (e) => { bad++; console.log('[pageerror]', e.message); });
try {
  await page.goto(`http://localhost:${process.env.PORT ?? 5317}${path}`, { timeout: 200000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 200000 });
  await page.screenshot({ path: out, timeout: 120000 });
  console.log(out, JSON.stringify(await page.evaluate(() => window.__stats ?? null)));
} catch (e) { console.log('FAILED', e.message.split('\n')[0]); process.exitCode = 1; }
await browser.close();
