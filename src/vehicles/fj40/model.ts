import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { Mounts, Paint, Parts } from '../types';
import { buildBody } from './body';
import { buildCarrier, buildGear, buildRack, SPARE } from './cargo';
import { buildBumperFront, buildBumperRear, buildChassis } from './chassis';
import { buildFace } from './face';
import { cabin, EAVE, NOSE, screenZ, TAIL, WING_TOP } from './shape';
import { buildWheel } from './wheel';
import spec from './spec';

const pillar = (y: number): [number, number, number] => [cabin(Math.min(y, EAVE)) + 0.045, y, screenZ(y) + 0.005];

const mounts: Mounts = {
  front: { z: NOSE - 0.025, y: 0.59, half: 0.82 },
  spots: [0.58, 0.652, NOSE - 0.115],
  rear: { z: TAIL, y: 0.6, half: 0.79 },
  roof: { y: 1.935, front: -0.36, rear: 1.82, half: 0.735 },
  snorkel: [[0.8, 1.02, -0.98], [0.882, 1.022, -0.98], [0.885, 1.06, -0.76], pillar(1.33), pillar(1.6), pillar(2.03)],
  gutter: { x: cabin(EAVE) + 0.024, y: EAVE + 0.006, front: -0.32, rear: 1.68 },
  antenna: [-0.72, WING_TOP, -0.74],
  tail: [-0.43, 1.0, TAIL + 0.004],
};

export default (paint: Paint = spec.paints[0]): Parts => {
  let panes: ReturnType<Parts['glass']>;
  return {
    body(kit) { panes = buildBody(kit, paint); buildFace(kit, paint); buildChassis(kit); buildCarrier(kit); },
    bumperFront: buildBumperFront, bumperRear: buildBumperRear, roof: buildRack, gear: buildGear, mounts,
    glass: () => panes, glassFrom: 1.29, glassTo: 1.8,
    wheel: buildWheel,
    spares: [{ position: new Vector3(...SPARE), rotation: new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0.15, 'YXZ')) }],
    springX: 0.3, springY: 0.66,
  };
};
