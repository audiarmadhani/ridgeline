// node tools/modes.mjs [map] [out folder] [menu|shop|trip|arrive]  Uses the game with the real keyboard through every mode and says what is wrong. Exits 1 on a failure.
// tools/modes.sh [map] runs the four parts side by side.
import { chromium } from 'playwright-core';
const [map = 'valley', out = 'shots/modes', only = ''] = process.argv.slice(2), part = (p) => !only || only === p;
import { mkdirSync } from 'node:fs'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
let bad = 0;
const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`); };
page.on('pageerror', (e) => check(`page error: ${e.message}`, false));
page.on('console', (m) => m.type() === 'error' && check(`console: ${m.text().slice(0, 300)}`, false));
const load = async (query = `?map=${map}&dpr=1`) => { await page.goto(`http://localhost:${process.env.PORT ?? 5317}/${query}`, { timeout: 200000 }); await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }); };
const tap = async (...keys) => { for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(90); } };
const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
const shot = (n) => page.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 85 });
const at = () => page.evaluate(() => { const g = window.__game, v = g.driver.vehicle; return { x: v.position.x, z: v.position.z, speed: v.forwardSpeed, low: v.lowRange, locked: v.locked, winch: !!v.winch, next: g.trail.next, menu: g.menu.isOpen, shop: g.workshop.isOpen, driving: document.body.classList.contains('driving'), car: v.spec.id, focus: document.activeElement?.textContent?.slice(0, 40), note: document.getElementById('note').textContent, arrived: g.goal.arrived, playing: g.goal.playing, tab: document.querySelector('#menu [aria-selected=true]')?.textContent, sound: g.sound.running }; });
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

let s, a, b;
const t0 = Date.now(); await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${map}&dpr=1`, { timeout: 200000 }); await page.waitForTimeout(700); await shot('0-loading');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }); console.log(`loaded in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (part('menu')) {
await page.waitForTimeout(900); await shot('1-opening');
check('loading screen is gone', await page.evaluate(() => getComputedStyle(document.getElementById('loading')).opacity < 0.05));
await tap('Escape'); s = await at(); check('Esc opens the pause page during the opening', s.menu && !s.driving && s.tab === 'Paused', `${s.tab}, focus "${s.focus}"`); await shot('2-pause');
await tap('KeyM'); check('M turns to the maps', (await at()).tab === 'Maps'); await page.waitForTimeout(250); await shot('3-maps');
await tap('KeyV'); check('V turns to the vehicles', (await at()).tab === 'Vehicles'); await page.waitForTimeout(400); await shot('4-vehicles');
await tap('Escape'); s = await at(); check('Esc closes it, opening still up', !s.menu && !s.driving);
await hold('KeyW', 2600); s = await at(); check('W starts the drive', s.driving && s.speed > 1, `${s.speed.toFixed(1)} m/s`); check('sound is running', s.sound); await shot('5-driving');
await page.keyboard.down('KeyW'); await page.waitForTimeout(300); await tap('KeyP'); a = await at(); await page.waitForTimeout(700); b = await at();
check('the truck stands still behind the menu, W held', a.menu && far(a, b) < 0.001, far(a, b).toFixed(4));
await tap('KeyR', 'KeyC', 'KeyF', 'KeyQ', 'KeyE'); b = await at(); check('driving keys do nothing in the menu', b.low === a.low && b.locked === a.locked && !b.winch && far(a, b) < 0.001);
await page.keyboard.up('KeyW'); if ((await at()).menu) await tap('Escape');
await page.waitForTimeout(1500); s = await page.evaluate(() => { const i = window.__game.controls.read(); return i.throttle + i.brake + Math.abs(i.steer); }); check('no key sticks after the menu', s === 0, s.toFixed(2));
await tap('KeyQ', 'KeyE'); s = await at(); check('Q and E work', s.low && s.locked, s.note);
}
if (part('shop')) {
await hold('KeyW', 600);
await tap('KeyB'); await page.waitForTimeout(1600); s = await at(); check('B opens the workshop', s.shop); await shot('6-workshop');
a = await at(); await hold('KeyW', 500); b = await at(); check('W does not drive in the workshop', far(a, b) < 0.3, far(a, b).toFixed(2));
await tap('KeyB'); check('B closes the workshop', !(await at()).shop);
await tap('KeyV', 'ArrowRight', 'ArrowDown'); s = await at(); check('arrow keys walk through the vehicles', s.menu && /[a-z]/i.test(s.focus ?? ''), s.focus);
await tap('Enter'); await page.waitForTimeout(2500); s = await at(); check('Enter takes that vehicle', !s.menu && s.car !== 'wagon', s.car); await shot('7-swapped');
}
if (part('trip')) {
await hold('KeyW', 300); await tap('KeyV', 'ArrowRight', 'Enter'); await page.waitForTimeout(2000);
// a checkpoint is kept, and the page goes on from it
await page.evaluate(() => { const g = window.__game, c = g.trail.checkpoints[2]; g.driver.vehicle.place(c.x, c.z, c.heading); g.driver.snap(); }); await page.waitForTimeout(700);
s = await at(); check('checkpoint counted', s.next === 3, `next ${s.next}, "${s.note}"`);
await load(''); await page.waitForTimeout(1000); s = await at(); check('after a reload it goes on from there, same map and vehicle', s.next === 3 && s.car !== 'wagon', `next ${s.next}, ${s.car}, "${s.note}"`); await shot('8-resumed');
await hold('KeyW', 800); await tap('Escape'); await shot('9-pause-mid'); await tap('Escape');
}
if (part('arrive')) {
await hold('KeyW', 300);
// arrival with a foot down
await page.keyboard.down('KeyW');
await page.evaluate(() => { const g = window.__game, L = g.map.lookout, r = g.map.route.at(-2); g.driver.vehicle.place(L.x + (r.x - L.x) * 0.5, L.z + (r.z - L.z) * 0.5, Math.atan2(r.x - L.x, r.z - L.z)); g.driver.snap(); });
await page.waitForTimeout(3600); s = await at(); check('arriving with W held plays the arrival shot', s.arrived && s.playing); a = await at(); await page.waitForTimeout(500); b = await at(); check('and the truck waits', far(a, b) < 0.4, far(a, b).toFixed(2)); await shot('10-arrival');
await page.keyboard.up('KeyW'); await page.waitForTimeout(200); await hold('KeyW', 300); check('a fresh press ends it', !(await at()).playing); await page.waitForTimeout(400); await shot('11-after');
await tap('Escape'); await page.waitForTimeout(200); await shot('12-pause-arrived');
const over = page.getByRole('button', { name: 'Start this map over' }); await over.click(); check('start over asks first', (await at()).menu); await page.getByRole('button', { name: /Sure/ }).click(); await page.waitForTimeout(800);
s = await at(); check('start over', !s.menu && s.next === 0 && !s.arrived, `next ${s.next}`); await shot('13-restarted');
await load(''); s = await at(); check('and the old trip is gone', s.next === 0);
}
console.log(bad ? `${bad} FAILED` : 'ALL OK'); await browser.close(); process.exit(bad ? 1 : 0);
