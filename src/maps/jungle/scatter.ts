import { Color } from 'three/webgpu';
import { BOULDER, PLANT, createBoulders, createBushes, createDeadTrees, createJungle, createPalms, createPlants } from '../../flora';
import { createBananas, createBigLeaves, createMossLogs, createSwampPlants, createTreeFerns, createUnderstorey, LOG } from '../../flora/rainforest';
import { createCairn, createLog, createSign } from '../../landmarks';
import { fallAt, flatness, HALF, heightAt, insideMap } from '../../world/height';
import { clamp01, fbm, lerp, noise, smooth } from '../../world/noise';
import type { ScatterKit } from '../../world/scatter';
import { createGate, createIdol, createRoots, createShrine, createWall, SHRINE } from './build';
import { createFall, createMist, createRainRings, createRibbon, createShafts, createVines, ropeAt, type Puff, type Rope } from './fx';
import { FALL_HILL, FALL_OUT, FIRST, FORD, GORGE, gorge, HEADWATER, LOAF, onDetour, onWay, PLUNGE, RAVINE, ravine, river, riverHalf, riverZ, swamp, TEMPLE, WAY, wayAt } from './land';
import jungleMap from './map';

type Triple = [number, number, number];
const LAST = WAY.length - 1;

/** A quick lookup of the distance to the nearest of many points, exact up to `cell` metres and 99 beyond. */
function nearest(points: { x: number; z: number }[], cell: number) {
  const buckets = new Map<number, { x: number; z: number }[]>(), key = (i: number, j: number) => i * 4096 + j;
  for (const p of points) { const k = key(Math.floor(p.x / cell), Math.floor(p.z / cell)), l = buckets.get(k); if (l) l.push(p); else buckets.set(k, [p]); }
  return (x: number, z: number) => {
    let best = 99 * 99;
    const i = Math.floor(x / cell), j = Math.floor(z / cell);
    for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) { const l = buckets.get(key(u, v)); if (l) for (const p of l) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2); }
    return Math.sqrt(best);
  };
}

