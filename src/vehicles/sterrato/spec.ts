import type { Spec } from '../types';

const sterrato: Spec = {
  id: 'sterrato', order: 7, name: 'Tempesta', blurb: 'A supercar on tiptoe, low, wide and very much lost',
  paints: [
    { name: 'Verde Khaki', main: 0x9a9858, second: 0xe8833a },
    { name: 'Burnt Orange', main: 0xc9642f, second: 0xf1e6d0 },
    { name: 'Chalk', main: 0xe6dfd0, second: 0xc2452f },
    { name: 'Lake Blue', main: 0x6f95ab, second: 0xf3d999 },
    { name: 'Sand Yellow', main: 0xd9a63d, second: 0x37343f },
    { name: 'Graphite', main: 0x62606d, second: 0xe0a53c },
  ],
  axle: 1.31, track: 0.775, radius: 0.36, width: 0.25, bump: 0.15, droop: 0.2,
  mass: 1600, com: [0.46, 0.12], half: 0.98, front: -2.26, rear: 2.21, roof: 1.27,
  hull: [
    [0, 0.29, -2.2], [-0.45, 0.29, -2.14], [0.45, 0.29, -2.14], [-0.79, 0.3, -1.95], [0.79, 0.3, -1.95], [0, 0.27, -1.85],
    [-0.86, 0.27, -0.76], [0.86, 0.27, -0.76], [-0.88, 0.26, 0], [0.88, 0.26, 0], [-0.86, 0.27, 0.76], [0.86, 0.27, 0.76],
    [0, 0.285, -0.7], [0, 0.285, 0], [0, 0.285, 0.7], [0, 0.27, 1.85],
    [0, 0.32, 2.16], [-0.8, 0.34, 2.03], [0.8, 0.34, 2.03], [-0.76, 0.9, 2.08], [0.76, 0.9, 2.08], [0, 1, 2.18],
    [-0.62, 0.66, -2.05], [0.62, 0.66, -2.05], [0, 0.74, -2.24], [-0.82, 0.96, -1.31], [0.82, 0.96, -1.31], [-0.86, 1, 1.31], [0.86, 1, 1.31],
    [-0.53, 1.22, 0], [0.53, 1.22, 0], [-0.56, 1.2, 0.85], [0.56, 1.2, 0.85], [0, 1.6, 0.2], [0, 1.6, 0.9],
  ],
  power: [30, 36], top: [6.4, 2.6], lock: 0.6, hook: [0.47, -2.24],
};
export default sterrato;
