import { lerp, noise, smooth } from '../../world/noise';
import { Line } from './path';

/**
 * The shape of Red Rock. Sand lies at the bottom, rock stands in it, and the way is cut through both:
 * down the dunes and through the river, up a slot canyon, down into the gorge of a side river, under a plank bridge, up round a tower onto that bridge,
 * through a bowl of soft sand, over slickrock domes, across a stone bridge and along a ledge to the mesa.
 */
/** Along the crest, over the edge, down the slip face into a hollow, and through the river. */
export const DUNES = new Line([[65, 331, 23], [46, 319, 20], [28, 308, 17], [16, 293, 10], [13, 276, 3], [25, 259, 1.9], [17, 239, 0.4], [6, 221, -0.5], [-3, 205, 1]], 20);
export const SLOT = new Line([[-3, 205, 1.3], [4, 189, 1.9], [8, 171, 3.6], [0, 153, 6.6], [-13, 139, 9.6], [-25, 123, 12], [-29, 105, 11.4], [-37, 88, 6.8], [-46, 72, 2.4]], 46);
export const FLOOR = new Line([[-46, 72, 2.4], [-48, 56, 1.7], [-49, 40, 1.7], [-49.5, 26, 1.7], [-50.5, 10, 1.7], [-49, -4, 2.2]], 46);
export const ROUND = new Line([[-49, -4, 2.2], [-39, -15, 4.6], [-24, -18, 7.6], [-8, -17, 10.8], [4, -9, 13.7], [8, 4, 16.4], [3, 17, 19.2], [-9, 25, 22.2], [-23, 28, 25], [-37, 28, 27]], 46);
/** The same floor, drawn on into both ways that join it, so the corners come out smooth. */
const FLOOR_CUT = new Line([[-37, 88, 6.8], [-46, 72, 2.4], [-48, 56, 1.7], [-49, 40, 1.7], [-49.5, 26, 1.7], [-50.5, 10, 1.7], [-49, -4, 2.2], [-39, -15, 4.6]], 46);
/** A dead end down the gorge from where the slot canyon comes out. */
export const COVE = new Line([[-46, 72, 2.4], [-50, 86, 1.7], [-57, 101, 1.6], [-62, 114, 1.7]], 30);
export const HIGH = new Line([[-75, 28, 27], [-91, 27, 26.6], [-106, 17, 24.4], [-115, 0, 22.2], [-118, -18, 22], [-118, -38, 22.6]], 46);
export const CLIMB = new Line([[-118, -38, 22.6], [-115, -60, 26], [-106, -82, 28.6], [-97, -104, 30], [-92, -125, 30], [-95, -147, 34], [-101, -168, 38.4], [-97, -190, 43], [-84, -204, 45.8], [-70, -209.5, 46.8], [-57.5, -213.5, 46.8]], 80);
/** A fin of rock beside the climb, with a view west. */
export const SPUR = new Line([[-101, -168, 38.4], [-115, -173, 39], [-130, -177, 39], [-143, -176, 39]], 30);
export const LEDGE = new Line([[-26.5, -222, 46.8], [-8, -228, 47.2], [14, -230, 49.8], [36, -224, 54], [52, -208, 58.6], [56, -191, 63], [50, -177, 66.4], [40, -169, 71.6], [36, -167, 72]], 46);
/** The two bridges: middle, direction across, height of the land at both ends and half their length. */
export const BRIDGE = { x: -42, z: -217.75, turn: Math.atan2(8.5, 31), y: 46.8, half: 14.5 };
export const PLANKS = { x: -56, z: 28, turn: 0, y: 27, half: 19 };
const DECKS = [new Line([[-37, 28, 27], [-75, 28, 27]], 30), new Line([[-57.5, -213.5, 46.8], [-26.5, -222, 46.8]], 30)];
/** Every line a truck follows over rock, for keeping loose stone out of its way. */
export const LINES = [SLOT, FLOOR, COVE, ROUND, HIGH, CLIMB, SPUR, LEDGE, ...DECKS];

