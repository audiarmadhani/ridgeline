import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { P3 } from '../../truck/geo';
import type { Paint, Parts } from '../types';
import { buildBed, buildGear } from './bed';
import { buildCab, buildRoofGear, glass } from './cab';
import { BED1, HALF, shapeCab } from './dims';
import { buildAxle, buildBumperFront, buildBumperRear, buildFrame } from './frame';
import { buildWheel } from './wheel';

const SPARE: P3 = [-0.36, 1.55, 0.235];
/** Along the windscreen pillar. */
const pillar = (y: number): P3 => { const [x, , z] = shapeCab(HALF, y, -1.17); return [x + 0.04, y, z]; };

/** The second colour is the canvas. */
export default (paint: Paint): Parts => {
  const skin = { color: paint.main, gloss: 0.5 };
  return {
    body(kit) { buildCab(kit, skin); buildBed(kit, skin, { color: paint.second, crease: 60 }); buildFrame(kit, SPARE); },
    bumperFront: buildBumperFront, bumperRear: buildBumperRear, roof: buildRoofGear, gear: buildGear,
    glass, glassFrom: 1.58, glassTo: 2.12,
    wheel: buildWheel,
    spares: [{ position: new Vector3(...SPARE), rotation: new Quaternion().setFromEuler(new Euler(0.2, Math.PI / 2, 0, 'YXZ')) }],
    springX: 0.3, springY: 1.04, // the shared leaf packs tuck in below the frame rails; the coils are part of the axle
    axleMesh: buildAxle,
    mounts: {
      front: { z: -2.08, y: 0.82, half: 0.88 }, spots: [0.34, 0.908, -2.19], rear: { z: BED1 - 0.04, y: 0.88, half: 0.92 },
      roof: { y: 2.327, front: -1.0, rear: -0.06, half: 0.72 },
      snorkel: [[0.86, 1.4, -1.5], [0.97, 1.4, -1.5], [0.98, 1.45, -1.28], pillar(1.6), pillar(1.95), pillar(2.43)],
      gutter: { x: 0.885, y: 2.185, front: -0.98, rear: -0.1 },
      antenna: [-0.83, 1.44, -1.5], tail: [-0.56, 1.36, BED1 + 0.03],
    },
  };
};
