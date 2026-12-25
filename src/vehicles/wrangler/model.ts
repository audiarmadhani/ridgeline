import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { P3 } from '../../truck/geo';
import type { Mounts, Paint, Parts } from '../types';
import { buildBody } from './body';
import { buildCarrier, buildGear, buildRoof, SPARE } from './cargo';
import { buildBumperFront, buildBumperRear, buildChassis } from './chassis';
import { buildFace } from './face';
import { cabin, EAVE, FLARE_TOP, NOSE, screenZ, TAIL } from './shape';
import { buildWheel } from './wheel';
import spec from './spec';

const pillar = (y: number): P3 => [cabin(Math.min(y, EAVE)) + 0.045, y, screenZ(y) - 0.005];

const mounts: Mounts = {
  front: { z: NOSE - 0.065, y: 0.645, half: 0.82 },
  rear: { z: TAIL, y: 0.615, half: 0.8 },
  spots: [0.5, 0.745, -1.86],
  roof: { y: EAVE + 0.07, front: screenZ(EAVE) - 0.02, rear: 1.62, half: cabin(EAVE) + 0.004 },
  snorkel: [[0.69, 1.145, -1.05], [0.845, 1.145, -1.05], [0.85, 1.19, -0.76], pillar(1.35), pillar(1.6), pillar(1.95)],
  gutter: { x: cabin(EAVE) + 0.018, y: EAVE - 0.006, front: -0.36, rear: 1.56 },
  antenna: [-0.8, FLARE_TOP - 0.002, -0.98],
  tail: [-0.45, 0.885, TAIL + 0.012],
};

export default (paint: Paint = spec.paints[0]): Parts => {
  let panes: ReturnType<Parts['glass']>;
  return {
    body(kit) { panes = buildBody(kit, paint); buildFace(kit, paint); buildChassis(kit); buildCarrier(kit); },
    bumperFront: buildBumperFront, bumperRear: buildBumperRear, roof: buildRoof, gear: buildGear, mounts,
    glass: () => panes, glassFrom: 1.3, glassTo: 1.76,
    wheel: buildWheel,
    spares: [{ position: new Vector3(...SPARE), rotation: new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0.15, 'YXZ')) }],
    springX: 0.325, springY: 0.68,
  };
};
