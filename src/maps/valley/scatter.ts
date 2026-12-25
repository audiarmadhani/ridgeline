import { Color, Vector3, type Object3D } from 'three/webgpu';
import { BOULDER, PLANT, createBoulders, createBroadleaf, createBushes, createLarches, createPines, createPlants, createRocks, createStumps } from '../../flora';
import { createValleyAspens } from '../../flora/valleyAspen';
import { createCanoe, createFirePlace, createRopeRail, createTent } from '../../flora/valleyCamp';
import { createValleyFoam, createValleySpray, createValleyStream, type Row } from '../../flora/valleyWater';
import { createCabin, createCairn, createLog, createSign } from '../../landmarks';
import { hex } from '../../look/palette';
import { fallAt, flatness, HALF, heightAt, insideMap, obstacles, trailAt } from '../../world/height';
import { clamp01, fbm, lerp, noise, smooth } from '../../world/noise';
import { bridgeForm, world } from '../../world/obstacles';
import type { ScatterKit } from '../../world/scatter';
import { along, CABIN, CRAG, CREEK, detourAt, GORGE, gorgeAt, granite, lakeRadius, SPIT, upland, WALL_FALL, WAY, wayAt } from './land';
import { BRIDGE } from './map';

const SIZE_IN = HALF * 2 - 12, LEAVES = [0xc42f2e, hex.leafRed, hex.leafOrange, 0xf7b32e, 0xffd447];
const EYE = { x: 2.6, z: 13.5 };

