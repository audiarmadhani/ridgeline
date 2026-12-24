import { Color, DoubleSide, Group, Mesh, type Object3D } from 'three/webgpu';
import { cameraPosition, clamp, dot, float, mix, normalWorld, normalize, oneMinus, positionGeometry, positionWorld, pow, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import { box, circle, Kit, onRear, panel, rect, Soup, type P3 } from '../truck/geo';
import { createBeacon } from './beacon';
import { bar, beam, dice, LandmarkMaterial, pyramid, solidMaterial, spin, wood } from './build';

type N = any;

export interface Lookout {
  /** Origin at ground level, stairs on the +Z side. */
  root: Object3D;
  /** Top of the lamp, in metres. The flagpole reaches a little higher. */
  height: number;
  /** Collision circles. The first four are the legs; the rest close the braced sides, so nothing drives through them. */
  legs: { x: number; z: number; r: number }[];
  /** 0 = asleep, 1 = cabin lit and lamp turning. */
  setBeacon(amount: number): void;
  /** Seconds. Turns the lamp and waves the flag. */
  update(time: number): void;
}

const DECK = 9.3;                        // top of the balcony boards
const CABIN = 2.15;                     // half width of the cabin
const RIM = 3.5;                        // half width of the balcony
const SILL = DECK + 0.92, HEAD = DECK + 2.2, EAVE = DECK + 2.46;
const ROOF = 3.7, PITCH = 0.92;         // half width and slope of the roof
const APEX = EAVE + (ROOF - 0.5) * PITCH;
const LAMP = APEX + 0.95;               // centre of the lens
/** Half width of the tower at a height: the legs lean in as they rise. */
const spread = (y: number) => 3.95 - y / DECK;
/** Centre heights of the timbers under the boards. */
const JOIST = DECK - 0.21, GIRDER = DECK - 0.5;
const quarter = (s: Soup, k: number) => s.rotY((k * Math.PI) / 2);
const SIDES = [0, 1, 2, 3];
const FLAG = 2.6;
/** Share of the fog the tower takes. It is the goal, so it has to stand out from 450 m. */
const HAZE = 0.45;
const POLE = { x: -RIM - 0.13, z: -RIM - 0.13 };

export function createLookout(): Lookout {
  const kit = new Kit();
  const d = dice(7);
  buildTower(kit, d);
  buildStairs(kit, d);
  buildBalcony(kit, d);
  buildCabin(kit, d);
  buildRoof(kit, d);
  buildFlag(kit);

  const cabinGlow = uniform(0), time = uniform(0);
  const material = solidMaterial({
    glow: cabinGlow, haze: HAZE,
    lamps: [{ at: [0, DECK + 1.75, 0], reach: 2.7, power: 2.6, floor: DECK - 0.05 }],
    flag: { x: POLE.x, length: FLAG, time },
  });
  const body = new Mesh(kit.build(), material);
  body.castShadow = body.receiveShadow = true;
  const glass = new Mesh(buildGlass().build(), glassMaterial(cabinGlow));
  glass.receiveShadow = true;
  glass.renderOrder = 1;

  const beacon = createBeacon();
  beacon.root.position.y = LAMP;
  const root = new Group();
  root.name = 'lookout';
  root.add(body, glass, beacon.root);

  const foot = spread(0);
  const legs = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]) => ({ x: x * foot, z: z * foot, r: 0.5 }));
  for (const t of [-0.5, 0, 0.5]) for (const s of [-1, 1]) legs.push({ x: t * foot, z: s * foot, r: 0.45 }, { x: s * foot, z: t * foot, r: 0.45 });

  return {
    root, height: LAMP + 0.98, legs,
    setBeacon(amount) {
      const a = Math.min(1, Math.max(0, amount));
      cabinGlow.value = a;
      // Someone lights the cabin first, then the big lamp warms up.
      beacon.set(Math.max(0, (a - 0.35) / 0.65));
    },
    update(t) { time.value = t; beacon.turn(t); },
  };
}

type Dice = ReturnType<typeof dice>;

