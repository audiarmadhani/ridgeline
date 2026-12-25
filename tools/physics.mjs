// node tools/physics.mjs [mapId]
// Drives into isolated trees, over and into boulders, and recovers on slopes, then prints how often something went wrong.
import { chromium } from 'playwright-core';
const id = process.argv[2] ?? 'valley';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5317}/?map=${id}&car=${process.env.CAR ?? 'wagon'}&dpr=1&chase=1&off=grass,shadow,water,post`, { timeout: 200000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 240000 });
console.log(await page.evaluate(async () => {
  const g = window.__game, v = g.driver.vehicle, S = g.solid, H = await import('/src/world/height.ts'), out = []; g.stop();
  const run = (input, sec, each) => { for (let i = 0; i < sec * 60; i++) { g.driver.update({ steer: 0, throttle: 0, brake: 0, handbrake: false, ...input }, 1 / 60); if (each?.() === false) return; } };
  const up = () => v.position.clone().set(0, 1, 0).applyQuaternion(v.rotation).y;
  const trunks = [...new Set(Array.from({ length: 4096 }, (_, k) => S.trunksNear((k % 64) * 16 - 504, Math.floor(k / 64) * 16 - 504)).flat())];
  const lonely = trunks.filter((t) => t.r > 0.1 && Math.abs(t.x) < 450 && Math.abs(t.z) < 450 && H.flatness(t.x, t.z, 8) > 0.98 && H.heightAt(t.x, t.z) > 1.5
    && !trunks.some((o) => o !== t && Math.abs(o.x - t.x) < 4 && o.z - t.z > -9 && o.z - t.z < 14) && ![2, 4, 6, 9, 12].some((d) => S.height(t.x, t.z + d) - H.heightAt(t.x, t.z + d) > 0.05)).slice(0, 70);
  for (const speed of [3, 7, 12, 20]) {
    let inside = 0, tipped = 0, flew = 0;
    for (const t of lonely) {
      v.place(t.x + 0.2, t.z + 8, 0); run({}, 0.2); v.velocity.set(0, v.velocity.y, -speed); v.wheels.forEach((w) => { w.spin = speed / v.spec.radius; });
      const y = v.position.y; let bad = false, high = false;
      run({ throttle: 0.3 }, 2, () => { const r = v.position.clone().set(t.x - v.position.x, 0, t.z - v.position.z).applyQuaternion(v.rotation.clone().conjugate()); bad ||= Math.abs(r.x) < v.spec.half - 0.2 && r.z > v.spec.front + 0.4 && r.z < v.spec.rear - 0.2; high ||= v.position.y > y + 2; });
      inside += bad; tipped += up() < 0.35; flew += high;
    }
    out.push(`tree at ${speed} m/s: ${lonely.length} hits, ${inside} passed through, ${tipped} tipped over, ${flew} thrown up`);
  }
  // boulders: every direction from 7 m away, where the ground is otherwise even
  const spots = [];
  for (let i = 0; i < 60000 && spots.length < 60; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 450, z = (Math.sin(i * 78.233) * 43758.5453 % 1) * 450, h = S.height(x, z) - H.heightAt(x, z);
    if (h > 0.5 && h < 2.5 && H.flatness(x, z, 6) > 0.97 && S.height(x, z + 8) - H.heightAt(x, z + 8) < 0.05 && !S.trunksNear(x, z + 4).some((t) => Math.hypot(t.x - x, t.z - z) < 10)) spots.push([x, z]);
  }
  for (const speed of [2, 6, 14]) {
    let tipped = 0, flew = 0;
    for (const [x, z] of spots) {
      v.place(x, z + 8, 0); run({}, 0.2); v.velocity.set(0, v.velocity.y, -speed); v.wheels.forEach((w) => { w.spin = speed / v.spec.radius; });
      let bad = false, high = false;
      run({ throttle: 0.4 }, 3, () => { bad ||= up() < 0.35; high ||= v.velocity.y > 5; });
      tipped += bad; flew += high;
    }
    out.push(`boulder at ${speed} m/s: ${spots.length} runs, ${tipped} tipped over, ${flew} thrown up`);
  }
  let runaway = 0, over = 0, n = 0;
  for (let i = 0; i < 40000 && n < 120; i++) {
    const x = (Math.sin(i * 9.731) * 43758.5453 % 1) * 450, z = (Math.sin(i * 51.17) * 43758.5453 % 1) * 450, f = H.flatness(x, z, 2);
    if (f > 0.95 || f < 0.78 || H.heightAt(x, z) < 1) continue;
    n++; v.place(x, z, i); v.recover(); run({}, 4); runaway += v.velocity.length() > 1; over += up() < 0.5;
  }
  out.push(`recover on slopes: ${n} tries, ${runaway} rolled away, ${over} tipped over`);
  return out.join('\n');
}));
await browser.close();
