import type { Spec } from '../types';

const broncoclassic: Spec = {
  id: 'broncoclassic', order: 8, name: "Buckskin '72", blurb: 'Small, square and light on its feet',
  paints: [
    { name: 'Marigold', main: 0xd39a35, second: 0xf1e8d6 },
    { name: 'Poppy', main: 0xc65a2e, second: 0xf1e8d6 },
    { name: 'Lagoon', main: 0x5f97a0, second: 0xf1e8d6 },
    { name: 'Avocado', main: 0x76814c, second: 0xf1e8d6 },
    { name: 'Brick', main: 0x9b3d30, second: 0xf1e8d6 },
    { name: 'Midnight', main: 0x3f5670, second: 0xe9e0d0 },
  ],
  axle: 1.17, track: 0.7, radius: 0.4, width: 0.25, bump: 0.15, droop: 0.22,
  mass: 1600, com: [0.56, 0.03], half: 0.87, front: -1.94, rear: 2.18, roof: 1.85,
  hull: [
    [-0.84, 0.52, -1.87], [0.84, 0.52, -1.87], [0, 0.51, -1.93], [-0.84, 0.52, 1.93], [0.84, 0.52, 1.93], [0, 0.48, 2.0], [0.23, 0.72, 2.18],
    [-0.81, 0.51, -0.58], [0.81, 0.51, -0.58], [-0.81, 0.51, 0.58], [0.81, 0.51, 0.58], [0, 0.475, 0], [0, 0.52, -0.5], [0, 0.55, 0.5],
    [-0.82, 1.1, -1.75], [0.82, 1.1, -1.75], [-0.74, 1.84, -0.44], [0.74, 1.84, -0.44], [-0.74, 1.84, 1.78], [0.74, 1.84, 1.78], [-0.76, 1.84, 0.7], [0.76, 1.84, 0.7],
    [-0.27, 2.14, -0.48], [0.33, 2.28, 0.38], [0.23, 1.5, 2.17],
  ],
  power: [26, 36], top: [5.7, 2.5], lock: 0.66, hook: [0.57, -1.96],
};
export default broncoclassic;
