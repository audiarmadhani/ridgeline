import { BoxGeometry, Color, Mesh, MeshLambertNodeMaterial, Vector3 } from 'three/webgpu';
import { BOULDER, PLANT, createBoulders, createBushes, createPines, createPlants, frosted } from '../../flora';
import { iceOf } from '../../flora/snowice';
import { createCabin, createCairn, createLog, createSign } from '../../landmarks';
import { fallAt, flatness, HALF, heightAt, insideMap } from '../../world/height';
import { fbm, lerp, noise, smooth } from '../../world/noise';
import type { ScatterKit } from '../../world/scatter';
import { createGlow, createMelt, createTracks, createWands, HOLES, holeEdge } from './build';
import { CABIN, CHAMBER, chute, cornice, CREVASSE, crestZ, FALLS, glacier, ISLE, isleRadius, lakeRadius, LEAD, MELTS, RIDGE } from './land';
import { ARCH, START, stony } from './map';
import { LENGTH, mark, onTrack, stretches, trackPoint } from './track';

const SIZE_IN = HALF * 2 - 12, SNOW = new Color(0xe9f4ff), STONE = new Color(1.5, 1.4, 1.3);

/** Rocks under snow: the shared frost, plus drifts blown into the hollows of their sides and a paler stone. */
function snowed(models: ReturnType<typeof createBoulders>) {
  const c = new Color(), out = frosted(models);
  for (const m of out) for (const g of m.lods) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), color = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), blown = noise(x * 1.7 + z * 1.1 + 5, y * 0.8 + z * 0.6) + 0.5 * noise(x * 4 + 9, y * 2 + z * 3);
      c.fromBufferAttribute(color as never, i).multiply(STONE).lerp(SNOW, smooth(0.42, 0.62, n.getY(i) * 0.8 + 0.55 * blown));
      color.setXYZ(i, Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b));
    }
  }
  return out;
}

