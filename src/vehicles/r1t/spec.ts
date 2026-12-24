import type { Spec } from '../types';

const A = 1.68, INK = 0x22222a;

const r1t: Spec = {
  id: 'r1t', order: 13, name: 'Volta', blurb: 'Quiet, smooth and sure-footed, with a bed for the night',
  paints: [
    { name: 'Forest', main: 0x3a7054, second: 0x3a7054 }, { name: 'Launch blue', main: 0x3f7ca8, second: INK }, { name: 'Glacier', main: 0xe4e4de, second: INK },
    { name: 'Canyon red', main: 0xa03c30, second: 0xa03c30 }, { name: 'Compass yellow', main: 0xdba632, second: INK }, { name: 'Limestone', main: 0x8d8f86, second: 0x8d8f86 },
  ],
  axle: A, track: 0.835, radius: 0.43, width: 0.28, bump: 0.17, droop: 0.22,
  mass: 2900, com: [0.6, 0.05], half: 0.98, front: -2.62, rear: 2.86, roof: 1.9,
  hull: [
    [-0.7, 0.62, -2.52], [0.7, 0.62, -2.52], [0, 0.6, -2.6], [-0.88, 0.62, 2.72], [0.88, 0.62, 2.72], [0, 0.6, 2.82],
    [-0.94, 0.52, -1.0], [0.94, 0.52, -1.0], [-0.94, 0.52, 0], [0.94, 0.52, 0], [-0.94, 0.52, 1.0], [0.94, 0.52, 1.0], [0, 0.49, -0.7], [0, 0.49, 0], [0, 0.49, 0.7],
    [-0.8, 1.14, -2.35], [0.8, 1.14, -2.35], [0, 1.18, -2.5], [-0.66, 1.8, -0.32], [0.66, 1.8, -0.32], [-0.66, 1.8, 0.85], [0.66, 1.8, 0.85],
    [-0.94, 1.27, 1.2], [0.94, 1.27, 1.2], [-0.92, 1.27, 2.55], [0.92, 1.27, 2.55], [-0.62, 1.84, 1.3], [0.62, 1.84, 1.3], [-0.62, 1.84, 2.45], [0.62, 1.84, 2.45],
  ],
  power: [30, 42], top: [5.7, 2.5], lock: 0.6, hook: [0.68, -2.6],
};
export default r1t;
