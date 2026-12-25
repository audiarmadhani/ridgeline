import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { buildGear, buildRoof, TAIL_PATCH } from './cargo';
import { buildAxles, buildChassis, frontBumper, rearBumper, SPRING_X, SPRING_Y } from './chassis';
import { BELT, cabinHalf, EAVE, HALF, hoodDrop, NOSE, ROOF, screenZ, TAIL } from './dims';
import spec from './spec';
import { wheel } from './wheel';

const pillar = (y: number): [number, number, number] => [cabinHalf(y) + 0.036, y, screenZ(y) + 0.02];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.76, half: 0.9 },
  rear: { z: TAIL, y: 0.7, half: 0.9 },
  spots: [0.5, 0.911, -2.27],
  roof: { y: ROOF + 0.009, front: -0.53, rear: 2.12, half: 0.7 },
  snorkel: [[HALF, 1.345, -1.24], [HALF + 0.09, 1.345, -1.24], [HALF + 0.09, 1.4, -0.98], pillar(1.52), pillar(1.8), pillar(2.17)],
  gutter: { x: cabinHalf(EAVE) + 0.026, y: EAVE + 0.034, front: -0.53, rear: 2.14 },
  antenna: [-0.76, BELT + hoodDrop(-1.0), -1.0],
  tail: TAIL_PATCH,
};

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront: (kit) => frontBumper(kit, paint),
  bumperRear: (kit) => rearBumper(kit, paint),
  roof: buildRoof,
  gear: buildGear,
  mounts,
  glass: glassSoup, glassFrom: 1.46, glassTo: 2.0,
  wheel: (kit) => wheel(kit, spec.radius, spec.width),
  springX: SPRING_X, springY: SPRING_Y,
  axleMesh: buildAxles,
});
