import type { Spec } from '../types';

const fjcruiser: Spec = {
  id: 'fjcruiser', order: 5, name: 'Pebble', blurb: 'Chunky, cheerful and hard to see out of',
  paints: [
    { name: 'Sun yellow', main: 0xdfa52c, second: 0xf3ecdc },
    { name: 'Voodoo blue', main: 0x3677b4, second: 0xf3ecdc },
    { name: 'Brick', main: 0xad4630, second: 0xf3ecdc },
    { name: 'Sandstorm', main: 0xb9a27a, second: 0xf3ecdc },
    { name: 'Army green', main: 0x65704c, second: 0xeee4cd },
    { name: 'Graphite', main: 0x4d5561, second: 0xe4e0da },
  ],
  axle: 1.345, track: 0.8, radius: 0.41, width: 0.27, bump: 0.17, droop: 0.24,
  mass: 1950, com: [0.6, 0.04], half: 0.95, front: -2.21, rear: 2.38, roof: 1.86,
  hull: [
    [-0.9, 0.55, -2.02], [0.9, 0.55, -2.02], [-0.62, 0.55, -2.19], [0.62, 0.55, -2.19], [0, 0.55, -2.2], [-0.86, 0.54, 2.08], [0.86, 0.54, 2.08], [0, 0.54, 2.17],
    [-0.9, 0.47, -0.6], [0.9, 0.47, -0.6], [-0.9, 0.47, 0.6], [0.9, 0.47, 0.6], [0, 0.48, 0], [0, 0.5, -0.8], [0, 0.48, 0.7],
    [-0.84, 1.1, -1.8], [0.84, 1.1, -1.8], [-0.5, 1.12, -2.0], [0.5, 1.12, -2.0],
    [-0.74, 1.82, -0.4], [0.74, 1.82, -0.4], [-0.72, 1.82, 1.82], [0.72, 1.82, 1.82], [-0.78, 1.8, 0.7], [0.78, 1.8, 0.7],
    [-0.22, 0.75, 2.36], [-0.22, 1.54, 2.36], [0.42, 1.28, 2.14],
    [-0.56, 2.0, -0.2], [0.56, 2.0, -0.2], [-0.29, 1.97, 1.98], [0.54, 2.1, 1.56],
  ],
  power: [24, 34], top: [5.5, 2.5], lock: 0.6, hook: [0.68, -2.23],
};
export default fjcruiser;