function buildTower(kit: Kit, d: Dice) {
  const corner = (y: number): P3 => [spread(y), y, spread(y)];
  /** A point on the +Z face: u from -1 to 1 between the legs, `out` metres in front of it. */
  const face = (u: number, y: number, out = 0): P3 => [u * spread(y), y, spread(y) + out];
  const tiers = [0.75, 3.45, 6.25, DECK - 0.95];
  for (const k of SIDES) {
    kit.add(quarter(beam(corner(-1), corner(DECK - 0.6), 0.46, 0.46, 0.05, [0, 0, 1]), k), { color: d.shade(wood.beam, 0.05) });
    kit.add(quarter(pyramid([[0.56, -1], [0.56, 0.24], [0.5, 0.3], [0, 0.3]]).move(spread(0), 0, spread(0)), k), { color: wood.concrete });
    // Steel shoe where the leg meets the concrete.
    kit.add(quarter(box(0.54, 0.34, 0.54, 0.02).move(spread(0.42), 0.44, spread(0.42)), k), { color: wood.iron });
    for (let i = 0; i < 3; i++) {
      const a = tiers[i], b = tiers[i + 1];
      kit.add(quarter(beam(face(-0.97, a, 0.09), face(0.97, b, 0.09), 0.12, 0.23, 0.02), k), { color: d.shade(wood.beam) });
      kit.add(quarter(beam(face(0.97, a, -0.05), face(-0.97, b, -0.05), 0.12, 0.23, 0.02), k), { color: d.shade(wood.beam) });
      // Bolted plate at the crossing.
      const cross = (a * spread(b) + b * spread(a)) / (spread(a) + spread(b));
      kit.add(quarter(onRear(panel(circle(0.2, 8, 0, 0, Math.PI / 8), { depth: 0.05, bevel: 0.015 })).move(0, cross, spread(cross) + 0.13), k), { color: wood.iron });
      if (i > 0) kit.add(quarter(beam(face(-1, a), face(1, a), 0.2, 0.28), k), { color: d.shade(wood.beam) });
    }
    // Knee braces carrying the balcony, two at each corner.
    const y0 = DECK - 2, y1 = DECK - 0.5;
    for (const s of [-1, 1]) kit.add(quarter(beam([s * (spread(y0) - 0.05), y0, spread(y0)], [s * (spread(y0) - 0.05), y1, RIM - 0.12], 0.17, 0.2, 0.02, [1, 0, 0]), k), { color: d.shade(wood.beam) });
  }
  // Girders, then joists across them. Joists stop short where the stairs come up.
  const g = spread(DECK - 0.6);
  for (const s of [-1, 1]) {
    kit.add(beam([-RIM + 0.05, GIRDER, s * g], [RIM - 0.05, GIRDER, s * g], 0.24, 0.32, 0.03), { color: d.shade(wood.beam) });
    kit.add(beam([s * g, GIRDER, -RIM + 0.05], [s * g, GIRDER, RIM - 0.05], 0.24, 0.3, 0.03), { color: d.shade(wood.beam) });
  }
  for (let i = 0; i < 9; i++) {
    const x = -3.2 + i * 0.8;
    kit.add(beam([x, JOIST, -RIM + 0.04], [x, JOIST, x > -1.5 && x < 1.5 ? 2.02 : RIM - 0.04], 0.12, 0.24, 0.015), { color: d.shade(wood.dark) });
  }
}

const FLIGHTS = 4, RUN = 1.45, LANES = [1.72, 2.47], TREAD = 0.62;

