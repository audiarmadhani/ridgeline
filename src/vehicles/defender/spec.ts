import type { Spec } from '../types';

const defender: Spec = {
  id: 'defender', order: 10, name: 'Warden', blurb: 'Tall, calm and packed for a month away',
  paints: [
    { name: 'Pangea green', main: 0x62705a, second: 0xe9e2d2 },
    { name: 'Gondwana sand', main: 0xbb9f78, second: 0xe9e2d2 },
    { name: 'Glacier blue', main: 0x6c8794, second: 0xe9e2d2 },
    { name: 'Ember', main: 0xa04c37, second: 0x2b2930 },
    { name: 'Chalk', main: 0xe2dacb, second: 0x2b2930 },
    { name: 'Slate', main: 0x5a5f68, second: 0x5a5f68 },
  ],
  axle: 1.51, track: 0.835, radius: 0.42, width: 0.265, bump: 0.18, droop: 0.25,
  mass: 2350, com: [0.67, 0.05], half: 1.0, front: -2.42, rear: 2.42, roof: 1.955,
  hull: [
    [-0.8, 0.47, -2.24], [0.8, 0.47, -2.24], [0, 0.41, -2.4], [-0.8, 0.49, 2.34], [0.8, 0.49, 2.34], [0, 0.45, 2.38],
    [-0.94, 0.47, -0.78], [0.94, 0.47, -0.78], [-0.94, 0.47, 0.78], [0.94, 0.47, 0.78], [0, 0.5, 0], [0, 0.5, -0.8], [0, 0.48, 0.7],
    [-0.86, 1.16, -2.02], [0.86, 1.16, -2.02], [-0.8, 1.92, -0.52], [0.8, 1.92, -0.52], [-0.8, 1.92, 2.25], [0.8, 1.92, 2.25], [-0.8, 1.92, 0.85], [0.8, 1.92, 0.85],
    [0.2, 1.0, 2.64], [-0.47, 0.84, 2.55], [-0.7, 2.05, -0.28], [0.7, 2.05, -0.28], [-0.7, 2.05, 2.1], [0.7, 2.05, 2.1], [1.08, 1.3, 1.55], [1.08, 1.3, 2.0],
  ],
  power: [28, 38], top: [5.7, 2.5], lock: 0.58, hook: [0.58, -2.45],
};
export default defender;
