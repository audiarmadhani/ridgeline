import type { Spec } from '../types';

const gmodern: Spec = {
  id: 'gmodern', order: 6, name: 'Alpen Tall', blurb: 'Wide, tall and sure of itself',
  paints: [
    { name: 'Deep sea blue', main: 0x2c5a94, second: 0x2c5a94 },
    { name: 'Matte olive', main: 0x5d6243, second: 0x5d6243 },
    { name: 'Dune', main: 0xc7a570, second: 0x2a2830 },
    { name: 'Signal copper', main: 0xc4622f, second: 0xc4622f },
    { name: 'Glacier', main: 0xdfe0dd, second: 0x2a2830 },
    { name: 'Dark cherry', main: 0x7c2c34, second: 0x7c2c34 },
  ],
  axle: 1.445, track: 0.835, radius: 0.46, width: 0.3, bump: 0.18, droop: 0.25,
  mass: 2600, com: [0.7, 0.05], half: 1.01, front: -2.33, rear: 2.38, roof: 2.09,
  hull: [
    [-0.8, 0.66, -2.28], [0.8, 0.66, -2.28], [0, 0.62, -2.3], [-0.9, 0.64, 2.32], [0.9, 0.64, 2.32], [0, 0.62, 2.34],
    [-0.97, 0.58, -0.7], [0.97, 0.58, -0.7], [-0.97, 0.53, 0.52], [0.97, 0.53, 0.52], [0, 0.6, 0], [0, 0.62, -0.7], [0, 0.6, 0.7],
    [-0.84, 1.37, -2.14], [0.84, 1.37, -2.14], [-0.78, 2.07, -0.55], [0.78, 2.07, -0.55], [-0.78, 2.07, 2.14], [0.78, 2.07, 2.14], [-0.78, 2.07, 0.8], [0.78, 2.07, 0.8],
    [0.22, 1.15, 2.53], [-0.7, 2.24, -0.35], [0.7, 2.24, -0.35], [-0.7, 2.24, 2.0], [0.7, 2.24, 2.0],
  ],
  power: [30, 42], top: [5.7, 2.5], lock: 0.55, hook: [0.81, -2.35],
};
export default gmodern;
