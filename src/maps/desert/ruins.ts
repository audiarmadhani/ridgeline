import type { Mesh } from 'three/webgpu';
import { beam, bar, dice, solid, spin, wood } from '../../landmarks/build';
import { box, Kit, panel, tube, type P2, type P3 } from '../../truck/geo';

/** What people left in the desert. Everything here is one mesh per ruin, standing on y = 0 of its own frame unless told otherwise. */
const PALE = 0xe6b18e, TRIM = 0xf0c6a2, SHADE = 0xd49a7c, FALLEN = 0xdca382;
const arc = (cx: number, y: number, r: number, from: number, to: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + Math.cos(a) * r, y + Math.sin(a) * r]; });

/** The aqueduct runs along X with the middle of the arch the way goes through at 0, and y = 0 at the water. */
export const SPAN = 12, REACH = { from: -9, to: 5 };
const FOOT = -7, SPRING = 6.4, R = 4.6, TOP = 12.8, HIGH = 19.4;
/** Which arches still stand below, and what is left of the small ones above. `<` and `>` are stumps leaning out of the pier on that side. */
const LOWER: Record<number, 'whole' | '<' | '>'> = { [-7]: '>', [-6]: 'whole', [-5]: 'whole', [-4]: '<', [-2]: '>', [-1]: 'whole', 0: 'whole', 1: 'whole', 2: 'whole', 3: 'whole', 4: 'whole', 5: 'whole' };
const UPPER: Record<number, 'whole' | '>' | '<'> = { [-5]: '<', 0: '>', 1: 'whole', 2: 'whole', 3: 'whole', 4: 'whole', 5: 'whole' };
export const pierHeight = (j: number) => (j < -6 ? [3.2, 6.6, 8.4][j + 9] ?? SPRING : SPRING);

export function createAqueduct(ground: (x: number, z: number) => number): Mesh {
  const kit = new Kit(), d = dice(41);
  /** An outline with depth, bevelled on both faces. */
  const slab = (outline: P2[], holes: P2[][], depth: number, x: number, color: number, flip = false) => {
    const half = panel(outline, { holes, depth: depth / 2, bevel: 0.12 });
    const back = panel(outline.map(([a, b]): P2 => [-a, b]), { holes: holes.map((h) => h.map(([a, b]): P2 => [-a, b])), depth: depth / 2, bevel: 0.12 }).rotY(Math.PI);
    half.add(back);
    kit.add((flip ? half.scale(-1, 1, 1) : half).move(x, 0, 0), { color, crease: 38 });
  };
  const S = SPAN / 2;
  for (let k = REACH.from; k <= REACH.to; k++) {
    const x = k * SPAN, low = LOWER[k], up = UPPER[k], tone = d.shade(PALE, 0.045);
    if (low === 'whole') {
      slab([[-S, FOOT], [-R, FOOT], ...arc(0, SPRING, R, Math.PI, 0, 14), [R, FOOT], [S, FOOT], [S, TOP], [-S, TOP]], [], 3.4, x, tone);
      kit.add(box(SPAN + 0.02, 0.62, 4.1, 0.1).move(x, TOP + 0.2, 0), { color: d.shade(TRIM, 0.04) });
    } else if (low) slab([[-S, FOOT], [-R, FOOT], ...arc(0, SPRING, R, Math.PI, Math.PI * (low === '<' ? 0.56 : 0.68), 6), [-1.7 - (low === '<' ? 0 : 1.2), 11.3], [-3.3, 11.7], [-3.9, TOP - 0.5], [-5, TOP - 0.3], [-S, TOP]], [], 3.4, x, tone, low === '>');
    // wedge stones round the arch, standing a little proud
    if (low) {
      const n = 15, whole = low === 'whole', last = whole ? n : low === '<' ? 6 : 4;
      for (let i = 0; i < last; i++) {
        const a = Math.PI * (1 - i / n) - 0.012, b = Math.PI * (1 - (i + 1) / n) + 0.012, O = R + 1.02 + (i === 7 ? 0.35 : 0);
        const w: P2[] = [[Math.cos(a) * (R - 0.05), SPRING + Math.sin(a) * (R - 0.05)], [Math.cos(b) * (R - 0.05), SPRING + Math.sin(b) * (R - 0.05)], [Math.cos(b) * O, SPRING + Math.sin(b) * O], [Math.cos(a) * O, SPRING + Math.sin(a) * O]];
        slab(w, [], 3.72, x, d.shade(TRIM, 0.07), low === '>');
      }
    }
    if (up === 'whole') {
      slab([[-S, TOP + 0.3], [S, TOP + 0.3], [S, HIGH], [-S, HIGH]], [-4, 0, 4].map((c) => [[c - 1.3, 13.8], [c + 1.3, 13.8], ...arc(c, 16.7, 1.3, 0, Math.PI, 9)] as P2[]), 2.3, x, d.shade(PALE, 0.045));
      kit.add(box(SPAN + 0.02, 0.5, 2.9, 0.09).move(x, HIGH + 0.1, 0), { color: d.shade(TRIM, 0.04) });
    } else if (up) slab([[-S, TOP + 0.3], [4.4, TOP + 0.3], [3.6, 13.9], [2.1, 14.3], [1.5, 15.6], [0.4, 15.9], [-0.6, 17.4], [-1.5, 17.9], [-2.1, 19.1], [-S, HIGH]], [[[-5.3, 13.8], [-2.7, 13.8], ...arc(-4, 16.7, 1.3, 0, Math.PI, 9)]], 2.3, x, d.shade(PALE, 0.045), up === '>');
  }
  // the piers, one more than there are arches
  for (let j = REACH.from; j <= REACH.to + 1; j++) {
    const x = j * SPAN - S, h = pierHeight(j), whole = h === SPRING;
    kit.add(box(2.92, h - FOOT, 4.3, 0.16).move(x, (h + FOOT) / 2, 0), { color: d.shade(SHADE, 0.05) });
    if (whole) kit.add(box(3.5, 0.55, 4.8, 0.12).move(x, h + 0.1, 0), { color: d.shade(TRIM, 0.05) });
    else kit.add(box(2.1, 1.1, 3, 0.2).rotY(d.jit(0.3)).rotZ(d.jit(0.12)).move(x + d.jit(0.3), h + 0.4, d.jit(0.5)), { color: d.shade(FALLEN) });
  }
  // what fell
  for (const [cx, n, spread] of [[-3 * SPAN, 26, 7], [-7.6 * SPAN, 14, 7], [-1.6 * SPAN, 6, 4]]) for (let i = 0; i < n; i++) {
    const x = cx + d.jit(spread), z = d.jit(6.5), s = d.range(0.6, 1.5);
    kit.add(box(s * d.range(1.2, 2.1), s * d.range(0.7, 1.1), s * d.range(0.9, 1.4), 0.12).rotX(d.jit(0.5)).rotZ(d.jit(0.5)).rotY(d.next() * 6).move(x, ground(x, z) + s * 0.2, z), { color: d.shade(FALLEN, 0.07) });
  }
  const mesh = solid(kit); mesh.name = 'aqueduct';
  return mesh;
}

