import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { buildGear, buildRoof, CANS } from './cargo';
import { buildAxles, buildChassis, frontBumper, rearBumper, SPRING_X, SPRING_Y } from './chassis';
import { BELT, cabinHalf, EAVE, HALF, hoodDrop, NOSE, ROOF, screenZ, TAIL } from './dims';
import spec from './spec';
import { wheel } from './wheel';

const pillar = (y: number): [number, number, number] => [cabinHalf(y) + 0.036, y, screenZ(y) + 0.02];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.62, half: HALF }, spots: [0.66, 0.688, -2.12],
  rear: { z: TAIL, y: 0.57, half: HALF },
  roof: { y: ROOF + 0.011, front: -0.52, rear: 2.0, half: 0.66 },
  snorkel: [[HALF, 1.15, -1.22], [HALF + 0.09, 1.15, -1.22], [HALF + 0.09, 1.2, -0.98], pillar(1.32), pillar(1.62), pillar(2.02)],
  gutter: { x: cabinHalf(EAVE) + 0.026, y: EAVE + 0.034, front: -0.53, rear: 2.03 },
  antenna: [-0.71, BELT + hoodDrop(-1.0), -1.0],
  tail: CANS,
};

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront: frontBumper,
  bumperRear: rearBumper,
  roof: buildRoof,
  gear: buildGear,
  mounts,
  glass: glassSoup, glassFrom: 1.25, glassTo: 1.85,
  wheel: (kit) => wheel(kit, spec.radius, spec.width),
  springX: SPRING_X, springY: SPRING_Y,
  axleMesh: buildAxles,
});