/** Metres from (x, z) to the line between two points. */
const toLine = (x: number, z: number, o: { ax: number; az: number; x: number; z: number }) => {
  const dx = o.x - o.ax, dz = o.z - o.az, t = Math.min(1, Math.max(0, ((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(o.ax + dx * t - x, o.az + dz * t - z);
};

export function scatter(kit: ScatterKit) {
  const { rnd, put } = kit, stones = createBoulders();
  const trees = { near: 42, mid: 140, reach: 3200, solid: 'trunk' } as const;
  const snowy = kit.kind(frosted(createPines()), trees), green = kit.kind(createPines(), trees);
  const bushes = kit.kind(frosted(createBushes()), { near: 25, mid: 70, reach: 420 });
  const plants = kit.kind(createPlants(), { near: 22, mid: 60, reach: 150, shadows: false });
  const boulders = kit.kind(snowed(stones), { near: 60, mid: 180, reach: 1700, solid: 'rock' });
  // two levels of detail are enough for ice, and halve its draws
  const twice = stones.map((m) => ({ ...m, lods: m.lods.slice(0, 2) })), capped = iceOf(twice, true), bare = iceOf(twice, false);
  // blocks with snow on their backs, then bare columns, in one family: `ICE + model` is a bare one
  const ice = kit.kind([...capped, ...bare], { near: 38, mid: 130, reach: 700, solid: 'rock' }), ICE = capped.length;

  // the track is this map's own, so keeping it free is too
  const off = (x: number, z: number) => { const t = onTrack(x, z); return t ? t.d - t.half : 99; };
  /** Room left by the side ways, the ponds, the big cuts and the cabin. */
  const free = (x: number, z: number) => {
    let d = Math.min(toLine(x, z, CHAMBER) - 6.5, toLine(x, z, FALLS) - 7, Math.hypot(x - CABIN.x, z - CABIN.z - 1) - 7.5);
    for (const o of MELTS) d = Math.min(d, (Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) - 1.12) * Math.min(o.rx, o.rz));
    const c = CREVASSE.at(x, z); if (Math.abs(c.b) < 40) d = Math.min(d, Math.abs(c.a) - 6);
    const l = LEAD.at(x, z); if (Math.abs(l.b) < LEAD.reach + 4) d = Math.min(d, Math.abs(l.a) - 7);
    return d;
  };
  const slide = (x: number, z: number) => z > -224 && z < -112 && chute(x) > 0.2;
  const clear = (x: number, z: number, r: number) => kit.clear(x, z, r) && !slide(x, z) && !(x > 40 && x < 160 && Math.abs(z - crestZ(x) + 6) < 16) && off(x, z) > r && free(x, z) > r;
  const pale = () => new Color().setScalar(0.94 + rnd() * 0.12).multiply(new Color(0.92, 1.07, 1.1));
  const white = () => new Color().setScalar(0.92 + rnd() * 0.12);
  const straw = () => new Color(1.5, 1.05, 0.72).multiplyScalar(0.9 + rnd() * 0.25);
  const grey = () => new Color(1, 1, 1).lerp(new Color(0.93, 0.86, 0.9), rnd()).multiplyScalar(0.92 + rnd() * 0.12);
  const frost = () => new Color(0.97, 1, 1).multiplyScalar(0.93 + rnd() * 0.14);

  // Stands with firm edges and wide white clearings between them. The slope below the start stays open: that is the view.
  const view = (x: number, z: number) => { const t = (246 - z) / 260; return t > 0.02 && t < 1 ? smooth(30 + t * 70, 12 + t * 56, Math.abs(x - 4 - 34 * t)) : 0; };
  const stand = (x: number, z: number) => smooth(0.05, 0.17, fbm(x / 105 + 6, z / 105 - 3, 3) + 0.18 * smooth(1.9, 1.15, lakeRadius(x, z)) + 0.12 * smooth(140, 260, z) + 0.2 * smooth(26, 9, off(x, z)) * smooth(0, 0.3, noise(x / 27 + 4, z / 27))) * (1 - view(x, z));
  const dark = (x: number, z: number) => smooth(0.10, 0.34, noise(x / 70 - 3, z / 70 + 8));
  // on a steep face the snow has drifted up to the lowest branches: a bare foot cut off by the slope looks as if it hung there
  const pine = (x: number, z: number, s: number) => {
    const sink = insideMap(x, z) ? 0.12 + 0.6 * smooth(0.95, 0.76, flatness(x, z)) : 0;
    if (rnd() < 0.05 + 0.62 * dark(x, z)) put(green, x, z, s, white(), { sink }); else put(snowy, x, z, s, pale(), { sink });
  };
  const STEP = 5.2;
  for (let gz = -HALF; gz < HALF; gz += STEP) for (let gx = -HALF; gx < HALF; gx += STEP) {
    const x = gx + rnd() * STEP, z = gz + rnd() * STEP, roll = rnd(), size = rnd();
    if (!insideMap(x, z, 4) || lakeRadius(x, z) < 1.1 || flatness(x, z) < 0.76 || glacier(x, z).m > 0 || !clear(x, z, 4.6)) continue;
    const y = heightAt(x, z), f = stand(x, z) * smooth(78, 46, y + 14 * noise(x / 40, z / 40));
    if (roll < f * 0.48 + 0.0014) pine(x, z, lerp(0.5, 1.4, size * 0.6 + f * 0.35) * smooth(140, 30, y) + 0.1);
  }
  // small ones cling to ledges on the face
  for (let i = 0; i < 700; i++) {
    const x = lerp(-240, 220, rnd()), z = crestZ(x) + lerp(16, 190, rnd());
    if (flatness(x, z) > 0.7 && glacier(x, z).m === 0 && noise(x / 24 + 9, z / 24) > 0.12 && clear(x, z, 3.4)) pine(x, z, lerp(0.28, 0.72, rnd()));
  }

  // The island: groves of white trees round the cabin, bushes along the banks, and the yard before the door kept open.
  const yard = (x: number, z: number) => z > CABIN.z && Math.abs(x - CABIN.x) < 10;
  const groves: [number, number, number, number][] = [[21, 41, 7, 11], [4, 38, 5, 7], [-28, 58, 7, 12], [-31, 47, 4, 5], [-19, 55, 4, 5], [29, 53, 4, 5], [-3, 76, 4, 4], [-20, 66, 3, 3]];
  for (const [gx, gz, r, n] of groves) for (let i = 0; i < n * 3; i++) {
    const a = rnd() * 6.283, d = r * Math.sqrt(rnd()), x = gx + Math.cos(a) * d, z = gz + Math.sin(a) * d;
    if (i % 3 && isleRadius(x, z) < 0.9 && clear(x, z, 1.9) && !yard(x, z)) put(rnd() < 0.08 ? green : snowy, x, z, lerp(0.45, 1.15, rnd() * (1 - d / r / 2) + 0.2), pale());
    const bx = gx + Math.cos(a) * (r + 1 + rnd() * 3), bz = gz + Math.sin(a) * (r + 1 + rnd() * 3);
    if (isleRadius(bx, bz) < 0.93 && clear(bx, bz, 1.2)) put(bushes, bx, bz, lerp(0.45, 1.0, rnd()), pale());
  }

  // Rounded blue bushes in drifts, dry grass where stones break the snow.
  for (let i = 0; i < 6500; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN, f = stand(x, z), l = lakeRadius(x, z);
    if (l < 1.08 || flatness(x, z) < 0.8 || heightAt(x, z) > 52 || glacier(x, z).m > 0 || !clear(x, z, 1.5)) continue;
    if (rnd() < f * (1 - f) * 1.8 + 0.55 * smooth(0.3, 0.5, noise(x / 24, z / 24)) * smooth(2.2, 1.1, l) + 0.5 * smooth(14, 4, off(x, z)) * smooth(0.05, 0.3, noise(x / 13, z / 13 + 5))) put(bushes, x, z, lerp(0.5, 1.35, rnd() * rnd()), pale());
  }
  const tuft = (x: number, z: number) => { if (lakeRadius(x, z) > 1.03 && flatness(x, z) > 0.76 && glacier(x, z).m === 0 && off(x, z) > 0.4 && free(x, z) > 0) put(plants, x, z, lerp(0.45, 0.9, rnd()), straw(), { model: PLANT.tuft, sink: 0.12 }); };

  // Boulders: big smooth masses in heaps with snow on their backs, and a fringe of dry grass at the foot.
  const ok = (a: number, b: number, s: number) => kit.clear(a, b, s * 1.2 + 1) && off(a, b) > s * 1.25 + 0.9 && free(a, b) > s && cornice(a, b) < 0.1 && cornice(a, b - s * 1.5) < 0.1 && !slide(a, b);
  /** A stone sunk as far as the ground falls away under it, and none on a wall. */
  const set = (kind: typeof boulders, x: number, z: number, s: number, color: Color, model: number, tilt: number, sink = 0.3, extra: { stretch?: Vector3 } = {}) => {
    const fall = fallAt(x, z, s * 0.9) / s;
    if (fall < 1.3) put(kind, x, z, s, color, { model, tilt, settle: false, sink: sink + Math.max(0, fall - 0.25), ...extra });
  };
  const heap = (x: number, z: number, scale: number, n: number) => {
    if (ok(x, z, scale)) set(boulders, x, z, scale, grey(), rnd() < 0.7 ? BOULDER.round + Math.floor(rnd() * 3) : Math.floor(rnd() * 2), 0.18);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = scale * (0.8 + rnd() * 1.3), s = scale * lerp(0.2, 0.65, rnd() * rnd()), rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d;
      if (ok(rx, rz, s)) set(boulders, rx, rz, s, grey(), Math.floor(rnd() * 5), 0.25);
      if (rnd() < 0.7) tuft(x + Math.cos(a + 1) * scale * 1.25, z + Math.sin(a + 1) * scale * 1.25);
    }
  };
  for (let i = 0; i < 620; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN, l = lakeRadius(x, z), steep = 1 - flatness(x, z), shore = l > 0.95 && l < 1.12;
    if (l < 0.95 || (view(x, z) > 0.5 && l > 1.2) || glacier(x, z).m > 0) continue;
    if (rnd() < (shore ? 0.7 : 0.05 + 0.5 * stony(x, z) + steep * 0.7)) heap(x, z, shore ? lerp(0.9, 3.4, rnd()) : lerp(1.4, 6.5, rnd() * rnd()), 3 + Math.floor(rnd() * 5));
  }
  for (let i = 0; i < 340; i++) {
    const x = (rnd() - 0.5) * SIZE_IN, z = (rnd() - 0.5) * SIZE_IN;
    if (lakeRadius(x, z) > 1.05 && glacier(x, z).m === 0 && rnd() < 0.15 + stony(x, z) && ok(x, z, 0.5)) { put(boulders, x, z, lerp(0.25, 0.8, rnd()), grey(), { tilt: 0.4, sink: 0.3 }); tuft(x + 0.8, z + 0.5); }
  }
  // rocks under the island's banks
  for (let a = 0; a < 6.28; a += 0.21 + rnd() * 0.2) {
    const x = ISLE.x + Math.cos(a) * ISLE.rx * 0.99, z = ISLE.z + Math.sin(a) * ISLE.rz * 0.99, s = lerp(0.8, 2.4, rnd() * rnd());
    if (noise(a * 2.1, 5) > -0.1 && kit.clear(x, z, s) && off(x, z) > s * 1.3 + 0.8) put(boulders, x, z, s, grey(), { model: rnd() < 0.6 ? BOULDER.slab : BOULDER.round, tilt: 0.12, sink: 0.35 });
  }

  // The lake: blocks of blue ice pushed up in broken lines, each with a gap where the track goes through, and round the open holes.
  const onLake = (x: number, z: number, s: number, tilt = 0.9) => {
    if (s < 0.25 || lakeRadius(x, z) > 0.97 || isleRadius(x, z) < 1.12 || off(x, z) < s * 1.3 - 1 || glacier(x, z).m > 0) return;
    put(ice, x, z, s, frost(), { model: rnd() < 0.8 ? BOULDER.slab : BOULDER.round, tilt, sink: (heightAt(x, z) + 0.1 * s) / s, stretch: new Vector3(1, lerp(0.5, 1.1, rnd()), lerp(0.45, 0.9, rnd())) });
  };
  const ridge = (ax: number, az: number, bx: number, bz: number, bow: number) => {
    const l = Math.hypot(bx - ax, bz - az), nx = (az - bz) / l, nz = (bx - ax) / l;
    for (let d = 0; d < l; d += 0.9 + rnd() * 1.1) {
      const t = d / l, w = Math.sin(t * Math.PI) * bow + 3 * noise(d / 13, ax) + (rnd() - 0.5) * 1.6;
      onLake(ax + (bx - ax) * t + nx * w, az + (bz - az) * t + nz * w, lerp(0.6, 2.5, rnd() * rnd()) * (0.95 + 0.6 * noise(d / 9, bz + 3)));
    }
  };
  // broken plates stand on edge along the folds the track goes over, on both sides of it
  for (const f of RIDGE.folds) for (const side of [-1, 1]) for (let b = 5.4; b < 15; b += 0.9 + rnd() * 0.9) {
    const a = f + 0.05 * side * b + (rnd() - 0.5), s = lerp(0.6, 1.7, rnd() * rnd()) * smooth(17, 9, b), x = RIDGE.x - a * RIDGE.sin + side * (b + s * 0.8) * RIDGE.cos, z = RIDGE.z - a * RIDGE.cos - side * (b + s * 0.8) * RIDGE.sin;
    if (s > 0.3 && off(x, z) > s * 0.9 - 1.2) put(ice, x, z, s, frost(), { model: BOULDER.slab, tilt: 0.8, settle: false, sink: Math.min(0, heightAt(x, z)) / s + 0.2, stretch: new Vector3(1.1, lerp(0.6, 1.1, rnd()), 0.5) });
  }
  ridge(-92, 34, -18, 4, 5); ridge(46, 118, 122, 60, 9); ridge(20, 20, 84, 8, -5);
  for (const o of HOLES) for (let a = 0; a < 6.28; a += 0.12 + rnd() * 0.16) { const e = holeEdge(o, a); onLake(o.x + Math.cos(a) * (o.rx * e + 0.9), o.z + Math.sin(a) * (o.rz * e + 0.9), lerp(0.35, 1.25, rnd() * rnd()), 0.5); }
  // along both lips of the lead, clear of the bridge
  for (const side of [-1, 1]) for (let b = -LEAD.reach - 4; b < LEAD.reach + 5; b += 1.6 + rnd() * 1.6) {
    const a = side * (7 + rnd() * 2.2), s = lerp(0.5, 1.7, rnd() * rnd()), x = LEAD.x - a * Math.sin(LEAD.turn) + b * Math.cos(LEAD.turn), z = LEAD.z - a * Math.cos(LEAD.turn) - b * Math.sin(LEAD.turn);
    if (Math.abs(b) > 5.5 && off(x, z) > s + 0.4 && isleRadius(x, z) > 1.1 && lakeRadius(x, z) < 0.98) put(ice, x, z, s, frost(), { model: BOULDER.slab, tilt: 0.6, sink: Math.min(0, heightAt(x, z)) / s + 0.25, stretch: new Vector3(1, lerp(0.7, 1.3, rnd()), 0.8) });
  }

  // the wall behind is steep, so a slab's foot goes down to the track and not just to the snow at its middle
  const foot = (p: { x: number; z: number }, s: number, size: number) => { const c = trackPoint(s); return Math.max(0, heightAt(p.x, p.z) - heightAt(c.x, c.z)) / size; };

  // The glacier's front: towers and fallen blocks where it breaks off in the lake.
  for (let x = -128; x < -44; x += 1.5 + rnd() * 1.8) {
    let z = 22; while (z > -34 && heightAt(x, z) < 2.5) z -= 0.6;
    if (glacier(x, z).m < 0.05) continue;
    const s = lerp(1.3, 3.2, rnd() * rnd()), y = Math.min(0, heightAt(x, z + 1.2));
    if (off(x, z + 1.2) > s * 1.1 + 0.8) put(ice, x, z + 1.2, s, frost(), { model: rnd() < 0.2 ? BOULDER.cliff : BOULDER.slab, tilt: 0.4, sink: Math.max(0, heightAt(x, z + 1.2)) / s + 0.2 + y, stretch: new Vector3(1.1, lerp(0.9, 2.3, rnd()), 1.2) });
    for (let k = 0; k < 2; k++) onLake(x + (rnd() - 0.5) * 6, z + 3.5 + rnd() * 9, lerp(0.3, 1.5, rnd() * rnd()));
  }
  // dark stones carried along its edges, broken towers above the crevasse
  for (let i = 0; i < 2600; i++) {
    const x = lerp(-235, -45, rnd()), z = lerp(-300, 0, rnd()), g = glacier(x, z);
    if (g.m <= 0 || off(x, z) < 2.6 || free(x, z) < 1.5) continue;
    if (g.m < 0.9 && g.up > 22) { if (rnd() < 0.75) set(boulders, x, z, lerp(0.4, 2.0, rnd() * rnd()), grey(), Math.floor(rnd() * 5), 0.3); }
    else if (g.up > 118 && rnd() < 0.5 * smooth(0.0, 0.3, noise(x / 22, z / 14))) put(ice, x, z, lerp(1.0, 3.2, rnd() * rnd()), frost(), { model: BOULDER.slab, tilt: 0.7, sink: 0.4, stretch: new Vector3(1.3, lerp(0.8, 1.7, rnd()), 0.9) });
  }
  // the gorge: icicle columns in clusters along its walls
  const [G0, G1] = stretches('gorge')[0];
  for (const side of [-1, 1]) for (let s = G0 + 2; s < G1 - 16; s += 0.9 + rnd() * 1.2) {
    if (noise(s / 7, side * 5 + 1) < 0.08) continue;
    // they stand on the gorge's floor where the wall begins and lean their backs on it, so each one is seen down to its foot
    const w = lerp(1.5, 2.7, rnd()), c = trackPoint(s), t = onTrack(c.x, c.z)!, y = heightAt(c.x, c.z); let d = t.half + 0.35;
    for (; d < t.half + 3; d += 0.15) { const q = trackPoint(s, side * d); if (heightAt(q.x, q.z) > y + 0.45) break; }
    const p = trackPoint(s, side * Math.max(t.half + 0.3 + w * 0.32, d - w * 0.12));
    if (toLine(p.x, p.z, CHAMBER) < 5.5) continue;
    put(ice, p.x, p.z, w, frost(), { model: ICE + BOULDER.cliff, turn: rnd() * 6.28, tilt: 0.05, settle: false, sink: foot(p, s, w) + 0.1, stretch: new Vector3(0.62, lerp(0.7, 1.25, rnd()), 0.62) });
    { const b = w * lerp(0.22, 0.34, rnd()), q = trackPoint(s + 0.4, side * Math.max(t.half + 0.2 + b, d + 0.1)); put(ice, q.x, q.z, b, frost(), { model: ICE + BOULDER.round, tilt: 0.3, settle: false, sink: foot(q, s, b) + 0.25 }); } // fallen ice round its foot
  }
  // a bridge of old ice high over the gorge, and a roof over the way into the chamber
  const roof = (x: number, z: number, turn: number, up: number, size: [number, number, number], model: number) => {
    const m = new Mesh(capped[model].lods[0], capped[model].material);
    m.scale.set(...size); m.rotation.z = 0.05; m.castShadow = m.receiveShadow = true;
    kit.add(m, x, z, turn, -up);
  };
  { const p = trackPoint(mark('chamber') + 19); roof(p.x, p.z, p.turn + 0.15, 6.9, [7.4, 2.6, 3.4], BOULDER.slab); }
  { const t = 0.42, x = lerp(CHAMBER.ax, CHAMBER.x, t), z = lerp(CHAMBER.az, CHAMBER.z, t); roof(x, z, Math.atan2(CHAMBER.x - CHAMBER.ax, CHAMBER.z - CHAMBER.az) + 0.1, 5.6, [6.2, 3.0, 2.8], BOULDER.slab); }
  // the gate over the climb out of the hollow: a cluster of columns on each side, each with a piece of the old arch on top
  for (const side of [-1, 1]) for (const [ds, off, w, tall] of [[0, 5.3, 2.6, 1.15], [1.7, 5.8, 2.2, 0.95], [-1.8, 5.9, 2.0, 0.8], [0.6, 6.8, 2.7, 1.2]] as const) {
    const s = ARCH + ds, p = trackPoint(s, side * off), c = trackPoint(ARCH), low = Math.min(c.y, heightAt(p.x, p.z) - fallAt(p.x, p.z, w * 0.5));
    put(ice, p.x, p.z, w, frost(), { model: ICE + BOULDER.cliff, turn: rnd() * 6.28, tilt: 0.05, settle: false, sink: (heightAt(p.x, p.z) - low) / w, stretch: new Vector3(0.8, tall + (c.y - low) / w / 2.7, 0.8) });
  }
  // the middle of the arch has fallen in, which also leaves the camera a way through
  for (const side of [-1, 1]) { const p = trackPoint(ARCH, side * 5.9), c = trackPoint(ARCH); roof(p.x, p.z, p.turn + side * 0.12, c.y - heightAt(p.x, p.z) + (side < 0 ? 5.5 : 5.0), [2.1, 1.9, 2.5], BOULDER.slab); }
  for (let a = 0.6; a < 5.9; a += 0.32) { // the chamber's own ring of columns, open toward the gorge
    const way = Math.atan2(CHAMBER.az - CHAMBER.z, CHAMBER.ax - CHAMBER.x), w = lerp(1.1, 1.9, rnd()), x = CHAMBER.x + Math.cos(way + a) * (CHAMBER.r + 0.9), z = CHAMBER.z + Math.sin(way + a) * (CHAMBER.r + 0.9);
    put(ice, x, z, w, frost(), { model: ICE + BOULDER.cliff, turn: rnd() * 6.28, tilt: 0.06, settle: false, sink: Math.max(0, heightAt(x, z) - CHAMBER.y) / w + 0.2, stretch: new Vector3(0.85, lerp(0.9, 1.6, rnd()), 0.85) });
  }

  // The frozen waterfall: a curtain of columns before a hollow in the cliff. The way behind it is open at its far end.
  const falls = mark('falls');
  for (let row = 0; row < 2; row++) for (let u = -7; u < 0.4; u += 0.62 + rnd() * 0.3) {
    const p = trackPoint(falls + u, -(6.2 + row * 1.1 + rnd() * 0.4)), w = lerp(2.5, 3.2, rnd()) * (1 - 0.12 * row);
    put(ice, p.x, p.z, w, frost(), { model: ICE + BOULDER.cliff, turn: rnd() * 6.28, tilt: 0.04, settle: false, sink: Math.max(0, heightAt(p.x, p.z) - FALLS.y) / w + 0.15, stretch: new Vector3(0.6, lerp(1.0, 1.35, rnd()), 0.6) });
  }
  for (let u = -6; u <= 7; u += 0.8 + rnd() * 0.4) for (const [side, up] of [[15.6, 1], [18.5, 0.8]] as const) { // ice down the cliff behind
    const p = trackPoint(falls + u, -(side + rnd())), w = lerp(2.2, 3.4, rnd());
    put(ice, p.x, p.z, w, frost(), { model: ICE + BOULDER.cliff, turn: rnd() * 6.28, tilt: 0.05, settle: false, sink: Math.max(0, heightAt(p.x, p.z) - FALLS.y) / w * up * 0.8, stretch: new Vector3(0.75, 1.5, 0.75) });
  }
  { const p = trackPoint(falls - 3.4, -11); roof(p.x, p.z, p.turn, 6.6, [6.4, 2.6, 5.4], BOULDER.slab); }

  // The ledge: slabs against the hill here and there, a broken kerb of low stones on the drop.
  const [L0, L1] = stretches('ledge')[0];
  for (let s = L0 + 8; s < L1 + 4; s += 3.4 + rnd() * 4.5) {
    if (Math.abs(s - falls + 1) > 12 && noise(s / 21, 9.2) > -0.05) { const w = lerp(1.6, 3.4, rnd()), p = trackPoint(s, -(4.9 + w * 0.6)); put(boulders, p.x, p.z, w, grey(), { model: BOULDER.round + Math.floor(rnd() * 3), tilt: 0.1, settle: false, sink: foot(p, s, w) * 0.55 + 0.2 }); }
    if (noise(s / 12, 2.6) > -0.12) { const k = lerp(0.35, 0.95, rnd()), q = trackPoint(s, 4.3 + k); put(boulders, q.x, q.z, k, grey(), { model: BOULDER.round + Math.floor(rnd() * 3), tilt: 0.3, sink: 0.3 }); tuft(q.x + 1, q.z + 0.4); }
  }

  // The avalanche: it came down the chute and lies across the way in blocks of ice and snow, thinning out downhill, with trees it took along.
  const D0 = mark('debris') + 2, D1 = mark('tarn') - 14;
  for (let i = 0; i < 520; i++) {
    const x = 60 + (rnd() + rnd() - 1) * 46, z = lerp(-128, -46, rnd()), t = onTrack(x, z), s = lerp(0.35, 3.0, rnd() * rnd() * rnd()) * smooth(-40, -60, z), far = Math.abs(x - 60) / 46;
    if (!t || t.s < D0 || t.s > D1 || rnd() < far || t.d - t.half < s * 1.05 + 0.1 || !kit.clear(x, z, s)) continue;
    put(ice, x, z, s, frost(), { model: rnd() < 0.6 ? BOULDER.slab : BOULDER.round, tilt: 0.8, sink: 0.25, stretch: new Vector3(1, lerp(0.7, 1.2, rnd()), lerp(0.7, 1, rnd())) });
  }
  for (const [s, side, w] of [[9, -4.9, 2.3], [13.5, 5.0, 2.0], [37, -4.8, 2.6], [40, 5.2, 1.8], [46, -5.4, 2.1]] as const) { const p = trackPoint(mark('debris') + s, side); put(ice, p.x, p.z, w, frost(), { model: s === 37 ? BOULDER.egg : BOULDER.slab, tilt: 0.35, sink: 0.25, stretch: new Vector3(1, 1.25, 1) }); }
  for (const [s, side, len] of [[17, -6.5, 5], [32, 6.2, 4.2], [44, 7.5, 5.4]] as const) { const p = trackPoint(mark('debris') + s, side), l = createLog(len); l.rotation.z = 0.2; kit.add(l, p.x, p.z, p.turn + 0.9 + rnd(), 0.05); }

  // Rocks hold the outer side of the turns, and two of them stand at the pass like a gate.
  const turn = mark('turn');
  for (let s = turn - 12; s < turn + 24; s += 3 + rnd() * 2.6) { const w = lerp(0.6, 1.9, rnd() * rnd()), p = trackPoint(s, 4.6 + w * 1.1); put(boulders, p.x, p.z, w, grey(), { model: BOULDER.round + Math.floor(rnd() * 3), tilt: 0.2, sink: 0.35 }); }
  for (let s = mark('shelf') - 6; s < mark('pitch') + 8; s += 3 + rnd() * 3) { const w = lerp(0.9, 2.6, rnd()), p = trackPoint(s, 4.8 + w * 1.0); put(boulders, p.x, p.z, w, grey(), { model: BOULDER.round + Math.floor(rnd() * 3), tilt: 0.15, sink: foot(p, s, w) * 0.6 + 0.3 }); }
  for (const side of [-1, 1]) for (const [ds, far, w, tall] of [[0, 1.2, 3.1, 1.15], [4.2, 1.8, 2.0, 0.9], [-3.6, 1.6, 1.6, 0.8]] as const) { const s = mark('pass') + ds, p = trackPoint(s, side * (4.3 + far + w * 0.45)); put(boulders, p.x, p.z, w, grey(), { model: ds ? BOULDER.round : BOULDER.egg, turn: p.turn + side * 0.5, tilt: 0.12, sink: foot(p, s, w) * 0.4 + 0.3, stretch: new Vector3(1.05, tall, 1) }); }
  // a skirt of boulders under the lookout's knoll
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, r = lerp(20, 38, rnd()); heap(64 + Math.cos(a) * r, -236 + Math.sin(a) * r, lerp(1.2, 2.8, rnd()), 3); }

  // Signs of people: the cabin on the island, facing the start, with its lamps lit.
  const cabin = createCabin(), { x: cx, z: cz, turn: ct } = CABIN;
  kit.add(cabin.root, cx, cz, ct);
  // a thick quilt of snow on both sides of its roof
  const quilt = new MeshLambertNodeMaterial({ color: 0xf0f7fb });
  for (const e of [-1, 1]) for (const [t, len, z, w] of [[0.55, 5.4, 0.08, 7.0], [0.52, 4.6, 0.3, 6.0]]) {
    const m = new Mesh(new BoxGeometry(0.2 + (len < 5 ? 0.12 : 0), len, w), quilt), lean = Math.atan2(3.05, 5.7);
    m.position.set(e * (3.05 * (1 - t) + 0.3), 5.7 * t + 0.16, z); m.rotation.z = e * lean; m.castShadow = m.receiveShadow = true;
    cabin.root.add(m);
  }
  const from = (x: number, z: number) => [cx + x * Math.cos(ct) + z * Math.sin(ct), cz - x * Math.sin(ct) + z * Math.cos(ct)] as const;
  for (const s of cabin.solids) { const [x, z] = from(s.x, s.z); kit.post(x, z, s.r); }
  { const [x, z] = from(0, 5.6); kit.add(createGlow(6), x, z, 0, -0.05); }
  { const [x, z] = from(-5.4, 3.4); kit.add(createLog(2.6), x, z, 0.7); }
  const sign = trackPoint(START + 14, 4.4); kit.add(createSign('Lookout'), sign.x, sign.z, sign.turn + 0.3);
  for (const s of [L0 + 5, turn + 26, mark('pass') + 9, LENGTH - 34]) { const p = trackPoint(s, 4.6); kit.add(createCairn(), p.x, p.z, rnd() * 6); }

  // Wands over the ice, the glacier, the ledge and the crest.
  const wands: { x: number; y: number; z: number; turn: number }[] = [];
  const line = (a: number, b: number, step: number, side: number) => { for (let s = a, k = 0; s < b; s += step, k++) { const w = side || (k % 2 ? 1 : -1), t = onTrack(trackPoint(s).x, trackPoint(s).z)!, p = trackPoint(s, w * (t.half + 0.6)); if (kit.clear(p.x, p.z, 0.3)) wands.push({ x: p.x, z: p.z, y: Math.max(heightAt(p.x, p.z), lakeRadius(p.x, p.z) < 1.05 ? 0 : -99), turn: p.turn + 0.4 + 0.3 * Math.sin(k) }); } };
  line(mark('lead') - 30, mark('camp'), 11, 0); line(mark('camppool') + 14, mark('moraine') + 2, 12, 0); line(mark('stairs') + 20, mark('drift') + 26, 9, 0); line(L0 + 2, L1, 13, 1); line(turn, turn + 60, 14, 1); line(mark('pass') + 6, LENGTH - 16, 10, 1);
  scene(createWands(wands));
  // others have been here before: their tyre marks run ahead of the truck wherever there is snow to hold them
  const runs: { x: number; z: number; turn: number }[][] = [[]];
  for (let s = mark('start') - 60; s < LENGTH - 6; s += 1) {
    const p = trackPoint(s);
    if (p.stage === 'ice' && lakeRadius(p.x, p.z) < 1 || heightAt(p.x, p.z) < 0.1 || inside(p.x, p.z)) { if (runs[runs.length - 1].length) runs.push([]); continue; }
    runs[runs.length - 1].push(p);
  }
  scene(createTracks(runs.filter((r) => r.length > 14)));
  scene(createMelt(LEAD));

  function scene(o: Mesh) { kit.add(o, 0, 0); o.position.set(0, 0, 0); }
  /** On an obstacle, where old marks would float. */
  function inside(x: number, z: number) { return !kit.clear(x, z, 0.6) && Math.hypot(x - trackPoint(START).x, z - trackPoint(START).z) > 13 && Math.hypot(x - 64, z + 236) > 15; }

  // Placed by hand for the opening view.
  for (const [x, z, s] of [[-26, 238, 1.25], [-33, 229, 0.9], [-35, 241, 1.4], [30, 226, 1.15], [35, 232, 0.8], [39, 222, 1.35], [27, 219, 0.6], [44, 215, 1.1], [-41, 224, 1.2]]) if (off(x, z) > 1.5) put(snowy, x, z, s, pale());
  put(green, -40, 233, 1.2, white()); put(green, 45, 230, 1.25, white());
  heap(19, 230, 1.7, 5); heap(-22, 231, 1.1, 3); heap(6.5, 239, 0.75, 4); heap(13, 219, 1.5, 5);
  for (const [x, z, s] of [[9.5, 237, 0.7], [11, 235.5, 0.45], [3, 222, 0.8], [5, 220.5, 0.55], [21, 212, 1], [-2, 214, 0.6]]) put(bushes, x, z, s, pale());
  for (const [x, z] of [[14, 232], [16, 235], [8.2, 240], [5.4, 240.4], [22, 236]]) tuft(x, z);

  // Forest on the hills beyond the map.
  for (let i = 0; i < 30000; i++) {
    const r = 500 + 1900 * Math.pow(rnd(), 1.3), a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (insideMap(x, z, -6)) continue;
    const y = heightAt(x, z);
    if (rnd() > smooth(0.06, 0.16, fbm(x / 240, z / 240 + 5, 3)) * smooth(330, 160, y) || flatness(x, z, 6) < 0.74) continue;
    pine(x, z, lerp(0.8, 1.6, rnd()));
  }
}
