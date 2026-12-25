import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { hex } from '../../look/palette';
import { buildBoards, buildBody, glassSoup } from '../../truck/body';
import { buildCargo, buildRack, buildSpareMount } from '../../truck/cargo';
import { buildChassis, buildFrontBumper, buildRearBumper } from '../../truck/chassis';
import { BELT, cabinHalf, EAVE, HALF, NOSE, rearZ, screenZ, TAIL } from '../../truck/dims';
import type { P3 } from '../../truck/geo';
import { wagonStripe } from '../../truck/material';
import { buildWheel } from '../../truck/wheel';
import type { Paint, Parts } from '../types';

const SPARE = new Vector3(0.12, 1.06, TAIL + 0.2);
/** Along the windscreen pillar. */
const pillar = (y: number): P3 => [cabinHalf(y) + 0.035, y, screenZ(y) + 0.02];

export default (paint: Paint): Parts => ({
  body(kit) { buildBody(kit, { paint: paint.main, roof: paint.second }); buildChassis(kit); buildSpareMount(kit, SPARE.x, SPARE.y, TAIL - 0.01); },
  bumperFront: buildFrontBumper, bumperRear: buildRearBumper,
  roof(kit, { lamps }) { buildRack(kit, lamps === 'none' || lamps === 'spots'); buildCargo(kit); },
  gear: buildBoards,
  glass: glassSoup, glassFrom: 1.28, glassTo: 1.9,
  wheel: (kit, spare) => buildWheel(kit, { spare }),
  spares: [{ position: SPARE, rotation: new Quaternion().setFromEuler(new Euler(0, -Math.PI / 2, 0.2, 'YXZ')) }],
  springX: 0.43, springY: 0.7,
  stripe: hex.paintRed, stripeNode: wagonStripe,
  mounts: {
    front: { z: NOSE, y: 0.63, half: 0.82 }, spots: [0.68, 0.705, -2.08], rear: { z: TAIL, y: 0.62, half: HALF },
    roof: { y: EAVE + 0.1, front: screenZ(EAVE), rear: rearZ(EAVE), half: cabinHalf(EAVE) },
    snorkel: [[0.8, 1.14, -1.2], [0.895, 1.14, -1.2], [0.9, 1.2, -0.98], pillar(1.32), pillar(1.62), pillar(2.0)],
    gutter: { x: cabinHalf(EAVE) + 0.01, y: EAVE + 0.02, front: -0.4, rear: 2.0 },
    antenna: [-0.77, BELT - 0.03, -1.05], tail: [-0.6, 1.0, TAIL + 0.03],
  },
});
