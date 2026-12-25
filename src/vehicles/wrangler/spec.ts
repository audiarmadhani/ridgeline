import type { Spec } from '../types';

const A = 1.23, BLACK = 0x2b2930;

const wrangler: Spec = {
  id: 'wrangler', order: 12, name: 'Mountain Goat', blurb: 'Open sides, short wheelbase, goes where goats go',
  paints: [
    { name: 'Poppy red', main: 0xc8352a, second: BLACK }, { name: 'Tree frog', main: 0x7fae3a, second: BLACK }, { name: 'Pine', main: 0x56663f, second: BLACK },
    { name: 'Deep blue', main: 0x2f6fae, second: BLACK }, { name: 'Tangerine', main: 0xd9702b, second: BLACK }, { name: 'Sand and canvas', main: 0xc9b48c, second: 0x7a5c40 },
  ],
  axle: A, track: 0.8, radius: 0.43, width: 0.28, bump: 0.17, droop: 0.24,
  mass: 1880, com: [0.64, 0.02], half: 0.93, front: -1.98, rear: 2.2, roof: 1.87,
  hull: [
    [-0.48, 0.6, -1.95], [0.48, 0.6, -1.95], [0, 0.6, -1.97], [-0.8, 0.6, 1.96], [0.8, 0.6, 1.96], [0, 0.58, 1.98], [0.2, 0.76, 2.18],
    [-0.8, 0.56, -0.6], [0.8, 0.56, -0.6], [-0.8, 0.56, 0.6], [0.8, 0.56, 0.6], [0, 0.52, 0], [0, 0.56, -0.5], [0, 0.57, 0.5],
    [-0.9, 1.07, -1.7], [0.9, 1.07, -1.7], [-0.55, 1.18, -1.7], [0.55, 1.18, -1.7], [-0.92, 1.08, 1.5], [0.92, 1.08, 1.5],
    [-0.7, 1.84, -0.38], [0.7, 1.84, -0.38], [-0.7, 1.84, 1.56], [0.7, 1.84, 1.56], [0, 1.88, 0.6], [0, 2.06, 0.4],
  ],
  power: [25, 42], top: [5.2, 2.3], lock: 0.64, hook: [0.68, -1.98],
};
export default wrangler;
