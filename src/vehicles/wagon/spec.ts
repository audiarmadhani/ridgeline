import type { Spec } from '../types';

const wagon: Spec = {
  id: 'wagon', order: 0, name: 'Trail Wagon', blurb: 'The all-rounder, packed for a month away',
  paints: [
    { name: 'Lake blue', main: 0x4f8fc4, second: 0xf2e6cf }, { name: 'Moss', main: 0x6b7f4e, second: 0xf2e6cf }, { name: 'Sand', main: 0xc9a672, second: 0xf5ecdc },
    { name: 'Brick', main: 0xb24a36, second: 0xf2e6cf }, { name: 'Night', main: 0x3a4257, second: 0xcfd3da },
  ],
  comes: { snorkel: true, flag: true },
  axle: 1.375, track: 0.765, radius: 0.4, width: 0.27, bump: 0.21, droop: 0.24,
  mass: 2150, com: [0.66, 0.08], half: 0.88, front: -2.12, rear: 2.3, roof: 2.0,
  hull: [
    [-0.8, 0.52, -2.12], [0.8, 0.52, -2.12], [0, 0.5, -2.15], [-0.8, 0.55, 2.3], [0.8, 0.55, 2.3], [0, 0.55, 2.35],
    [-0.88, 0.5, -0.6], [0.88, 0.5, -0.6], [-0.88, 0.5, 0.6], [0.88, 0.5, 0.6], [0, 0.46, 0], [0, 0.44, -0.7], [0, 0.44, 0.7],
    [-0.85, 1.15, -1.95], [0.85, 1.15, -1.95], [-0.72, 1.95, -0.5], [0.72, 1.95, -0.5], [-0.72, 1.95, 2.1], [0.72, 1.95, 2.1], [-0.72, 1.95, 0.8], [0.72, 1.95, 0.8],
    [0, 2.3, -0.5], [0, 2.3, 1.8],
  ],
  power: [26, 38], top: [5.6, 2.5], lock: 0.62, hook: [0.62, -2.2],
};
export default wagon;
