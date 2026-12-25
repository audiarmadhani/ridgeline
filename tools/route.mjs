// node tools/route.mjs <mapId> [outPrefix] [shotEverySeconds] ['{"from":waypointIndex,"to":waypointIndex}' or '{"part":[1,3]}' for the first third]
// Drives the map's `route` with a cautious autopilot, using only the controls a player has, and reports where it struggles.
// Exits 1 if the lookout is not reached. Saves a frame every `shotEverySeconds` of game time (0 for none).
import { chromium } from 'playwright-core';
const [id = 'valley', out = `shots/route-${process.argv[2] ?? 'valley'}`, shots = '0', extra = '{}'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('[error]', m.text().slice(0, 600)));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&dpr=1&chase=1${process.env.CAR ? `&car=${process.env.CAR}` : ''}`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
await page.evaluate(({ from = 0, to, part }) => {
  const g = window.__game, v = g.driver.vehicle, route = g.map.route; if (part) { from = Math.round(((part[0] - 1) / part[1]) * route.length); if (part[0] < part[1]) to = Math.round((part[0] / part[1]) * route.length) + 2; } // parts overlap a little
   g.stop(); g.follow();
  const s = window.__auto = { i: from, time: 0, still: 0, back: 0, resets: 0, winches: 0, log: [], done: false, best: 1e9, slow: 0 };
  if (from) { const a = route[from - 1], b = route[from]; v.place(a.x, a.z, Math.atan2(a.x - b.x, a.z - b.z)); }
  const nose = v.position.clone();
  s.tick = () => {
    const w = route[s.i], dt = 1 / 60, p = v.position;
    s.time += dt;
    nose.set(0, 0, -1).applyQuaternion(v.rotation);
    const dx = w.x - p.x, dz = w.z - p.z, d = Math.hypot(dx, dz);
    const bearing = Math.atan2(nose.x * dz - nose.z * dx, nose.x * dx + nose.z * dz); // + is to the right
    v.lowRange = !!w.low || s.slow > 3; v.locked = s.slow > 3 || !!w.winch;
    const inside = g.scout.inside(p) ?? g.scout.inside(p.clone().addScaledVector(nose, 5));
    if (inside && inside.kind !== 'lean') { v.lowRange = true; v.locked = v.locked || inside.kind !== 'bridge'; if (inside !== s.inside && inside.kind !== 'post') s.log.push(`t ${s.time.toFixed(0)}: ${inside.name ?? inside.kind}`); s.inside = inside; }
    const calm = !inside ? 9 : { mud: 3, pool: 2.6, bridge: 1.8, logs: 1.6, waves: 1.8, steps: 1.8, rocks: 1.5, gully: 1.8 }[inside.kind] ?? 9;
    const want = Math.min(w.speed ?? 6, calm), speed = v.forwardSpeed;
    let input = { steer: Math.max(-1, Math.min(1, bearing * 2.2)), throttle: 0, brake: 0, handbrake: false };
    if (s.back > 0) { s.back -= dt; input.brake = 0.7; input.steer *= -1; }
    else if (speed < want) input.throttle = Math.min(1, 0.25 + (want - speed) * 0.35 + s.slow * 0.12); else if (speed > want + 1) input.brake = Math.min(0.6, (speed - want - 1) * 0.3);
    if (d < s.best - 0.3) { s.best = d; s.slow = Math.max(0, s.slow - 0.4); s.still = 0; } else { s.still += dt; s.slow += dt * 0.5; }
    const where = `t ${s.time.toFixed(0)} wp ${s.i} at ${p.x.toFixed(0)},${p.z.toFixed(0)} y ${p.y.toFixed(1)} on ${v.wheels.map((q) => q.surface.cover).join('/')}`;
    if (w.winch && !v.winch && s.still > 0.5 && g.winch.toggle()) { s.winches++; s.log.push(`${where}: winch`); s.still = 0; }
    if (s.still > 3 && !v.winch && inside && g.winch.post && g.winch.toggle()) { s.winches++; s.log.push(`${where}: winched to the post`); s.still = 0; }
    if (s.still > 7 && !v.winch) {
      if (s.tries++ < 3) { s.back = 2.2; s.log.push(`${where}: backed up`); }
      else if (g.winch.toggle()) { s.winches++; s.tries = 0; s.log.push(`${where}: STUCK, winched out`); }
      else { v.place(p.x, p.z, Math.atan2(-dx, -dz)); s.resets++; s.log.push(`${where}: STUCK, reset`); s.tries = 0; }
      s.still = 0; s.best = 1e9;
    }
    if (v.winch && s.still > 12) { v.winch = null; s.log.push(`${where}: winch gave up`); s.still = 0; }
    const up = v.position.clone().set(0, 1, 0).applyQuaternion(v.rotation).y;
    if (up < 0.25) { s.flips = (s.flips ?? 0) + 1; s.log.push(`${where}: ROLLED OVER`); v.place(p.x, p.z, Math.atan2(-dx, -dz)); }
    g.driver.update(input, dt); g.winch.update(); g.goal.update(v.position, dt); g.finds.update(v.position, dt); g.trail.update(v, g.driver.view.position, g.camera, !g.goal.playing, g.goal.arrived, dt); g.chase.update(g.driver.view, [0, 0], dt);
    if (d < (w.winch ? 5 : 3.5) || (g.goal.playing && s.i > route.length - 3)) {
      s.log.push(`${where}: reached`); s.i++; s.best = 1e9; s.slow = 0; s.tries = 0; s.still = 0;
      if (g.goal.playing || s.i >= (to ?? route.length)) s.done = true; s.part = to !== undefined && s.done && !g.goal.playing;
    }
  };
  s.tries = 0;
}, JSON.parse(extra));
let printed = 0, n = 0;
for (let chunk = 0; chunk < 1200; chunk++) {
  const r = await page.evaluate(() => { const s = window.__auto; for (let i = 0; i < 60 && !s.done; i++) s.tick(); return { done: s.done, log: s.log, time: s.time, resets: s.resets, winches: s.winches, flips: s.flips ?? 0, lit: window.__game.goal.playing || s.part, part: s.part }; });
  for (; printed < r.log.length; printed++) console.log(r.log[printed]);
  const every = Number(shots);
  if ((every && chunk % every === every - 1) || (every && r.done)) { await page.evaluate(async () => { const g = window.__game; g.hud.update(g.driver.view, g.camera, 1, g.trail); g.draw(); await new Promise((q) => setTimeout(q, 120)); g.draw(); }); await page.screenshot({ path: `${out}-${n}.jpg`, quality: 85, type: 'jpeg' }); console.log(`${out}-${n++}.jpg`); }
  if (r.done || r.time > 1100) { console.log(`${r.part ? 'PART DONE' : r.lit ? 'LOOKOUT REACHED' : 'NOT REACHED'} in ${r.time.toFixed(0)} s of driving, ${r.winches} winches, ${r.resets} resets, ${r.flips} rollovers`); await browser.close(); process.exit(r.lit ? 0 : 1); }
}