function buildStairs(kit: Kit, d: Dice) {
  const rise = DECK / FLIGHTS, steps = 11;
  for (let f = 0; f < FLIGHTS; f++) {
    const dir = f % 2 ? 1 : -1, z = LANES[f % 2], y0 = f * rise;
    const at = (t: number, up = 0): [number, number] => [dir * (-RUN + 2 * RUN * t), y0 + rise * t + up];
    const low = f === 0 ? -0.12 : 0;
    for (const s of [-1, 1]) {
      const zz = z + s * (TREAD / 2 - 0.01);
      const [x0, a] = at(low, -0.08), [x1, b] = at(1, -0.08);
      kit.add(beam([x0, a, zz], [x1, b, zz], 0.07, 0.28, 0.015), { color: d.shade(wood.plank, 0.05) });
      // Handrail with three posts.
      const [h0, ha] = at(0, 0.98), [h1, hb] = at(1, 0.98);
      kit.add(beam([h0, ha, zz], [h1, hb, zz], 0.07, 0.09, 0.015), { color: d.shade(wood.honey, 0.05) });
      for (const t of [0.02, 0.5, 0.98]) {
        const [px, py] = at(t);
        kit.add(beam([px, py - 0.1, zz], [px, py + 0.96, zz], 0.065, 0.065, 0.012), { color: d.shade(wood.plank, 0.05) });
      }
    }
    for (let i = 1; i < steps; i++) {
      const [x, y] = at(i / steps);
      kit.add(box(0.29, 0.05, TREAD, 0.012).move(x, y, z), { color: d.shade(wood.honey, 0.1) });
    }
    if (f === FLIGHTS - 1) continue;
    // Landing on its own posts.
    const y = y0 + rise, end = dir * RUN, zm = (LANES[0] + LANES[1]) / 2, depth = LANES[1] - LANES[0] + TREAD;
    for (let i = 0; i < 4; i++) kit.add(box(0.19, 0.05, depth + 0.04, 0.012).move(end + dir * (0.1 + i * 0.2), y - 0.025, zm), { color: d.shade(wood.honey, 0.1) });
    for (const s of [-1, 1]) kit.add(beam([end, y - 0.14, zm + s * depth * 0.4], [end + dir * 0.8, y - 0.14, zm + s * depth * 0.4], 0.08, 0.18, 0.015), { color: d.shade(wood.beam) });
    for (const h of [0.5, 0.98]) kit.add(beam([end + dir * 0.77, y + h, zm - depth / 2], [end + dir * 0.77, y + h, zm + depth / 2], 0.07, 0.08, 0.015), { color: d.shade(wood.honey, 0.05) });
  }
  // Concrete pad under the first step, and the four slim posts that hold the landings.
  kit.add(box(0.9, 1.1, 1.0, 0.04).move(RUN + 0.1, -0.47, LANES[0]), { color: wood.concrete });
  for (const [x, top] of [[-RUN - 0.77, 3 * rise + 0.98], [RUN + 0.77, 2 * rise + 0.98]]) for (const z of [LANES[0] - 0.29, LANES[1] + 0.29])
    kit.add(beam([x, -1, z], [x, top, z], 0.13, 0.13, 0.02, [0, 0, 1]), { color: d.shade(wood.beam) });
}

/** The opening in the front boards where the last flight arrives. */
const HATCH = { x0: -1.2, x1: RUN + 0.02, z0: LANES[1] - TREAD / 2 - 0.05, z1: LANES[1] + TREAD / 2 + 0.05 };

