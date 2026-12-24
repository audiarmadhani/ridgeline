import type { Spec } from '../types';

const lc250: Spec = {
  id: 'lc250', order: 14, name: 'Long Way Home', blurb: 'Round eyes, square shoulders, in no hurry',
  paints: [
    { name: 'Trail dust', main: 0xc0a47a, second: 0xdedbd4 },
    { name: 'Heritage blue', main: 0x6c93a6, second: 0xe2ded4 },
    { name: 'Terracotta', main: 0xa85a40, second: 0xe0d6c4 },
    { name: 'Granite', main: 0x6d6b6e, second: 0x6d6b6e },
    { name: 'Moss', main: 0x5f6d55, second: 0xd9d3c4 },
    { name: 'Glacier', main: 0xe4e0d8, second: 0x3a383f },
  ],
  axle: 1.425, track: 0.835, radius: 0.42, width: 0.26, bump: 0.17, droop: 0.23,
  mass: 2300, com: [0.6, 0.05], half: 0.98, front: -2.36, rear: 2.48, roof: 1.9,
  hull: [
    [-0.62, 0.48, -2.25], [0.62, 0.48, -2.25], [0, 0.48, -2.26], [-0.7, 0.62, -2.35], [0.7, 0.62, -2.35], [-0.94, 0.52, -2.08], [0.94, 0.52, -2.08],
    [-0.75, 0.53, 2.44], [0.75, 0.53, 2.44], [0, 0.53, 2.44], [-0.95, 0.55, 2.3], [0.95, 0.55, 2.3],
    [-0.94, 0.49, -0.7], [0.94, 0.49, -0.7], [-0.94, 0.49, 0.7], [0.94, 0.49, 0.7], [0, 0.48, 0], [0, 0.48, -0.7], [0, 0.48, 0.7],
    [-0.84, 1.13, -2.1], [0.84, 1.13, -2.1], [-0.72, 1.87, -0.44], [0.72, 1.87, -0.44], [-0.72, 1.87, 2.2], [0.72, 1.87, 2.2], [-0.72, 1.87, 0.9], [0.72, 1.87, 0.9],
    [-0.87, 1.2, 2.33], [0.87, 1.2, 2.33], [-0.62, 2.02, -0.2], [0.62, 2.02, -0.2], [-0.62, 2.02, 1.9], [0.62, 2.02, 1.9],
  ],
  power: [28, 38], top: [5.7, 2.5], lock: 0.6, hook: [0.64, -2.39],
};
export default lc250;