/** A line cut into the land: half the width of its level floor, how high its walls are made to stand (0 leaves the land as it is), and whether the land is filled up to it. */
interface Way { line: Line; half(t: number): number; walls?(t: number): number; canyon?: boolean; fill?: boolean; /** Where along it the way sets in, when it leaves another one. */ from?: number; /** Level all round its last point too. */ cap?: boolean }
const WAYS: Way[] = [
  { line: SLOT, canyon: true, half: (t) => 4.1 - 0.9 * smooth(0.12, 0.4, t), walls: (t) => 32 * smooth(0.16, 0.26, t) * smooth(0.97, 0.86, t), from: 0.1 },
  { line: FLOOR_CUT, canyon: true, half: () => 4.2 },
  { line: ROUND, half: () => 4.0, fill: true },
  { line: HIGH, half: (t) => 4.1 + 2.6 * smooth(0.55, 0.75, t), fill: true, cap: true },
  { line: SPUR, half: (t) => 3.2 + 1.6 * smooth(0.6, 0.9, t), fill: true, from: 0.25, cap: true },
  { line: COVE, canyon: true, half: (t) => 3.2 + 1.4 * smooth(0.7, 1, t), from: 0.2, cap: true },
  { line: LEDGE, half: () => 4.2, fill: true },
];

const GORGE = new Line([[-40, -172, 34], [-41, -194, 24], [-42, -218, 19], [-48, -262, 16], [-66, -320, 13], [-80, -400, 13]], 30);
/** The side river, out of its box canyon and down to the oasis. */
export const RIVER = new Line([[-46, -52, 5], [-54, -42, 1.2], [-61, -24, 0], [-62, 0, 0], [-60, 30, 0], [-58.5, 60, 0], [-66, 94, 0], [-72, 130, 0], [-62, 168, 0], [-52, 208, 0]], 34);
export const MESA = { x: 32, z: -168, rx: 37, rz: 28, top: 72 };

/** Rock beds, in metres from bottom to top, repeating. */
const BEDS = [5.2, 3.1, 6.4, 3.9, 2.7, 5.7], EDGES = BEDS.reduce((a, b) => [...a, a[a.length - 1] + b], [0]), CYCLE = EDGES[EDGES.length - 1];
/** The beds dip and roll a little. */
export const dip = (x: number, z: number) => 2.6 * noise(x / 150 + 3, z / 150);
/** The bed at a height: its number, bottom and top. */
export function bedAt(y: number, x: number, z: number) {
  const v = y + dip(x, z) + CYCLE * 2, n = Math.floor(v / CYCLE), u = v - n * CYCLE;
  let i = 0; while (u >= EDGES[i + 1]) i++;
  const off = n * CYCLE - CYCLE * 2 - (v - CYCLE * 2 - y);
  return { bed: n * BEDS.length + i, low: EDGES[i] + off, high: EDGES[i + 1] + off };
}
/** Turns a slope into rounded ledges: a steep riser out of a crease, then a shoulder that levels off. */
function ledges(h: number, x: number, z: number, sharp: number) {
  const d = dip(x, z), v = h + d + CYCLE * 2, n = Math.floor(v / CYCLE), u = v - n * CYCLE;
  let i = 0; while (u >= EDGES[i + 1]) i++;
  const a = EDGES[i], b = EDGES[i + 1], p = sharp * (1 + 0.75 * noise(x / 24 + i * 5.3, z / 24 + n * 3.1));
  return n * CYCLE + a + (b - a) * (1 - Math.pow(1 - (u - a) / (b - a), p)) * smooth(-0.2, 0.3, (u - a) / (b - a)) - d - CYCLE * 2;
}

/** The stream: metres from its middle line, and half its width. */
export function stream(x: number, z: number) {
  const mid = 216 + 13 * Math.sin((x + 15) / 55) + 5 * Math.sin(x / 21 + 1);
  const pool = Math.exp(-(((x + 52) / 44) ** 2)) * 21 + Math.exp(-(((x - 150) / 60) ** 2)) * 15;
  return { off: z - mid, half: 7.5 + pool + 1.8 * noise(x / 15, z / 15), pool: pool / 21 };
}