function buildBalcony(kit: Kit, d: Dice) {
  const board = (x0: number, x1: number, z: number, w: number, k: number) =>
    kit.add(quarter(box(x1 - x0, 0.07, w - 0.018, 0.012).move((x0 + x1) / 2, DECK - 0.035, z), k), { color: d.shade(wood.plank, 0.1) });
  const rows = 6, w = (RIM - CABIN) / rows;
  for (const k of SIDES) for (let i = 0; i < rows; i++) {
    const z = CABIN + (i + 0.5) * w;
    // Boards run round the cabin and meet in stepped corners.
    const a = -RIM + (k % 2 ? RIM - CABIN : 0), b = -a;
    if (k === 0 && z + w / 2 > HATCH.z0 && z - w / 2 < HATCH.z1) { board(a, HATCH.x0, z, w, k); board(HATCH.x1, b, z, w, k); } else board(a, b, z, w, k);
  }
  // Timber railing: pale rails would melt into the pink hills from far away, and the cream cabin stands out behind it.
  const post = (x: number, z: number, k: number, size = 0.11, top = 1.12) =>
    kit.add(quarter(box(size, top + 0.2, size, 0.02).move(x, DECK + top / 2 - 0.1, z), k), { color: d.shade(wood.beam, 0.05) });
  const R = RIM - 0.06;
  for (const k of SIDES) {
    // A deep rim board gives the balcony a clear edge from far away.
    kit.add(quarter(box(2 * RIM + 0.06, 0.34, 0.08, 0.02).move(0, DECK - 0.16, RIM), k), { color: wood.red });
    post(R, R, k, 0.15, 1.22);
    for (let i = 1; i < 6; i++) post(-R + (i * 2 * R) / 6, R, k);
    kit.add(quarter(beam([-R, DECK + 1.1, R], [R, DECK + 1.1, R], 0.17, 0.08, 0.02), k), { color: d.shade(wood.beam, 0.05) });
    for (const y of [0.3, 0.56, 0.82]) kit.add(quarter(beam([-R, DECK + y, R + 0.03], [R, DECK + y, R + 0.03], 0.035, 0.11, 0.01), k), { color: d.shade(wood.beam, 0.05) });
  }
  // Guard along the open side of the hatch.
  const zg = HATCH.z1 - 0.02;
  for (const y of [0.55, 1.0]) kit.add(beam([HATCH.x0, DECK + y, zg], [HATCH.x1 - 0.1, DECK + y, zg], 0.05, 0.08, 0.012), { color: wood.honey });
  for (const x of [HATCH.x0, (HATCH.x0 + HATCH.x1) / 2, HATCH.x1 - 0.1]) kit.add(box(0.07, 1.05, 0.07, 0.012).move(x, DECK + 0.5, zg), { color: wood.honey });

  // Signs of life: a rain barrel, firewood, a chair looking at the view.
  kit.add(spin([[0, 0], [0.24, 0], [0.3, 0.2], [0.31, 0.42], [0.3, 0.64], [0.25, 0.84], [0.21, 0.84], [0.21, 0.78], [0, 0.78]], 14).move(-2.75, DECK, 2.72), { color: 0x4f7f96 });
  for (const y of [0.18, 0.62]) kit.add(spin([[0.29, y - 0.03], [0.318, y - 0.025], [0.318, y + 0.025], [0.29, y + 0.03]], 14).move(-2.75, DECK, 2.72), { color: wood.iron });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r % 2); i++) {
    const x = 0.5 + i * 0.19 + (r % 2) * 0.095, y = DECK + 0.09 + r * 0.16;
    kit.add(bar([x, y, -CABIN - 0.12], [x, y, -CABIN - 0.5 + d.jit(0.03)], 0.088, 7, 0.012), { color: d.shade(wood.pale, 0.14), crease: 30 });
  }
  const chair = (s: Soup) => s.rotY(2.2).move(2.85, DECK, -2.7);
  kit.add(chair(new Soup().add(box(0.5, 0.05, 0.46, 0.012).move(0, 0.42, 0), box(0.5, 0.42, 0.05, 0.012).rotX(-0.2).move(0, 0.74, -0.25))), { color: 0x4f7f96 });
  for (const x of [-0.21, 0.21]) for (const z of [-0.19, 0.19]) kit.add(chair(box(0.05, 0.42, 0.05, 0.01).move(x, 0.21, z)), { color: wood.dark });
}

/** Window layout along one wall: edges of the three openings. */
const PANES: [number, number][] = [[-1.99, -0.72], [-0.64, 0.64], [0.72, 1.99]];

