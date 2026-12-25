import { Color, Vector3 } from 'three/webgpu';
import { createBushes, createDeadTrees, createPalms, createPlants, PLANT } from '../../flora';
import { createCairn, createSign } from '../../landmarks';
import { fallAt, flatness, HALF, heightAt, insideMap, obstacles, trailAt } from '../../world/height';
import { lerp, noise, smooth } from '../../world/noise';
import { bridgeForm, world } from '../../world/obstacles';
import type { Item, Kind, ScatterKit } from '../../world/scatter';
import { bareAt, bedAt, BRIDGE, CLIMB, COVE, FAR_BEDS, FLOOR, HIGH, LEDGE, LINES, MESA, RIVER, SLOT, SPUR, stream } from './land';
import { createAqueduct, createCourt, createRopes, createWatchtower, pierHeight, REACH, SPAN } from './ruins';
import { BOULDER, createBridge, createRubble, createStone, STONE } from './stone';

export function scatter(kit: ScatterKit) {
  const { rnd, put } = kit;
  const stone = createStone(), rubble = createRubble();
  // first in line: the engine takes its smooth stones for the obstacles from here
  const rocks = kit.kind(rubble, { near: 40, mid: 130, reach: 900, solid: 'rock' });
  const beds = kit.kind(stone, { near: 55, mid: 170, reach: 1500, solid: 'rock' });
  const distant = kit.kind(stone.map((m) => ({ ...m, lods: m.lods.slice(1) })), { near: 260, mid: 900, reach: 5000 });
  const bridge = kit.kind([createBridge()], { near: 90, mid: 400, reach: 2500, solid: 'rock' });
  const arch = kit.kind([createBridge()], { near: 90, mid: 400, reach: 2500 });
  const palms = kit.kind(createPalms(), { near: 40, mid: 130, reach: 1300, solid: 'trunk' });
  const bushes = kit.kind(createBushes(), { near: 34, mid: 130, reach: 600 });
  const plants = kit.kind(createPlants(), { near: 22, mid: 60, reach: 170, shadows: false });
  const dead = kit.kind(createDeadTrees(), { near: 40, mid: 120, reach: 500, solid: 'trunk' });

  const white = (v = 0.05) => new Color().setScalar(1 + (rnd() - 0.5) * 2 * v);
  /** Every bed has a tone of its own, all the way around the desert. */
  const tone = (bed: number) => { const k = noise(bed * 3.7 + 0.5, 0.3); return new Color(1 + 0.10 * k, 1 + 0.16 * k, 1 + 0.18 * k).multiplyScalar(0.97 + rnd() * 0.07); };
  /** Metres to the nearest line a truck follows. */
  const road = (x: number, z: number) => { let d = trailAt(x, z); for (const l of LINES) d = Math.min(d, l.near(x, z)); return d; };
  /** Puts a stone with its foot at a height instead of on the ground. */
  const at = (kind: Kind, model: number, x: number, y: number, z: number, size: Vector3, turn: number, color: Color, tilt = 0) =>
    put(kind, x, z, size.x, color, { model, turn, tilt, settle: false, sink: (heightAt(x, z) - y) / size.x, stretch: new Vector3(1, size.y / size.x, size.z / size.x) });

  // Cladding: every ledge of a cliff gets a course of long stones, laid along its edge and jutting out over the one below.
  const laid = new Map<string, { x: number; z: number; l: number }[]>();
  const crowded = (bed: number, x: number, z: number, l: number) => {
    const i = Math.floor(x / 24), j = Math.floor(z / 24);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const o of laid.get(`${bed},${i + a},${j + b}`) ?? []) if (Math.hypot(o.x - x, o.z - z) < (o.l + l) * 0.66) return true;
    return false;
  };
  /** Rock may lie under a drive line, never on it or close beside it. */
  const inTheWay = (x: number, z: number, top: number) => { if (trailAt(x, z) < 5) return true; for (const l of LINES) if (l.near(x, z) < 5 && top > l.y - 0.4) return true; return false; };
  const STEP = 3.4, laidAt: { item: Item; bed: number; low: number; x: number; z: number; dx: number; dz: number; l: number; deep: number; way: number; wall: number }[] = [];
  // the longest stones find their place first, shorter ones fill the corners
  for (const [least, most] of [[17, 25], [10, 15], [5.5, 8], [3.2, 5]]) for (let gz = -HALF + 8; gz < HALF - 8; gz += STEP) for (let gx = -HALF + 8; gx < HALF - 8; gx += STEP) {
    const x = gx + rnd() * STEP, z = gz + rnd() * STEP, r1 = rnd(), r2 = rnd(), r3 = rnd();
    if (bareAt(x, z) < 0.5 || flatness(x, z) > 0.74) continue;
    if (CLIMB.near(x, z) < 15 && LEDGE.near(x, z) > 40) continue; // the domes stay smooth
    if (SLOT.near(x, z) < 13) continue; // so do the leaning walls of the slot, where a stone would hang in the air
    const y = heightAt(x, z), b = bedAt(y, x, z);
    // the table of the mesa stays open to the view
    if (Math.hypot(x - MESA.x, z - MESA.z) < 66) b.high = Math.min(b.high, MESA.top - 0.4);
    const tall = b.high - b.low; if (tall < 1.2) continue;
    let ux = heightAt(x + 2.5, z) - heightAt(x - 2.5, z), uz = heightAt(x, z + 2.5) - heightAt(x, z - 2.5);
    const l = Math.hypot(ux, uz); if (l < 1) continue;
    ux /= l; uz /= l;
    // where the riser of this bed starts, looking along the slope from a point beside it
    const foot = (px: number, pz: number) => {
      let least = 1e9; for (let s = -9; s <= 9; s += 1.5) least = Math.min(least, heightAt(px + ux * s, pz + uz * s));
      const level = Math.max(b.low + 0.12 * tall, least + 0.5); // the lowest bed may be half buried
      let was = heightAt(px - ux * 9, pz - uz * 9) - level;
      for (let s = -8.2; s <= 9; s += 0.8) { const now = heightAt(px + ux * s, pz + uz * s) - level; if (was < 0 && now >= 0) return { x: px + ux * s, z: pz + uz * s }; was = now; }
      return null;
    };
    const beside = road(x, z), long = lerp(least, most, r1);
    if (beside < 30 && long > 11.4) continue;
    const e1 = foot(x - uz * long * 0.7, z + ux * long * 0.7), e2 = foot(x + uz * long * 0.7, z - ux * long * 0.7), mid = foot(x, z);
    if (!e1 || !e2 || !mid) continue;
    const ax = e1.x - e2.x, az = e1.z - e2.z, span = Math.hypot(ax, az);
    if (span > long * 2.2 || Math.abs((mid.x - e2.x) * az - (mid.z - e2.z) * ax) / span > 1.2 + long * 0.13) continue; // it would cut a corner
    const deep = lerp(3.4, 5.2, r2) + long * 0.09, dx = ax / span, dz = az / span;
    let jut = lerp(0.4, 2.2, r3), cx = 0, cz = 0, free = false;
    // too close to the road: push it back into the cliff until it fits
    for (let k = 0; k < 5 && !free; k++, jut -= 0.9) {
      cx = (e1.x + e2.x + 2 * mid.x) / 4 + ux * (deep - jut); cz = (e1.z + e2.z + 2 * mid.z) / 4 + uz * (deep - jut); free = true;
      if (beside < 26) for (const s of [-1.1, -0.5, 0, 0.5, 1.1]) for (const t of [-1, 0, 1]) if (inTheWay(cx + dx * long * s - dz * deep * t, cz + dz * long * s + dx * deep * t, b.high + 0.5)) free = false;
    }
    // seen from the way, a stone must stand free over its whole front: where the wall swells across it, its foot ends in a point
    if (beside < 34) for (const e of [-0.85, -0.45, 0, 0.45, 0.85]) if (heightAt(cx + dx * long * e - ux * deep, cz + dz * long * e - uz * deep) > b.low + 0.35 * tall) free = false;
    if (!free || crowded(b.bed, cx, cz, long) || Math.hypot(cx - MESA.x, cz - MESA.z) < 24) continue;
    const key = `${b.bed},${Math.floor(cx / 24)},${Math.floor(cz / 24)}`;
    laid.set(key, [...(laid.get(key) ?? []), { x: cx, z: cz, l: long }]);
    const model = STONE.slab + Math.floor(rnd() * 3), m = stone[model], had = beds.items.length;
    at(beds, model, cx, b.low - 0.5, cz, new Vector3(long / 1.2, (tall + 0.6 + rnd() * 0.7) / m.height, deep / 0.66), Math.atan2(-dz, dx) + (rnd() < 0.5 ? Math.PI : 0), tone(b.bed), 0.035);
    if (beds.items.length === had) continue;
    // how far up its front the wall climbs, from the lowest place to the highest, as a share of its height
    let lo = 1, hi = 0; for (let e = -1; e <= 1; e += 0.2) { const up = (heightAt(cx + dx * long * e - ux * deep, cz + dz * long * e - uz * deep) - b.low) / tall; lo = Math.min(lo, Math.max(0, up)); hi = Math.max(hi, up); }
    laidAt.push({ item: beds.items[had], bed: b.bed, low: b.low - 0.5, x: cx, z: cz, dx, dz, l: long, deep, way: beside, wall: hi - lo });
  }
  // A stone goes again when it lies in the slope without a neighbour, when the wall cuts its foot aslant and no stack hides that, or, beside the way, when its front hangs over nothing. (`road` counts no further than 20 m.) Only now, so nothing after it moves.
  {
    type Laid = (typeof laidAt)[number];
    const near = (s: Laid, o: Laid, reach: number) => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < (o.l + s.l) * reach;
    const loose = (s: Laid) => s.wall > 0.35 && laidAt.filter((o) => near(s, o, 0.9)).length < 9, alone = (s: Laid) => !laidAt.some((o) => Math.abs(o.bed - s.bed) < 2 && near(s, o, 1.15));
    const kept: Laid[] = [], gone = new Set<Item>(), covers = (o: Laid, x: number, z: number) => Math.abs((x - o.x) * o.dx + (z - o.z) * o.dz) < o.l * 1.05 && Math.abs((z - o.z) * o.dx - (x - o.x) * o.dz) < o.deep * 1.2;
    /** The share of its front that has land or a stone of the bed below just under it. */
    const held = (s: Laid) => {
      let n = 0; for (let e = -0.9; e < 1; e += 0.3) { const out = s.deep + 0.6, x = s.x + s.dx * s.l * e - s.dz * out, z = s.z + s.dz * s.l * e + s.dx * out; if (s.low - heightAt(x, z) < 1 || kept.some((o) => o.bed === s.bed - 1 && covers(o, x, z))) n++; }
      return n / 7;
    };
    for (const s of [...laidAt].sort((a, b) => a.bed - b.bed)) if (loose(s) || alone(s) || (s.way < 20 && held(s) < 0.5)) gone.add(s.item); else kept.push(s);
    beds.items = beds.items.filter((i) => !gone.has(i));
  }

  // The same, coarser, on the cliffs just outside the map.
  for (const [least, most] of [[24, 42], [11, 20]]) for (let gz = -1040; gz < 1040; gz += 11) for (let gx = -1040; gx < 1040; gx += 11) {
    const x = gx + rnd() * 11, z = gz + rnd() * 11, r1 = rnd(), r2 = rnd(), F = FAR_BEDS;
    if (Math.max(Math.abs(x), Math.abs(z)) < HALF + 6 || Math.hypot(x, z) > 1060) continue;
    const y = heightAt(x, z); if (y < 34) continue;
    let ux = heightAt(x + 4, z) - heightAt(x - 4, z), uz = heightAt(x, z + 4) - heightAt(x, z - 4);
    const l = Math.hypot(ux, uz); if (l < 6) continue;
    ux /= l; uz /= l;
    const b = bedAt(y / F, x / F, z / F), low = b.low * F, tall = (b.high - b.low) * F, long = lerp(least, most, r1);
    let s = 0; while (s > -16 && heightAt(x + ux * s, z + uz * s) > low + 0.15 * tall) s -= 2;
    const deep = lerp(7, 11, r2), px = x + ux * (s + deep - 2), pz = z + uz * (s + deep - 2);
    // both ends must lie against the cliff
    if (Math.abs(heightAt(px - uz * long * 0.8, pz + ux * long * 0.8) - heightAt(px + uz * long * 0.8, pz - ux * long * 0.8)) > tall * 1.3 || crowded(b.bed + 500, px, pz, long)) continue;
    const key = `${b.bed + 500},${Math.floor(px / 24)},${Math.floor(pz / 24)}`;
    laid.set(key, [...(laid.get(key) ?? []), { x: px, z: pz, l: long }]);
    const model = STONE.slab + Math.floor(rnd() * 3);
    at(distant, model, px, low - 1, pz, new Vector3(long / 1.2, (tall + 1.5) / stone[model].height, deep / 0.66), Math.atan2(-ux, -uz) + (rnd() < 0.5 ? Math.PI : 0), tone(b.bed), 0.03);
  }

  // Towers: worn drums of rock on top of each other, no two the same width.
  const stack = (kind: Kind, x: number, z: number, r: number, height: number, n: number, low = heightAt(x, z) - 2) => {
    let y = low, w = r;
    for (let k = 0; k < n; k++) {
      const last = k === n - 1, model = last ? STONE.cap : STONE.drum + Math.floor(rnd() * 3), h = (height / n) * lerp(0.7, 1.3, rnd()) * (last ? 1.3 : 1);
      const size = w * lerp(0.86, 1.08, rnd());
      at(kind, model, x + (rnd() - 0.5) * r * 0.16, y, z + (rnd() - 0.5) * r * 0.16, new Vector3(size, (h * 1.06) / stone[model].height, size), rnd() * 6.28, tone(k * 7 + Math.floor(low)), 0.06);
      y += h * 0.96; w = lerp(r, r * 0.55, Math.pow((k + 1) / n, 1.4));
    }
  };
  const near = (x: number, z: number, r: number, h: number, n: number) => { if (road(x, z) > r + 5) stack(beds, x, z, r, h, n); };
  for (const [x, z, r, h, n] of [[-20, 176, 8, 22, 5], [32, 170, 10, 17, 4], [-88, 70, 10, 30, 6], [-18, 38, 9, 24, 5], [-150, -22, 9, 26, 5], [-84, -14, 8, 20, 4], [-150, -106, 9, 34, 6], [-66, -112, 8, 22, 5], [-134, -170, 8, 26, 5], [-44, -262, 7, 30, 5], [58, 134, 9, 26, 5], [96, 30, 10, 28, 5], [-10, -134, 7, 18, 4], [-15, 5, 8, 24, 5], [34, 72, 8, 20, 4], [-96, 108, 9, 24, 5], [-150, 44, 9, 26, 5]] as const) near(x, z, r, h, n);
  for (let i = 0; i < 700; i++) {
    const r = 560 + 2900 * Math.pow(rnd(), 1.4), a = rnd() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (insideMap(x, z, -20) || flatness(x, z, 14) < 0.86) continue;
    const y = heightAt(x, z), high = y > 60;
    if (rnd() < (high ? 0.7 : 0.16)) stack(distant, x, z, lerp(12, 34, rnd()) * (high ? 1 : 1.2), lerp(30, 85, rnd()) * (high ? 0.8 : 1.4), 4 + Math.floor(rnd() * 3), y - 6);
  }

  // Horns: the tall ones that can be seen from everywhere.
  for (const [x, z, r, h, turn] of [[-203, -186, 13, 62, 0.4], [-186, -172, 8, 40, 2], [-216, -170, 9, 34, 3.4], [-172, -200, 7, 30, 1], [140, 104, 12, 34, 0.8], [372, -160, 16, 60, 2], [84, -352, 12, 46, 2.8]] as const) at(distant, STONE.horn, x, heightAt(x, z) - 5, z, new Vector3(r / 0.62, h / stone[STONE.horn].height, r / 0.62), turn, tone(2));

  // The bridge
  { const y = BRIDGE.y + 0.55; at(bridge, 0, BRIDGE.x, y, BRIDGE.z, new Vector3(1, 1, 1), BRIDGE.turn, new Color(1.02, 1.02, 1.02)); }

  // Arches to pass beneath: a window at the end of the slot canyon, one over the gorge, one on the balcony, and one out in the west
  const across = (l: typeof SLOT, m: number, up: number, k: number) => { const p = l.at(m); at(arch, 0, p.x, p.y + up, p.z, new Vector3(1, 1, 1), p.turn, tone(k)); return p; };
  across(SLOT, 122, 9.6, 1); across(COVE, 33, 10.5, 4);
  { const p = across(SPUR, 22, 9.5, 2); for (const s of [-1, 1]) { const x = p.x + Math.cos(p.turn) * 13 * s, z = p.z - Math.sin(p.turn) * 13 * s, low = heightAt(x, z) - 3; stack(beds, x, z, 5.5, p.y + 6.5 - low, 6, low); } }
  { const x = -166, z = -106, y = heightAt(x, z); stack(beds, x - 11, z + 7, 7, 15, 4); stack(beds, x + 11, z - 7, 6, 14, 4); at(arch, 0, x, y + 15.5, z, new Vector3(1, 1, 1), 0.57, tone(3)); }

  // The aqueduct strides over the river; the way goes through its middle arch
  {
    const X = 6, Z = 221, turn = 0.533, c = Math.cos(turn), s = Math.sin(turn), out = (x: number, z: number) => [X + x * c + z * s, Z - x * s + z * c] as const;
    const mesh = kit.add(createAqueduct((x, z) => heightAt(...out(x, z))), X, Z, turn); mesh.position.y = 0;
    for (let j = REACH.from; j <= REACH.to + 1; j++) for (const z of [-0.8, 0.8]) if (pierHeight(j) > 1) { const [px, pz] = out(j * SPAN - SPAN / 2, z); kit.post(px, pz, 1.5, true); }
  }
  // A column court on the far bank, and watchtowers on the rims
  {
    const X = 23, Z = 194, turn = 0.42, c = Math.cos(turn), s = Math.sin(turn), out = (x: number, z: number) => [X + x * c + z * s, Z - x * s + z * c] as const;
    const { mesh, feet } = createCourt((x, z) => heightAt(...out(x, z))); kit.add(mesh, X, Z, turn); mesh.position.y = 0;
    for (const [x, z] of feet) kit.post(...out(x, z), 0.62, true);
  }
  for (const [x, z, h, seed] of [[-92, 40, 8.5, 5], [-82, 104, 9.5, 9], [52, 96, 9, 13], [-152, -178, 7.5, 21]] as const) { kit.add(createWatchtower(seed, h, Math.max(4, fallAt(x, z, 3.4) + 1.5)), x, z, seed * 0.37); kit.post(x, z, 2); }
  // Ropes for the plank bridge. They are not solid: a post is solid all the way down, and the way passes underneath.
  for (const o of obstacles) if (o.kind === 'bridge' && o.deck === 'planks') {
    const f = bridgeForm(o, (u, v = 0) => { const p = world(o, u, v); return heightAt(p.x, p.z); }), mesh = kit.add(createRopes(o.a, o.b, f.line), o.x, o.z, o.turn); mesh.position.y = 0;
  }

  // Rubble: heaps at the foot of the cliffs, blocks in the canyon that have to be driven around, low backs of rock in the sand.
  const ok = (x: number, z: number, s: number) => road(x, z) > s * 1.2 + 1.5 && kit.clear(x, z, s) && stream(x, z).half < Math.abs(stream(x, z).off) + 4;
  const heap = (x: number, z: number, scale: number, n: number) => {
    for (let k = 0; k <= n; k++) {
      const a = rnd() * 6.28, d = k ? scale * (0.8 + rnd() * 1.6) : 0, s = k ? scale * lerp(0.2, 0.65, rnd() * rnd()) : scale, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (ok(px, pz, s)) put(rocks, px, pz, s, tone(k), { model: 2 + Math.floor(rnd() * 3), tilt: 0.45, sink: 0.25 });
    }
  };
  for (let i = 0; i < 2600; i++) {
    const x = (rnd() - 0.5) * 1000, z = (rnd() - 0.5) * 1000;
    if (bareAt(x, z) > 0.4 || flatness(x, z) < 0.8) continue;
    // close under a cliff
    let wall = 0; for (let a = 0; a < 6.2; a += 1.05) wall = Math.max(wall, heightAt(x + Math.cos(a) * 9, z + Math.sin(a) * 9) - heightAt(x, z));
    if (wall > 5 && rnd() < 0.6) heap(x, z, lerp(0.7, 3.4, rnd() * rnd()), 2 + Math.floor(rnd() * 4));
  }
  // the squeeze: two great boulders lean in from both walls
  { const p = SLOT.at(88), c = Math.cos(p.turn), s = Math.sin(p.turn); [[-1, -1.5], [1, 1.5]].forEach(([side, on], i) => put(rocks, p.x + c * side * 4.25 - s * on, p.z - s * side * 4.25 - c * on, 2.25, tone(i), { model: BOULDER.round, sink: 0.15, turn: i * 2.4, stretch: new Vector3(1, 1.9, 1) })); }
  // blocks to steer around, and fallen stone along the walls
  const strewn = (l: typeof SLOT, from: number, to: number, half: number) => {
    l.every(15, from, to).forEach((p, i) => {
      const { turn } = l.at(from + i * 15), side = i % 2 ? 1 : -1, s = lerp(0.9, 1.35, rnd()), off = side * (1.8 + s * 1.1), x = p.x + Math.cos(turn) * off, z = p.z - Math.sin(turn) * off;
      put(rocks, x, z, s, tone(i), { model: BOULDER.round + Math.floor(rnd() * 3), tilt: 0.4, sink: 0.25 });
      for (let k = 0; k < 3; k++) put(rocks, x + side * rnd() * 1.4 + (rnd() - 0.5) * 2, z + (rnd() - 0.5) * 3, lerp(0.15, 0.4, rnd()), tone(k), { model: 2 + Math.floor(rnd() * 3), tilt: 0.6, sink: 0.2 });
    });
    l.every(2.4, from, to).forEach((p, i) => {
      const s = lerp(0.35, 1.5, rnd() ** 2), a = rnd() * 6.28, x = p.x + Math.cos(a) * (half + 0.7 + s + rnd() * 2), z = p.z + Math.sin(a) * (half + 0.7 + s + rnd() * 2);
      if (l.near(x, z) > half - 0.4 + s * 1.15 && RIVER.near(x, z) > 6.5) put(rocks, x, z, s, tone(i), { model: 2 + Math.floor(rnd() * 3), tilt: 0.5, sink: 0.25 });
    });
  };
  strewn(SLOT, 26, 6, 4.0); strewn(FLOOR, 4, 6, 4.6); strewn(HIGH, 18, 8, 5); strewn(COVE, 12, 14, 4);
  // boulders standing in the side river
  RIVER.every(9, 34, 26).forEach((p, i) => { const s = lerp(0.5, 1.7, rnd()), a = rnd() * 6.28; put(rocks, p.x + Math.cos(a) * 2.6, p.z + Math.sin(a) * 2.6, s, tone(i), { model: 2 + Math.floor(rnd() * 3), tilt: 0.3, sink: 0.3 }); });
  // plates peeling off the slickrock beside the climb
  for (let i = 0, n = 0; i < 900 && n < 46; i++) {
    const x = lerp(-150, -40, rnd()), z = lerp(-262, -104, rnd()), d = road(x, z), s = lerp(2.6, 5.5, rnd());
    if (d < s * 1.35 + 3.6 || CLIMB.near(x, z) > 24 || flatness(x, z, 4) < 0.88) continue;
    const m = Math.floor(rnd() * 3), thick = lerp(0.5, 1.1, rnd());
    at(beds, m, x, heightAt(x, z) - 1.2, z, new Vector3(s, (thick + 1.2) / stone[m].height, s * lerp(0.9, 1.3, rnd())), rnd() * 6.28, tone(i), 0.12); n++;
  }
  // boulders left behind on the slickrock
  for (let i = 0; i < 260; i++) {
    const x = lerp(-150, -20, rnd()), z = lerp(-250, -100, rnd()), d = CLIMB.near(x, z), s = lerp(0.35, 2.4, rnd() ** 2.5);
    if (d < 40 && road(x, z) > 5 + s * 1.2 && flatness(x, z) > 0.86) put(rocks, x, z, s, tone(i), { model: 2 + Math.floor(rnd() * 3), tilt: 0.4, sink: 0.12 });
  }
  for (let i = 0; i < 90; i++) {
    const x = (rnd() - 0.5) * 420, z = lerp(150, 330, rnd()), s = lerp(1.2, 4.5, rnd() * rnd());
    if (bareAt(x, z) < 0.3 && Math.hypot(x - 60, z - 325) > 48 && ok(x, z, s + 1) && flatness(x, z) > 0.9 && Math.abs(stream(x, z).off) > stream(x, z).half + 3) put(rocks, x, z, s, tone(i), { model: rnd() < 0.7 ? Math.floor(rnd() * 2) : BOULDER.slab, tilt: 0.12, sink: 0.08 });
  }

  // Rubble that came to rest on a wall would hang there over nothing.
  rocks.items = rocks.items.filter((i) => { const [x, y, z] = i.matrix.elements.slice(12), r = rubble[i.model].radius * i.matrix.getMaxScaleOnAxis(); return y - heightAt(x, z) + fallAt(x, z, r * 0.8) < r * 0.8; });

  // The oasis: palms in groups with their feet nearly in the water, bushes behind them, dry scrub further out.
  const bank = (x: number, z: number) => { const s = stream(x, z); return Math.min(Math.abs(s.off) - s.half, RIVER.near(x, z) - 6.2); };
  for (let i = 0; i < 2400; i++) {
    const x = (rnd() - 0.5) * 900, s0 = stream(x, 0), side = rnd() < 0.55 ? -1 : 1, out = 1.5 + 26 * rnd() * rnd(), z = -s0.off + side * (s0.half + out), group = noise(x / 27 + 4, z / 34 + side * 7);
    if (group < 0.16 || bareAt(x, z) > 0.2 || !kit.clear(x, z, 3.2) || road(x, z) < 5 || flatness(x, z) < 0.86 || rnd() > 0.35) continue;
    put(palms, x, z, lerp(0.72, 1.2, rnd()), new Color(0xffffff).lerp(new Color(0xe8f0b0), rnd()), { tilt: 0.12 });
  }
  const palm = (x: number, z: number, least: number) => { if (heightAt(x, z) > 0.12 && bareAt(x, z) < 0.4 && flatness(x, z) > 0.8 && kit.clear(x, z, 2.6) && road(x, z) > least) put(palms, x, z, lerp(0.7, 1.2, rnd()), new Color(0xffffff).lerp(new Color(0xe8f0b0), rnd()), { tilt: 0.14 }); };
  // groves where the way meets the water, and a thin line of palms down in the gorge
  for (const [x, z, n, r] of [[34, 238, 9, 9], [-8, 243, 7, 7], [-16, 198, 7, 7], [22, 214, 5, 5], [-62, 238, 9, 10], [-34, 192, 6, 7], [70, 236, 7, 10], [90, 208, 7, 10], [-92, 204, 7, 9]] as const) for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = r * Math.sqrt(rnd()); palm(x + Math.cos(a) * d, z + Math.sin(a) * d, 4.4); }
  RIVER.every(4.5, 14, 6).forEach((p, i) => { const { turn } = RIVER.at(14 + i * 4.5); for (const s of [-1, 1]) if (rnd() < 0.34) { const off = s * lerp(7.4, 9.4, rnd()); palm(p.x + Math.cos(turn) * off, p.z - Math.sin(turn) * off, 3.9); } });
  const green = () => new Color(1.95, 1.0, 1.25).lerp(new Color(2.7, 1.05, 1.4), rnd());
  for (let i = 0; i < 5200; i++) {
    const x = (rnd() - 0.5) * 980, z = lerp(90, 420, rnd()), out = bank(x, z);
    if (out < 1.2 || bareAt(x, z) > 0.3 || flatness(x, z) < 0.86 || !kit.clear(x, z, 2) || road(x, z) < 3.6) continue;
    if (rnd() < 0.75 * smooth(34, 4, out) * smooth(-0.1, 0.25, noise(x / 17 + 9, z / 17)) + 0.05 * smooth(120, 30, out)) put(bushes, x, z, lerp(0.9, 2.3, rnd() * rnd() + 0.15), green());
  }
  RIVER.every(1.6, 8, 4).forEach((p, i) => { const { turn } = RIVER.at(8 + i * 1.6), off = (rnd() < 0.5 ? -1 : 1) * lerp(6.6, 9.6, rnd()), x = p.x + Math.cos(turn) * off, z = p.z - Math.sin(turn) * off; if (heightAt(x, z) > 0.15 && flatness(x, z) > 0.75 && road(x, z) > 3.4) put(bushes, x, z, lerp(0.6, 1.7, rnd() * rnd() + 0.1), green()); });
  for (let i = 0; i < 9000; i++) {
    const x = (rnd() - 0.5) * 1000, z = (rnd() - 0.5) * 1000, wet = smooth(30, 6, bank(x, z)), patch = noise(x / 23 + 30, z / 23);
    if (bank(x, z) < 0.6 || bareAt(x, z) > 0.4 || flatness(x, z) < 0.84 || !kit.clear(x, z, 1.6) || (patch < 0.36 && rnd() > wet * 0.6)) continue;
    put(plants, x, z, lerp(0.8, 1.7, rnd()), wet > 0.4 ? new Color(0x9db04e) : new Color(0xe2b474), { model: PLANT.tuft });
  }
  // green dots on ledges and along the canyon floor
  for (let i = 0; i < 2600; i++) {
    const x = lerp(-260, 220, rnd()), z = lerp(-300, 180, rnd()), d = road(x, z);
    if (flatness(x, z) < 0.88 || d < 4.6 || d > 60 || !kit.clear(x, z, 1.5) || Math.hypot(x - MESA.x, z - MESA.z) < 18) continue;
    if (rnd() < 0.12) put(bushes, x, z, lerp(0.3, 0.8, rnd()), rnd() < 0.75 ? green() : new Color(3.2, 1.5, 0.7));
  }
  for (const [x, z, s] of [[-120, -92, 1], [-4, -186, 0.8], [-140, -92, 1.1], [8, -176, 0.8], [-109, -30, 1], [-127, -50, 0.8], [-84, -120, 0.9], [-112, -140, 1], [30, -18, 1.2], [26, -52, 1], [-28, -58, 1.1], [-99, 40, 0.9], [-24, 292, 0.9]] as const) put(dead, x, z, s, white());

  // People were here: a sign on the dune and cairns over the bare rock, where no track can be seen.
  kit.add(createSign('Lookout'), 57, 334, 0.5);
  const cairn = (l: typeof CLIMB, step: number, from: number, side: number) => l.every(step, from, 4).forEach((p, i, all) => {
    const q = all[i + 1] ?? all[i - 1], sgn = all[i + 1] ? 1 : -1, d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    kit.add(createCairn(), p.x - (sgn * (q.z - p.z) / d) * side, p.z + (sgn * (q.x - p.x) / d) * side, rnd() * 6);
  });
  cairn(CLIMB, 25, 30, 3.6); cairn(LEDGE, 31, 16, 3.6);
}