export function scatter(kit: ScatterKit) {
  const { rnd, put } = kit;
  // Big things that stand near the way cast shadows; the same models further off do not, which nobody misses.
  const giants = createJungle(), under = createUnderstorey();
  const trees = kit.kind(giants, { near: 20, mid: 48, reach: 1050, solid: 'trunk' }), woods = kit.kind(giants, { near: 20, mid: 46, reach: 1050, shadows: false, solid: 'trunk' });
  const thicket = kit.kind(under, { near: 15, mid: 38, reach: 340, solid: 'trunk' }), fill = kit.kind(under, { near: 15, mid: 40, reach: 900, shadows: false, solid: 'trunk' });
  const palms = kit.kind(createPalms(), { near: 20, mid: 48, reach: 340, solid: 'trunk' });
  const treeFerns = kit.kind(createTreeFerns(), { near: 18, mid: 46, reach: 190 });
  const bananas = kit.kind(createBananas(), { near: 18, mid: 45, reach: 125 });
  const bigLeaves = kit.kind(createBigLeaves(), { near: 15, mid: 40, reach: 72, shadows: false });
  const bushes = kit.kind(createBushes(true), { near: 13, mid: 34, reach: 240, shadows: false });
  const plants = kit.kind(createPlants(), { near: 14, mid: 38, reach: 82, shadows: false });
  const water = kit.kind(createSwampPlants(), { near: 20, mid: 55, reach: 150, shadows: false });
  const mossLogs = kit.kind(createMossLogs(), { near: 18, mid: 45, reach: 120, shadows: false });
  const dead = kit.kind(createDeadTrees(), { near: 24, mid: 70, reach: 320, shadows: false, solid: 'trunk' });
  const boulders = kit.kind(createBoulders(), { near: 26, mid: 70, reach: 340, solid: 'rock' });

  const green = (k = rnd()) => new Color(0.82, 1.02, 0.70).lerp(new Color(0.58, 0.94, 0.90), k).multiplyScalar(0.84 + rnd() * 0.26);
  const leaf = (k = rnd()) => new Color(0.98, 1.08, 0.62).lerp(new Color(0.56, 0.88, 0.70), k).multiplyScalar(0.88 + rnd() * 0.24);
  const wetStone = () => new Color(0.60, 0.72, 0.70).lerp(new Color(0.74, 0.80, 0.74), rnd()).multiplyScalar(0.85 + rnd() * 0.2);

  // ---- Where things may stand ----
  const samples = Array.from({ length: LAST * 5 }, (_, i) => ({ a: i / 5, ...wayAt(i / 5) }));
  const wide = nearest(samples, 34), toWay = (x: number, z: number) => { const w = onWay(x, z).d; return w < 18.5 ? w : Math.max(18.5, wide(x, z)); };
  /** The chase camera swings along this line, about 4 m up. Nothing leafy hangs into it. */
  const lens = nearest(samples.filter((p) => p.a > FIRST - 0.6).map((p) => ({ x: p.x - p.dx * 11.5, z: p.z - p.dz * 11.5 })), 8);
  const [ex, , ez] = jungleMap.opening.from, [hx, hz] = FALL_HILL;
  const clear = (x: number, z: number, r: number) => {
    if (!kit.clear(x, z, Math.min(r, 3)) || onWay(x, z).d < 2.9 + r || onDetour(x, z) < 2.2 + r || ravine(x, z).d < 1.6 + r) return false;
    const fx = x - hx, fz = z - hz, out = fx * FALL_OUT[0] + fz * FALL_OUT[1];
    if (out > 38 && out < 92 && Math.abs(fx * FALL_OUT[1] - fz * FALL_OUT[0]) < 8 + r) return false; // the falls
    return !(z > 164 && gorge(x, z).d < 6 + r) && Math.abs(x + 25) + Math.abs(z + 78) > 9 + r; // and the shrine
  };
  /** 1 where nothing tall may stand: the opening looks north over the plateau's edge to the cliff and the lookout. */
  const view = (x: number, z: number) => {
    const dx = x - ex, dz = ez - z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    return d < 22 ? 1 : dz > 0 && z > 62 ? smooth(0.42, 0.30, Math.abs(a + 0.03)) : 0;
  };
  /** Places without a roof of leaves. */
  const glade = (x: number, z: number) => Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 19 || Math.hypot(x + 34, z + 88) < 9 || Math.hypot(x - LOAF.x, z - LOAF.z) < 34 || Math.hypot(x - PLUNGE.x, z - PLUNGE.z) < 17 || swamp(x, z) < 0.96;
  /** The red road up the last hill shows from across the river, and looks back over it: little stands on the slope below it. */
  const below = (x: number, z: number) => { const w = onWay(x, z); return w.along > 50.6 && w.d < 18 && z > -190 && heightAt(x, z) < w.y - 0.5; };
  /** The open side of the ledge behind the falls: only low plants, or nobody sees the drop. `reach` metres out from the way. */
  const drop = (x: number, z: number, reach: number) => {
    const w = onWay(x, z); if (w.d > reach || w.along < 39.2 || w.along > 44.6) return false;
    const p = wayAt(w.along); return (x - p.x) * -p.dz + (z - p.z) * p.dx > 0;
  };
  const stand = (x: number, z: number) => smooth(-0.08, 0.16, fbm(x / 88 + 2, z / 88 - 7, 3) + 0.26 * smooth(90, 260, Math.hypot(x + 10, z - 20)));

  // ---- Forest: a roof of umbrella trees, and a thicket beneath it ----
  for (let gz = -HALF; gz < HALF; gz += 7.6) for (let gx = -HALF; gx < HALF; gx += 7.6) {
    const x = gx + rnd() * 7.6, z = gz + rnd() * 7.6, roll = rnd(), size = rnd(), d = river(x, z).d, near = toWay(x, z), s = lerp(0.62, 1.12, size);
    if (!insideMap(x, z, 4) || d < 3.5 || !clear(x, z, 2.4 * s) || glade(x, z) || view(x, z) > 0.1 || below(x, z) || drop(x, z, 30)) continue;
    if (Math.hypot(x - LOAF.x, z - LOAF.z) < 60 && z > LOAF.z - 12) continue; // the tower rises over the thicket
    const flat = flatness(x, z, 2.5), into = near < 60 ? trees : woods;
    if (flat > 0.6 && roll < (near < 34 ? 0.86 : 0.24 + 0.42 * stand(x, z))) put(into, x, z, s, green(), { sink: 0.35, tilt: 0.05 });
    else if (flat > 0.42 && roll < 0.3 && lens(x, z) > 5) put(into, x, z, lerp(0.28, 0.5, size), green(), { sink: 1.4 }); // small ones cling to the walls
  }
  const leafy = (x: number, z: number, r: number) => lens(x, z) > r + 1.4 && view(x, z) < 0.1 && !below(x, z) && !drop(x, z, 20);
  for (let gz = -HALF; gz < HALF; gz += 5.4) for (let gx = -HALF; gx < HALF; gx += 5.4) {
    const x = gx + rnd() * 5.4, z = gz + rnd() * 5.4, roll = rnd(), size = rnd(), d = river(x, z).d, near = toWay(x, z), s = lerp(0.72, 1.25, size);
    if (!insideMap(x, z, 4) || d < 2.5 || near < 4.2 + 2.6 * s || !clear(x, z, 1) || !leafy(x, z, 2.8 * s) || (glade(x, z) && heightAt(x, z) < 0.25) || Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 16 || Math.hypot(x - LOAF.x, z - LOAF.z) < 30) continue;
    const flat = flatness(x, z, 2);
    if (flat < 0.46) { if (roll < 0.35) put(near < 60 ? thicket : fill, x, z, lerp(0.4, 0.75, size), green(), { sink: 0.9 }); continue; }
    const palm = smooth(24, 6, d) * smooth(-0.05, 0.2, noise(x / 24 + 4, z / 24));
    if (roll < 0.03 + 0.4 * palm) put(palms, x, z, lerp(0.75, 1.25, size), leaf(rnd() * 0.6), { tilt: 0.12 });
    else if (roll < (near < 45 ? 0.72 : 0.20 + 0.34 * stand(x, z))) put(near < 60 ? thicket : fill, x, z, s, green(), { sink: 0.15, tilt: 0.06 });
  }

  // ---- The hem: what the driver looks at. Rows on both sides of the way, low ones in front, tall ones behind ----
  const plantOne = (row: number, x: number, z: number, y: number) => {
    const flat = flatness(x, z, 1.2), wall = flat < 0.62, wet = heightAt(x, z) < 0.12, k = rnd(), n = noise(x / 8 + 30, z / 8), sink = wall ? 0.22 : 0.04;
    if (river(x, z).d < 0.6 || wet || flat < 0.2) return;
    if (row === 0) { // ankle high, right at the ruts
      if (!clear(x, z, 0.55)) return;
      if (n > 0.1) put(plants, x, z, lerp(1.1, 2.0, k), leaf(), { model: PLANT.fern, sink });
      else if (n < -0.3) put(plants, x, z, lerp(0.8, 1.4, k), new Color(0x7fb04a).lerp(new Color(0x4f9a58), rnd()), { model: PLANT.tuft });
      else put(bigLeaves, x, z, lerp(0.45, 0.85, k), leaf(), { model: 1, sink });
    } else if (row === 1) { // knee to roof
      if (!clear(x, z, 0.9)) return;
      if (n > 0.16) put(bigLeaves, x, z, lerp(0.9, 1.7, k), leaf(rnd() * 0.7), { model: 0, sink });
      else if (n > -0.12) put(plants, x, z, lerp(2.0, 3.4, k), leaf(), { model: PLANT.fern, sink });
      else if (!wall && lens(x, z) > 2.6) put(bananas, x, z, lerp(0.75, 1.15, k), leaf(rnd() * 0.5), { model: 1 });
    } else if (row === 2) {
      if (!clear(x, z, 1.5) || lens(x, z) < 3 || view(x, z) > 0.8 || drop(x, z, 20)) return;
      if (n > 0.2 && !wall) put(bananas, x, z, lerp(0.85, 1.35, k), leaf(rnd() * 0.5), { model: 0, tilt: 0.12 });
      else if (n > -0.1) put(treeFerns, x, z, lerp(0.8, 1.35, k), leaf(), { model: 2, sink });
      else put(bushes, x, z, lerp(1.0, 2.0, k), leaf(), { sink: 0.2 });
    } else {
      if (!clear(x, z, 0.8) || y > 60 || wall || !leafy(x, z, 2.4)) return;
      if (rnd() < 0.42) put(treeFerns, x, z, lerp(0.8, 1.2, k), leaf(), { model: rnd() < 0.5 ? 0 : 1, tilt: 0.12 });
      else if (!glade(x, z) || rnd() < 0.3) put(thicket, x, z, lerp(0.6, 0.95, k), green(), { sink: 0.15, tilt: 0.08 });
    }
  };
  const ROWS: [near: number, far: number, perMetre: number][] = [[3.5, 5.2, 1.5], [4.3, 7.5, 1.1], [5.2, 10, 0.55], [6.6, 12, 0.24]];
  for (let i = FIRST * 5 - 6; i < samples.length - 1; i++) {
    const p = samples[i], q = samples[i + 1], len = Math.hypot(q.x - p.x, q.z - p.z);
    if (p.a > 57.6) continue; // the summit stays open
    for (const side of [-1, 1]) ROWS.forEach(([from, to, per], row) => {
      for (let left = per * len; left > rnd(); left--) { const t = rnd(), off = side * lerp(from, to, rnd()); plantOne(row, lerp(p.x, q.x, t) - p.dz * off, lerp(p.z, q.z, t) + p.dx * off, p.y); }
    });
  }
  // deeper in, all the way back to where the trunks close the view
  for (let i = 0; i < 26000; i++) {
    const p = samples[FIRST * 5 - 6 + Math.floor(rnd() * (samples.length - FIRST * 5 + 5))], a = rnd() * 6.283, r = 38 * Math.sqrt(rnd()), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, near = toWay(x, z);
    if (near < 7 || river(x, z).d < 1 || heightAt(x, z) < 0.12 || !clear(x, z, 0.8)) continue;
    const n = noise(x / 13 + 40, z / 13), k = rnd(), flat = flatness(x, z), sink = flat < 0.62 ? 0.22 : 0.04;
    if (flat < 0.25) continue;
    if (k < 0.52) { if (near < 24) put(plants, x, z, lerp(1.6, 3.3, rnd()), leaf(), { model: PLANT.fern, sink }); }
    else if (k < 0.66) { if (near < 22 && n > -0.1) put(bigLeaves, x, z, lerp(0.9, 1.9, rnd()), leaf(), { sink }); }
    else if (view(x, z) > 0.8 && k > 0.8) continue;
    else if (k < 0.80) put(bushes, x, z, lerp(0.8, 2.1, rnd() * rnd()), leaf(), { sink: 0.2 });
    else if (k < 0.90) { if (lens(x, z) > 3) put(treeFerns, x, z, lerp(0.8, 1.3, rnd()), leaf(), { sink }); }
    else if (k < 0.96 && n > 0 && flat > 0.62) { if (lens(x, z) > 3) put(bananas, x, z, lerp(0.8, 1.4, rnd()), leaf(rnd() * 0.5), { tilt: 0.12 }); }
  }
  for (let i = 0; i < 1500; i++) { // the clearing the opening looks across: waist high at most
    const a = (rnd() - 0.5) * 1.3, d = lerp(7, 62, Math.sqrt(rnd())), x = ex + Math.sin(a) * d, z = ez - Math.cos(a) * d, n = noise(x / 9 + 12, z / 9), k = rnd();
    if (!clear(x, z, 0.7) || flatness(x, z) < 0.5) continue;
    if (n > 0.12) put(plants, x, z, lerp(1.5, 2.8, k), leaf(), { model: PLANT.fern });
    else if (n > -0.1) put(bigLeaves, x, z, lerp(0.6, 1.2, k), leaf());
    else if (k < 0.5) put(plants, x, z, lerp(1.0, 1.7, rnd()), new Color(0x7fb04a).lerp(new Color(0x4f9a58), rnd()), { model: PLANT.tuft });
  }
  for (let i = 0; i < 9000; i++) { // and a coarse cover over the rest of the hills
    const x = (rnd() - 0.5) * 1000, z = (rnd() - 0.5) * 1000, flat = flatness(x, z), steep = smooth(0.8, 0.5, flat);
    if (toWay(x, z) < 20 || river(x, z).d < 1.5 || !clear(x, z, 1.3) || flat < 0.3) continue;
    if (rnd() < 0.3 + 0.5 * steep) put(bushes, x, z, lerp(0.9, 2.0, rnd()) * lerp(1, 1.8, steep), leaf(), { sink: 0.15 + 0.3 * steep });
  }

  // ---- River and swamp ----
  for (let i = 0; i < 5200; i++) {
    const inSwamp = i < 2400, x = inSwamp ? 22 + (rnd() - 0.5) * 100 : lerp(-300, 300, rnd()), side = rnd() < 0.5 ? -1 : 1, z = inSwamp ? -13 + (rnd() - 0.5) * 60 : riverZ(x) + side * (riverHalf(x) + lerp(-2.5, 3, rnd()));
    const h = heightAt(x, z), n = noise(x / 11 + 9, z / 11);
    if ((inSwamp && swamp(x, z) > 1.02) || onWay(x, z).d < 3.4 || onDetour(x, z) < 2.6 || !kit.clear(x, z, 0.6) || Math.abs(x - FORD.x) < 8 && !inSwamp) continue;
    if (h > -0.7 && h < 0.35 && n > 0.02) put(water, x, z, lerp(0.8, 1.3, rnd()), leaf(rnd() * 0.6), { model: 0 });
    else if (h < -0.15 && h > -1.6 && n < -0.02 && rnd() < 0.5) { const s = lerp(0.9, 1.9, rnd()); put(water, x, z, s, leaf(), { model: 1, sink: (h - 0.015) / s }); }
    else if (inSwamp && h > 0.2 && rnd() < 0.4 && clear(x, z, 1)) { if (lens(x, z) > 4.6) put(rnd() < 0.5 ? treeFerns : palms, x, z, lerp(0.7, 1.0, rnd()), leaf(), { tilt: 0.15 }); }
  }
  for (let i = 0; i < 60; i++) { const x = 22 + (rnd() - 0.5) * 92, z = -13 + (rnd() - 0.5) * 52; if (swamp(x, z) < 0.98 && clear(x, z, 1.4) && lens(x, z) > 2.6 && rnd() < 0.55) put(dead, x, z, lerp(0.8, 1.3, rnd()), new Color(1, 1, 1), { tilt: 0.12 }); }

  // ---- Fallen logs, some close enough to bump into ----
  for (let i = 0; i < 520; i++) {
    const p = samples[FIRST * 5 + Math.floor(rnd() * (samples.length - FIRST * 5 - 12))], a = rnd() * 6.283, r = 5 + 30 * rnd(), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, turn = rnd() * 6.283, s = lerp(0.8, 1.7, rnd() * rnd());
    const c = (Math.cos(turn) * LOG.length * s) / 2, e = (-Math.sin(turn) * LOG.length * s) / 2;
    if (flatness(x, z, 2) < 0.9 || heightAt(x, z) < 0.2 || ![-1, 0, 1].every((k) => clear(x + c * k, z + e * k, 1) && river(x + c * k, z + e * k).d > 1)) continue;
    put(mossLogs, x, z, s, leaf(), { turn, sink: 0.08 });
    if (onWay(x, z).d < 14) kit.log([x - c, LOG.radius * 0.62 * s, z - e], [x + c, LOG.radius * 0.62 * s, z + e], LOG.radius * s);
  }

  // ---- Boulders: dark, wet, in heaps ----
  const ok = (a: number, b: number, s: number) => clear(a, b, s * 1.15 + 0.4);
  const round = () => BOULDER.round + Math.floor(rnd() * 3);
  /** A stone sunk as far as the ground falls away under it, and none on a wall. */
  const set = (x: number, z: number, s: number, model: number, tilt: number) => {
    const color = wetStone(), fall = fallAt(x, z, s * 0.9) / s;
    if (fall < 1.3) put(boulders, x, z, s, color, { model, tilt, settle: false, sink: 0.3 + Math.max(0, fall - 0.25) });
  };
  const heap = (x: number, z: number, scale: number, n: number) => {
    if (ok(x, z, scale)) set(x, z, scale, rnd() < 0.75 ? round() : Math.floor(rnd() * 2), 0.25);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = scale * (0.8 + rnd() * 1.3), s = scale * lerp(0.22, 0.7, rnd() * rnd()), rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d;
      if (ok(rx, rz, s)) set(rx, rz, s, Math.floor(rnd() * 5), 0.35);
    }
  };
  for (let i = 0; i < 260; i++) {
    const x = (rnd() - 0.5) * 1000, z = (rnd() - 0.5) * 1000, d = river(x, z).d, steep = 1 - flatness(x, z);
    if (rnd() < 0.05 + steep * 0.7 && d > 3) heap(x, z, lerp(1.6, 6, rnd() * rnd()), 3 + Math.floor(rnd() * 3));
  }
  for (let i = 0; i < 70; i++) { // along both banks, half in the water
    const x = lerp(-280, 280, rnd()), side = rnd() < 0.5 ? -1 : 1, z = riverZ(x) + side * (riverHalf(x) + lerp(-5, 3, rnd()));
    if (noise(x / 30, side * 4) > -0.1) heap(x, z, lerp(0.9, 2.8, rnd() * rnd()), 4);
  }
  // the ford: big stones upstream and downstream make a gate of it
  for (let i = 0; i < 44; i++) {
    const side = i % 2 ? 1 : -1, s = lerp(0.6, 2.8, rnd() * rnd()), x = FORD.x + side * (5.2 + s + rnd() * 11), z = FORD.z + lerp(-22, 22, rnd());
    if (ok(x, z, s)) put(boulders, x, z, s, wetStone(), { model: round(), tilt: 0.3, sink: 0.25 });
  }
  // stones in the gorge, under both waterfalls, in the ravine, and beside the hard places
  for (let i = 0; i < 90; i++) {
    const t = rnd() * 2.6, j = Math.floor(t), a = GORGE[j], b = GORGE[j + 1], s = lerp(0.4, 1.9, rnd() * rnd()), x = lerp(a[0], b[0], t - j) + (rnd() - 0.5) * 17, z = lerp(a[1], b[1], t - j) + (rnd() - 0.5) * 6;
    if (onDetour(x, z) > 2.7 + s && ok(x, z, s * 0.8) && flatness(x, z) > 0.4) set(x, z, s, round(), 0.3);
  }
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, r = PLUNGE.r + (rnd() - 0.4) * 5, s = lerp(0.6, 2.6, rnd() * rnd()), x = PLUNGE.x + Math.cos(a) * r, z = PLUNGE.z + Math.sin(a) * r; if (onWay(x, z).d > 3.6 + s && ravine(x, z).d > 2 + s) put(boulders, x, z, s, wetStone(), { model: round(), tilt: 0.3, sink: 0.3 }); }
  for (const [a, side, s] of [[6.6, 1, 2.0], [12.6, 1, 2.4], [13.6, -1, 1.6], [17, 1, 2.2], [19.2, -1, 2.6], [22.6, 1, 2.0], [26.1, 1, 1.5], [28.4, 1, 2.2], [35.2, -1, 2.4], [36.6, 1, 2.0], [38.5, 1, 2.6], [46.6, 1, 2.2], [50.2, -1, 2.4], [53.6, 1, 2.6], [55.4, -1, 2.0]]) { const p = wayAt(a), off = side * (3.9 + s * 1.2); heap(p.x - p.dz * off, p.z + p.dx * off, s, 4); }
  // two places to squeeze through, each gap 3.8 m: a pair of boulders on the shoulder, and a boulder against a giant's roots on the last hill
  for (const [a, side, s] of [[45.5, 1, 2.6], [45.5, -1, 2.2], [45.8, 1, 1.5], [45.25, -1, 1.7], [52.15, 1, 2.3], [52.4, 1, 1.5]]) { const p = wayAt(a), off = side * (2.0 + s * 1.12); put(boulders, p.x - p.dz * off, p.z + p.dx * off, s, wetStone(), { model: BOULDER.round, tilt: 0.15, sink: 0.25 }); }
  { const p = wayAt(52.2); put(trees, p.x + p.dz * 4.4, p.z - p.dx * 4.4, 0.95, green(0.4), { model: 1, sink: 0.3 }); }
  // a kerb of stones where the drop is worst
  for (let i = 0; i < 90; i++) {
    const p = wayAt(39.8 + rnd() * 4.4), s = lerp(0.28, 0.62, rnd() * rnd()), off = 3.7 + s * 0.8 + rnd() * 0.3, x = p.x - p.dz * off, z = p.z + p.dx * off;
    if (noise(x / 7, z / 7) > -0.1) put(boulders, x, z, s, wetStone(), { model: round(), tilt: 0.4, sink: 0.25 });
  }

  // ---- Placed by hand ----
  const across = (a: number) => { const p = wayAt(a); return { ...p, px: -p.dz, pz: p.dx, turn: Math.atan2(-p.dx, -p.dz) }; };
  // a fallen giant to drive under, its roots torn out of the bank
  {
    const p = across(11.36), len = 29, thick = 4.1, y = p.y + 6.5, turn = Math.atan2(-p.pz, p.px), trunk = kit.add(createLog(8), p.x, p.z, turn);
    trunk.scale.set(len / 8, thick, thick); trunk.position.y = y; trunk.rotation.z = 0.06; // its foot is lower; the chase camera, 5 m up, passes beneath
    const root = kit.add(createRoots(4.6), p.x - p.px * (len / 2 + 0.1), p.z - p.pz * (len / 2 + 0.1), turn + Math.PI); root.position.y = y - 0.1;
    const hang: [number, number, number, number][] = Array.from({ length: 46 }, () => { const s = (rnd() - 0.5) * 21; return [s, 0.5, (rnd() - 0.5) * 1.5, Math.abs(s) < 2.6 ? lerp(0.3, 0.7, rnd()) : lerp(1.0, 3.4, rnd())]; });
    kit.add(createVines(hang, rnd), p.x, p.z, turn).position.y = y;
  }
  // lianas slung from side to side, well above the camera
  {
    const ropes: Rope[] = [], hang: [number, number, number, number][] = [];
    for (let a = 5.2; a < 57; a += 0.55 + rnd() * 0.7) {
      const p = across(a), reach = lerp(7.5, 9.5, rnd()), skew = (rnd() - 0.5) * 7, high = p.y + lerp(8.6, 11.5, rnd());
      if (glade(p.x, p.z) || river(p.x, p.z).d < 9 || view(p.x, p.z) > 0 || (a > 7.7 && a < 9.4) || (a > 10.8 && a < 11.9) || (a > 39.5 && a < 44.6) || (a > 47.6 && a < 49.6) || a > 50.7) continue;
      const rope: Rope = { a: [p.x - p.px * reach + p.dx * skew, high + rnd() * 1.4, p.z - p.pz * reach + p.dz * skew], b: [p.x + p.px * reach - p.dx * skew, high + rnd() * 1.4, p.z + p.pz * reach - p.dz * skew], sag: lerp(0.9, 2.1, rnd()), r: lerp(0.05, 0.13, rnd()) };
      ropes.push(rope);
      for (let k = 0; k < 7; k++) { const [x, y, z] = ropeAt(rope, 0.08 + 0.84 * rnd()); hang.push([x, y, z, Math.max(0.5, Math.min(4, (y - p.y - 5.2) * rnd() + 0.5))]); }
    }
    kit.add(createVines(hang, rnd, ropes), 0, 0).position.set(0, 0, 0);
  }
  // the temple: a gate at the head of its stairs, the shrine, and a court behind it where one of the crates lies
  const solidWall = (x: number, z: number, len: number, seed: number, turn: number) => {
    kit.add(createWall(len, seed), x, z, turn, 0.2);
    for (let s = -len / 2 + 0.5; s < len / 2; s += 1.1) kit.post(x + Math.cos(turn) * s, z - Math.sin(turn) * s, 0.5);
  };
  const gateAt = (x: number, y: number, z: number, turn: number) => {
    const gate = createGate(), wide = 1.2; // tall enough for the chase camera
    kit.add(gate.root, x, z, turn).position.y = y; gate.root.scale.set(wide, 1.55, wide);
    for (const [ox, oz, r] of gate.solids.map((q) => q.map((v) => v * wide))) kit.post(x + ox * Math.cos(turn) + oz * Math.sin(turn), z - ox * Math.sin(turn) + oz * Math.cos(turn), r);
  };
  { const p = across(31.5); gateAt(p.x, p.y, p.z, p.turn); }
  gateAt(-36.8, 6.55, -74.5, 0.2);
  kit.add(createShrine(), -25, -78, 0.05).position.y = 6.15; kit.post(-25, -78, SHRINE.half - 0.2);
  for (const [x, z, len, seed, turn] of [[-34, -99, 13, 3, 0], [-43.5, -90, 11, 5, 1.62], [-25, -92, 8, 9, 1.5], [-20, -50.5, 8, 4, 0.25], [-46.5, -72, 7, 11, 0.9]]) solidWall(x, z, len, seed, turn);
  kit.add(createIdol(), -34, -94.6, 0.05, 0.1); kit.post(-34, -94.6, 1.5);
  kit.add(createIdol(), 7.5, -62.5, 0.5, 0.5); kit.post(7.5, -62.5, 1.5);
  for (const [x, z] of [[-14, -66], [-42, -52], [-51, -67], [-39, -84]]) heap(x, z, lerp(0.7, 1.2, rnd()), 3);
  // giants with their feet on the temple walls and beside the stairs
  for (const [x, z, s, m] of [[-13, -82, 1.1, 0], [-48, -80, 1.05, 1], [-20, -100, 1.0, 0], [-1, -65, 1.0, 1], [-7, -46, 1.1, 0]] as const) put(trees, x, z, s, green(0.3), { model: m, sink: 0.35 });
  for (const [x, z, s, m] of [[-68, 172, 1.0, 0], [-72, 166, 0.85, 2], [-1, 178, 1.05, 1], [-30, 82, 1.1, 1], [-34, 78, 0.85, 0], [-1, 72, 0.9, 2], [-30, 24, 1.1, 0], [-26, 20, 0.9, 1], [70, -25, 0.95, 1], [66, -29, 0.8, 0], [68, -17, 0.7, 2]]) put(palms, x, z, s, leaf(rnd() * 0.5), { model: m, tilt: 0.1 });

  kit.add(createSign('Lookout'), -29, 176.5, 0.9);
  for (const [a, side] of [[16.9, 1], [22.4, -1], [29.3, 1], [45.8, -1], [50.4, 1]]) { const p = across(a); kit.add(createCairn(), p.x + p.px * side * 3.7, p.z + p.pz * side * 3.7, rnd() * 6); }

  // ---- Water ----
  const flat = (o: ReturnType<typeof createRibbon>) => kit.add(o, 0, 0).position.set(0, 0, 0);
  const [ox, oz] = FALL_OUT, off = (r: number, side = 0): [number, number] => [hx + ox * r - oz * side, hz + oz * r + ox * side];
  /** Leaps from the lip at `from` metres from the middle of the hill and lands in the pool at `to`, over the heads of those on the ledge. */
  const leap = (from: number, to: number, side: number): Triple[] => {
    const held = 2.2, top = heightAt(...off(from, side)) + 0.5, out: Triple[] = []; // down the wall first, held off it
    for (const back of [12, 10, 8, 6, 5, 4, 3, 2, 1, 0]) { const [px, pz] = off(from - back + held, side); out.push([px, heightAt(...off(from - back, side)) + 0.5, pz]); }
    for (let i = 1; i <= 8; i++) { const t = i / 8, [x, z] = off(lerp(from + held, to, t), side); out.push([x, lerp(top, 0.1, t * t), z]); }
    return out;
  };
  flat(createFall(leap(53.5, 79, 0), (t) => lerp(5, 10, t), 11));
  flat(createFall(leap(54, 75.5, -7.5), (t) => lerp(1.2, 3, t), 10));
  // the gorge: one fall at its head, threads down its walls, a stream along its floor
  flat(createRibbon(HEADWATER, () => 3.4, 0.3, 3));
  { const top = heightAt(50, 179.5) + 0.35; flat(createFall([[50, top, 180.5], [50, top - 0.2, 178.6], [50, top - 2.6, 176.6], [50.1, top - 7.5, 174.6], [50.2, top - 13.5, 173], [50.2, 4.7, 171.4]], (t) => lerp(2.6, 5, t), 8)); }
  for (const [x, z, dir, w] of [[60.8, 152, -1, 1.1], [39.4, 156, 1, 0.8], [61, 159, -1, 0.7], [38.8, 128, 1, 1.2], [60.4, 126, -1, 0.7]]) { const y = heightAt(x + -dir * 1.4, z); if (y > 12) flat(createFall([[x - dir * 1.2, y + 0.15, z], [x + dir * 0.6, y - 0.5, z], [x + dir * 2.4, y - 4, z], [x + dir * 3.9, y * 0.45 + 2, z], [x + dir * 4.8, 4, z]], (t) => w * lerp(0.7, 1.7, t), 6)); }
  flat(createRibbon(GORGE.map(([x, z]) => [x, z]), (t) => lerp(4.6, 3.6, t), 0.3, 4));
  flat(createRibbon([[-10, -186], ...RAVINE.map(([x, z]): [number, number] => [x, z])], (t) => lerp(3.0, 4.2, clamp01(t * 3)), 0.4, 6));
  kit.add(createRainRings(FORD.x, FORD.z, 150, 100, 0.03), FORD.x, FORD.z).position.y = 0.03;
  kit.add(createRainRings(22, -13, 104, 62, 0.03), 22, -13).position.y = 0.03;

  // ---- Light through the leaves ----
  const shafts: Parameters<typeof createShafts>[0] = [], shaft = (x: number, z: number, width: number, a: number, y = heightAt(x, z)) => shafts.push({ x, y: y - 1, z, length: lerp(20, 30, rnd()), width, a });
  for (const [x, z, w] of [[-38, -66, 5], [-33, -58, 3.4], [-26, -66, 4.4], [-35, -90, 4], [51, 160, 4.5], [47, 150, 3], [52, 128, 3.6], [12, 6, 4], [30, -8, 5], [2, -12, 3.4], [48, -18, 5], [63, -23, 5], [-86, -26, 4], [-101, -14, 5], [-52, -140, 4]]) shaft(x, z, w, 0.2);
  for (let a = 5; a < 50; a += 0.9 + rnd() * 1.2) { const p = across(a), side = (rnd() - 0.5) * 13; if (!glade(p.x, p.z) && (a < 39.5 || a > 44.5)) for (let k = 0; k < 2; k++) shaft(p.x + p.px * side + rnd() * 3, p.z + p.pz * side + rnd() * 3, lerp(1.2, 3.4, rnd()), 0.13, p.y); }
  flat(createShafts(shafts) as ReturnType<typeof createRibbon>);

  // ---- Mist ----
  const puffs: Puff[] = [], puff = (x: number, y: number, z: number, w: number, h: number, a: number) => puffs.push({ x, y, z, w, h, a });
  puff(PLUNGE.x + 2, 5, PLUNGE.z + 3, 40, 17, 0.8); puff(PLUNGE.x + 8, 3, PLUNGE.z + 10, 30, 9, 0.5);
  puff(50, 7.5, 168, 15, 9, 0.7); puff(49, 4.5, 146, 24, 6, 0.35);
  for (let i = 0; i < 9; i++) puff(22 + (rnd() - 0.5) * 78, 1.6, -13 + (rnd() - 0.5) * 40, lerp(26, 46, rnd()), lerp(3, 5.5, rnd()), 0.34);
  for (let i = 0; i < 8; i++) puff(lerp(-150, 150, rnd()), 2.2, 44 + (rnd() - 0.5) * 20, lerp(40, 70, rnd()), lerp(4, 7, rnd()), 0.3);
  const L = jungleMap.lookout, sight = (x: number, z: number, tx: number, tz: number, w: number) => { const t = clamp01(((x - ex) * (tx - ex) + (z - ez) * (tz - ez)) / ((tx - ex) ** 2 + (tz - ez) ** 2)); return t < 0.99 && Math.hypot(ex + (tx - ex) * t - x, ez + (tz - ez) * t - z) < w; };
  for (let i = 0; i < 60; i++) { // clouds caught between the hills; the opening looks past them to the falls and the lookout
    const a = rnd() * 6.283, r = lerp(250, 900, Math.sqrt(rnd())), x = Math.cos(a) * r, z = Math.sin(a) * r - 60;
    if (!sight(x, z, hx + 40, hz, 130) && !sight(x, z, L.x, L.z, 120)) puff(x, lerp(34, 78, rnd()), z, lerp(150, 330, rnd()), lerp(34, 70, rnd()), lerp(0.45, 0.85, rnd()));
  }
  for (let i = 0; i < 12; i++) { const a = lerp(3.3, 6.1, i / 11), r = lerp(110, 170, rnd()); puff(L.x + Math.cos(a) * r, lerp(20, 38, rnd()), L.z + Math.sin(a) * r, lerp(90, 160, rnd()), lerp(16, 28, rnd()), 0.6); } // behind the lookout's hill, so it stands out
  kit.add(createMist(puffs), 0, 0).position.set(0, 0, 0);

  // ---- The hills beyond the map ----
  for (let i = 0; i < 17000; i++) {
    const r = 500 + 560 * Math.pow(rnd(), 1.2), a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (insideMap(x, z, -6) || heightAt(x, z) < 1.5 || flatness(x, z, 5) < 0.45 || rnd() > 0.45 + 0.55 * smooth(-0.1, 0.2, fbm(x / 160, z / 160 + 5, 2))) continue;
    put(i % 12 ? fill : woods, x, z, i % 12 ? lerp(1.2, 1.9, rnd()) : lerp(0.75, 1.3, rnd()), green(), { sink: 1 });
  }
}