/** Wind-built dunes, 0..1: a long gentle back, a sharp crest, a short steep lee side facing north. */
function dune(x: number, z: number) {
  const v = (z * 0.96 - x * 0.27) / 66 + 0.62 * noise(x / 96 + 4, z / 130) + 0.14 * noise(x / 33, z / 33 + 9) + 0.27, f = v - Math.floor(v);
  // f grows toward the south: the lee side comes first
  return f < 0.25 ? Math.pow(f / 0.25, 1.15) : Math.pow((1 - f) / 0.75, 1.25);
}

function sand(x: number, z: number) {
  const s = stream(x, z), t = Math.abs(s.off), south = s.off > 0, out = Math.max(0, t - s.half);
  let h: number;
  if (out <= 0) { const k = t / s.half; h = -(0.42 + 1.5 * smooth(0.15, 0.9, s.pool)) * (1 - k * k * k); }
  else if (south) h = 0.9 * smooth(0, 9, out) + 13 * smooth(10, 95, out) + 11 * smooth(60, 330, out);
  else h = 1.0 * smooth(0, 9, out) + 3.5 * smooth(8, 70, out) + 10 * smooth(60, 330, out);
  // the great dune of the first view
  const ridge = z - (331 + 7 * noise(x / 60 + 2, 0.5)), hero = south ? 13 * Math.exp(-(((x - 62) / 105) ** 2)) : 0;
  if (hero > 0.05) h += hero * (ridge < 0 ? Math.pow(Math.max(0, 1 + ridge / 27), 1.15) : 0.3 + 0.7 * Math.exp(-ridge / 40));
  const wide = south ? smooth(22, 62, out) * (1 - 0.85 * smooth(3, 9, hero) * smooth(-70, -40, ridge) * smooth(60, 30, ridge)) : 0.65 * smooth(150, 330, Math.hypot(x + 20, z + 60)) * smooth(30, 90, out);
  if (wide > 0) h += wide * dune(x, z) * (7.5 + 3.5 * noise(x / 150, z / 150 + 2));
  h = lerp(h, 1.9, smooth(19, 9, Math.hypot(x - 19, z - 266))); // the hollow at the foot of the dune
  h = Math.max(h, 0.8 - 0.06 * Math.max(0, Math.hypot((x + 47) * 1.1, (z - 231) * 0.42) - 3.6) ** 1.6); // a spit into the pool
  return h + 0.35 * noise(x / 24, z / 24) * smooth(4, 20, out) + (out > 120 ? 7 * noise(x / 270 + 6, z / 270) * smooth(120, 420, out) : 0);
}

