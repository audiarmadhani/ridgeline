import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { Mounts, Paint, Parts } from '../types';
import { buildBody } from './body';
import { buildGear, buildRack } from './cargo';
import { buildBumperFront, buildBumperRear, buildChassis } from './chassis';
import { buildFace } from './face';
import { EAVE, HALF, HOOD, hoodDrop, NOSE, PATCH, ROOF, screenZ, SPARE, TAIL, wide } from './shape';
import { buildWheel } from './wheel';

const pillar = (y: number): [number, number, number] => [wide(y) + 0.045, y, screenZ(y) + 0.02];

const mounts: Mounts = {
  front: { z: NOSE, y: 0.6, half: 0.84 },
  rear: { z: TAIL, y: 0.575, half: 0.84 },
  spots: [0.5, 0.633, -1.89],
  roof: { y: ROOF + 0.004, front: screenZ(EAVE) + 0.05, rear: 1.72, half: 0.7 },
  snorkel: [[wide(1.09), 1.09, -0.98], [HALF + 0.055, 1.09, -0.98], [HALF + 0.055, 1.14, -0.78], pillar(1.33), pillar(1.6), pillar(1.93)],
  gutter: { x: wide(EAVE) + 0.024, y: EAVE + 0.006, front: -0.38, rear: 1.72 },
  antenna: [-0.77, HOOD + hoodDrop(-1.0), -1.0],
  tail: PATCH,
};

export default (paint: Paint): Parts => {
  let panes: ReturnType<Parts['glass']>;
  return {
    body(kit) { panes = buildBody(kit, paint); buildFace(kit, paint); buildChassis(kit); },
    bumperFront: buildBumperFront, bumperRear: buildBumperRear, roof: buildRack, gear: buildGear, mounts,
    glass: () => panes, glassFrom: 1.25, glassTo: 1.76,
    wheel: (kit) => buildWheel(kit),
    spares: [{ position: new Vector3(...SPARE), rotation: new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0.15, 'YXZ')) }],
    springX: 0.295, springY: 0.65,
  };
};
