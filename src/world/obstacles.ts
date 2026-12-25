import type { MapDef, Obstacle } from '../maps/types';
import { clamp01, lerp, smooth } from './noise';

/** An obstacle with its place worked out. `u` runs along the way through it, `v` to the right of it, both from its middle. */
export type Placed = Obstacle & {
  turn: number; index: number;
  /** Half its length along the way and half its width across. */
  a: number; b: number;
  /** Height of the ground it was cut into, and of standing water in it. */
  level: number; water: number;
};

type Point = [number, number];
type Height = (x: number, z: number) => number;
/** What an obstacle does to the ground at a place: bare earth 0..1, depth of mud in metres, standing water 0..1. */
export interface Dug { bare: Float32Array; mire: Float32Array; wet: Float32Array }

export const local = (o: { x: number; z: number; turn: number }, x: number, z: number) => {
  const s = Math.sin(o.turn), c = Math.cos(o.turn), dx = x - o.x, dz = z - o.z;
  return { u: -dx * s - dz * c, v: dx * c - dz * s };
};
export const world = (o: { x: number; z: number; turn: number }, u: number, v: number) => {
  const s = Math.sin(o.turn), c = Math.cos(o.turn);
  return { x: o.x - u * s + v * c, z: o.z - u * c - v * s };
};

const halves = (o: Obstacle): [number, number] => {
  switch (o.kind) {
    case 'logs': return [((o.count - 1) * o.spacing) / 2 + o.radius, o.width / 2];
    case 'steps': return [(o.count * o.tread) / 2, o.width / 2];
    case 'bridge': return [o.length / 2, (o.width ?? 3.2) / 2];
    case 'post': return [0.5, 0.5];
    default: return [o.length / 2, o.width / 2];
  }
};

/** The way as a line: the trail, or the route on maps without one. */
export const wayOf = (map: MapDef, line: Point[]): Point[] => (line.length > 1 ? line : [map.start, ...map.route].map((p) => [p.x, p.z]));

/** Settles every obstacle of the map onto the way, which is given as a line of points. */
export function settle(map: MapDef, line: Point[]): Placed[] {
  const way = wayOf(map, line);
  return (map.obstacles ?? []).map((o, index) => {
    let turn = o.turn;
    if (turn === undefined) {
      let near = 0, best = Infinity;
      way.forEach(([x, z], i) => { const d = (x - o.x) ** 2 + (z - o.z) ** 2; if (d < best) { best = d; near = i; } });
      const p = way[Math.max(0, near - 2)], n = way[Math.min(way.length - 1, near + 2)];
      turn = Math.atan2(p[0] - n[0], p[1] - n[1]);
    }
    const [a, b] = halves(o);
    return { ...o, turn, index, a, b, level: 0, water: -1e6 };
  });
}

/** How far into a round hollow (0 at the rim, 1 on its floor). */
const bowl = (u: number, v: number, a: number, b: number) => 1 - smooth(0.42, 1, Math.cbrt(Math.abs(u / a) ** 3 + Math.abs(v / b) ** 3));
const BLEND = 5;