function buildCabin(kit: Kit, d: Dice) {
  const h = SILL - DECK;
  // Floor and ceiling close the box, and dark inner walls keep the sill from glowing through.
  kit.add(box(2 * CABIN - 0.06, 0.08, 2 * CABIN - 0.06).move(0, DECK - 0.02, 0), { color: wood.plank });
  for (const k of SIDES) {
    const door = k === 1;
    // Weatherboards under the windows.
    const n = 5, bh = h / n;
    const run = door ? [[-CABIN, -0.68], [0.68, CABIN]] : [[-CABIN, CABIN]];
    for (const [a, b] of run) for (let i = 0; i < n; i++)
      kit.add(quarter(box(b - a, bh + 0.02, 0.05, 0.014).rotX(-0.1).move((a + b) / 2, DECK + (i + 0.5) * bh, CABIN + 0.005), k), { color: d.shade(wood.cream, 0.035) });
    for (const [a, b] of run) kit.add(quarter(box(b - a, h, 0.06).move((a + b) / 2, DECK + h / 2, CABIN - 0.06), k), { color: wood.plank });
    for (const [a, b] of run) kit.add(quarter(box(b - a + 0.04, 0.08, 0.2, 0.018).move((a + b) / 2, SILL, CABIN + 0.03), k), { color: wood.red });
    // Header above the glass, corner posts, mullions.
    kit.add(quarter(box(2 * CABIN, EAVE - HEAD + 0.06, 0.14, 0.02).move(0, (HEAD + EAVE) / 2, CABIN - 0.03), k), { color: wood.cream });
    kit.add(quarter(box(0.24, EAVE - DECK, 0.24, 0.03).move(CABIN - 0.04, (DECK + EAVE) / 2, CABIN - 0.04), k), { color: wood.cream });
    for (const s of [-1, 1]) {
      const y0 = door ? DECK : SILL;
      kit.add(quarter(box(0.11, HEAD - y0, 0.13, 0.02).move(s * 0.68, (HEAD + y0) / 2, CABIN - 0.02), k), { color: wood.cream });
    }
    // Slim glazing bars.
    PANES.forEach(([a, b], i) => {
      if (door && i === 1) return;
      const m = (a + b) / 2, y = SILL + (HEAD - SILL) * 0.62;
      kit.add(quarter(box(0.045, HEAD - SILL, 0.05, 0.01).move(m, (HEAD + SILL) / 2, CABIN - 0.03), k), { color: wood.cream });
      kit.add(quarter(box(b - a, 0.045, 0.05, 0.01).move(m, y, CABIN - 0.03), k), { color: wood.cream });
    });
    if (door) {
      const leaf = panel(rect(-0.56, 0.05, 0.56, HEAD - DECK - 0.03, 0.02, 1), { depth: 0.07, bevel: 0.015, back: true, holes: [rect(-0.38, 1.02, 0.38, HEAD - DECK - 0.2, 0.02, 1)] });
      kit.add(quarter(leaf.move(0, DECK, CABIN - 0.05), k), { color: wood.red });
      kit.add(quarter(onRear(panel(rect(-0.36, 0.2, 0.36, 0.85, 0.02, 1), { depth: 0.03, bevel: 0.015 })).move(0, DECK, CABIN + 0.015), k), { color: d.shade(0xb83226, 0) });
      kit.add(quarter(bar([0.46, DECK + 0.98, CABIN], [0.46, DECK + 0.98, CABIN + 0.1], 0.035, 8), k), { color: wood.brass, gloss: 1 });
    }
  }
  // Inside: a fire finder on its stand in the middle, a bed, a hanging lamp.
  kit.add(box(0.62, 0.86, 0.62, 0.02).move(0, DECK + 0.43, 0), { color: wood.dark });
  kit.add(spin([[0, 0], [0.42, 0], [0.42, 0.06], [0.36, 0.08], [0, 0.08]], 16).move(0, DECK + 0.87, 0), { color: wood.brass });
  kit.add(box(0.04, 0.26, 0.04, 0.008).move(0.3, DECK + 1.06, 0.1), { color: wood.brass });
  kit.add(box(0.9, 0.5, 1.9, 0.04).move(-1.5, DECK + 0.27, -0.9), { color: 0x4f7f96 });
  kit.add(bar([0, EAVE, 0], [0, DECK + 1.98, 0], 0.015, 5, 0.002), { color: wood.iron });
  kit.add(spin([[0, 0], [0.13, 0.03], [0.17, 0.12], [0.1, 0.22], [0, 0.24]], 10).move(0, DECK + 1.75, 0), { color: 0xffd28a, head: true });
}

