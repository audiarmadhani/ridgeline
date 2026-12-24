import type { Spec } from '../types';

const rangerover: Spec = {
  id: 'rangerover', order: 11, name: 'Estate Classic', blurb: 'Soft springs, big windows, good manners',
  paints: [
    { name: 'Bahama gold', main: 0xc08c3e, second: 0xc08c3e },
    { name: 'Tuscan blue', main: 0x3f6590, second: 0x3f6590 },
    { name: 'Lincoln green', main: 0x3f5a45, second: 0x3f5a45 },
    { name: 'Masai red', main: 0x9a3f33, second: 0x9a3f33 },
    { name: 'Davos white', main: 0xe6dfd0, second: 0xe6dfd0 },
    { name: 'Sahara dust', main: 0xb9a283, second: 0xe9e2d2 },
  ],
  axle: 1.27, track: 0.745, radius: 0.39, width: 0.225, bump: 0.17, droop: 0.26,
  mass: 1850, com: [0.6, 0.04], half: 0.89, front: -2.08, rear: 2.4, roof: 1.79,
  hull: [
    [-0.8, 0.49, -2.06], [0.8, 0.49, -2.06], [0, 0.46, -2.08], [-0.8, 0.49, 2.38], [0.8, 0.49, 2.38], [0, 0.47, 2.38],
    [-0.85, 0.455, -0.6], [0.85, 0.455, -0.6], [-0.85, 0.455, 0.6], [0.85, 0.455, 0.6], [0, 0.45, 0], [0, 0.49, -0.7], [0, 0.46, 2.0],
    [-0.84, 1.14, -1.9], [0.84, 1.14, -1.9], [-0.7, 1.77, -0.34], [0.7, 1.77, -0.34], [-0.7, 1.77, 2.05], [0.7, 1.77, 2.05], [-0.72, 1.77, 0.85], [0.72, 1.77, 0.85],
    [-0.36, 0.72, 2.47], [-0.6, 1.97, -0.2], [0.6, 1.97, -0.2], [-0.6, 1.97, 1.88], [0.6, 1.97, 1.88],
  ],
  power: [28, 38], top: [5.7, 2.5], lock: 0.6, hook: [0.55, -2.12],
};
export default rangerover;