export function scatter(kit: ScatterKit) {
  const { rnd, put } = kit;
  const pines = kit.kind(createPines(), { near: 45, mid: 150, reach: 3200, solid: 'trunk' });
  const larches = kit.kind(createLarches(), { near: 45, mid: 150, reach: 2600, solid: 'trunk' });
  const aspens = kit.kind(createValleyAspens().slice(0, 3), { near: 38, mid: 130, reach: 1500, solid: 'trunk' });
  const leafy = kit.kind(createBroadleaf().slice(1, 3), { near: 40, mid: 150, reach: 1600, solid: 'trunk' });
  const bushes = kit.kind(createBushes(), { near: 25, mid: 70, reach: 300 });
  const plants = kit.kind(createPlants(), { near: 22, mid: 60, reach: 130, shadows: false });
  const stumps = kit.kind(createStumps(), { near: 30, mid: 80, reach: 250, solid: 'trunk' });
  const rocks = createBoulders(), boulders = kit.kind(rocks, { near: 60, mid: 180, reach: 1700, solid: 'rock' });
  const stones = kit.kind(createRocks().slice(0, 3), { near: 35, mid: 100, reach: 320, shadows: false, solid: 'rock' });

  // ---- where things may stand
  const bowl = (x: number, z: number) => Math.hypot(x - 150, z + 185);
  const creek = (x: number, z: number) => { let d = 1e9; for (let i = 0; i < CREEK.length - 1; i++) { const [ax, az] = CREEK[i], dx = CREEK[i + 1][0] - ax, dz = CREEK[i + 1][1] - az, t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
  /** Clear of the way, the gorge, the creek and the cabin, for something `r` metres wide. */
  const clear = (x: number, z: number, r: number) => kit.clear(x, z, r) && wayAt(x, z).d > Math.min(12.9, r) && detourAt(x, z) > Math.min(r, 3) && Math.hypot(x - SPIT[0][0] + 8, z - SPIT[0][1]) > 7 + r && gorgeAt(x, z) > 9.5 + r && bowl(x, z) > 16.5 + r && (x < 150 || creek(x, z) > 3.4 + r) && Math.hypot(x - CABIN.x, z - CABIN.z) > 9 + r && Math.hypot(x - CRAG.x, z - CRAG.z) > CRAG.top + r;
  /** The opening view: nothing tall may stand between the start and the near shore. */
  const view = (x: number, z: number) => { const dx = x - EYE.x, dz = EYE.z - z, a = Math.atan2(dx, dz); return smooth(-0.25, -0.17, a) * smooth(0.62, 0.54, a) * smooth(215, 180, Math.hypot(dx, dz)); };
  const near = (x: number, z: number, cx: number, cz: number, r: number) => smooth(r, r * 0.72, Math.hypot(x - cx, z - cz) + 0.28 * r * noise(x / 15 + cx, z / 15));

  const white = () => new Color().setScalar(0.92 + rnd() * 0.12);
  const leaf = (hue: number) => { const f = clamp01(hue) * (LEAVES.length - 1.001), i = Math.floor(f); return new Color(LEAVES[i]).lerp(new Color(LEAVES[i + 1]), f - i); };
  /** Reds, oranges and yellows side by side, in drifts a few trees across. */
  const autumn = (x: number, z: number, shift = 0) => leaf(0.56 + shift + 0.75 * noise(x / 21 + 7, z / 21) + (rnd() - 0.5) * 0.5);

  // ---- trees: dense stands with firm edges, open gold between them
  /** The aspen wood between the meadow and the lake, wrapped round the hollow. */
  const wood = (x: number, z: number) => Math.max(near(x, z, -30, -50, 26), near(x, z, -62, -74, 34), near(x, z, -70, -104, 30), near(x, z, -20, -96, 20), near(x, z, -46, -124, 18)) * (1 - view(x, z));
  /** Groves of aspen and maple on the high ground, beside the meadow and up the crag. */
  const grove = (x: number, z: number) => {
    if (x > 60 && x < 260 && z < -60) return Math.max(near(x, z, 116, -166, 13), near(x, z, 166, -222, 17), near(x, z, 128, -250, 11), near(x, z, 214, -200, 26), near(x, z, 190, -252, 22), near(x, z, 160, -140, 24), 0.8 * smooth(0.14, 0.3, noise(x / 27, z / 27 + 3)) * smooth(112, 96, Math.hypot(x - CRAG.x, z - CRAG.z)));
    return Math.max(near(x, z, 74, -58, 24), near(x, z, 96, -18, 26), near(x, z, -48, 24, 22), smooth(0.2, 0.32, fbm(x / 58 - 13, z / 58 + 4, 2) + 0.14 * smooth(2.4, 1.3, lakeRadius(x, z)))) * (1 - view(x, z));
  };
  const stand = (x: number, z: number) => smooth(0.08, 0.2, fbm(x / 120 + 2, z / 120 - 7, 3) + 0.26 * smooth(120, 330, Math.abs(x - 10))) * (1 - view(x, z)) * (1 - 0.75 * upland(x, z));
  const golden = (x: number, z: number) => smooth(0.12, 0.5, noise(x / 46 - 3, z / 46 + 8));
  const conifer = (x: number, z: number, s: number) => { const l = rnd() < 0.08 + 0.5 * golden(x, z); put(l ? larches : pines, x, z, l ? s * 0.92 : s, white()); };
  const STEP = 4.3;
  for (let gz = -HALF; gz < HALF; gz += STEP) for (let gx = -HALF; gx < HALF; gx += STEP) {
    const x = gx + rnd() * STEP, z = gz + rnd() * STEP, roll = rnd(), size = rnd(), kindOf = rnd();
    if (!insideMap(x, z, 4) || lakeRadius(x, z) < 1.16 || flatness(x, z) < 0.7 || !clear(x, z, 3.7)) continue;
    const w = wood(x, z), g = grove(x, z), f = stand(x, z);
    if (roll < w * 0.62) { if (kindOf < 0.84) put(aspens, x, z, lerp(0.75, 1.15, size), autumn(x, z, 0.1)); else if (kindOf < 0.93) put(leafy, x, z, lerp(0.6, 0.95, size), autumn(x, z, -0.15)); else conifer(x, z, lerp(0.5, 0.95, size)); }
    else if (w < 0.1 && roll < g * 0.42) { if (kindOf < 0.55) put(aspens, x, z, lerp(0.6, 1, size), autumn(x, z)); else put(leafy, x, z, lerp(0.65, 1.1, size), autumn(x, z, -0.12)); }
    else if (w < 0.1 && roll > 1 - f * 0.36 - 0.0012) conifer(x, z, lerp(0.55, 1.35, size * 0.55 + f * 0.35));
  }
  // spruces and larches cling to the crag wherever there is a bit of level rock
  for (let i = 0; i < 620; i++) {
    const a = rnd() * 6.283, r = lerp(CRAG.top + 5, CRAG.base + 6, Math.sqrt(rnd())), x = CRAG.x + Math.cos(a) * r, z = CRAG.z + Math.sin(a) * r;
    if (flatness(x, z) > 0.66 && lakeRadius(x, z) > 1.04 && clear(x, z, 3.9)) conifer(x, z, lerp(0.32, 0.75, rnd()));
  }

  // ---- undergrowth: bushes in patches, dotted stalks and lupins in drifts, reeds in the wet places
  for (let i = 0; i < 5600; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN, f = Math.max(stand(x, z), wood(x, z));
    if (lakeRadius(x, z) < 1.16 || flatness(x, z) < 0.74 || !clear(x, z, 3)) continue;
    if (rnd() < f * (1 - f) * 2 + 0.16 * wood(x, z) + 0.5 * smooth(0.34, 0.5, noise(x / 24, z / 24))) put(bushes, x, z, lerp(0.6, 1.4, rnd()), white());
  }
  for (let i = 0; i < 26000; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN, d = noise(x / 19 + 40, z / 19), e = noise(x / 27, z / 27 + 60);
    if (Math.max(d, e) < 0.34 || lakeRadius(x, z) < 1.2 || flatness(x, z) < 0.8 || !clear(x, z, 2.2)) continue;
    if (e > 0.5) put(plants, x, z, lerp(0.8, 1.3, rnd()), white(), { model: PLANT.lupin });
    else if (d > 0.34) put(plants, x, z, lerp(0.8, 1.5, rnd()), white(), { model: PLANT.stalks });
  }
  const reed = (x: number, z: number, s: number) => put(plants, x, z, s, new Color(0xc9a04c).lerp(new Color(0x8f9a48), rnd()), { model: PLANT.tuft, stretch: new Vector3(0.8, 1.75, 0.8), tilt: 0.12 });
  const wet = [along(126), along(150.5), along(565)];
  wet.forEach((c, k) => { for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 5 + 8 * rnd() * rnd() + (k === 1 ? 1.5 : 0), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (wayAt(x, z).d > 3.4 && noise(x / 5, z / 5) > -0.15) reed(x, z, lerp(0.7, 1.25, rnd())); } });
  for (let i = 0; i < 5200; i++) {
    const a = rnd() * 6.283, x = -55 + Math.cos(a) * 178, z = -285 + Math.sin(a) * 152, k = lerp(0.72, 1.02, rnd()), px = lerp(-55, x, k), pz = lerp(-285, z, k), h = heightAt(px, pz);
    if (h > -0.4 && h < 0.7 && granite(px, pz) < 0.2 && noise(px / 13, pz / 13) > 0.12 && wayAt(px, pz).d > 5) reed(px, pz, lerp(0.8, 1.4, rnd()));
  }

  // ---- granite: smooth grey masses in heaps, half buried
  const grey = () => new Color(0xffffff).lerp(new Color(0xe6e2ee), rnd()).multiplyScalar(0.93 + rnd() * 0.12);
  /** One boulder, unless it would stand within `gap` metres of the middle of the way. */
  const rock = (x: number, z: number, s: number, model: number, gap = 3.1, opts: Parameters<typeof put>[5] = {}) => {
    const r = rocks[model].radius * s * Math.max(opts.stretch?.x ?? 1, opts.stretch?.z ?? 1), d = Math.min(wayAt(x, z).d, detourAt(x, z) + 0.6);
    if (d < Math.min(12.9, gap + r * 0.92) || trailAt(x, z) < gap + r * 0.92 || Math.hypot(x - CABIN.x, z - CABIN.z) < 7 + r || Math.hypot(x - CRAG.x, z - CRAG.z) < CRAG.top - 1 + r || Math.hypot(x, z) < 7 + r) return false;
    if (gorgeAt(x, z) < 14 && Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 11.5 + r && heightAt(x, z) > 6) return false;
    // sunk as far as the ground falls away under it; left out where that would swallow it, on a wall
    const fall = fallAt(x, z, Math.min(r, rocks[model].radius * s) * 0.85) / s;
    if (fall > 1.3) return false;
    put(boulders, x, z, s, grey(), { model, tilt: 0.22, ...opts, settle: false, sink: (opts.sink ?? 0.28) + Math.max(0, fall - 0.25) });
    return true;
  };
  const round = () => BOULDER.round + Math.floor(rnd() * 3);
  const heap = (x: number, z: number, scale: number, n: number, gap = 3.3) => {
    rock(x, z, scale, rnd() < 0.7 ? round() : Math.floor(rnd() * 2), gap);
    for (let k = 0; k < n; k++) { const a = rnd() * 6.28, d = scale * (0.8 + rnd() * 1.3); rock(x + Math.cos(a) * d, z + Math.sin(a) * d, scale * lerp(0.22, 0.7, rnd() * rnd()), Math.floor(rnd() * 5), gap, { tilt: 0.35 }); }
  };
  for (let i = 0; i < 420; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN, lake = lakeRadius(x, z), steep = 1 - flatness(x, z), shore = lake > 0.95 && lake < 1.12;
    if (lake < 0.95 || (view(x, z) > 0.5 && lake > 1.2) || granite(x, z) > 0.4 && lake < 1.5 || gorgeAt(x, z) < 14 || (x > 150 && creek(x, z) < 6)) continue;
    if (rnd() < (shore ? 0.6 : 0.10 + steep * 1.2)) heap(x, z, shore ? lerp(0.9, 2.6, rnd()) : lerp(1.6, 6, rnd() * rnd()), 3 + Math.floor(rnd() * 5));
  }

  // The granite bay: a wall of boulders as big as houses on the land side of the shelf, and strays in the shallows.
  for (let s = 206; s < 304; s += 2.6) {
    const big = lerp(2.4, 5.2, rnd() ** 1.4), model = [BOULDER.round, BOULDER.slab, BOULDER.egg, BOULDER.slab][Math.floor(rnd() * 4)], q = along(s, 3.6 + rocks[model].radius * big * (0.95 + 0.3 * rnd()));
    rock(q.x, q.z, big, model, 3.2, { tilt: 0.18, sink: 0.22 });
    const back = along(s + rnd() * 3, 14 + rnd() * 9); if (noise(s / 9, 2) > -0.3) rock(back.x, back.z, lerp(2.6, 6, rnd()), round(), 6, { sink: 0.4 });
  }
  for (let i = 0; i < 46; i++) {
    const q = along(lerp(196, 306, rnd()), -(6 + 22 * rnd() * rnd())), h = heightAt(q.x, q.z);
    if (h < 1.6 && h > -4) rock(q.x, q.z, lerp(0.5, 2.6, rnd() * rnd()) + (h < -1.5 ? 1.2 : 0), rnd() < 0.5 ? Math.floor(rnd() * 2) : round(), 3.6, { sink: 0.2 });
  }
  // two of them lean toward each other over the way: the squeeze before the gorge
  for (const side of [-1, 1]) { const q = along(296, side * (2.45 + rocks[BOULDER.egg].radius * 2.5)); put(boulders, q.x, q.z, 2.5, grey(), { model: BOULDER.egg, turn: q.heading + (side > 0 ? 0 : Math.PI), sink: 0.1 }); }
  // The gorge: blocks fallen from its walls, and a broken rim above.
  for (let i = 0; i < GORGE.length - 1; i++) for (let k = 0; k < 9; k++) {
    const t = (k + rnd()) / 9, [ax, az] = GORGE[i], [bx, bz] = GORGE[i + 1], l = Math.hypot(bx - ax, bz - az), x = lerp(ax, bx, t), z = lerp(az, bz, t), side = k % 2 ? 1 : -1, nx = (-(bz - az) / l) * side, nz = ((bx - ax) / l) * side;
    if (x > 72) rock(x + nx * 5.6, z + nz * 5.6, lerp(0.7, 1.7, rnd()), round(), 2.9, { sink: 0.15 });
    const off = 9.5 + 3 * rnd(); if (x > 84 && rnd() < 0.75 && flatness(x + nx * off, z + nz * off) > 0.72) rock(x + nx * off, z + nz * off, lerp(1.8, 3.6, rnd()), rnd() < 0.5 ? BOULDER.slab : round(), 3.4, { sink: 0.35 });
  }
  for (let i = 0; i < 26; i++) { const a = lerp(-2.5, 1.35, i / 25), s = lerp(1, 2.6, rnd()), r = 11.4; if (Math.abs(a) > 0.32) rock(150 + Math.cos(a) * r, -185 + Math.sin(a) * r, s, round(), 3, { sink: 0.2 }); }
  for (let i = 0; i < 24; i++) { const a = rnd() * 6.28, r = 15.5 + rnd() * 5, x = 150 + Math.cos(a) * r, z = -185 + Math.sin(a) * r; if ((creek(x, z) > 6.5 || x < 150) && flatness(x, z) > 0.72) rock(x, z, lerp(1.8, 4.2, rnd()), round(), 3.4, { sink: 0.35 }); }

  // The crag: slabs stand shoulder to shoulder on the uphill side of the ledge, broken by gaps of grass, with a kerb on the outside.
  const feet: [number, number, number][] = [], ends: [number, number, number][] = [];
  for (const [from, to, up] of [[628, 792, 1], [828, 912, -1]] as const) {
    let row = false;
    for (let s = from; s < to;) {
      const size = lerp(2.6, 5.4, rnd()), q = along(s, up * (4.0 + size * 0.56));
      // its foot is level with the way; where the ground under it is lower than that, the slab would hang on the wall below
      const deep = Math.max(0, heightAt(q.x, q.z) - q.y), gap = q.y - (heightAt(q.x, q.z) - fallAt(q.x, q.z, size * 0.6)), tall = lerp(0.85, 1.25, rnd()), skew = rnd() - 0.5;
      const bulge = Math.max(...[-0.5, -0.25, 0, 0.25, 0.5].map((e) => { const f = along(s + e * size, up * 4.1); return heightAt(f.x, f.z) - q.y; })); // a wall that swells in front of a slab would cut its foot to a point
      const stands = noise(s / 11, 3.7) > -0.2 && gap < size * 1.2 && bulge < 1;
      if (stands) for (const e of [-0.62, -0.42, 0.42, 0.62]) feet.push([s + e * size, up, size]);
      if (stands && !row) ends.push([s - size * 0.72, up, size]);
      row = stands;
      if (stands) put(boulders, q.x, q.z, size, grey(), { model: BOULDER.cliff, turn: q.heading + Math.PI / 2 + skew * 0.5, tilt: 0.09, settle: false, sink: deep / size + 0.3 + Math.max(0, gap / size - 0.6), stretch: new Vector3(1, tall, 1) });
      s += size * 0.92;
    }
    for (let s = from; s < to; s += 1.5) { const size = lerp(0.4, 1.3, rnd() * rnd()), q = along(s, -up * (4 + size * 1.2 + rnd() * 0.6)); if (noise(q.x / 12, q.z / 12) > -0.12 && flatness(q.x, q.z) > 0.72) rock(q.x, q.z, size, round(), 3.4, { tilt: 0.4, sink: 0.3 }); }
  }
  // buttresses under the ledge, so the drop to the lake is broken rock and not a bare slope
  for (let s = 634; s < 786; s += 3.4) { const size = lerp(3, 6, rnd()), q = along(s, -(9 + size * 0.5 + rnd() * 9)); if (noise(s / 13, 8.1) > -0.35) rock(q.x, q.z, size, rnd() < 0.6 ? BOULDER.cliff : round(), 5, { turn: q.heading + Math.PI / 2 + (rnd() - 0.5) * 0.6, tilt: 0.12, sink: 0.75 }); }
  for (let i = 0; i < 120; i++) {
    const a = rnd() * 6.283, r = lerp(CRAG.top + 8, CRAG.base + 8, Math.sqrt(rnd())), x = CRAG.x + Math.cos(a) * r, z = CRAG.z + Math.sin(a) * r;
    if (lakeRadius(x, z) > 0.96 && flatness(x, z) > 0.62) heap(x, z, lerp(2, 6.5, rnd() * rnd()), 4, 4);
  }
  for (let i = 0; i < 320; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN;
    if (lakeRadius(x, z) > 1 && clear(x, z, 3)) put(stones, x, z, lerp(0.2, 0.7, rnd()), grey(), { tilt: 0.5, sink: 0.3 });
  }

  // ---- water: the creek and its fall into the gorge, and a tall one across the lake
  const rows: Row[] = [];
  {
    let y = 1e9, dx = -1, dz = 0;
    for (let i = 1; i < CREEK.length; i++) {
      const [ax, az] = CREEK[i - 1], [bx, bz] = CREEK[i], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.2);
      dx = (bx - ax) / l; dz = (bz - az) / l;
      for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n), g = heightAt(x, z); if (x < 172 && g < y - 2) break; if (x < 300) rows.push({ x, z, y: (y = Math.min(y, g + 0.34)), w: 5.4, fall: 0 }); }
    }
    // over the edge it flies free
    const lip = rows[rows.length - 1];
    for (let t = 0.08; ; t += 0.08) { const drop = 4.9 * t * t, top = Math.max(0.05, lip.y - drop); rows.push({ x: lip.x + dx * 2.6 * t, z: lip.z + dz * 2.6 * t, y: top, w: 5.4 + t * 0.9, fall: smooth(0, 0.35, t) }); if (top <= 0.05) break; }
  }
  const foot = rows[rows.length - 1];
  const show = (o: Object3D, x: number, y: number, z: number) => { kit.add(o, x, z); o.position.y = y; return o; };
  const whole = (o: Object3D) => { kit.add(o, 0, 0); o.position.set(0, 0, 0); };
  whole(createValleyStream(rows, 5));
  show(createValleyFoam(7.5), foot.x - 1.2, 0.05, foot.z);
  whole(createValleySpray(Array.from({ length: 9 }, () => new Vector3(foot.x - 0.8 - rnd() * 2, 0.6 + rnd() * 1.6, foot.z + (rnd() - 0.5) * 6)), 5));
  {
    // from its foot upward each point stands clear of the rock and no lower than the one below it
    const tall: Row[] = [];
    let y = 0.05;
    for (let i = WALL_FALL.length - 1; i > 0; i--) { const [ax, az] = WALL_FALL[i], [bx, bz] = WALL_FALL[i - 1], n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n), g = Math.max(0.05, heightAt(x, z) + 0.7, heightAt(x - 2, z) + 0.4, heightAt(x + 2, z) + 0.4), rise = Math.max(0, g - y); y += rise; tall.unshift({ x, z, y, w: 7, fall: smooth(0.3, 1.2, rise) }); } }
    whole(createValleyStream(tall, 7)); const end = tall[tall.length - 1];
    show(createValleyFoam(13), end.x, 0.06, end.z + 3);
    whole(createValleySpray(Array.from({ length: 6 }, () => new Vector3(end.x + (rnd() - 0.5) * 9, 2 + rnd() * 3, end.z + 1)), 11));
  }

  // ---- placed by hand for the opening view: spruces and burning maples behind the truck
  heap(-15, -21, 2.2, 5); heap(-25, 5, 1.8, 4); heap(31, 9, 2.2, 5); heap(44, -34, 2.6, 5); heap(24, -46, 1.7, 4);
  for (const [x, z, s, l] of [[-22, -27, 1.25, 0], [-28, -20, 0.9, 1], [-33, -30, 1.4, 0], [-40, -22, 1.05, 0], [-46, -34, 1.25, 1]] as const) put(l ? larches : pines, x, z, s, white());
  for (const [x, z, s, h] of [[-14.5, -35, 1.05, hex.leafRed], [-19, -42, 1.1, hex.leafOrange], [-25, -38, 0.95, 0xffc93c]] as const) put(leafy, x, z, s, new Color(h));
  for (const [x, z, s, h] of [[-17, -50, 0.95, 0xffd447], [-23, -47, 1.05, hex.leafOrange], [-12.5, -43, 0.8, 0xf7b32e]] as const) put(aspens, x, z, s, new Color(h));
  for (const [x, z] of [[16, -9], [18, -13], [-8, -10], [19, -20], [4, -16], [1, -13]]) put(plants, x, z, 1.2, white(), { model: PLANT.stalks });

  // ---- signs of people
  const cabin = createCabin(), turn = -0.8;
  kit.add(cabin.root, CABIN.x, CABIN.z, turn);
  for (const s of cabin.solids) kit.post(CABIN.x + s.x * Math.cos(turn) + s.z * Math.sin(turn), CABIN.z - s.x * Math.sin(turn) + s.z * Math.cos(turn), s.r);
  const [tx, tz] = SPIT[0];
  kit.add(createCanoe(), -66.5, -158, 0.5, 0.05); kit.add(createFirePlace(), tx - 5, tz - 1, 0.4); kit.add(createTent(), tx - 11, tz + 2, 1.9); kit.post(tx - 11, tz + 2, 1.2);
  for (const [s, side] of [[172, 3.8], [240, 5.2], [476, -3.9], [648, -3.9], [800, -3.9], [874, 3.9]] as const) { const q = along(s, side); kit.add(createCairn(), q.x, q.z, rnd() * 6); }
  kit.add(createSign('Lookout'), 9.5, 3, 0.5);
  // the gorge bridge gets its ropes here: the engine's own rail posts would also stand in the way of a truck below
  const span = obstacles.find((o) => o.kind === 'bridge' && Math.hypot(o.x - BRIDGE.x, o.z - BRIDGE.z) < 1);
  if (span?.kind === 'bridge') { const f = bridgeForm(span, (u, v = 0) => { const p = world(span, u, v); return heightAt(p.x, p.z); }); show(createRopeRail(BRIDGE.length / 2 + 0.5, BRIDGE.width / 2 + 0.1, f.line), BRIDGE.x, 0, BRIDGE.z).rotation.y = BRIDGE.turn; }
  // fallen trunks beside the way through the wood
  for (const [s, side, len, k, lean] of [[82, 5, 6, 1.5, 0.5], [106, -5.5, 7, 1.6, 0.25], [112, 6, 5, 1.3, -0.6], [138, 7, 6.5, 1.5, 0.3], [164, 6.5, 5.5, 1.2, 1.1], [596, 7.5, 6, 1.4, 0.4]] as const) {
    const q = along(s, side), a = q.heading + Math.PI / 2 + lean, log = createLog(len), hx = (Math.cos(a) * len * k) / 2, hz = (-Math.sin(a) * len * k) / 2;
    log.scale.setScalar(k); kit.add(log, q.x, q.z, a, 0.05);
    kit.log([q.x - hx, 0.19 * k, q.z - hz], [q.x + hx, 0.19 * k, q.z + hz], 0.22 * k);
  }
  for (let i = 0; i < 60; i++) { const w = WAY[Math.floor(lerp(50, 175, rnd()))], x = w.x + (rnd() - 0.5) * 50, z = w.z + (rnd() - 0.5) * 50; if (wood(x, z) > 0.4 && lakeRadius(x, z) > 1.2 && clear(x, z, 4)) put(stumps, x, z, lerp(0.7, 1.2, rnd()), white()); }

  // Forest on the hills beyond the map, in solid stands that thin out toward the rock line.
  for (let i = 0; i < 34000; i++) {
    const r = 500 + 2000 * Math.pow(rnd(), 1.3), a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (insideMap(x, z, -6)) continue;
    const y = heightAt(x, z);
    if (rnd() > smooth(0.02, 0.12, fbm(x / 240, z / 240 + 5, 3)) * smooth(420, 240, y) || flatness(x, z, 6) < 0.7) continue;
    if (noise(x / 150 + 3, z / 150) > 0.3) put(leafy, x, z, lerp(0.9, 1.4, rnd()), autumn(x, z));
    else conifer(x, z, lerp(0.8, 1.6, rnd()));
  }
  // rubble at the corners of the slabs, where the slope would cut them to a point. Last, so that nothing else moves
  for (const [at, up, size] of feet) { const big = lerp(0.45, 1.05, rnd()) * Math.min(1.15, size / 4), q = along(at, up * (3.6 + big * 1.3 + rnd() * 0.5)); rock(q.x, q.z, big, round(), 2.9, { tilt: 0.4, sink: 0.25 }); }
  // and heaped against the first slab of each row, whose whole side can be seen
  for (const [at, up, size] of ends) for (const [k, off] of [[0.4, 0.35], [0.28, 0], [0.22, 0.75]]) { const big = size * k * lerp(0.85, 1.1, rnd()), q = along(at + (rnd() - 0.5) * size * 0.3, up * (3.5 + big * 1.25 + off * size)); rock(q.x, q.z, big, round(), 2.9, { tilt: 0.3, sink: 0.2 }); }
}
