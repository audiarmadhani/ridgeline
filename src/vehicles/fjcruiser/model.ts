import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { Mounts, Paint, Parts } from '../types';
import { buildBody } from './body';
import { buildCarrier, buildGear, buildRoof, CAN, SPARE } from './cargo';
import { buildAxles, buildBumperFront, buildBumperRear, buildChassis, SPRING_X, SPRING_Y } from './chassis';
import { buildFace } from './face';
import { cabin, EAVE, fall, NOSE, screenZ, TAIL } from './shape';
import spec from './spec';
import { buildWheel } from './wheel';

const pillar = (y: number): [number, number, number] => [cabin(Math.min(y, EAVE)) + 0.05, y, screenZ(Math.min(y, EAVE)) + 0.02];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.66, half: 0.85 },
  rear: { z: TAIL, y: 0.6, half: 0.84 },
  spots: [0.27, 0.838, -2.15],
  roof: { y: 1.836, front: -0.42, rear: 1.88, half: 0.74 },
  snorkel: [[0.878, 1.1, -0.8], [0.935, 1.1, -0.8], [0.935, 1.18, -0.72], pillar(1.34), pillar(1.6), pillar(1.93)],
  gutter: { x: cabin(EAVE) + 0.03, y: EAVE + 0.045, front: -0.36, rear: 1.8 },
  antenna: [-0.77, 1.196 + fall(-0.95), -0.95],
  tail: CAN,
};

export default (paint: Paint = spec.paints[0]): Parts => {
  let panes: ReturnType<Parts['glass']>;
  return {
    body(kit) { panes = buildBody(kit, paint); buildFace(kit, paint); buildChassis(kit); buildCarrier(kit); },
    bumperFront: buildBumperFront, bumperRear: buildBumperRear, roof: buildRoof, gear: buildGear, mounts,
    glass: () => panes, glassFrom: 1.25, glassTo: 1.67,
    wheel: buildWheel,
    spares: [{ position: new Vector3(...SPARE), rotation: new Quaternion().setFromEuler(new Euler(0.26, -Math.PI / 2, 0, 'YXZ')) }],
    springX: SPRING_X, springY: SPRING_Y,
    axleMesh: buildAxles,
  };
};
