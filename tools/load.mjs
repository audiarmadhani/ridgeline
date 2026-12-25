// node tools/load.mjs <mapId>  Where the time goes between opening the page and the first picture: a CPU profile by function and by file.
import { chromium } from 'playwright-core';
const [id = 'valley'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const url = `${process.env.BASE ?? `http://localhost:${process.env.PORT ?? 5317}/`}?map=${id}`;
const open = async () => { const t = Date.now(); await page.goto(url, { timeout: 200000 }); await page.waitForFunction(() => document.querySelector('#loading')?.classList.contains('done'), null, { timeout: 240000 }); return (Date.now() - t) / 1000; };
console.log(`${id}: first ${(await open()).toFixed(1)} s, again ${(await open()).toFixed(1)} s`);
const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
const t = await open(), { profile } = await cdp.send('Profiler.stop');
const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), total = new Map(), parent = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
profile.samples.forEach((s, i) => self.set(s, (self.get(s) ?? 0) + profile.timeDeltas[i] / 1000));
const name = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/.*\/(src|node_modules)\//, '').replace(/\?.*/, '').split('/').slice(-3).join('/')}:${n.callFrame.lineNumber + 1}`;
const own = new Map(), files = new Map();
for (const [s, ms] of self) {
  const n = byId.get(s), f = n.callFrame.url.replace(/.*\/(src|node_modules)\//, '').replace(/\?.*/, '') || n.callFrame.functionName;
  own.set(name(n), (own.get(name(n)) ?? 0) + ms); files.set(f, (files.get(f) ?? 0) + ms);
  const seen = new Set(); for (let k = s; k; k = parent.get(k)) { const m = name(byId.get(k)); if (!seen.has(m)) { seen.add(m); total.set(m, (total.get(m) ?? 0) + ms); } }
}
const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `  ${v.toFixed(0).padStart(6)} ms  ${k}`).join('\n');
console.log(`profiled load ${t.toFixed(1)} s\nby file\n${top(files, 22)}\nown time\n${top(own, 25)}\nwith what it calls\n${top(total, 60)}`);
await browser.close();