interface Butte { x: number; z: number; rx: number; rz: number; top: number; slope: number }
/** The rocks of the map. Each is a blunt polygon in plan; where they overlap the higher one wins. */
export const BUTTES: Butte[] = [
  // the great wall the canyon is cut through, low in front and rising in tiers behind
  { x: 32, z: 118, rx: 66, rz: 56, top: 24, slope: 1.5 }, { x: 74, z: 76, rx: 66, rz: 60, top: 37, slope: 1.4 }, { x: -2, z: 52, rx: 68, rz: 62, top: 33, slope: 1.3 },
  { x: 92, z: 4, rx: 56, rz: 56, top: 42, slope: 1.4 }, { x: -66, z: -30, rx: 62, rz: 56, top: 36, slope: 1.4 }, { x: -94, z: 116, rx: 60, rz: 60, top: 27, slope: 1.5 },
  { x: -118, z: 62, rx: 68, rz: 60, top: 38, slope: 1.3 }, { x: -164, z: 14, rx: 60, rz: 70, top: 43, slope: 1.3 }, { x: -160, z: -46, rx: 46, rz: 52, top: 33, slope: 1.5 },
  { x: 142, z: 128, rx: 76, rz: 66, top: 50, slope: 1.6 }, { x: 128, z: 108, rx: 40, rz: 36, top: 80, slope: 2.2 }, // the big shoulder on the right of the first view
  { x: -15, z: 5, rx: 15, rz: 14, top: 38, slope: 3.4 }, // the tower the way winds round
  { x: -128, z: 92, rx: 32, rz: 28, top: 74, slope: 2.4 }, // tower on the left of the canyon
  { x: -190, z: 136, rx: 68, rz: 50, top: 44, slope: 1.5 }, { x: -272, z: 166, rx: 74, rz: 54, top: 58, slope: 1.6 }, { x: -262, z: 154, rx: 38, rz: 30, top: 88, slope: 2.4 },
  { x: -198, z: -180, rx: 34, rz: 30, top: 50, slope: 2.6 }, // foot of the horns
  { x: -198, z: -182, rx: 58, rz: 48, top: 32, slope: 1.3 }, { x: -230, z: -52, rx: 56, rz: 68, top: 60, slope: 1.6 },
  { x: 172, z: -56, rx: 72, rz: 56, top: 48, slope: 2.2 }, { x: 178, z: -60, rx: 36, rz: 30, top: 76, slope: 2.4 }, { x: 206, z: -206, rx: 60, rz: 68, top: 70, slope: 2.5 },
  { x: -128, z: -326, rx: 66, rz: 52, top: 58, slope: 2.4 }, { x: -142, z: -330, rx: 30, rz: 26, top: 90, slope: 2.8 }, { x: 76, z: -356, rx: 92, rz: 52, top: 62, slope: 2.2 },
  { x: 268, z: 262, rx: 64, rz: 64, top: 54, slope: 2.2 }, { x: 330, z: 60, rx: 82, rz: 72, top: 60, slope: 2.4 }, { x: 340, z: 54, rx: 44, rz: 38, top: 94, slope: 2.4 },
  { x: -356, z: 16, rx: 88, rz: 80, top: 64, slope: 2.4 }, { x: -350, z: 4, rx: 44, rz: 42, top: 100, slope: 2.4 }, { x: -366, z: -240, rx: 72, rz: 80, top: 76, slope: 2.4 },
  { x: 380, z: -170, rx: 72, rz: 86, top: 90, slope: 2.5 }, { x: 300, z: -396, rx: 98, rz: 60, top: 84, slope: 2.4 }, { x: -310, z: -424, rx: 98, rz: 56, top: 80, slope: 2.4 },
];
const SIDES = 7;
const outlines = [...BUTTES, { ...MESA, slope: 0 }].map((b, k) => Array.from({ length: SIDES }, (_, i) => {
  const a = ((i + 0.38 * noise(k * 3.7 + 0.4, i * 5.3 + 0.7)) / SIDES) * 6.2832 + k * 1.7, c = Math.cos(a), s = Math.sin(a);
  return [c, s, Math.hypot(c * b.rx, s * b.rz) * (0.9 + 0.16 * noise(k * 1.9 + 0.8, i * 7.1 + 0.3))];
}));
/** Metres inside the outline, negative outside. */
function within(o: number[][], dx: number, dz: number) {
  let d = 1e9;
  for (const [c, s, r] of o) { const v = r - dx * c - dz * s; if (v < d) d = v; }
  return d;
}
const scallop = (x: number, z: number) => 8 * noise(x / 46 + 1.7, z / 46) + 2.6 * noise(x / 19, z / 19 + 5);

/** Gathers the slope into sheer faces two or three beds high, with a broad bench on top of each. */
const benches = (h: number) => { const n = Math.floor((h + 6) / 17), u = (h + 6) / 17 - n; return n * 17 - 6 + 17 * (1 - Math.pow(1 - u, 2.1)); };

/** Solid rock before it is cut into ledges. */
function rock(x: number, z: number) {
  let h = -40, bend = NaN;
  for (let i = 0; i < BUTTES.length; i++) {
    const b = BUTTES[i], dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) > b.rx + 26 || Math.abs(dz) > b.rz + 26) continue;
    let d = within(outlines[i], dx, dz);
    if (d < -13) continue;
    if (bend !== bend) bend = scallop(x, z);
    d += bend * Math.min(1, b.rx / 45);
    if (d > 0) h = Math.max(h, Math.min(benches(-4 + d * b.slope), b.top + 0.06 * d + 5 * noise(x / 40 + i, z / 40)));
  }
  const dx = x - MESA.x, dz = z - MESA.z, r = Math.hypot(dx, dz);
  if (r < 150) {
    if (bend !== bend) bend = scallop(x, z);
    const out = -within(outlines[BUTTES.length], dx, dz) - 0.7 * bend;
    const gentle = smooth(-0.3, 0.35, (dx * 0.75 - dz * 0.66) / Math.max(1, r)), shoulder = 36, steep = 0.62;
    const fall = out <= 0 ? 0 : lerp(out * 2.4, out < shoulder ? out * steep : shoulder * steep + (out - shoulder) * 2.8, gentle);
    h = Math.max(h, lerp(benches(MESA.top - fall), MESA.top - fall, smooth(0.2, 0.6, gentle) * 0.8));
  }
  return h;
}

