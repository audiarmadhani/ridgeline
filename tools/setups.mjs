// node tools/setups.mjs <vehicle> [out.jpg]  Contact sheet of one vehicle in several setups, front and back.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const [car = 'wagon', out = `shots/setups-${car}.jpg`] = process.argv.slice(2);
const setups = ['', 'front:steel,rear:steel,wheels:white,tyres:mud,roof:loaded,lamps:spots,snorkel:true,awning:true,can:true,flag:true,paint:1',
  'front:tube,rear:tube,wheels:beadlock,tyres:mud,roof:none,lamps:roof,flag:true,gear:false,paint:2', 'front:steel,rear:stock,wheels:alloy,roof:tent,lamps:all,awning:true,snorkel:true,paint:3',
  'front:stock,rear:tube,wheels:black,roof:rack,lamps:bar,can:true,gear:false,paint:1',
  'lamps:spots', 'lamps:roof']; // the last two: its own bumper with lamps, its own roof with roof lamps
const dir = mkdtempSync(`${tmpdir()}/setups-`), files = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 400)); });
for (const s of setups) for (const [az, el] of [[145, 14], [-38, 22]]) {
  await page.goto(`http://localhost:5317/viewer.html?asset=garage&car=${car}&setup=${s}&az=${az}&el=${el}&dist=${process.env.DIST ?? 11.5}&y=1.1&fov=30`, { timeout: 200000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  files.push(`${dir}/${files.length}.png`);
  await page.screenshot({ path: files.at(-1) });
}
await browser.close();
execFileSync('montage', [...files, '-tile', '2x', '-geometry', '900x600+4+4', '-quality', '88', out]);
console.log(out);
