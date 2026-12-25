import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { buildGear, buildRoof, CANS } from './cargo';
import { buildAxles, buildChassis, frontBumper, rearBumper, SPRING_X, SPRING_Y } from './chassis';
import { cabinHalf, EAVE, NOSE, ROOF, screenZ, TAIL } from './dims';
import spec from './spec';
import { wheel } from './wheel';

const pillar = (y: number): [number, number, number] => [cabinHalf(y) + 0.045, y, screenZ(y) + 0.045];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.555, half: 0.86 },
  rear: { z: TAIL, y: 0.555, half: 0.86 },
  spots: [0.5, 0.593, -2.07],
  roof: { y: ROOF - 0.004, front: -0.3, rear: 2.02, half: 0.7 },
  snorkel: [[0.88, 1.02, -1.0], [0.955, 1.02, -1.0], [0.955, 1.1, -0.76], pillar(1.24), pillar(1.5), pillar(1.88)],
  gutter: { x: cabinHalf(EAVE) + 0.02, y: EAVE + 0.012, front: -0.36, rear: 2.0 },
  antenna: [-0.72, 1.14, -1.02],
  tail: CANS,
};

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront: frontBumper,
  bumperRear: rearBumper,
  roof: buildRoof,
  gear: buildGear,
  mounts,
  glass: glassSoup, glassFrom: 1.15, glassTo: 1.68,
  wheel: (kit) => wheel(kit, spec.radius, spec.width),
  springX: SPRING_X, springY: SPRING_Y,
  axleMesh: buildAxles,
});
