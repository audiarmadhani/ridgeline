// node tools/faults.mjs
// Faults found in review, each tried again in a browser: broken saves, bad addresses, a script that does not arrive, R on a bridge, and keys pressed at awkward moments.
import { chromium } from 'playwright-core';
const at = `http://localhost:${process.env.PORT ?? 5317}/`, Q = 'dpr=1&off=grass,shadow,water,post';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
let bad = 0;
const ok = (what, good, seen = '') => { if (!good) bad++; console.log(good ? 'ok  ' : 'FAIL', what, seen === '' ? '' : `(${typeof seen === 'object' ? JSON.stringify(seen) : seen})`); };
async function open(address, store = {}, before) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
  if (Object.keys(store).length) await page.addInitScript((s) => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } }, store);
  await before?.(page); await page.goto(at + address, { timeout: 200000 });
  return page;
}
const ready = (page) => page.waitForFunction(() => window.__ready === true, null, { timeout: 200000 }).then(() => true, () => false);
const nap = (page, ms) => page.waitForTimeout(ms);

{ // a script that does not arrive
  const page = await open(`?map=valley&${Q}`, {}, (p) => p.route('**/src/game/menu.ts*', (r) => r.abort()));
  ok('a missing script is reported', await page.waitForFunction(() => document.getElementById('loading').classList.contains('failed'), null, { timeout: 30000 }).then(() => true, () => false)); await page.close();
}
{ // broken saves, then keys at awkward moments
  const page = await open(`?map=valley&${Q}`, { 'ridgeline.setup.wagon': '{"front":"bull","lamps":7,"paint":99}', 'ridgeline.finds': '{"valley":3}', 'ridgeline.trip.valley': '{"next":2.5,"of":19,"time":"day"}', 'ridgeline.settings': '{"sound":"loud","music":80}', 'ridgeline.trip.snow': '{"next":7,"of":99,"time":"day"}' });
  if (!(await ready(page))) { ok('broken saves still start', false); process.exit(1); } ok('broken saves still start', true);
  const G = (f, a) => page.evaluate(f, a);
  await page.keyboard.press('KeyM'); await nap(page, 600);
  ok('no false promise about another map', !(await G(() => document.querySelector('#menu .maps').innerText)).includes('98')); await page.keyboard.press('Escape');
  await page.keyboard.press('KeyV'); await nap(page, 300); await G(() => document.querySelector('#menu [data-id=unimog]').click());
  ok('a vehicle can be picked', await page.waitForFunction(() => window.__game.driver.vehicle.spec.id === 'unimog', null, { timeout: 60000 }).then(() => true, () => false));
  await page.keyboard.press('KeyL'); const on = () => G(() => { const g = window.__game; return g.lights; });
  ok('L turns the lights on', await on()); await page.keyboard.press('KeyT'); await nap(page, 200); ok('dusk leaves them on', await on());
  await page.keyboard.press('KeyT'); await nap(page, 200); await page.keyboard.press('KeyT'); await nap(page, 200); ok('and morning turns them off', !(await on()));
  await page.keyboard.press('KeyQ'); await page.keyboard.press('KeyE'); await G(() => window.__game.trail.restore(5));
  await page.keyboard.press('Escape'); await nap(page, 200); await G(() => [...document.querySelectorAll('#menu button')].find((b) => /Start this map/.test(b.textContent)).focus());
  await page.keyboard.down('Enter'); for (let i = 0; i < 6; i++) { await nap(page, 40); await page.keyboard.down('Enter'); } await page.keyboard.up('Enter');
  ok('a held Enter does not start over', (await G(() => window.__game.trail.next)) === 5); await page.keyboard.press('Enter'); await nap(page, 300);
  ok('a second press does', (await G(() => window.__game.trail.next)) === 0); ok('low range and lock are off again', await G(() => { const v = window.__game.driver.vehicle; return !v.lowRange && !v.locked; }));
  // Cmd eats the key-up
  await page.keyboard.down('KeyW'); await nap(page, 100); await G(() => dispatchEvent(new KeyboardEvent('keyup', { key: 'Meta', code: 'MetaLeft' }))); ok('letting go of Cmd lets go of W', (await G(() => window.__game.controls.read().throttle)) === 0); await page.keyboard.up('KeyW');
  // winch and workshop
  const hooked = await G(async () => { const g = window.__game, v = g.driver.vehicle; for (const c of g.trail.checkpoints) { v.place(c.x, c.z, c.heading); g.driver.snap(); if (g.winch.find()) return true; } return false; });
  await nap(page, 200); await page.keyboard.press('KeyF'); await nap(page, 100); ok('winch hooked', hooked && await G(() => !!window.__game.driver.vehicle.winch));
  await page.keyboard.press('KeyB'); await nap(page, 100); ok('the workshop lets go of the cable', await G(() => !window.__game.driver.vehicle.winch && window.__game.workshop.isOpen)); await page.keyboard.press('KeyB');
  // the arrival shot
  await G(() => { const g = window.__game, L = g.map.lookout; g.driver.vehicle.place(L.x + 9, L.z + 9, 0); g.driver.snap(); }); await page.waitForFunction(() => window.__game.goal.playing); await page.keyboard.press('KeyB'); await nap(page, 200);
  ok('B ends the arrival shot at once', await G(() => window.__game.workshop.isOpen && !window.__game.goal.playing)); await page.keyboard.press('KeyB');
  const spot = () => G(() => window.__game.driver.vehicle.position.toArray()), a = await spot(); await page.keyboard.press('KeyC'); await nap(page, 200); const b = await spot(); ok('C stays put at the lookout', Math.hypot(a[0] - b[0], a[2] - b[2]) < 2);
  await page.close();
}
{ // R on the high rope bridge, and a bad address
  const page = await open(`?map=desert&at=oops&time=noon&${Q}`); ok('a bad address still starts', await ready(page));
  ok('and finds no crates', (await page.evaluate(() => window.__game.finds.count)) === 0);
  const r = await page.evaluate(() => {
    const g = window.__game, v = g.driver.vehicle, still = { steer: 0, throttle: 0, brake: 0, handbrake: true }, out = []; g.stop();
    for (const o of g.map.obstacles.filter((o) => o.kind === 'bridge')) { v.place(o.x, o.z, o.turn ?? 0); g.driver.snap(); for (let i = 0; i < 60; i++) g.driver.update(still, 1 / 60); const y = v.position.y, x = v.position.x, z = v.position.z; v.recover(); for (let i = 0; i < 60; i++) g.driver.update(still, 1 / 60); out.push([o.name ?? o.kind, +(v.position.y - y).toFixed(2), +Math.hypot(v.position.x - x, v.position.z - z).toFixed(1)]); }
    return out;
  });
  ok('R stays on every bridge of this map', r.length > 0 && r.every(([, dy, d]) => Math.abs(dy) < 1.5 && d < 4), r); await page.close();
}
await browser.close(); console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
