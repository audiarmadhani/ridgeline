// node tools/garage.mjs [out]  Opens the menu and photographs it; prints how many vehicles and maps it lists.
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? 'shots/garage.png';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=valley&dpr=1&chase=1`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
await page.keyboard.press('KeyV'); await page.waitForTimeout(800);
await page.screenshot({ path: out });
console.log(out, await page.evaluate(() => ({ cars: document.querySelectorAll('#cars button').length, maps: document.querySelectorAll('#maps a').length, tall: document.querySelector('#menu').scrollHeight, high: innerHeight })));
await browser.close();