interface Far { x: number; z: number; rad: number; stretch: number; top: number }
/** Scenery beyond the map: buttes on a loose grid, smaller ones near, great mesas far away. */
class Scenery {
  private cells: (Far | null)[] = [];
  constructor(private cell: number, private count: number, from: number, size: number, tall: number, seed: number, readonly scale: number) {
    for (let j = -count; j < count; j++) for (let i = -count; i < count; i++) {
      const r1 = 0.5 + 0.5 * noise(i * 3.71 + seed + 0.5, j * 5.13 + 0.37), r2 = 0.5 + 0.5 * noise(i * 7.31 + 0.41, j * 2.77 + seed + 0.63), r3 = 0.5 + 0.5 * noise(i * 1.93 + seed * 3 + 0.21, j * 9.17 + 0.77);
      const x = (i + 0.2 + 0.6 * r1) * cell, z = (j + 0.2 + 0.6 * r2) * cell;
      this.cells.push(Math.hypot(x, z) < from || r3 < 0.24 ? null : { x, z, rad: size * (0.55 + 0.9 * r2), stretch: 0.65 + 0.8 * r1, top: tall * (0.45 + 0.85 * r3) });
    }
  }
  height(x: number, z: number) {
    let h = -100;
    const n = this.count, ci = Math.floor(x / this.cell), cj = Math.floor(z / this.cell);
    if (ci < -n - 1 || cj < -n - 1 || ci > n || cj > n) return h;
    for (let j = Math.max(-n, cj - 1); j <= Math.min(n - 1, cj + 1); j++) for (let i = Math.max(-n, ci - 1); i <= Math.min(n - 1, ci + 1); i++) {
      const b = this.cells[(j + n) * 2 * n + i + n];
      if (!b) continue;
      const dx = (x - b.x) / b.stretch, dz = (z - b.z) * b.stretch, d2 = dx * dx + dz * dz, { rad } = b;
      if (d2 > rad * rad * 3.6) continue;
      const inside = 1 - Math.sqrt(d2) / rad + 0.34 * noise(x / (rad * 0.62) + 2, z / (rad * 0.62)) + 0.05 * noise(x / (rad * 0.21), z / (rad * 0.21));
      if (inside < -0.6) continue;
      // a skirt of rubble, then cliffs in a few great steps
      // a skirt of rubble, then cliffs in great benches
      const k = inside < 0 ? 0.2 * (1 + inside / 0.6) : 0.2 + 0.8 * Math.min(1, inside * 1.9), raw = 8 + b.top * k;
      h = Math.max(h, k < 0.2 ? raw : k < 1 ? this.scale * ledges(benches(raw / this.scale), x / this.scale, z / this.scale, 2.8) : raw + 0.08 * b.top * noise(x / (rad * 0.4), z / (rad * 0.4)) + this.scale * 2);
    }
    return h;
  }
}
/** Beds out there are thicker, so they can still be counted from the map. */
export const FAR_BEDS = 2.1;
const NEAR_HILLS = new Scenery(470, 7, 610, 105, 120, 0.3, FAR_BEDS), GREAT_MESAS = new Scenery(1500, 7, 1900, 420, 330, 7.7, 4.6);

