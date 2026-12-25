// node tools/swap.mjs [map]  Drives, then trades through every vehicle in the garage with real clicks, and tries C and Modify.
import { chromium } from 'playwright-core';
const map = process.argv[2] ?? 'valley';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('[error]', m.text().slice(0, 600)));
await page.goto(`http://localhost:5317/?map=${map}&dpr=1`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
const state = (label) => page.evaluate((label) => { const g = window.__game, v = g.driver.vehicle; const up = v.position.clone().set(0, 1, 0).applyQuaternion(v.rotation); return `${label}: ${v.spec.id} at ${v.position.toArray().map((n) => n.toFixed(1))} ${(v.forwardSpeed * 3.6).toFixed(1)} km/h tilt ${(Math.acos(Math.min(1, up.y)) * 57.3).toFixed(0)} next ${g.trail.next} trucks ${g.driver.truck.root.parent.children.filter((o) => o.name === 'truck').length} beams ${g.driver.truck.body.children.filter((o) => o.isSpotLight).length}`; }, label);
const drive = async (ms) => { await page.keyboard.down('KeyW'); await page.waitForTimeout(ms); await page.keyboard.up('KeyW'); };
await drive(4000); console.log(await state('drove'));
await page.keyboard.press('KeyV'); await page.waitForTimeout(700); await page.screenshot({ path: 'shots/swap-menu.png' });
const ids = await page.$$eval('#cars button', (b) => b.map((x) => x.dataset.id)); await page.keyboard.press('Escape');
for (const id of [...ids.slice(1), ids[0]]) {
  await page.keyboard.press('KeyV'); await page.click(`#cars [data-id=${id}]`);
  await page.waitForFunction((id) => window.__game.driver.vehicle.spec.id === id, id, { timeout: 60000 });
  await page.waitForTimeout(800); console.log(await state('swapped')); await drive(3000); console.log(await state('  drove')); await page.screenshot({ path: `shots/swap-${id}.png` });
}
await page.keyboard.press('KeyC'); await page.waitForTimeout(600); console.log(await state('C'));
await page.keyboard.press('KeyV'); await page.click('#modify'); await page.waitForTimeout(600);
console.log('workshop open', await page.evaluate(() => window.__game.workshop.isOpen)); await page.keyboard.press('Escape');
await browser.close();
