import type { P3 } from '../../truck/geo';
import type { Paint, Parts } from '../types';
import { buildBody } from './body';
import { axleMesh, bumperFront, bumperRear } from './chassis';
import { EAVE, NOSE, screenZ, shape, side, TAIL } from './dims';
import { gear, roof } from './load';
import { wheel } from './wheel';
import spec from './spec';

const pillar = (y: number): P3 => { const h = Math.min(y, EAVE), z = screenZ(h); return [side(h, z) + 0.045, y, z + 0.005]; };
const wing = shape(0.8, 1.28, -1.45);

export default (paint: Paint = spec.paints[0]): Parts => {
  let panes: ReturnType<Parts['glass']>;
  return {
    body(kit) { panes = buildBody(kit, paint); },
    bumperFront, bumperRear, roof, gear, wheel, axleMesh,
    glass: () => panes, glassFrom: 1.33, glassTo: 1.78,
    springX: 0.4, springY: 0.565, // the rig's leaf springs all but vanish: flat strips in the subframe, with upright dampers beside them
    mounts: {
      front: { z: NOSE - 0.01, y: 0.685, half: 0.9 }, rear: { z: TAIL + 0.02, y: 0.685, half: 0.9 }, spots: [0.5, 0.79, -2.62],
      roof: { y: 1.872, front: -0.46, rear: 0.95, half: 0.6 },
      snorkel: [[0.94, 1.14, -1.42], [1.035, 1.14, -1.42], [1.03, 1.2, -1.22], pillar(1.38), pillar(1.6), pillar(1.96)],
      gutter: { x: side(EAVE, 0.3) + 0.012, y: EAVE + 0.004, front: -0.38, rear: 0.95 },
      antenna: [-wing[0], wing[1] - 0.002, wing[2]], tail: [-0.5, 0.83, shape(0.5, 0.95, TAIL)[2] + 0.014],
    },
  };
};
