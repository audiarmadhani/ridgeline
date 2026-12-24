import { smooth } from '../../world/noise';
import type { MapDef, Obstacle } from '../types';
import valley from '../valley/map';

/** One of every obstacle in a row on a flat field. For tests only: open with ?map=lab. */
const row: (Obstacle extends infer O ? O extends Obstacle ? Omit<O, 'x' | 'z'> : never : never)[] = [
  { kind: 'logs', count: 5, spacing: 2.4, radius: 0.18, width: 5, name: 'Logs', tip: 'Take them square' },
  { kind: 'waves', length: 18, width: 5, height: 0.35, wave: 6, name: 'Waves' },
  { kind: 'mud', length: 12, width: 6, depth: 0.35, name: 'Shallow mud' },
  { kind: 'mud', length: 15, width: 7, depth: 0.55, name: 'Deep mud', tip: 'F hooks the winch to the post' },
  { kind: 'pool', length: 13, width: 7, depth: 0.7, name: 'Pool' },
  { kind: 'gully', length: 6, width: 14, depth: 1.4 },
  { kind: 'bridge', deck: 'planks', length: 9, width: 3.2, rail: true, sag: 0.4, name: 'Rope bridge' },
  { kind: 'bridge', deck: 'beams', length: 8, name: 'Beams' },
  { kind: 'bridge', deck: 'logs', length: 10, rise: 0.4, rail: true, name: 'Log bridge' },
  { kind: 'rocks', length: 16, width: 6, size: 0.35, count: 26, name: 'Stones' },
  { kind: 'lean', length: 14, width: 6, lean: 0.25, name: 'Lean' },
  { kind: 'steps', count: 8, tread: 1.3, width: 4, name: 'Steps' },
];
const at = (i: number) => 150 - i * 28;
const gorge = (z: number, i: number, w: number) => 1 - smooth(w * 0.5, w, Math.abs(z - at(i)));
export default {
  ...valley, id: 'lab', name: 'Lab', blurb: 'One of everything', water: undefined, beach: 0,
  start: { x: 0, z: 172, heading: 0 }, lookout: { x: 0, z: -205, turn: 0 }, trailGrade: 9,
  opening: { from: [14, 5, 172], to: [0, 1, 150] },
  route: Array.from({ length: 38 }, (_, i) => ({ x: 0, z: 165 - i * 10, speed: 2.5, low: true })),
  trail: Array.from({ length: 20 }, (_, i) => [0, 185 - i * 20] as [number, number]),
  height: (x: number, z: number) => 10 - 2.6 * gorge(z, 7, 4) * smooth(16, 6, Math.abs(x)) - 1.6 * gorge(z, 8, 5) * smooth(16, 6, Math.abs(x)) + 2 * smooth(at(11) + 5.2, at(11) - 5.2, z) + Math.max(0, Math.hypot(x, z) - 520) * 0.05,
  cover: () => ({ grass: 0.8, hue: 0.4, dirt: 0, rock: 0 }), soft: () => 0.02, wet: undefined,
  obstacles: row.map((o, i) => ({ ...o, x: 0, z: at(i > 5 ? i - (i === 6 ? 1 : 0) : i) })) as Obstacle[],
  finds: [{ x: 9, z: 120, name: 'Test crate' }],
} satisfies MapDef as MapDef;
