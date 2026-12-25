import { Color, Euler, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Material } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOULDER, PLANT, createBoulders, createBushes, createDeadTrees, createGiants, createLarches, createPines, createPlants, createRocks, createStumps, type Model } from '../../flora';
import { createMushrooms, createRoots, SHROOM } from '../../flora/forest-floor';
import { createCairn, createLog, createSign } from '../../landmarks';
import { decks, flatness, HALF, heightAt, insideMap } from '../../world/height';
import { clamp01, fbm, lerp, noise, smooth } from '../../world/noise';
import type { ScatterKit } from '../../world/scatter';
import { createBeavers } from './beaver';
import { createCampGear, createRopes } from './camp';
import { createFallen, type Fallen } from './fallen';
import { createGrandfather } from './grandfather';
import map, { ARCH, CAMP, GRAVEL, HOLLOW, knoll, LODGE, pond, RING, stream } from './map';
import { createMist, type Puff } from './mist';
import { createShafts, type Shaft } from './shafts';
import { KNOLL, LENGTH, stationOf, toCut, toWay, wayPoint } from './way';

const SPAN = HALF * 2 - 12;

export function scatter(kit: ScatterKit) {
  const { rnd, put } = kit;
  const giants = kit.kind(createGiants(), { near: 38, mid: 120, reach: 950, solid: 'trunk' });
  // fewer shapes of each keep the number of draws down
  const some = <T extends Model>(models: T[], keep: number[], from = 0, to = 3) => keep.map((i) => ({ ...models[i], lods: models[i].lods.slice(from, to) }));
  const pineModels = createPines();
  const pines = kit.kind(some(pineModels, [0, 1, 2]), { near: 30, mid: 85, reach: 900, solid: 'trunk' });
  const golden = kit.kind(some(createLarches(), [0, 2]), { near: 30, mid: 85, reach: 700, solid: 'trunk' });
  const young = kit.kind(some(pineModels, [1], 1), { near: 26, mid: 1e3, reach: 95 }); // bends under a bumper
  const dead = kit.kind(some(createDeadTrees(), [0, 1], 0, 2), { near: 30, mid: 90, reach: 350, solid: 'trunk' });
  const bushes = kit.kind(some(createBushes(), [0, 2], 0, 2), { near: 18, mid: 45, reach: 130 });
  const plants = kit.kind(createPlants(), { near: 18, mid: 1e3, reach: 75, shadows: false });
  const shrooms = kit.kind(createMushrooms(), { near: 14, mid: 1e3, reach: 55, shadows: false });
  const roots = kit.kind(createRoots(), { near: 26, mid: 1e3, reach: 90, shadows: false });
  const stumps = kit.kind(some(createStumps(), [0, 1], 0, 2), { near: 25, mid: 70, reach: 160, solid: 'trunk' });
  const logGeometry = (l: number) => { const o = createLog(l) as Mesh; return { lods: [o.geometry as BufferGeometry], material: o.material as Material, height: 0.44, radius: l / 2 }; };
  const timber = kit.kind([logGeometry(4.4), logGeometry(4.36)], { near: 1e3, mid: 1e3, reach: 190 });
  const rockModels = createBoulders();
  const boulders = kit.kind(rockModels, { near: 35, mid: 110, reach: 700, solid: 'rock' });
  const pelts = kit.kind(rockModels as Model[], { near: 35, mid: 110, reach: 260, shadows: false });
  const stones = kit.kind(some(createRocks(), [0, 3], 1), { near: 30, mid: 1e3, reach: 130, shadows: false, solid: 'rock' });

  const tone = () => new Color().setScalar(0.92 + rnd() * 0.14);
  // conifers lean to blue green in the shade and warm up here and there
  const needle = (x: number, z: number) => { const w = clamp01(0.5 + 0.9 * noise(x / 60, z / 60) + (rnd() - 0.5) * 0.3); return new Color(0.72, 0.92, 1.0).lerp(new Color(1.18, 1.10, 0.72), w * w); };
  const grey = () => new Color(0xffffff).lerp(new Color(0xd9e6d6), rnd()).multiplyScalar(0.88 + rnd() * 0.14);
  const mossy = () => new Color(0x9fc04a).lerp(new Color(0x74a044), rnd()).multiplyScalar(1.05);
  const WET = 0.12;
  const open = (x: number, z: number, r: number) => kit.clear(x, z, r) && toWay(x, z) > r && toCut(x, z).d > 3 + r * 0.6;
  const dry = (x: number, z: number, d: number) => stream(x, z).d > d && pond(x, z) > 1 + d * 0.05;
  const S = (x: number, z: number) => stationOf(x, z);

  /** How far the ground falls away under something `r` wide: it is sunk that much deeper, so nothing hangs in the air on a steep wall. */
  const drop = (x: number, z: number, r: number) => { let low = 0; const h = heightAt(x, z); for (let k = 0; k < 8; k++) low = Math.max(low, h - heightAt(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r)); return low; };

  // The avenue: from the start the forest stands back and lets you see the knoll.
  const vx = KNOLL.x - 5.5, vz = KNOLL.z - 185, vl = Math.hypot(vx, vz);
  const avenue = (x: number, z: number) => {
    const t = ((x - 5.5) * vx + (z - 185) * vz) / (vl * vl), d = Math.abs((x - 5.5) * vz - (z - 185) * vx) / vl;
    return t > 0 && t < 0.62 ? smooth(17 + t * 26, 9 + t * 22, d) : 0;
  };
  const glade = (x: number, z: number) => smooth(0.30, 0.42, fbm(x / 74 - 13, z / 74 + 4, 2)); // sunny openings
  const camp = (x: number, z: number) => smooth(31, 22, Math.hypot(x - CAMP.x, z - CAMP.z)); // the loggers left stumps here
  const stand = (x: number, z: number) => smooth(-0.44, -0.22, fbm(x / 95 + 2, z / 95 - 7, 2)) * (1 - glade(x, z)) * (1 - avenue(x, z)) * (1 - camp(x, z));
  // Windows: places where the crowns leave room for the sun to reach the ground. Radius of the pool of light last.
  const [sx, sy, sz] = map.sun, sl = Math.hypot(sx, sz), climbs = sy / sl;
  const WINDOWS: [number, number, number][] = [[2, 171, 5.5], [-2, 128, 5], [-13, 86, 7], [-46, 44, 11], [CAMP.x, CAMP.z, 9], [HOLLOW.x, HOLLOW.z, 9], [RING.x, RING.z, 5], [4, -70, 6], [-39, -69, 6], [-100, -152, 7], [-26, -178, 7]];
  const shades = (x: number, z: number, height: number, radius: number) => WINDOWS.some(([wx, wz, wr]) => {
    const t = ((x - wx) * sx + (z - wz) * sz) / sl, off = Math.abs((x - wx) * sz - (z - wz) * sx) / sl;
    return t > -2 && off < wr + radius && heightAt(x, z) + height > heightAt(wx, wz) + (t - radius) * climbs;
  });
  /** Room for a giant: 0 on the knoll, where only small trees hold on. */
  const deep = (x: number, z: number) => { const { r, south } = knoll(x, z); return smooth(lerp(94, 50, south), lerp(125, 74, south), r); };

  // Giants set by hand, framing the way: x, z, scale, model.
  const FRAME: [number, number, number, number][] = [
    [-15, 146, 1.0, 0], [18.5, 139, 1.05, 0], [-19, 168, 0.95, 1], [31, 118, 1.05, 0], [-33, 128, 1.05, 0], [21, 178, 0.95, 1],
    [-10.4, 107, 0.92, 0], [5.4, 102, 1.0, 1], // the squeeze
    [-34, 84, 1.0, 0], [-7, 66, 1.05, 0], [-57, 63, 1.0, 1], [-22, 27, 1.0, 0], [-44, 14, 1.0, 1], [-39, -7, 1.0, 1], [-68, -38, 1.05, 0], [-103, -14, 1.0, 1], [-94, 20, 1.05, 0], [-114, -42, 0.95, 0],
    // over the ravine
    [-21, -27, 1.0, 1], [-20, -56, 0.95, 0], [24, -50, 1.05, 0], [25, -92, 0.95, 1], [-13, -92, 1.0, 0], [-11, -112, 0.95, 1], [31, -57, 0.9, 1],
    // round the hollow: a ring of the oldest ones
    [-59, -104, 1.08, 0], [-65, -119, 1.05, 0], [-82, -126, 1.12, 0], [-105, -103, 1.0, 1], [-92, -74, 1.1, 0], [-75, -72, 1.05, 0], [-58, -66, 1.0, 1], [-119, -92, 1.05, 0], [-120, -70, 1.0, 1],
    [-126, -133, 1.0, 0], [-92, -140, 0.95, 1], [-114, -164, 1.05, 0], [-84, -172, 1.0, 0], [-57, -166, 0.9, 1], [-52, -138, 0.95, 1],
  ];
  const big: [number, number][] = [], squares = new Map<string, [number, number][]>(); // giants, also filed by 9 m square
  const giant = (x: number, z: number, s: number, model?: number, always = false) => {
    if (!always && shades(x, z, 44 * s, 4.6)) return;
    big.push([x, z]); const k = `${Math.floor(x / 9)},${Math.floor(z / 9)}`; squares.set(k, [...(squares.get(k) ?? []), [x, z]]); put(giants, x, z, s, needle(x, z), { model, sink: 0.35 });
    if (toWay(x, z) < 38 && flatness(x, z, 4) > 0.9) put(roots, x, z, s * lerp(0.9, 1.25, rnd()) * (model === 1 ? 0.8 : 1), tone(), { sink: 0.02 });
  };
  for (const [x, z, s, m] of FRAME) giant(x, z, s, m);
  const STEP = 14;
  for (let gz = -HALF; gz < HALF; gz += STEP) for (let gx = -HALF; gx < HALF; gx += STEP) {
    const x = gx + rnd() * STEP, z = gz + rnd() * STEP, roll = rnd(), s = lerp(0.82, 1.1, rnd());
    if (!insideMap(x, z, 6) || !dry(x, z, 9) || flatness(x, z, 3) < 0.8 || !open(x, z, 8)) continue;
    if (big.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 90)) continue;
    if (roll < stand(x, z) * deep(x, z) * 0.74) giant(x, z, s);
  }
  /** No giant within r metres, 9 at most. */
  const free = (x: number, z: number, r: number) => {
    const i = Math.floor(x / 9), j = Math.floor(z / 9), reach = Math.min(r, 9);
    for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) if (squares.get(`${u},${v}`)?.some(([a, b]) => Math.hypot(a - x, b - z) < reach)) return false;
    return true;
  };

  // Ordinary pines in groups under and between them, golden ones at the edges of the glades, small ones up the knoll.
  for (let gz = -HALF; gz < HALF; gz += 7) for (let gx = -HALF; gx < HALF; gx += 7) {
    const x = gx + rnd() * 7, z = gz + rnd() * 7, roll = rnd(), size = rnd();
    if (!insideMap(x, z, 4) || !dry(x, z, 6) || flatness(x, z) < 0.66 || !open(x, z, 6.2) || !free(x, z, 5.5)) continue;
    const { r } = knoll(x, z), group = smooth(0.02, 0.30, fbm(x / 32 + 40, z / 32, 2)), high = smooth(140, 40, r), edge = glade(x, z) * (1 - glade(x, z)) * 4;
    if (r < KNOLL.flat + 5 || avenue(x, z) > 0.4 || camp(x, z) > 0.4 || shades(x, z, 12, 1.5)) continue;
    if (roll > group * lerp(0.55, 0.5, high) + 0.03 + 0.10 * high) continue;
    const gold = rnd() < 0.05 + 0.4 * edge + 0.30 * high;
    put(gold ? golden : pines, x, z, lerp(0.45, 1.25, size) * lerp(1, 0.62, high), gold ? tone() : needle(x, z));
  }

  // Undergrowth: ferns in drifts, young trees, bushes at the feet of the giants, a few blue lupins in the glades.
  const near = (x: number, z: number, r = 40) => toWay(x, z) < r; // nobody sees ferns deep in the forest
  const fern = (x: number, z: number, s: number) => put(plants, x, z, s, needle(x, z).multiplyScalar(1.12), { model: PLANT.fern });
  for (let i = 0; i < 62000; i++) {
    const x = lerp(-170, 120, rnd()), z = lerp(-280, 230, rnd()), d = fbm(x / 15 + 40, z / 15, 2), shade = 1 - camp(x, z);
    if (d < -0.02 || !near(x, z) || !dry(x, z, 3.6) || flatness(x, z) < 0.76 || !open(x, z, 2.5) || !free(x, z, 3.1)) continue;
    const by = 0.35 + 0.65 * smooth(30, 8, toWay(x, z)); // thickest where they are seen
    if (rnd() < smooth(-0.02, 0.28, d) * 0.55 * by * shade) fern(x, z, lerp(0.9, 2.2, rnd() ** 1.5));
  }
  for (let i = 0; i < 9000; i++) {
    const x = lerp(-160, 110, rnd()), z = lerp(-280, 210, rnd()), d = fbm(x / 11 + 9, z / 11 + 70, 2);
    if (d < 0.12 || !near(x, z, 34) || !dry(x, z, 5) || flatness(x, z) < 0.74 || !open(x, z, 3.1) || !free(x, z, 4) || avenue(x, z) > 0.7) continue;
    if (rnd() < 0.30) put(young, x, z, lerp(0.10, 0.30, rnd() ** 1.4), needle(x, z).multiplyScalar(1.12));
  }
  for (let i = 0; i < 5000; i++) {
    const x = (rnd() - 0.5) * 420, z = (rnd() - 0.5) * 620, e = noise(x / 21, z / 21 + 60);
    if (e < 0.42 || flatness(x, z) < 0.8 || !open(x, z, 2) || !dry(x, z, 4)) continue;
    put(plants, x, z, lerp(0.8, 1.25, rnd()), tone(), { model: PLANT.lupin });
  }
  // the floor of the hollow is blue with flowers, and so is the ring
  for (let i = 0; i < 2200; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 29, x = HOLLOW.x + Math.cos(a) * d, z = HOLLOW.z + Math.sin(a) * d;
    if (noise(x / 6 + 3, z / 6) > -0.16 && open(x, z, 2.3) && free(x, z, 3.2) && flatness(x, z) > 0.8) put(plants, x, z, lerp(0.7, 1.25, rnd()), tone(), { model: PLANT.lupin });
  }
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, d = lerp(4.6, 9, rnd()), x = RING.x + Math.cos(a) * d, z = RING.z + Math.sin(a) * d; if (toWay(x, z) > 2.6) { if (rnd() < 0.6) put(plants, x, z, lerp(0.7, 1.2, rnd()), tone(), { model: PLANT.lupin }); else fern(x, z, lerp(0.9, 1.9, rnd())); } }
  for (const [x, z] of big) {
    if (!near(x, z)) continue;
    for (let k = 0; k < 7; k++) {
      const a = rnd() * 6.283, d = lerp(3.6, 5.8, rnd()), bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, q = rnd();
      if (!open(bx, bz, 3) || !dry(bx, bz, 4)) continue;
      if (q < 0.34) put(bushes, bx, bz, lerp(0.8, 1.5, rnd()), needle(bx, bz)); else if (q < 0.74) fern(bx, bz, lerp(1.2, 2.2, rnd())); else put(shrooms, bx, bz, lerp(1.1, 2.4, rnd()), tone(), { tilt: 0.2 });
    }
  }
  // Mushrooms along the way, big enough to notice from a slow truck, and cushions of moss.
  for (let i = 0; i < 5200; i++) {
    const s = rnd() * LENGTH, p = wayPoint(s, (rnd() < 0.5 ? -1 : 1) * lerp(2.9, 13, rnd())), q = noise(p.x / 8 + 90, p.z / 8);
    if (q < 0.18 || !open(p.x, p.z, 2.5) || !dry(p.x, p.z, 3) || flatness(p.x, p.z) < 0.78) continue;
    if (q > 0.3 && rnd() < 0.14) put(shrooms, p.x, p.z, lerp(0.9, 2.3, rnd() ** 1.5), tone(), { tilt: 0.2, model: q > 0.42 ? SHROOM.red : SHROOM.honey });
    else if (rnd() < 0.16 && knoll(p.x, p.z).r > 50 && drop(p.x, p.z, 1) < 0.22) put(pelts, p.x, p.z, lerp(0.7, 1.15, rnd()), mossy().multiplyScalar(2.3), { model: BOULDER.dome, sink: 0.03, stretch: new Vector3(0.75, 1.1, 0.75) }); // above the grass, and as light: lower ones look like holes
  }
  for (let k = 0; k < 17; k++) { const a = (k / 17) * 6.283; put(shrooms, RING.x + Math.cos(a) * 3.6, RING.z + Math.sin(a) * 3.6, lerp(1.4, 2.5, rnd()), tone(), { model: k % 3 ? SHROOM.red : SHROOM.honey }); }

  // Boulders under moss: the same stone twice, the second a little taller and slimmer so that only its top comes through.
  const rock = (x: number, z: number, s: number, model: number, moss = 1, bury = 0.3, turn = rnd() * 6.283) => {
    const fall = drop(x, z, s * 0.85) / s, sink = bury + Math.max(0, fall - 0.25);
    if (fall > 1.35) return;
    const g = grey(); put(boulders, x, z, s, g, { model, turn, sink, settle: false });
    if (moss) put(pelts, x, z, s, mossy(), { model, turn, sink: sink - 0.035 * moss, stretch: new Vector3(0.965, 1.035, 0.965) });
  };
  const heap = (x: number, z: number, s: number, n: number, moss = 1) => {
    if (open(x, z, s * 1.2 + 2.3) && free(x, z, s + 3)) rock(x, z, s, rnd() < 0.75 ? BOULDER.round + Math.floor(rnd() * 3) : Math.floor(rnd() * 2), moss);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = s * (0.9 + rnd() * 1.2), q = s * lerp(0.22, 0.65, rnd() * rnd()), rx = x + Math.cos(a) * d, rz = z + Math.sin(a) * d;
      if (open(rx, rz, q * 1.2 + 2.3) && free(rx, rz, q + 3)) rock(rx, rz, q, Math.floor(rnd() * 5), rnd() < 0.8 ? moss : 0);
    }
  };
  for (let i = 0; i < 230; i++) {
    const x = (rnd() - 0.5) * SPAN, z = (rnd() - 0.5) * SPAN;
    if (avenue(x, z) < 0.5 && camp(x, z) < 0.3 && rnd() < 0.35 + 2 * (1 - flatness(x, z)) && dry(x, z, 5)) heap(x, z, lerp(1.2, 4.2, rnd() * rnd()), 2 + Math.floor(rnd() * 4));
  }
  // along the stream and the shore of the pond
  for (let i = 0; i < 150; i++) {
    const x = lerp(-90, 125, rnd()), z = lerp(10, 66, rnd()), e = pond(x, z);
    if (e > 1.02 && (stream(x, z).d < 7.5 || e < 1.5)) heap(x, z, lerp(0.45, 2.0, rnd() * rnd()), 2);
  }
  // the ravine: rocks fallen from its walls lie at their foot, and moss hangs over the rim
  const rubble = (x: number, z: number, s: number) => { if (kit.clear(x, z, s * 0.8 + 0.4)) rock(x, z, s, BOULDER.round + Math.floor(rnd() * 3), rnd() < 0.75 ? 1 : 0, 0.32); };
  for (let s = S(-18, -42.5); s < S(16, -109); s += 2.3) for (const k of [-1, 1]) {
    const q = lerp(0.45, 1.5, rnd() ** 1.6), p = wayPoint(s, k * (3.35 + q * 0.95 + rnd() * 0.5));
    if (rnd() < 0.72 && toWay(p.x, p.z) > 2.6 + q * 0.95) rubble(p.x, p.z, q);
  }
  for (let i = 0; i < 90; i++) { const x = lerp(-8, 22, rnd()), z = lerp(-40, 30, rnd()), c = toCut(x, z), q = lerp(0.4, 1.4, rnd() ** 1.5); if (c.d < c.w + 1.5 && c.d > c.w - 1 && toWay(x, z) > 3 + q) rubble(x, z, q); }
  for (let i = 0; i < 700; i++) {
    const s = lerp(S(-22, -42), S(22, -114), rnd()), k = rnd() < 0.5 ? -1 : 1, p = wayPoint(s, k * lerp(3.6, 12, rnd())), h = heightAt(p.x, p.z), c = toCut(p.x, p.z);
    if (c.d < c.w + 0.2 || toWay(p.x, p.z) < 3.2) continue;
    // ferns hold on to every ledge
    const flat = flatness(p.x, p.z, 0.7);
    if (flat <= (h > 9 ? 0.6 : 0.5) || !kit.clear(p.x, p.z, 0.6)) continue;
    if (flat > (h > 9 ? 0.78 : 0.72)) fern(p.x, p.z, lerp(0.9, 2.0, rnd())); else { rnd(); needle(p.x, p.z); rnd(); } // on a wall they would lie flat; the dice roll on, so that nothing after them moves
  }
  // Its walls are columns of rock standing shoulder to shoulder, wherever the camera behind a truck does not have to pass.
  // They go in directly: `put` keeps off the bridge overhead, but these stand below its deck.
  const eyes: [number, number][] = [];
  for (let s = S(-26, -41.5); s < S(25, -116); s += 1.5) for (const lag of [1, 5]) { const p = wayPoint(s), d = wayPoint(s - lag); eyes.push([p.x - d.dx * 12.5, p.z - d.dz * 12.5]); }
  const column = (x: number, z: number, floor: number, tall: number, s: number, turn: number) => {
    if (eyes.some(([a, b]) => Math.hypot(a - x, b - z) < 0.6 * s + 0.9)) return;
    const m = rockModels[BOULDER.cliff], y = floor + tall - m.height * s, lean = (rnd() - 0.5) * 0.12, g = grey();
    for (const [kind, k, up, color] of [[boulders, 1, 0, g], [pelts, 0.965, 0.03, mossy()]] as const) {
      const matrix = new Matrix4().compose(new Vector3(x, y + (m.height * (1 - k) + up) * s * 0.5, z), new Quaternion().setFromEuler(new Euler(lean, turn, lean * 0.6)), new Vector3(s * k, s * (k < 1 ? 1.018 : 1), s * k));
      kind.items.push({ model: BOULDER.cliff, color, matrix, sphere: kit.sphere(x, y + m.height * s * 0.5, z, m.height * s * 0.62) });
    }
  };
  for (const k of [-1, 1]) for (let s = S(-19, -42.5); s < S(14, -107);) {
    const q = lerp(2.5, 4.1, rnd()), p0 = wayPoint(s), w = toCut(p0.x, p0.z).w, p = wayPoint(s, k * (w + q * 0.5 + lerp(0.7, 1.9, rnd()))), rim = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((e) => heightAt(p.x + Math.cos(e * 0.785) * 4, p.z + Math.sin(e * 0.785) * 4)));
    const tall = Math.min(q * 2.3, rim - p0.y - lerp(0.4, 3.5, rnd()), 9.4);
    // where the earth in front of a column rises above the floor, its foot would end in a point halfway up the wall
    const dist = Math.hypot(p.x - p0.x, p.z - p0.z), t = 1 - (q * 0.5) / dist, bulge = heightAt(p0.x + (p.x - p0.x) * t, p0.z + (p.z - p0.z) * t) - p0.y;
    if (bulge < 1.3 && tall > 3 && Math.min(...[-6, -3, 0, 3, 6].map((e) => { const o = wayPoint(s + e); return o.how === 'cut' ? Math.hypot(o.x - p.x, o.z - p.z) : 99; })) > 3.1 + q * 0.5 && toCut(p.x, p.z).d > w + q * 0.42) column(p.x, p.z, p0.y, tall, q, Math.atan2(p0.dx, p0.dz) + (rnd() - 0.5) * 0.5);
    s += q * lerp(0.75, 1.15, rnd());
  }
  // The Marbles: great round stones shoulder to shoulder, with just the lane left between them
  for (let s = S(-26, -62), end = S(-57, -80); s < end; s += 1.7) for (const k of [-1, 1]) {
    const q = lerp(1.5, 3.6, rnd()), p = wayPoint(s, k * (3.3 + q * 1.02 + rnd() * 1.2)), at = toWay(p.x, p.z);
    if (rnd() < 0.55 && at > 2.9 + q && free(p.x, p.z, q + 2)) rock(p.x, p.z, q, rnd() < 0.62 ? BOULDER.round : BOULDER.egg, 1, 0.24);
  }
  // rocks hold the outer edge of the climb, and bare rock breaks out of the slope above it
  for (let s = S(-106, -124); s < LENGTH - 30; s += 4.2) {
    const q = lerp(0.5, 1.6, rnd() * rnd()), p = wayPoint(s, -(4.2 + q)), w = wayPoint(s, 4.8 + q * 1.4);
    if (noise(s / 17, 4.2) > -0.25) heap(p.x, p.z, q, 1, s < S(-20, -200) ? 1 : 0.6);
    if (noise(s / 13, 8.2) > 0.05 && heightAt(w.x, w.z) > w.y + 0.8) heap(w.x, w.z, q * 1.7, 2, s < S(-20, -200) ? 1 : 0.5);
  }
  for (let i = 0; i < 260; i++) {
    const a = rnd() * 6.283, r = lerp(KNOLL.flat + 3, 95, rnd() ** 0.8), x = KNOLL.x + Math.cos(a) * r, z = KNOLL.z + Math.sin(a) * r, steep = 1 - flatness(x, z, 3);
    if (rnd() < 0.12 + steep * 1.5) heap(x, z, lerp(1.5, 5.0, rnd() * rnd()), 2, r > 50 ? 1 : 0);
  }
  // the brow facing the start: tall columns shoulder to shoulder
  for (let a = 0.7; a < 3.2;) {
    const s = lerp(2.4, 4.6, rnd()), r = KNOLL.flat + 5 + rnd() * 5, x = KNOLL.x + Math.cos(a) * r, z = KNOLL.z + Math.sin(a) * r;
    if (toWay(x, z) > 5 + s * 0.7 && noise(a * 3, 9.1) > -0.45) put(boulders, x, z, s, grey(), { model: BOULDER.cliff, turn: -a + (rnd() - 0.5) * 0.5, tilt: 0.09, sink: 0.7 });
    a += (s * 0.9) / r;
  }
  for (let i = 0; i < 520; i++) {
    const x = lerp(-160, 110, rnd()), z = lerp(-280, 210, rnd());
    if (open(x, z, 2.2) && near(x, z, 30)) put(stones, x, z, lerp(0.2, 0.6, rnd()), grey(), { tilt: 0.5, sink: 0.35 });
  }

  // Fallen giants. Ends are given as x, height of the axis above the ground, z. They are merged by region to save draws.
  const lying: { z: number; mesh: Mesh }[] = [];
  const lay = (f: Omit<Fallen, 'from' | 'to'> & { a: [number, number, number]; b: [number, number, number] }, solid = 1, level = false) => {
    const from = new Vector3(f.a[0], (level ? 0 : heightAt(f.a[0], f.a[2])) + f.a[1], f.a[2]), to = new Vector3(f.b[0], (level ? 0 : heightAt(f.b[0], f.b[2])) + f.b[1], f.b[2]);
    lying.push({ z: (f.a[2] + f.b[2]) / 2, mesh: createFallen({ ...f, from, to }) });
    for (let k = 0; k < 6 * solid; k++) {
      const p = from.clone().lerp(to, k / 6), q = from.clone().lerp(to, (k + 1) / 6), r = lerp(f.thick, f.thin, (k + 0.5) / 6);
      kit.log([p.x, p.y - heightAt(p.x, p.z), p.z], [q.x, q.y - heightAt(q.x, q.z), q.z], r);
    }
  };
  // the one that brought Grandfather down lies snapped beside him
  lay({ a: [9, 1.0, 88], b: [-0.5, 0.8, 84.5], thick: 1.15, thin: 1.0, seed: 3, root: 'roots', tip: 'snapped', moss: 0.5 });
  lay({ a: [-31, 0.7, 92], b: [-49, 0.45, 80], thick: 0.98, thin: 0.6, seed: 5, root: 'roots', tip: 'snapped', moss: 0.55 });
  // across the ravine, high overhead
  { const rim = (x: number, z: number) => heightAt(x, z) + 0.55; lay({ a: [-9, rim(-9, -93), -93], b: [25, rim(25, -84), -84], thick: 1.0, thin: 0.62, seed: 8, root: 'roots', tip: 'snapped', moss: 0.72 }, 0, true); }
  // the arch on the way to the fairy ring: high enough to drive under
  { const g = heightAt(ARCH.x, ARCH.z); lay({ a: [ARCH.x - 6, g + 7.6, ARCH.z - 13], b: [ARCH.x + 5, g + 5.2, ARCH.z + 12], thick: 1.25, thin: 0.85, seed: 12, root: 'roots', tip: 'snapped', moss: 0.75 }, 0, true); }
  // half drowned in the pond
  lay({ a: [-75, 0.35, 50.5], b: [-59, 0.0, 45.5], thick: 0.75, thin: 0.45, seed: 31, root: 'roots', tip: 'snapped', moss: 0.5 }, 1, true);
  // the rest just lie there
  for (const [ax, az, bx, bz, r, s] of [[-66, 78, -92, 96, 0.95, 21], [28, 92, 52, 74, 1.05, 22], [-134, -112, -122, -131, 1.1, 23], [-68, -139, -49, -127, 0.9, 24], [-32, -14, -13, -24, 0.9, 25], [40, 150, 58, 131, 0.95, 26], [-44, 150, -60, 128, 0.9, 27], [60, -72, 62, -96, 0.95, 28], [-46, -52, -30, -53, 0.8, 29], [-60, -168, -42, -174, 0.8, 30], [-98, -56, -84, -64, 0.85, 33]] as const)
    lay({ a: [ax, r * 0.7, az], b: [bx, r * 0.4, bz], thick: r, thin: r * 0.62, seed: s, root: s % 2 ? 'roots' : 'cut', tip: 'snapped', moss: 0.6 });
  for (const [lo, hi] of [[55, 1e3], [-60, 55], [-1e3, -60]]) {
    const part = lying.filter((l) => l.z > lo && l.z <= hi).map((l) => l.mesh);
    if (!part.length) continue;
    const mesh = new Mesh(mergeGeometries(part.map((m) => m.geometry))!, part[0].material); mesh.castShadow = mesh.receiveShadow = true;
    kit.add(mesh, 0, 0).position.set(0, 0, 0);
  }

  // Grandfather: hollow, and wide enough for the truck. Posts stand in for his walls.
  {
    const s0 = S(-7.9, 92.5), s1 = S(-19.1, 79.5), a = wayPoint(s0), b = wayPoint(s1), from = new Vector3(a.x, heightAt(a.x, a.z), a.z), to = new Vector3(b.x, heightAt(b.x, b.z), b.z);
    kit.add(createGrandfather(from, to), 0, 0).position.set(0, 0, 0);
    const long = from.distanceTo(to), dx = (b.x - a.x) / long, dz = (b.z - a.z) / long;
    for (let u = -0.4; u <= long + 0.6; u += 0.85) for (const k of [-1, 1]) kit.post(a.x + dx * u - dz * k * 3.55, a.z + dz * u + dx * k * 3.55, 0.42);
    for (let u = 0.6; u < long; u += 0.55) for (const k of [-1, 1]) { const x = a.x + dx * u - dz * k * lerp(2.7, 3.05, rnd()), z = a.z + dz * u + dx * k * lerp(2.7, 3.05, rnd()); if (rnd() < 0.4) put(shrooms, x, z, lerp(1.0, 2.0, rnd()), tone(), { tilt: 0.3 }); else if (rnd() < 0.5) fern(x, z, lerp(0.6, 1.1, rnd())); }
  }

  // By hand, for the opening view.
  for (const [x, z, s, m] of [[12.4, 171, 1.15, 2], [14.2, 173.4, 0.7, 3], [-9.5, 158, 1.0, 4], [10.8, 168.6, 0.45, 0], [16, 160, 1.6, 2]] as const) rock(x, z, s, m);
  for (const [x, z, s] of [[10.6, 172.4, 1.7], [11.6, 174.6, 1.4], [9.7, 174.8, 1.1], [13.2, 169.4, 1.8], [-5.2, 175, 1.4], [-6.6, 173, 1.8], [-6.2, 169, 1.5], [-7.6, 166, 1.9], [8.2, 163.5, 1.5], [7.6, 157, 1.6], [6.3, 156, 1.2]] as const) fern(x, z, s);
  for (const [x, z, s, m] of [[9.2, 171.2, 1.5, 0], [8.3, 169.6, 1.1, 0], [7.9, 164.6, 1.3, 1], [-5.6, 167.4, 1.4, 0]] as const) put(shrooms, x, z, s, tone(), { model: m });

  // On top: a log to sit on, a cairn at the rim, a few golden trees out of the wind.
  put(timber, KNOLL.x - 11, KNOLL.z + 11, 0.8, tone(), { turn: 0.7 }); kit.add(createCairn(), KNOLL.x - 15.5, KNOLL.z + 8, 1);
  for (const [x, z, s] of [[21, -209, 0.62], [17.5, -204, 0.45], [24, -214.5, 0.5]] as const) put(golden, x, z, s, tone());

  // The loggers: stumps everywhere, stacks of trunks, and what they did not carry home.
  for (let i = 0; i < 90; i++) { const x = lerp(-90, 80, rnd()), z = lerp(30, 230, rnd()); if (open(x, z, 3.2) && free(x, z, 5) && dry(x, z, 6)) put(stumps, x, z, lerp(0.9, 2.2, rnd()), tone()); }
  for (let i = 0; i < 160; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 33, x = CAMP.x + Math.cos(a) * d, z = CAMP.z + Math.sin(a) * d; if (rnd() < 0.4 && open(x, z, 3.6) && free(x, z, 5) && dry(x, z, 6) && Math.hypot(x + 80, z + 9) > 9) put(stumps, x, z, lerp(1.2, 2.7, rnd()), tone(), { model: rnd() < 0.85 ? 0 : 1 }); }
  const stack = (x: number, z: number, turn: number, s: number, base: number) => {
    const g = heightAt(x, z), ax = Math.cos(turn), az = -Math.sin(turn);
    for (let row = 0; row < base; row++) for (let k = 0; k < base - row; k++) {
      const off = (k - (base - row - 1) / 2) * 0.45 * s, px = x + Math.sin(turn) * off + ax * (rnd() - 0.5) * 0.5, pz = z + Math.cos(turn) * off + az * (rnd() - 0.5) * 0.5;
      put(timber, px, pz, s, tone(), { turn: turn + (rnd() < 0.5 ? Math.PI : 0), sink: (heightAt(px, pz) - g - row * 0.385 * s) / s });
    }
    const w = base * 0.2 * s, l = 2.2 * s;
    for (const o of [-1, 0, 1]) kit.log([x - ax * l + Math.sin(turn) * o * w * 0.6, w * (o ? 0.35 : 0.8), z - az * l + Math.cos(turn) * o * w * 0.6], [x + ax * l + Math.sin(turn) * o * w * 0.6, w * (o ? 0.35 : 0.8), z + az * l + Math.cos(turn) * o * w * 0.6], w * 0.7);
  };
  stack(-11, 158, Math.PI / 2 + 0.15, 1, 3);
  stack(-72.5, 7, Math.PI / 2 + 0.12, 2.0, 5); stack(-54, -7, Math.PI / 2 - 0.1, 1.9, 4); stack(-72, -24, 0.5, 1.8, 4); stack(-52, 12.5, 1.15, 1.6, 3);
  { const gear = createCampGear(), t = -0.5, c = Math.cos(t), n = Math.sin(t), x = -80, z = -9; kit.add(gear.root, x, z, t); for (const p of gear.solids) kit.post(x + p.x * c + p.z * n, z - p.x * n + p.z * c, p.r); }
  kit.add(createSign('Lookout'), 5.2, 158, 0.35);
  { const p = wayPoint(S(-61.5, 14), 4.4); kit.add(createSign('Camp 9'), p.x, p.z, p.turn + 0.3); }
  { const p = wayPoint(S(20, -68.5), 3.6); kit.add(createSign('One truck'), p.x, p.z, p.turn + 0.25); }
  for (const s of [S(-26, -62), S(-103, -154), S(-52, -152), S(4, -229)]) { const p = wayPoint(s, -3.7); kit.add(createCairn(), p.x, p.z, rnd() * 6); }

  // The beavers: a lodge on the spit, a dam where the pond runs out, drowned trees and reeds.
  kit.add(createBeavers(heightAt, { x: LODGE.x - 4.2, z: LODGE.z + 1.2, r: 3.1 }, [-26.5, 47.5], [-24.5, 34.5]), 0, 0).position.set(0, 0, 0);
  for (let u = 0; u <= 1; u += 0.125) kit.post(LODGE.x - 4.2 + Math.cos(u * 6.283) * 1.6, LODGE.z + 1.2 + Math.sin(u * 6.283) * 1.6, 1.1);
  for (const [x, z, s] of [[-58, 48, 0.75], [-62.5, 41, 0.95], [-66, 47, 0.6], [-37, 45.5, 0.85], [-33.5, 41.5, 0.6], [-55.5, 40, 0.5], [-70, 43, 0.7], [-39.5, 40.2, 0.55], [-60, 52.5, 0.8]]) put(dead, x, z, s, tone(), { sink: 0.1 });
  for (let i = 0; i < 2600; i++) {
    const x = lerp(-84, 30, rnd()), z = lerp(26, 62, rnd()), h = heightAt(x, z);
    if (h > -0.34 && h < 0.42 && noise(x / 5, z / 5 + 30) > 0.0 && toWay(x, z) > 2.8 && toCut(x, z).d > 8 && kit.clear(x, z, 0.5)) put(plants, x, z, lerp(1.0, 1.9, rnd()), new Color(0x8fa648).lerp(new Color(0xc2b45c), rnd() * 0.7), { model: PLANT.tuft });
  }
  for (const [x, z, s] of [[-88, -18, 0.9], [-91, -27, 1.1], [-57, -45, 0.8], [-36, -29, 0.95]]) put(dead, x, z, s, tone());
  // driftwood on the gravel
  for (const [dx, dz, t] of [[3.2, -2.6, 0.5], [3.8, 1.8, 2.2]]) put(timber, GRAVEL.x + dx, GRAVEL.z + dz, 0.75, tone(), { turn: t });

  // Ropes for the Widow Bridge, hung on the engine's deck.
  const widow = map.obstacles!.find((o) => o.name === 'Widow Bridge')!, deck = decks.find((d) => Math.hypot(d.x - widow.x, d.z - widow.z) < 0.1);
  if (deck) { const ropes = createRopes(deck.a - 0.02, deck.b, (u) => deck.top(u, 0)); kit.add(ropes, deck.x, deck.z, deck.turn).position.y = 0; }

  // Beams of sun where the crowns let it through.
  const shafts: Shaft[] = [];
  const beam = (x: number, z: number, width: number, strength: number) => shafts.push({ x, y: heightAt(x, z) - 1, z, width, length: lerp(34, 48, rnd()), strength });
  for (const [cx, cz, n, spread] of [[2, 118, 5, 16], [-13, 86, 7, 8], [-47, 44, 6, 16], [CAMP.x, CAMP.z, 5, 16], [4, -72, 7, 9], [-40, -69, 5, 11], [HOLLOW.x, HOLLOW.z, 12, 15], [RING.x, RING.z, 4, 4], [-100, -150, 4, 9], [16, 142, 3, 9]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * spread; beam(cx + Math.cos(a) * d, cz + Math.sin(a) * d, lerp(1.6, 5.5, rnd()), lerp(0.12, 0.30, rnd())); }
  for (let i = 0; i < 300 && shafts.length < 96; i++) { const x = lerp(-150, 90, rnd()), z = lerp(-150, 230, rnd()); if (stand(x, z) > 0.6 && near(x, z)) beam(x, z, lerp(2, 6, rnd()), lerp(0.08, 0.2, rnd())); }
  kit.add(createShafts(shafts), 0, 0).position.set(0, 0, 0);

  // Mist lies in the low places: the pond, the ravine, the hollow.
  const puffs: Puff[] = [];
  const pool = (cx: number, cz: number, rx: number, rz: number, n: number, height: number, strength: number) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / n), x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz; puffs.push({ x, y: Math.max(heightAt(x, z), WET) - 0.5, z, width: lerp(11, 22, rnd()), height: height * lerp(0.7, 1.3, rnd()), strength: strength * lerp(0.7, 1.2, rnd()) }); } };
  pool(-50, 44, 28, 10, 11, 3.2, 0.34); pool(HOLLOW.x, HOLLOW.z, 21, 21, 13, 3.8, 0.36); pool(4, -20, 6, 40, 8, 4, 0.30); pool(5, -92, 3, 16, 5, 4.5, 0.32); pool(-24, 122, 26, 18, 6, 3.4, 0.22); pool(40, 108, 26, 20, 6, 3.4, 0.22);
  kit.add(createMist(puffs), 0, 0).position.set(0, 0, 0);

  // The forest goes on beyond the map until the mist takes it.
  for (let i = 0; i < 9000; i++) {
    const r = 500 + 760 * Math.pow(rnd(), 1.25), a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (insideMap(x, z, -6) || flatness(x, z, 6) < 0.62) continue;
    if (fbm(x / 200, z / 200 + 5, 2) < -0.3) continue;
    if (rnd() < 0.3) put(giants, x, z, lerp(0.8, 1.1, rnd()), needle(x, z)); else put(pines, x, z, lerp(0.9, 1.7, rnd()), needle(x, z));
  }
}
