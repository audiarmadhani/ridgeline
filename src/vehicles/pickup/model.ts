import { Quaternion, Vector3 } from 'three/webgpu';
import type { P3 } from '../../truck/geo';
import type { Paint, Parts } from '../types';
import { buildBody, glass } from './body';
import { buildChassis, bumperFront, bumperRear } from './chassis';
import { BELT, cabHalf, EAVE, FLOOR, NOSE, rearZ, screenZ, TAIL, WIDTH } from './dims';
import { gear } from './load';
import { wheel } from './wheel';

const pillar = (y: number): P3 => [cabHalf(y) + 0.035, y, screenZ(y) + 0.02];

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, paint); buildChassis(kit); },
  bumperFront, bumperRear, gear,
  glass, glassFrom: 1.4, glassTo: 1.9,
  wheel: (kit, spare) => wheel(kit, spare, paint.second),
  spares: [{ position: new Vector3(-0.12, FLOOR + 0.012 + WIDTH / 2, 1.46), rotation: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2) }],
  springX: 0.42, springY: 0.62,
  mounts: {
    front: { z: NOSE, y: 0.77, half: 0.91 }, spots: [0.5, 0.862, -2.48], rear: { z: TAIL, y: 0.72, half: 0.93 },
    roof: { y: EAVE + 0.115, front: screenZ(EAVE) - 0.02, rear: rearZ(EAVE), half: cabHalf(EAVE) },
    snorkel: [[0.86, 1.235, -1.25], [0.965, 1.235, -1.25], [0.965, 1.27, -1.02], pillar(1.43), pillar(1.7), pillar(2.08)],
    gutter: { x: cabHalf(EAVE) + 0.024, y: EAVE, front: -0.44, rear: 0.28 },
    antenna: [-0.855, BELT - 0.012, -1.06], tail: [-0.43, 0.9, TAIL + 0.004],
  },
});
