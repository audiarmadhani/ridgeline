import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { bumperFront, bumperRear, gear, roof } from './bolted';
import { buildAxle, buildWheel } from './running';
import { at, flankX, QB, QR, SCUTTLE } from './shape';

/** Just outside the right windscreen pillar. */
const pillar = (z: number): [number, number, number] => { const [x, y] = at(z, QR); return [x + 0.036, y + 0.03, z - 0.012]; };
const [shoulder, belt] = at(-0.7, QB), wing = flankX(-0.7, 0.83);

const mounts: Mounts = {
  front: { z: -2.07, y: 0.46, half: 0.83 },
  rear: { z: 2.07, y: 0.42, half: 0.86 },
  spots: [0.46, 0.5, -2.17],
  roof: { y: 1.252, front: -0.1, rear: 0.98, half: 0.55 },
  snorkel: [[wing - 0.02, 0.83, -0.7], [wing + 0.05, 0.83, -0.7], [shoulder + 0.05, belt + 0.02, -0.7], pillar(SCUTTLE + 0.05), pillar(-0.42), pillar(-0.2), [0.6, 1.335, 0]],
  gutter: { x: 0.56, y: 1.235, front: -0.06, rear: 0.95 },
  antenna: [-0.76, at(-0.86, QB)[1] - 0.004, -0.86],
  tail: [0, 0.466, 2.15],
};

export default (paint: Paint): Parts => ({
  body: (kit) => buildBody(kit, paint),
  bumperFront, bumperRear, gear, mounts,
  roof: (kit, fitted) => roof(kit, paint.second, fitted),
  glass: glassSoup, glassFrom: 0.95, glassTo: 1.24,
  wheel: (kit) => buildWheel(kit, paint.second),
  // The shared leaf springs and dampers end up inside the tunnel between the wheels.
  springX: 0.14, springY: 0.5,
  axleMesh: buildAxle,
});