/** Two rows of columns, some of them broken. Returns where each one stands. */
export function createCourt(ground: (x: number, z: number) => number) {
  const kit = new Kit(), d = dice(17), feet: [number, number][] = [], tall = [5.4, 5.4, 2.1, 5.4, 3.6, 5.4, 5.4, 1.2];
  tall.forEach((h, i) => {
    const x = (i % 4) * 4.6 - 6.9, z = i < 4 ? -3.4 : 3.4, y = ground(x, z), whole = h > 5;
    feet.push([x, z]);
    kit.add(box(1.7, 1.6, 1.7, 0.08).move(x, y - 0.45, z), { color: d.shade(SHADE) });
    kit.add(spin([[0.66, 0.3], [0.66, 0.5], [0.52, 0.62], [0.54, h * 0.4], [0.45, h], [whole ? 0.62 : 0.36, h + (whole ? 0.3 : 0.12)], [0, h + 0.3]], 12, d.next()).move(x, y, z), { color: d.shade(PALE), crease: 28 });
    if (whole) kit.add(box(1.45, 0.4, 1.45, 0.06).move(x, y + h + 0.45, z), { color: d.shade(TRIM) });
  });
  const lintel = (a: number, b: number) => { const [ax, az] = feet[a], [bx, bz] = feet[b]; kit.add(beam([ax - 0.6, ground(ax, az) + 6.35, az], [bx + 0.6, ground(bx, bz) + 6.35, bz], 1.1, 0.75, 0.08), { color: d.shade(TRIM) }); };
  lintel(0, 1); lintel(5, 6);
  // drums that rolled off, and paving
  for (let i = 0; i < 9; i++) { const x = d.jit(10), z = d.jit(6), y = ground(x, z); kit.add(bar([0, 0, 0], [0.9 + d.next(), 0, 0], 0.5, 12, 0.06).rotY(d.next() * 6).rotZ(d.jit(0.1)).move(x, y + 0.36, z), { color: d.shade(FALLEN), crease: 32 }); }
  for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) if (d.next() < 0.62) { const x = i * 1.85, z = j * 1.85; kit.add(box(1.75, 0.3, 1.75, 0.05).rotX(d.jit(0.05)).rotZ(d.jit(0.05)).move(x, ground(x, z) - 0.05, z), { color: d.shade(TRIM, 0.05) }); }
  const mesh = solid(kit); mesh.name = 'court';
  return { mesh, feet };
}

