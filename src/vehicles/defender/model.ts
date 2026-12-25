import { Quaternion, Vector3 } from 'three/webgpu';
import type { Mounts, Paint, Parts } from '../types';
import { buildBody, glassSoup } from './body';
import { buildGear, buildRoof, CANS } from './cargo';
import { buildAxles, buildChassis, frontBumper, rearBumper, SPRING_X, SPRING_Y } from './chassis';
import { cabinHalf, NOSE, ROOF, screenZ, TAIL } from './dims';
import spec from './spec';
import { wheel } from './wheel';

const pillar = (y: number, out = 0.045): [number, number, number] => [cabinHalf(y) + out, y, screenZ(y) + 0.085];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.6, half: 0.93 },
  rear: { z: TAIL, y: 0.59, half: 0.93 },
  spots: [0.4, 0.657, -2.35],
  roof: { y: ROOF, front: -0.5, rear: 2.2, half: 0.78 },
  snorkel: [[0.93, 1.16, -1.13], [1.02, 1.16, -1.13], [1.02, 1.2, -0.98], pillar(1.33), pillar(1.62), pillar(2.05, 0.065)],
  gutter: { x: cabinHalf(1.84) + 0.022, y: 1.862, front: -0.5, rear: 2.15 },
  antenna: [-0.85, 1.202, -1.15],
  tail: CANS,
};

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront: frontBumper,
  bumperRear: rearBumper,
  roof: buildRoof,
  gear: buildGear,
  mounts,
  glass: glassSoup, glassFrom: 1.25, glassTo: 1.78,
  wheel: (kit) => wheel(kit, spec.radius, spec.width),
  spares: [{ position: new Vector3(0.2, 1.0, TAIL + 0.165), rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2) }],
  springX: SPRING_X, springY: SPRING_Y,
  axleMesh: buildAxles,
});