function buildGlass() {
  const kit = new Kit();
  for (const k of SIDES) PANES.forEach(([a, b], i) => {
    const mid = i === 1 && k === 1, y0 = mid ? DECK + 1.0 : SILL, y1 = mid ? HEAD - 0.18 : HEAD, e = mid ? 0.24 : 0;
    kit.add(quarter(new Soup().quad([a + e, y0, CABIN - 0.03], [b - e, y0, CABIN - 0.03], [b - e, y1, CABIN - 0.03], [a + e, y1, CABIN - 0.03]), k), { color: 0xffffff });
  });
  return kit;
}

function glassMaterial(glow: N) {
  const m = new LandmarkMaterial({ transparent: true, depthWrite: false, side: DoubleSide });
  m.haze = HAZE;
  const lin = (h: number) => { const c = new Color(h); return vec3(c.r, c.g, c.b); };
  const p = positionGeometry as N, view = normalize(positionWorld.sub(cameraPosition)) as N;
  const up = smoothstep(SILL, HEAD, p.y) as N;
  const slant = p.x.add(p.z).mul(0.42).add(p.y.mul(0.5)).add(dot(view, vec3(0.4, 0, 0.4))).fract() as N;
  const sheen = smoothstep(0, 0.012, slant.sub(0.6)).mul(oneMinus(smoothstep(0, 0.012, slant.sub(0.8)))) as N;
  const graze = pow(oneMinus(clamp(dot(normalWorld, view).abs(), 0, 1)), 4) as N;
  const sky = clamp(up.mul(0.12).add(sheen.mul(0.16)).add(graze.mul(0.5)), 0, 1) as N;
  m.colorNode = vec4(mix(mix(lin(0x22304a), lin(0xb4c4e2), sky), lin(0x6a3a1c), glow.mul(0.8)), 1);
  // Lit, the panes glow from the lamp outwards and still show what is inside.
  const d = vec3(0, DECK + 1.75, 0).sub(p) as N;
  const near = float(1).div(dot(d, d).mul(0.16).add(1)) as N;
  m.emissiveNode = mix(lin(0xff8a30), lin(0xffc062), near.mul(1.5).min(1)).mul(near.mul(1.7).add(0.5)).mul(glow);
  m.opacityNode = mix(clamp(sky.mul(0.5).add(0.78), 0, 0.95), float(0.72), glow);
  return m;
}