/** A square watchtower of mud brick, leaning in as it rises, with a broken crown. Its footing goes `foot` metres down, for one that stands on a rim. */
export function createWatchtower(seed: number, height: number, foot = 4): Mesh {
  const kit = new Kit(), d = dice(seed), w = 2.1, t = 1.45;
  kit.add(spin([[w * Math.SQRT2, 0.5], [w * Math.SQRT2, 0.8], [t * Math.SQRT2, height], [0, height]], 4, Math.PI / 4), { color: PALE, crease: 30 });
  kit.add(box(2 * t + 0.45, 0.35, 2 * t + 0.45, 0.06).move(0, height - 1.1, 0), { color: TRIM });
  for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) if (d.next() < 0.8) kit.add(box(0.72, d.range(0.7, 1.15), 0.72, 0.06).move(x * (t - 0.32), height + 0.35, z * (t - 0.32)), { color: d.shade(PALE, 0.06) });
  for (let i = 0; i < 4; i++) { const y = height * (i % 2 ? 0.42 : 0.66), at = w + (t - w) * (y / height); kit.add(box(0.55, 1.05, 0.3, 0.03).move(0, y, at - 0.08).rotY((i * Math.PI) / 2), { color: 0x7a4438 }); }
  // the footing: courses of darker stone, each a little wider than the one above, under a pale ledge
  kit.add(box(2 * w + 0.62, 0.26, 2 * w + 0.62, 0.05).move(0, 0.72, 0), { color: TRIM });
  for (let top = 0.62, r = w + 0.16; top > -foot;) { const h = d.range(1.0, 1.5), wide = r + d.range(0.08, 0.16); kit.add(box(2 * wide, h, 2 * wide, 0.09).move(0, top - h / 2, 0), { color: d.shade(SHADE, 0.08) }); top -= h - 0.02; r = wide; }
  const mesh = solid(kit); mesh.name = 'watchtower';
  return mesh;
}

/** Rope and posts for a hanging bridge, in the frame of its deck: +X right, -Z along it. `line` gives the height of the deck. */
export function createRopes(half: number, side: number, line: (u: number) => number): Mesh {
  const kit = new Kit(), d = dice(63), ROPE = 0xdcc49a, n = 18, TALL = 3.4, end = half + 0.9;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      kit.add(bar([s * (side + 0.32), line(e * half) - 1.2, -e * end], [s * (side + 0.2), line(e * half) + TALL, -e * end], 0.17, 10), { color: d.shade(wood.bark) });
      kit.add(tube([[s * (side + 0.2), line(e * half) + TALL - 0.2, -e * end], [s * (side + 0.8), line(e * half) - 0.2, -e * (end + 4.6)]], 0.045, 6), { color: ROPE });
    }
    const main: P3[] = [], hand: P3[] = [];
    for (let i = 0; i <= n; i++) {
      const u = -end + (2 * end * i) / n, t = i / n, y = line(Math.max(-half, Math.min(half, u))), high = 1.0 + (TALL - 1.2) * (2 * t - 1) ** 2;
      main.push([s * (side + 0.2), y + high, -u]); hand.push([s * (side + 0.14), y + 0.62, -u]);
      if (i % n) kit.add(bar([s * (side + 0.05), y - 0.25, -u], [s * (side + 0.2), y + high, -u], 0.028, 6, 0.004), { color: d.shade(ROPE, 0.06) });
    }
    kit.add(tube(main, 0.055, 7), { color: ROPE, crease: 70 }); kit.add(tube(hand, 0.03, 6), { color: ROPE, crease: 70 });
  }
  for (const e of [-1, 1]) kit.add(beam([-side - 0.5, line(e * half) + TALL - 0.35, -e * end], [side + 0.5, line(e * half) + TALL - 0.35, -e * end], 0.2, 0.24), { color: wood.beam });
  const mesh = solid(kit); mesh.name = 'ropes';
  return mesh;
}