/** Rounded backs of bare rock, packed side by side: 0 on top of each, negative in the creases. */
const PC = 19, PN = 24, backs = new Float32Array(PN * PN * 3);
for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) {
  const a = i - PN / 2 - 4, b = j - PN / 2 - 8;
  backs.set([(a + 0.5 + 0.42 * noise(a * 2.3 + 0.5, b * 3.1 + 0.2)) * PC, (b + 0.5 + 0.42 * noise(a * 4.7 + 0.3, b * 1.9 + 0.6)) * PC, 1.4 * noise(a * 5.1 + 0.4, b * 6.3 + 0.8)], (j * PN + i) * 3);
}
function pillows(x: number, z: number) {
  const ci = Math.floor(x / PC) + PN / 2 + 4, cj = Math.floor(z / PC) + PN / 2 + 8;
  let a = -99, b = -99;
  for (let j = Math.max(0, cj - 1); j <= Math.min(PN - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(PN - 1, ci + 1); i++) {
    const k = (j * PN + i) * 3, dx = x - backs[k], dz = z - backs[k + 1], v = backs[k + 2] - (dx * dx + dz * dz) / 38;
    if (v > a) { b = a; a = v; } else if (v > b) b = v;
  }
  const k = Math.max(0, 1 - (a - b) / 0.5); // creases are rounded, not cut
  return a + k * k * 0.12;
}

/** How bare the rock is, 1 rock, 0 sand: at the last point asked for, and remembered for every whole metre once the land is built. */
let bare = 0;
const bareGrid = new Uint8Array(1025 * 1025);
export const bareAt = (x: number, z: number) => bareGrid[(Math.round(z) + 512) * 1025 + Math.round(x) + 512] / 255;

/** Lowers the land beside a bridge so it can be seen, and lays level landings under both its ends. */
function landing(h: number, x: number, z: number, b: typeof BRIDGE, show: number) {
  const bx = x - b.x, bz = z - b.z, c = Math.cos(b.turn), s = Math.sin(b.turn), along = Math.abs(bx * c - bz * s), beside = Math.abs(bx * s + bz * c);
  if (along > b.half + 16 || beside > 26) return h;
  h = lerp(h, Math.min(h, b.y - 0.2 * Math.max(0, beside - 5) ** 1.5), smooth(b.half + 15.5, b.half + 7.5, along) * smooth(26, 16, beside) * show);
  return lerp(h, b.y, smooth(b.half + 11.5, b.half + 2.5, along) * smooth(9, 4.5, beside));
}

const begun = (w: Way, t: number) => (w.from ? smooth(w.from * 0.5, w.from, t) : 1);
const D = new Float64Array(WAYS.length), Y = new Float64Array(WAYS.length), T = new Float64Array(WAYS.length);
export function height(x: number, z: number) {
  const r = Math.max(Math.abs(x), Math.abs(z)), dune = DUNES.near(x, z);
  let s = sand(x, z);
  if (dune < 15) s = lerp(DUNES.y + 0.02 * dune * dune, s, Math.max(smooth(3.2, 15, dune), smooth(0.08, 0, DUNES.t), smooth(0.6, 0.72, DUNES.t)));
  let h: number;
  if (r < 540) {
    const raw = rock(x, z);
    let hill = raw;
    for (let i = 0; i < WAYS.length; i++) { const l = WAYS[i].line; D[i] = l.near(x, z); Y[i] = l.y; T[i] = l.t; }
    // the climb is a hill of its own, leaning on nothing
    const dc = CLIMB.near(x, z);
    let slick = -99;
    if (dc < 80) {
      const pillow = pillows(x, z), beds = CLIMB.y + 0.5 * dip(x * 3, z * 3), u = beds / 1.9, step = (Math.floor(u) + 1 - Math.pow(1 - (u - Math.floor(u)), 2.2)) * 1.9;
      slick = lerp(CLIMB.y, step - 0.5 * dip(x * 3, z * 3), 0.8) + pillow * lerp(0.52, 1.6, smooth(3, 16, dc)) * (1 - 0.8 * smooth(0.8, 0.92, CLIMB.t)) + 1.5 * smooth(5, 14, dc) * (1 - smooth(0.55, 0.7, CLIMB.t)) - Math.pow(Math.max(0, dc - 20), 1.25) * 0.75;
      hill = Math.min(hill, CLIMB.y + Math.max(0, dc - 9) * 2.3);
    }
    // first everything that raises the land, then everything that cuts it, so no way buries another
    for (let i = 0; i < WAYS.length; i++) {
      const d = D[i], w = WAYS[i]; if (d > w.line.reach) continue;
      if (w.fill) hill = Math.max(hill, Y[i] - Math.max(0, d - w.half(T[i])) * 2.3 - 30 * (1 - begun(w, T[i])));
      if (w.walls) hill = Math.max(hill, Y[i] - 14 + (w.walls(T[i]) + 8 * noise(x / 30, z / 30)) - Math.max(0, d - 26) * 1.6);
    }
    for (let i = 0; i < WAYS.length; i++) {
      const d = D[i], w = WAYS[i]; if (d > w.line.reach) continue;
      const e = Math.max(0, d - w.half(T[i])), open = w.line === FLOOR_CUT ? smooth(8, 22, Math.abs(z - PLANKS.z)) : 1; // sheer right up to the plank bridge, terraced elsewhere
      hill = Math.min(hill, Y[i] + (w.canyon ? Math.min(e * lerp(5.2, 3.4, open), lerp(28, 9, open) + e * 1.25) : e * 2.4));
    }
    h = hill > -30 ? ledges(hill, x, z, 2.8) : hill;
    if (slick > h) h = slick;
    h = landing(landing(h, x, z, BRIDGE, smooth(6, 14, dc)), x, z, PLANKS, 1);
    const g = GORGE.near(x, z);
    if (g < 30) { const beside = Math.abs((x - BRIDGE.x) * Math.sin(BRIDGE.turn) + (z - BRIDGE.z) * Math.cos(BRIDGE.turn)), cut = GORGE.y + Math.max(0, g - 2.2 - Math.min(9, 0.2 * Math.max(0, beside - 6))) * 3.0; if (cut < h) h = Math.max(GORGE.y, ledges(cut, x, z, 2.6)); }
    bare = smooth(-0.3, 0.5, h - s);
    h = Math.max(h, s);
    // the side river lies in a gorge with banks of sand
    const q = RIVER.near(x, z);
    if (q < 34) {
      const wide = 5.4 + 1.3 * noise(x / 17, z / 17 + 3), bank = q < wide ? -0.95 * (1 - (q / wide) ** 3) : 1.5 * smooth(0, 3.2, q - wide), wall = Math.max(0, q - wide - 2.6 - 1.5 * noise(x / 13 + 5, z / 13)) * lerp(4.6, 2.9, smooth(6, 20, Math.abs(z - PLANKS.z)));
      const cut = RIVER.y + bank + (wall > 0 ? wall : 0);
      if (cut < h) { h = wall > 1.5 ? Math.max(RIVER.y + 1.5, ledges(cut, x, z, 2.6)) : cut; bare = Math.min(bare, smooth(1.2, 2.2, wall)); }
    }
    const m = Math.hypot(x - MESA.x, z - MESA.z);
    if (m < 62 && h > MESA.top) h = MESA.top + Math.min(0.6, h - MESA.top) * 0.5; // a flat table with a clear view all round
    if (m < 24) h = lerp(MESA.top + 0.15 * noise(x / 7, z / 7), h, smooth(14, 24, m));
    // the level floors
    for (let i = 0; i < WAYS.length; i++) {
      const d = D[i], w = WAYS[i], half = w.half(T[i]);
      if (d > half + 3 || T[i] === 0 || (T[i] === 1 && !w.cap)) continue; // past its ends another way takes over
      const dish = Y[i] + 0.012 * d * d + 0.12 * noise(x / 4, z / 4);
      // the outside of a ledge must not grow a wall in front of the view
      if (w.fill && h > Y[i] && raw < Y[i] - 1) h = Math.min(h, dish + 0.3);
      h = lerp(h, dish, begun(w, T[i]) * smooth(half + 2.4, half - 0.6, d));
      if (SANDY.includes(w.line)) bare = Math.min(bare, smooth(half - 1.2, half + 0.6, d));
    }
  } else { h = s; bare = 0; }
  if (r > 300) {
    let far = NEAR_HILLS.height(x, z);
    if (r > 900) far = Math.max(far, GREAT_MESAS.height(x, z));
    if (far > h) { h = far; bare = 1; }
  }
  if (r <= 512 && Number.isInteger(x) && Number.isInteger(z)) bareGrid[(z + 512) * 1025 + x + 512] = bare * 255;
  return h;
}
/** Ways with a floor of blown sand instead of bare rock. */
const SANDY = [SLOT, FLOOR_CUT, COVE, HIGH];
