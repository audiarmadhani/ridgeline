import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { buildGear, buildRoof } from './cargo';
import { buildAxles, buildChassis, frontBumper, rearBumper, SPRING_X, SPRING_Y } from './chassis';
import { cabinHalf, EAVE, HALF, HOOD, hoodDrop, NOSE, PATCH, ROOF, screenZ, SPARE, TAIL, WING } from './dims';
import { wheel } from './wheel';

const pillar = (y: number): [number, number, number] => [cabinHalf(y) + 0.04, y, screenZ(y) + 0.05];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.69, half: WING - 0.01 },
  rear: { z: TAIL, y: 0.59, half: HALF },
  spots: [0.5, 0.795, -2.09],
  roof: { y: ROOF, front: screenZ(EAVE) + 0.03, rear: 1.84, half: 0.7 },
  snorkel: [[WING, 1.183, -0.98], [WING + 0.065, 1.187, -0.98], [WING + 0.05, 1.24, -0.8], pillar(1.4), pillar(1.62), pillar(1.94)],
  gutter: { x: cabinHalf(EAVE) + 0.022, y: EAVE + 0.01, front: -0.36, rear: 1.8 },
  antenna: [-0.8, HOOD + hoodDrop(-1.05), -1.05],
  tail: PATCH,
};

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront: frontBumper, bumperRear: rearBumper, roof: buildRoof, gear: buildGear, mounts,
  glass: glassSoup, glassFrom: 1.28, glassTo: 1.8,
  wheel: (kit) => wheel(kit),
  spares: [{ position: new Vector3(...SPARE), rotation: new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0.2, 'YXZ')) }],
  springX: SPRING_X, springY: SPRING_Y,
  axleMesh: buildAxles,
});