function buildRoof(kit: Kit, d: Dice) {
  const y = (r: number) => EAVE + (ROOF - r) * PITCH;
  const courses = 7, top = 0.46, step = (ROOF - top) / courses, lip = 0.075;
  for (let i = 0; i < courses; i++) {
    const a = ROOF - i * step, b = a - step;
    kit.add(pyramid([[a - 0.05, y(a) - 0.02], [a, y(a)], [a, y(a) + lip - 0.02], [a - 0.025, y(a) + lip + 0.01], [b - 0.03, y(b) + 0.03]]), { color: d.shade(wood.red, 0.05), crease: 34 });
    // A few boards stand proud of the rest.
    for (const k of SIDES) for (let n = 0; n < (i < 4 ? 4 : 2); n++) {
      const w = d.range(0.3, 0.6), x = d.jit(1) * (b - w / 2 - 0.05), r = (a + b) / 2 + 0.005;
      if (b < w) continue;
      const s = box(w, 0.05, step * Math.hypot(1, PITCH) * 1.02, 0.016).rotX(Math.atan(PITCH)).move(x, y(r) + lip * 0.62, r);
      kit.add(quarter(s, k), { color: d.shade(i % 2 ? 0xdb4a33 : 0xc23326, 0.09) });
    }
  }
  // Boxed eaves: pale fascia, dark boarded underside with rafters.
  kit.add(pyramid([[0, EAVE - 0.03], [ROOF - 0.1, EAVE - 0.03]]), { color: wood.plank });
  for (const k of SIDES) {
    kit.add(quarter(box(2 * ROOF + 0.02, 0.28, 0.09, 0.022).move(0, EAVE - 0.1, ROOF - 0.05), k), { color: wood.cream });
    for (let i = 0; i < 7; i++) kit.add(quarter(box(0.1, 0.13, ROOF - CABIN - 0.1, 0.015).move((-3 + i) * 1.08, EAVE - 0.09, (ROOF + CABIN) / 2 - 0.05), k), { color: d.shade(wood.dark, 0.05) });
    // Hip caps.
    const e = ROOF + 0.01;
    kit.add(quarter(beam([e, y(ROOF) + 0.04, e], [top + 0.02, y(top) + 0.05, top + 0.02], 0.24, 0.2, 0.04), k), { color: 0xb02c22 });
  }
  // Curb and base of the lamp house.
  kit.add(pyramid([[0.6, APEX - 0.35], [0.6, APEX + 0.16], [0.56, APEX + 0.2], [0, APEX + 0.2]]), { color: wood.cream });
  kit.add(spin([[0, APEX + 0.2], [0.72, APEX + 0.2], [0.76, APEX + 0.23], [0.76, APEX + 0.31], [0.72, APEX + 0.34], [0, APEX + 0.34]], 16), { color: wood.iron });
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3;
    kit.add(bar([Math.cos(a) * 0.62, APEX + 0.3, Math.sin(a) * 0.62], [Math.cos(a) * 0.62, LAMP + 0.52, Math.sin(a) * 0.62], 0.032, 6), { color: wood.iron });
  }
  kit.add(spin([[0, LAMP + 0.44], [0.74, LAMP + 0.44], [0.78, LAMP + 0.47], [0.78, LAMP + 0.53], [0.72, LAMP + 0.58], [0.4, LAMP + 0.78], [0.12, LAMP + 0.88], [0, LAMP + 0.89]], 16), { color: wood.red, crease: 40 });
  kit.add(spin([[0, LAMP + 0.82], [0.09, LAMP + 0.86], [0.1, LAMP + 0.92], [0.05, LAMP + 0.98], [0, LAMP + 0.98]], 10), { color: wood.brass, crease: 60 });
}

function buildFlag(kit: Kit) {
  const { x, z } = POLE, top = DECK + 7.9;
  kit.add(bar([x, DECK - 0.35, z], [x, top, z], 0.075, 8), { color: wood.cream });
  kit.add(spin([[0, 0], [0.08, 0.02], [0.11, 0.09], [0.08, 0.16], [0, 0.19]], 10).move(x, top, z), { color: wood.brass, crease: 60 });
  for (const y of [DECK - 0.2, DECK + 1.05]) kit.add(box(0.24, 0.1, 0.24, 0.02).move(x + 0.04, y, z + 0.04), { color: wood.iron });
  // Swallow-tailed pennant: gold with a red hoist, two faces so that it is lit correctly from both sides.
  const L = FLAG, H = 1.5, nx = 14, y1 = top - 0.1;
  const edge = (u: number, v: number): P3 => [x + 0.05 + L * u, y1 - H * v, z];
  const gold = new Soup(), hoist = new Soup();
  for (let i = 0; i < nx; i++) for (const [v0, v1] of [[0, 0.5], [0.5, 1]]) {
    const cut = (u: number, v: number) => u * (1 - (v === 0.5 ? 0.24 : 0));
    const u0 = i / nx, u1 = (i + 1) / nx;
    const p = [edge(cut(u0, v0), v0), edge(cut(u0, v1), v1), edge(cut(u1, v1), v1), edge(cut(u1, v0), v0)] as const;
    (i < 4 ? hoist : gold).quad(...p).quad(p[3], p[2], p[1], p[0]);
  }
  kit.add(gold, { color: 0xf6c23c, stripe: true }).add(hoist, { color: wood.red, stripe: true });
}
