import type { Spec } from '../types';

const gclass: Spec = {
  id: 'gclass', order: 1, name: 'Alpen', blurb: 'Square, steady and hard to upset',
  paints: [
    { name: 'Lichen', main: 0x6f8262, second: 0x6f8262 },
    { name: 'Desert sand', main: 0xc2a274, second: 0xe9dcc0 },
    { name: 'Lake blue', main: 0x55748c, second: 0x55748c },
    { name: 'Brick', main: 0x9c4a3a, second: 0xeadcc4 },
    { name: 'Chalk', main: 0xe6dcc8, second: 0xe6dcc8 },
    { name: 'Night green', main: 0x3f5648, second: 0xd8ccb0 },
  ],
  axle: 1.425, track: 0.73, radius: 0.4, width: 0.25, bump: 0.19, droop: 0.25,
  mass: 2100, com: [0.64, 0.06], half: 0.87, front: -2.21, rear: 2.3, roof: 1.95,
  hull: [
    [-0.8, 0.54, -2.18], [0.8, 0.54, -2.18], [0, 0.54, -2.21], [-0.8, 0.52, 2.2], [0.8, 0.52, 2.2], [0, 0.52, 2.2],
    [-0.85, 0.49, -0.7], [0.85, 0.49, -0.7], [-0.85, 0.49, 0.7], [0.85, 0.49, 0.7], [0, 0.47, 0], [0, 0.47, -0.7], [0, 0.48, 0.7],
    [-0.79, 1.17, -2.05], [0.79, 1.17, -2.05], [-0.72, 1.93, -0.52], [0.72, 1.93, -0.52], [-0.72, 1.93, 2.02], [0.72, 1.93, 2.02], [-0.72, 1.93, 0.75], [0.72, 1.93, 0.75],
    [0.17, 1.0, 2.42], [-0.42, 0.72, 2.44], [-0.68, 2.03, -0.45], [0.82, 2.08, -0.3], [-0.68, 2.03, 1.95], [0.82, 2.08, 1.9],
  ],
  power: [28, 42], top: [5.6, 2.5], lock: 0.6, hook: [0.62, -2.25],
};
export default gclass;
