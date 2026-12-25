import type { Quaternion, Vector3 } from 'three/webgpu';
import type { Kit, P3, Soup } from '../truck/geo';

/**
 * A vehicle is two files in src/vehicles/<id>/:
 *   spec.ts   default export of a Spec: its size, weight and manners. Plain data, read by the physics and the garage.
 *   model.ts  default export of a (paint: Paint) => Parts: how it looks. Built only when the vehicle is chosen.
 * Metres, +X right, +Y up, forward is -Z, origin on the ground midway between the axles.
 */
/** What the workshop has fitted. `stock` is whatever the vehicle came with. */
export interface Setup {
  /** Index into `Spec.paints`. */
  paint: number;
  front: 'stock' | 'steel' | 'tube'; rear: 'stock' | 'steel' | 'tube';
  wheels: 'stock' | 'white' | 'black' | 'alloy' | 'beadlock';
  tyres: 'stock' | 'mud';
  lamps: 'none' | 'spots' | 'roof' | 'bar' | 'all';
  roof: 'stock' | 'none' | 'rack' | 'loaded' | 'tent';
  snorkel: boolean; awning: boolean; can: boolean; flag: boolean;
  /** Its own ladders, spades, load in the bed. */
  gear: boolean;
}

/** `main` is the body, `second` the roof or the other half of a two-tone. */
export interface Paint { name: string; main: number; second: number }

export interface Spec {
  id: string;
  /** Place in the garage. */
  order: number;
  name: string;
  /** One short line for the garage. */
  blurb: string;

  /** Four to six colour schemes that suit it. The first is how it comes. */
  paints: Paint[];
  /** Workshop parts it comes with, besides its own. */
  comes?: Partial<Setup>;

  /** Half the wheelbase. */
  axle: number;
  /** Half the distance between the middles of the left and right tyres. */
  track: number;
  /** Tyre radius and width. */
  radius: number; width: number;
  /** Wheel travel from rest, up and down. */
  bump: number; droop: number;

  /** Kilograms. */
  mass: number;
  /** Centre of mass: height, and distance behind the middle. */
  com: [number, number];
  /** Outer shape for hitting trees: half width, bumpers (front is negative) and roof height. */
  half: number; front: number; rear: number; roof: number;
  /** Points that can touch the ground: bumpers, sills, diffs, bonnet and roof corners, x, y, z. */
  hull: [number, number, number][];

  /** Kilowatts at the wheels in high and low range. Small numbers: this is a slow game. */
  power: [number, number];
  /** Metres per second the engine will pull to in high and low range. */
  top: [number, number];
  /** Steering lock in radians. */
  lock: number;
  /** Winch fairlead, height and z. */
  hook: [number, number];

  // Filled in by the workshop, see `tune`.
  /** Metres the body sits higher than the model was drawn. */
  lift?: number;
  /** Extra grip on soft ground, 1 for none. */
  bite?: number;
  /** Extra metres of water it can cross. */
  wade?: number;
  /** Strength of the headlights with everything that was added, 1 for standard. */
  glow?: number;
}

/** Where the workshop's shared parts bolt on. Metres, in the vehicle's own space. */
export interface Mounts {
  /** The body's face behind the bumper: its z, the height of the middle of a bumper beam, and half the body's width there. */
  front: { z: number; y: number; half: number };
  rear: { z: number; y: number; half: number };
  /** Where the right-hand driving lamp stands on the vehicle's own front bumper: the middle of its foot. The strap under it reaches 6 cm back.
   * Leave it out if a lamp fits 6 cm above and 18 cm ahead of `front`. */
  spots?: P3;
  /** The flat roof a rack can stand on: height of its top surface, front and rear edge (z), half width. For a truck this is the cab. */
  roof: { y: number; front: number; rear: number; half: number };
  /** Way of a snorkel on the right: out of the wing's side, back to the windscreen pillar, up along it, ending 5 to 10 cm above the roof. */
  snorkel: P3[];
  /** Left gutter for an awning: outermost x (a positive number), height, and z range. */
  gutter: { x: number; y: number; front: number; rear: number };
  /** Foot of a whip antenna on the left front wing. */
  antenna: P3;
  /** A free, upright patch about 0.36 wide and 0.45 high at the back (door, tailgate or bed corner) for a can holder: its lower middle. It faces +z. */
  tail: P3;
}

/** What a model.ts provides. The rig adds tyres' motion, axles, springs, dampers, lamps and materials. */
export interface Parts {
  /** Body shell, interior, frame, number plate, standard lamps, spare wheel bracket. Must look finished with nothing below bolted on. */
  body(kit: Kit): void;
  /** The bumpers it came with, each with whatever hangs from it. The workshop swaps them. */
  bumperFront(kit: Kit): void;
  bumperRear(kit: Kit): void;
  /** Its own rack and luggage above the roof, if it has any. The workshop swaps it. Keep the first 0.2 m free when `fitted.lamps` puts lamps on the roof. */
  roof?(kit: Kit, fitted: Setup): void;
  /** Its other removable gear: cans, spades, ladders on the sides, load in the bed. Can be taken off. Leave out what `fitted` replaces: with
   * `fitted.awning` your own awning on the left gutter, with `fitted.can` whatever sits at `mounts.tail`. */
  gear?(kit: Kit, fitted: Setup): void;
  mounts: Mounts;
  /** All window panes. Called after `body`. */
  glass(): Soup;
  /** Heights where the painted sheen on the glass starts and ends. */
  glassFrom: number; glassTo: number;
  /** Right-hand wheel around the X axis, outside facing +X, centred on the origin. */
  wheel(kit: Kit, spare: boolean): void;
  /** Spare wheels and how they lie. The wheel's outside faces +X before turning. */
  spares?: { position: Vector3; rotation: Quaternion }[];
  /** Springs: half distance apart, and the height of their upper mounts. */
  springX: number; springY: number;
  /** Colour of the tape stripe on parts styled `stripe`, and a shader for it. Leave both out for none. */
  stripe?: number;
  stripeNode?: (base: any, stripe: any) => any;
  /** Replaces the default leaf-sprung live axle, centred on its own origin along X. */
  axleMesh?(kit: Kit, front: boolean): void;
}
