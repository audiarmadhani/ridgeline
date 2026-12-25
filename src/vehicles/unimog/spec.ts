import type { Spec } from '../types';

const unimog: Spec = {
  id: 'unimog', order: 4, name: 'Forstmeister', blurb: 'Slow and tall, and hard to stop',
  paints: [
    { name: 'Municipal orange', main: 0xd9822b, second: 0xcfb588 }, { name: 'Forestry green', main: 0x5f7a4a, second: 0xc4b48c }, { name: 'Fire red', main: 0xb8412f, second: 0xb8b0a2 },
    { name: 'Sand', main: 0xcdaa74, second: 0x8f8259 }, { name: 'Alpine blue', main: 0x5583ab, second: 0xdccfb2 }, { name: 'Works yellow', main: 0xe0a93a, second: 0x7d8a72 },
  ],
  axle: 1.35, track: 0.82, radius: 0.52, width: 0.34, bump: 0.225, droop: 0.3,
  mass: 3600, com: [0.68, 0.02], half: 1.0, front: -2.24, rear: 2.42, roof: 2.6,
  hull: [
    [-0.9, 0.74, -2.2], [0.9, 0.74, -2.2], [0, 0.74, -2.24], [-0.95, 1.06, 2.38], [0.95, 1.06, 2.38], [0, 0.9, 2.42],
    [-0.94, 0.56, -0.45], [0.94, 0.56, -0.45], [-0.86, 0.58, 0.3], [0.86, 0.58, 0.3], [0, 0.72, 0], [0, 0.74, -0.7],
    [-0.8, 1.38, -2.0], [0.8, 1.38, -2.0], [-0.8, 2.22, -1.0], [0.8, 2.22, -1.0], [0, 2.36, -0.7],
    [-1.0, 1.36, 0.48], [1.0, 1.36, 0.48], [-1.0, 1.36, 2.36], [1.0, 1.36, 2.36],
    [-0.84, 2.45, 0.48], [0.84, 2.45, 0.48], [-0.84, 2.45, 2.36], [0.84, 2.45, 2.36], [0, 2.6, 0.5], [0, 2.6, 2.34],
  ],
  power: [38, 60], top: [5.0, 2.3], lock: 0.6, hook: [0.83, -2.24],
};
export default unimog;
