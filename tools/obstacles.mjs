// node tools/obstacles.mjs <mapId> <out prefix> [names, comma separated]
// Pictures of every named obstacle as the driver meets it: the truck a little before it, the chase camera behind. ABOVE=1 looks down on it instead.
import { chromium } from 'playwright-core';
const [id, out, only = ''] = process.argv.slice(2), names = only.split(',').filter(Boolean);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1&chase=1${process.env.CAR ? `&car=${process.env.CAR}` : ''}`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
const spots = await page.evaluate((names) => {
  const g = window.__game, r = g.map.route; g.stop(); g.follow();
  return g.map.obstacles.filter((o) => o.name && (!names.length || names.includes(o.name))).map((o) => {
    // back along the way from the point nearest to it
    let at = 0, best = Infinity;
    r.forEach((p, i) => { const d = Math.hypot(p.x - o.x, p.z - o.z); if (d < best) { best = d; at = i; } });
    let i = at, left = (o.length ?? (o.count ?? 0) * (o.tread ?? o.spacing ?? 0)) / 2 + 6;
    while (i > 0 && left > 0) { left -= Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); i--; }
    const a = r[i], b = r[Math.min(r.length - 1, i + 1)];
    return { name: o.name, o: [o.x, o.z], x: a.x, z: a.z, heading: Math.atan2(a.x - b.x, a.z - b.z) };
  });
}, names);
for (const [i, s] of spots.entries()) {
  await page.evaluate(async ([s, above]) => {
    const g = window.__game; g.driver.vehicle.place(s.x, s.z, s.heading); g.driver.snap(); g.chase.settle();
    for (let k = 0; k < 60; k++) { g.driver.update({ steer: 0, throttle: 0, brake: 0, handbrake: true }, 1 / 60); g.winch.update(1 / 60); g.chase.update(g.driver.view, [0, 0], 1 / 60); }
    g.hud.say(s.name, 9, true);
    if (above) { const c = g.camera, dx = Math.sin(s.heading), dz = Math.cos(s.heading); c.position.set(s.o[0] + dx * 13, g.ground(...s.o) + 9, s.o[1] + dz * 13); c.lookAt(s.o[0], g.ground(...s.o), s.o[1]); c.updateMatrixWorld(); g.driver.vehicle.place(s.x + dx * 30, s.z + dz * 30, s.heading); }
    for (let k = 0; k < 4; k++) { g.draw(); await new Promise((r) => setTimeout(r, 130)); }
  }, [s, !!process.env.ABOVE]);
  const file = `${out}-${String(i).padStart(2, '0')}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 }); console.log(file, s.name);
}
await browser.close();
