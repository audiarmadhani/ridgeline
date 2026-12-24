import type { Spec } from '../types';

const fj40: Spec = {
  id: 'fj40', order: 2, name: 'Dune Hardtop', blurb: 'Short, light and bouncy, turns on a coin',
  paints: [
    { name: 'Freeborn Red', main: 0xb5432e, second: 0xf1e8d6 },
    { name: 'Heath Blue', main: 0x6a97ad, second: 0xf1e8d6 },
    { name: 'Dune Beige', main: 0xc9ae80, second: 0xf4eee2 },
    { name: 'Mustard', main: 0xcf9433, second: 0xf1e8d6 },
    { name: 'Olive', main: 0x67704a, second: 0xe9dfc8 },
    { name: 'Slate', main: 0x5f6b78, second: 0xd9d6d2 },
  ],
  axle: 1.1425, track: 0.695, radius: 0.4, width: 0.24, bump: 0.18, droop: 0.22,
  mass: 1650, com: [0.6, 0.04], half: 0.84, front: -1.82, rear: 2.25, roof: 1.95,
  hull: [
    [-0.68, 0.53, -1.8], [0.68, 0.53, -1.8], [0, 0.53, -1.82], [-0.78, 0.55, 2.0], [0.78, 0.55, 2.0], [0, 0.57, 2.0], [0, 0.66, 2.25],
    [-0.79, 0.57, -0.62], [0.79, 0.57, -0.62], [-0.79, 0.57, 0.66], [0.79, 0.57, 0.66], [0, 0.48, 0], [0, 0.55, -0.5], [0, 0.57, 0.5],
    [-0.8, 1.04, -1.55], [0.8, 1.04, -1.55], [-0.5, 1.17, -1.6], [0.5, 1.17, -1.6],
    [-0.72, 1.88, -0.36], [0.72, 1.88, -0.36], [-0.7, 1.88, 1.78], [0.7, 1.88, 1.78], [-0.74, 1.86, 0.7], [0.74, 1.86, 0.7],
    [0, 2.13, 0], [0, 2.29, 1.0],
  ],
  power: [22, 32], top: [5.4, 2.5], lock: 0.68, hook: [0.59, -1.84],
};
export default fj40;
