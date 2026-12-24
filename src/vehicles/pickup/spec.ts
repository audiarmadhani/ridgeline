import type { Spec } from '../types';

const A = 1.61, NOSE = -A - 0.92, TAIL = A + 1.2;

const pickup: Spec = {
  id: 'pickup', order: 3, name: 'Highboy Pickup', blurb: 'Long, lazy and strong, with room for the firewood',
  paints: [
    { name: 'Faded teal', main: 0x3f8d8a, second: 0xf2e6cf }, { name: 'Barn red', main: 0xa8432f, second: 0xf2e6cf }, { name: 'Harvest gold', main: 0xc9932f, second: 0xf5ecdc },
    { name: 'Pasture', main: 0x64784a, second: 0xeadfc0 }, { name: 'Saddle', main: 0x74503a, second: 0xdcbf92 }, { name: 'Dusk blue', main: 0x3c5877, second: 0xe4e2de },
  ],
  axle: A, track: 0.79, radius: 0.43, width: 0.27, bump: 0.2, droop: 0.24,
  mass: 2300, com: [0.72, -0.1], half: 0.95, front: NOSE, rear: TAIL, roof: 2.02,
  hull: [
    [-0.9, 0.67, NOSE + 0.08], [0.9, 0.67, NOSE + 0.08], [0, 0.66, NOSE], [-0.88, 0.66, TAIL], [0.88, 0.66, TAIL], [0, 0.64, TAIL],
    [-0.9, 0.7, -A + 0.62], [0.9, 0.7, -A + 0.62], [-0.9, 0.7, -0.2], [0.9, 0.7, -0.2], [-0.9, 0.72, A - 0.62], [0.9, 0.72, A - 0.62], [-0.9, 0.74, A + 0.62], [0.9, 0.74, A + 0.62],
    [0, 0.48, -0.1], [0, 0.6, -0.85], [0, 0.6, 0.6],
    [-0.88, 1.34, NOSE + 0.12], [0.88, 1.34, NOSE + 0.12], [-0.82, 1.96, -0.42], [0.82, 1.96, -0.42], [-0.82, 1.96, 0.3], [0.82, 1.96, 0.3],
    [-0.93, 1.4, 0.45], [0.93, 1.4, 0.45], [-0.93, 1.4, A], [0.93, 1.4, A], [-0.93, 1.4, TAIL - 0.1], [0.93, 1.4, TAIL - 0.1], [-0.7, 2.1, 0.46], [0.7, 2.1, 0.46],
  ],
  power: [32, 42], top: [5.7, 2.4], lock: 0.6, hook: [0.7, NOSE - 0.02],
};
export default pickup;
