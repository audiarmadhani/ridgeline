import type { Spec } from '../types';

const bronco: Spec = {
  id: 'bronco', order: 9, name: 'Buckskin', blurb: 'Broad shoulders, big tyres, always keen',
  paints: [
    { name: 'Ember orange', main: 0xd8602a, second: 0x2b2930 },
    { name: 'Harbour blue', main: 0x7f98a6, second: 0x2b2930 },
    { name: 'Cactus', main: 0x8a9a80, second: 0x2b2930 },
    { name: 'Signal yellow', main: 0xdba531, second: 0x2b2930 },
    { name: 'Oxide red', main: 0xa23b30, second: 0xe9e0d0 },
    { name: 'Bone', main: 0xe6dcc8, second: 0x2b2930 },
  ],
  axle: 1.275, track: 0.82, radius: 0.45, width: 0.3, bump: 0.16, droop: 0.25,
  mass: 2150, com: [0.58, 0.02], half: 0.99, front: -2.18, rear: 2.33, roof: 1.87,
  hull: [
    [-0.93, 0.61, -2.0], [0.93, 0.61, -2.0], [-0.6, 0.61, -2.15], [0.6, 0.61, -2.15], [0, 0.6, -2.16], [-0.92, 0.53, 1.98], [0.92, 0.53, 1.98], [0, 0.52, 2.1], [0.17, 0.71, 2.31],
    [-0.93, 0.54, -0.55], [0.93, 0.54, -0.55], [-0.93, 0.54, 0.53], [0.93, 0.54, 0.53], [0, 0.53, 0], [0, 0.57, -0.6], [0, 0.55, 0.55], [0, 0.58, -1.65],
    [-0.9, 1.2, -1.95], [0.9, 1.2, -1.95], [-0.72, 1.85, -0.46], [0.72, 1.85, -0.46], [-0.72, 1.85, 1.86], [0.72, 1.85, 1.86], [-0.75, 1.85, 0.7], [0.75, 1.85, 0.7],
    [-0.6, 2.03, -0.18], [0.6, 2.03, -0.18], [0.05, 2.18, 1.4], [0.17, 1.59, 2.3],
  ],
  power: [31, 39], top: [5.7, 2.6], lock: 0.6, hook: [0.69, -2.2],
};
export default bronco;