/** Cuts the obstacles into the baked land, in order. `each` walks the grid cells within `r` metres of a point. */
export function shape(all: Placed[], heightAt: Height, grid: Float32Array, dug: Dug, deepIsMud: boolean, each: (x: number, z: number, r: number, visit: (x: number, z: number, k: number) => void) => void) {
  for (const o of all) {
    const { a, b } = o, reach = Math.hypot(a, b) + BLEND + 1;
    const at = (u: number, v = 0) => { const p = world(o, u, v); return heightAt(p.x, p.z); };
    const visit = (f: (u: number, v: number, k: number, out: number) => void) => each(o.x, o.z, reach, (x, z, k) => {
      const { u, v } = local(o, x, z);
      f(u, v, k, Math.hypot(Math.max(0, Math.abs(u) - a), Math.max(0, Math.abs(v) - b)));
    });
    o.level = at(0, 0);
    if (o.kind === 'mud' || o.kind === 'pool') {
      // the rim is level all round, at the lowest of the middle and both ends; downhill sides are banked up to hold it
      const rim = (o.level = Math.min(at(0, 0), at(-a, 0), at(a, 0))), pool = o.kind === 'pool';
      o.water = pool ? rim - 0.12 : -1e6;
      visit((u, v, k, out) => {
        if (out >= BLEND) return;
        const deep = bowl(u, v, a, b), floor = rim - (pool ? 0.12 * smooth(0, 0.12, deep) + o.depth * deep : o.depth * 0.72 * deep);
        grid[k] = lerp(floor, grid[k], smooth(0.8, BLEND, out));
        const near = 1 - smooth(0, 1.6, out), wet = smooth(0, 0.25, deep);
        dug.bare[k] = Math.max(dug.bare[k], deepIsMud ? near : 0);
        dug.wet[k] = Math.max(dug.wet[k], (pool ? 0.9 : deepIsMud ? 1 : 0.3) * wet + 0.2 * near * (deepIsMud ? 1 : 0));
        dug.mire[k] = Math.max(dug.mire[k], pool ? 0.1 * wet : (0.2 + 0.42 * o.depth) * smooth(0.02, 0.4, deep));
      });
    } else if (o.kind === 'gully') visit((u, v, k) => {
      // steep across, and running out gently to both sides
      const cut = (1 - smooth(0.42, 1, Math.abs(u) / a)) * (1 - smooth(0.35, 1, Math.abs(v) / b));
      grid[k] -= o.depth * cut;
      dug.bare[k] = Math.max(dug.bare[k], smooth(0.02, 0.2, cut) * smooth(0.6, 0.25, cut) * smooth(4.5, 2.5, Math.abs(v))); // worn where wheels come to its lips, not down its walls
    });
    else if (o.kind === 'waves') visit((u, v, k) => {
      const hold = smooth(a + 1, a - 1.5, Math.abs(u)) * smooth(b + 1.5, b - 0.5, Math.abs(v));
      const wave = Math.sin((2 * Math.PI * (u + a)) / o.wave) * Math.max(-1, Math.min(1, v / 1.1)) * hold;
      grid[k] += o.height * 0.7 * wave;
      if (deepIsMud) dug.wet[k] = Math.max(dug.wet[k], 0.74 * smooth(0.1, 0.6, -wave) * smooth(b + 0.3, b - 0.6, Math.abs(v))); // rain stands in the holes, which shows where they are
      dug.bare[k] = Math.max(dug.bare[k], hold * 0.9);
    });
    else if (o.kind === 'lean') visit((u, v, k) => {
      const hold = smooth(a + BLEND, a - 1, Math.abs(u)) * smooth(b + BLEND, b, Math.abs(v));
      grid[k] -= o.lean * Math.max(-b, Math.min(b, v)) * hold;
    });
    else if (o.kind === 'steps' || o.kind === 'logs' || o.kind === 'rocks') visit((_u, _v, k, out) => { dug.bare[k] = Math.max(dug.bare[k], (o.kind === 'rocks' ? 0.8 : 1) * (1 - smooth(0, 1.2, out))); });
    else if (o.kind === 'bridge') {
      // bare only where wheels come off the deck, and where it lies so low that grass would grow through it
      const f = bridgeForm(o, at);
      visit((u, _v, k, out) => { dug.bare[k] = Math.max(dug.bare[k], (1 - smooth(0.2, 1.2, out)) * (1 - smooth(0.6, 1.2, f.line(Math.max(-f.end, Math.min(f.end, u))) - grid[k]))); });
    }
  }
}

/** Something flat to stand on above the land: a bridge deck or a stone tread. Can be driven under. */
export interface Deck { x: number; z: number; turn: number; a: number; b: number; reach: number; /** Height of its top at (u, v), or -1000 beside it. */ top(u: number, v: number): number }

const GAP = -1e3;
/** Rounding of a deck of round logs under a tyre. */
const LOG_PITCH = 0.36;

/** Tallest front of a stone tread. */
export const RISE = 0.16;

/** Everything the obstacles build above the land, once it has its final shape. */
export function decksOf(all: Placed[], heightAt: Height): Deck[] {
  const list: Deck[] = [];
  for (const o of all) {
    const at = (u: number, v = 0) => { const p = world(o, u, v); return heightAt(p.x, p.z); };
    if (o.kind === 'bridge') list.push(bridgeDeck(o, at));
    if (o.kind === 'steps') for (let i = 0; i < o.count; i++) {
      const u = -o.a + (i + 0.5) * o.tread, half = o.tread / 2, lo = at(u - half), hi = at(u + half), rise = Math.max(-RISE, Math.min(RISE, hi - lo));
      // each tread tips a little when the hill is steeper than a wheel likes to climb
      const p = world(o, u, 0), low = lo + Math.max(0, rise) + 0.04, high = hi + Math.max(0, -rise) + 0.04;
      list.push({ x: p.x, z: p.z, turn: o.turn, a: half - 0.03, b: o.b, reach: Math.hypot(half, o.b), top: (x, y) => (Math.abs(x) > half - 0.03 || Math.abs(y) > o.b ? GAP : lerp(low, high, (x + half) / o.tread)) });
    }
  }
  return list;
}

