import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { buildGear, buildRoof, CAN } from './cargo';
import { buildAxles, buildChassis, frontBumper, rearBumper, SPRING_X, SPRING_Y } from './chassis';
import { BELT, cabinHalf, EAVE, hoodDrop, NOSE, ROOF, screenZ, TAIL } from './dims';
import spec from './spec';
import { wheel } from './wheel';

const pillar = (y: number): [number, number, number] => [cabinHalf(y) + 0.036, y, screenZ(y) + 0.02];

const mounts: Mounts = {
  front: { z: NOSE - 0.02, y: 0.61, half: 0.9 },
  rear: { z: TAIL, y: 0.62, half: 0.9 },
  spots: [0.5, 0.692, -2.31],
  roof: { y: ROOF + 0.01, front: -0.43, rear: 2.16, half: 0.7 },
  snorkel: [[0.935, 1.12, -1.15], [1.01, 1.12, -1.15], [1.01, 1.19, -0.98], pillar(1.32), pillar(1.6), pillar(1.97)],
  gutter: { x: cabinHalf(EAVE) + 0.014, y: EAVE + 0.02, front: -0.45, rear: 2.2 },
  antenna: [-0.84, BELT + hoodDrop(-1.0), -1.0],
  tail: CAN,
};

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront: frontBumper,
  bumperRear: rearBumper,
  roof: buildRoof,
  gear: buildGear,
  mounts,
  glass: glassSoup, glassFrom: 1.24, glassTo: 1.78,
  wheel: (kit) => wheel(kit, spec.radius, spec.width),
  springX: SPRING_X, springY: SPRING_Y,
  axleMesh: buildAxles,
});
