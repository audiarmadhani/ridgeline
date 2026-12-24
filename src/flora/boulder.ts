import { carve, type RockForm } from './rock';

/** Which of the boulders is which. The domes are made to be driven over; the cliff column stands side by side with others. */
export const BOULDER = { dome: 0, whaleback: 1, round: 2, egg: 3, slab: 4, cliff: 5 } as const;

const FORMS: RockForm[] = [
  // Broad low dome: nowhere steeper than 30 degrees until close to the rim.
  { seed: 101, bevel: 0.6, stones: [{ size: [1.5, 0.37, 1.3], at: [0, 0, 0], cut: 'boulder', cuts: 4 }] },
  // Long low back, one side falling off sooner than the other.
  { seed: 118, bevel: 0.5, stones: [{ size: [1.95, 0.38, 1.15], at: [0, 0, 0], cut: 'boulder', cuts: 5 }] },
  // Big round boulder with a few planes worn into it.
  { seed: 131, bevel: 0.19, stones: [{ size: [1.1, 0.95, 1.0], at: [0, 0.05, 0], cut: 'boulder', cuts: 8 }] },
  // Taller, leaning to one side.
  { seed: 147, bevel: 0.19, stones: [{ size: [0.95, 1.25, 0.8], at: [0.08, 0.05, 0], cut: 'boulder', cuts: 9 }] },
  // Thick slab with a flat, slightly tilted top.
  { seed: 159, bevel: 0.16, stones: [{ size: [1.3, 0.6, 1.0], at: [0, 0.05, 0], cut: 'block', cuts: 5, skew: 9, turn: 14 }] },
  // Column of a cliff, about 1 wide and 2.5 high.
  { seed: 174, bevel: 0.075, stones: [{ size: [0.52, 1.8, 0.48], at: [0, 0.95, 0], cut: 'block', cuts: 5, skew: 4 }] },
];

/** Large smooth rocks for scales of 2 to 12 m, meant to be half buried and to overlap. */
let made: ReturnType<typeof carve> | undefined;
export const createBoulders = () => (made ??= carve(FORMS, 14, [1500, 420, 96]));