export interface BridgeForm { y0: number; y1: number; ramp: number; end: number; /** Middle line of the deck's top along u. */ line(u: number): number }
/** The deck's own line: from bank to bank, hanging by `sag`, with ramps up to it where it stands above the land. */
export function bridgeForm(o: Placed & { kind: 'bridge' }, at: (u: number, v?: number) => number): BridgeForm {
  const lip = o.a + 0.5, rise = o.rise ?? 0, y0 = at(-lip) + 0.07, y1 = at(lip) + 0.07, ramp = rise > 0.1 ? rise / 0.28 : 0, end = lip + ramp;
  const g0 = at(-end) + 0.05, g1 = at(end) + 0.05;
  return {
    y0, y1, ramp, end,
    line(u) {
      if (u < -lip) return lerp(g0, y0 + rise, (u + end) / Math.max(ramp, 1e-3));
      if (u > lip) return lerp(y1 + rise, g1, (u - lip) / Math.max(ramp, 1e-3));
      const t = (u + lip) / (2 * lip);
      return lerp(y0, y1, t) + rise - (o.sag ?? 0) * 4 * t * (1 - t);
    },
  };
}
/** Two tracks to line up with: their middle and half width. */
export const BEAM = { at: 0.8, half: 0.6 };
function bridgeDeck(o: Placed & { kind: 'bridge' }, at: (u: number, v?: number) => number): Deck {
  const f = bridgeForm(o, at);
  return {
    x: o.x, z: o.z, turn: o.turn, a: f.end, b: o.b, reach: Math.hypot(f.end, o.b),
    top(u, v) {
      if (Math.abs(u) > f.end || Math.abs(v) > o.b || (o.deck === 'beams' && Math.abs(Math.abs(v) - BEAM.at) > BEAM.half)) return GAP;
      const y = f.line(u);
      if (o.deck !== 'logs') return y;
      const d = (clamp01((((u / LOG_PITCH) % 1) + 1) % 1) - 0.5) * LOG_PITCH; // from the crown of the nearest log
      return y - Math.min(0.07, 0.18 - Math.sqrt(Math.max(0, 0.18 * 0.18 - d * d)));
    },
  };
}
export { LOG_PITCH };

export interface Stake { x: number; z: number; /** Turns the ring toward the obstacle. */ turn: number; of: number }
/** Winch posts: one past each end of a hollow, on opposite sides of the way, wherever the ground is most level with it. */
export function stakesOf(all: Placed[], heightAt: Height, line: Point[], route: Point[]): Stake[] {
  const out: Stake[] = [];
  /** Metres from the middle of the way. */
  const aside = (x: number, z: number) => {
    let best = 1e6;
    for (const way of [line, route]) for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az, t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
    }
    return best;
  };
  for (const o of all) {
    if (o.kind === 'post') out.push({ x: o.x, z: o.z, turn: o.turn, of: o.index });
    if ((o.kind !== 'mud' && o.kind !== 'pool') || o.posts === false) continue;
    let taken = 0;
    for (const end of [1, -1]) {
      let best = { x: 0, z: 0, side: 1, cost: Infinity };
      for (const side of [end, -end]) for (const off of [2.9, 3.6, 4.5, 5.5]) {
        const p = world(o, end * (o.a + 6.5), side * off), cost = Math.max(0, 2.7 - aside(p.x, p.z)) * 8 + Math.abs(heightAt(p.x, p.z) - o.level) + (side === taken ? 0.8 : 0) + (off - 2.9) * 0.4;
        if (cost < best.cost) best = { ...p, side, cost };
      }
      taken = best.side;
      out.push({ x: best.x, z: best.z, turn: Math.atan2(o.x - best.x, o.z - best.z), of: o.index });
    }
  }
  return out;
}

/** Whether (x, z) is within `margin` metres of an obstacle. */
export function covers(all: Placed[], x: number, z: number, margin: number) {
  return all.some((o) => {
    if ((o.x - x) ** 2 + (o.z - z) ** 2 > (o.a + o.b + margin + 1) ** 2) return false;
    const { u, v } = local(o, x, z);
    return Math.abs(u) < o.a + margin && Math.abs(v) < (o.kind === 'gully' ? Math.min(3, o.b) : o.b) + margin; // a gully is only in the way where the way crosses it
  });
}
