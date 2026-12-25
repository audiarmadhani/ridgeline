/**
 * A map is two files in src/maps/<id>/:
 *   map.ts      default export of a MapDef: the land, its colours, light, weather and rules. Pure data and functions.
 *               It may import only src/world/noise.ts and its own helpers: everything else imports the map.
 *   scatter.ts  export function scatter(kit: ScatterKit): trees, rocks and logs. Free to import models.
 * Open one with ?map=<id>. Metres, +Y up, playable square is 1024 x 1024 centred on the origin.
 */
export type PaletteKey =
  | 'sun' | 'ambientSky' | 'ambientGround'
  | 'skyZenith' | 'skyMid' | 'skyHorizon' | 'cloud' | 'fogNear' | 'fogFar' | 'fogSun'
  | 'fieldA' | 'fieldB' | 'fieldC' // open ground, blended by the `hue` cover channel from 0 to 1
  | 'dirt' | 'shore' | 'rock' | 'rockWarm' | 'peak' // `peak` caps the far mountains
  | 'track' // multiplies the ground where tyres have pressed it down
  | 'waterShallow' | 'waterDeep';

export type Surface = 'grass' | 'dirt' | 'mud' | 'sand' | 'cliff' | 'rock' | 'snow' | 'ice' | 'water';

export interface Spot {
  height: number;
  /** Up component of the normal: 1 flat, 0 wall. 0.78 is 39 degrees. */
  flat: number;
  /** Metres to the middle of the trail. */
  trail: number;
}

/** Lighting of one time of day. Only the light, sky and fog colours of the palette are used. */
export interface TimeOfDay {
  sun: [number, number, number]; sunIntensity: number; ambientIntensity: number;
  palette: Partial<Record<PaletteKey, number>>;
}

/**
 * Something to get past. The engine shapes the land, lays the materials, builds the models, makes them solid, plants winch posts and
 * announces the name when the truck comes near. `x, z` is the middle, on the trail or `route`. `turn` is the direction of travel through it as a heading
 * (0 looks toward -Z, positive turns left, like `start.heading`); left out, it follows the trail there. `length` is along the way, `width` across, in metres.
 */
export type Obstacle = { x: number; z: number; turn?: number; /** Shown when the truck comes near. */ name?: string; /** One short hint shown with it. */ tip?: string } & (
  /** A hole full of `deep` ground (mud, or deep snow or sand on those maps). depth 0.3 is work, 0.55 usually needs the winch. Wants level ground. Posts beside both ends unless `posts` is false. */
  | { kind: 'mud'; length: number; width: number; depth: number; posts?: boolean }
  /** A pit filled with standing water; `depth` in the middle, 0.4 to 0.9. Same posts. Wants level ground. */
  | { kind: 'pool'; length: number; width: number; depth: number; posts?: boolean }
  /** A gully cut across the way, `length` from lip to lip, `width` the reach of the cut to both sides together, `depth` its floor. No bridge by itself. Its ends run out gently, so a truck that falls in can drive out. */
  | { kind: 'gully'; length: number; width: number; depth: number }
  /** A bridge from lip to lip, over a gully or the map's own gorge. planks: full deck. beams: two narrow tracks to line up with. logs: rolling corduroy of round logs. `width` 2.6 to 3.6, `rail` adds posts and rope, or with 'own' only makes the edges solid because the map hangs its own ropes there; `sag` metres it hangs in the middle, `rise` lifts the ends above the land. */
  | { kind: 'bridge'; deck: 'planks' | 'beams' | 'logs'; length: number; width?: number; rail?: boolean | 'own'; sag?: number; rise?: number }
  /** Round logs lying across the way, one after the other. */
  | { kind: 'logs'; count: number; spacing: number; radius: number; width: number }
  /** Big holes left and right in turn, so the truck teeters on two wheels. height 0.2 to 0.45, wave 5 to 7 m. */
  | { kind: 'waves'; length: number; width: number; height: number; wave: number }
  /** Stone treads up (or down) a slope the land already has. */
  | { kind: 'steps'; count: number; tread: number; width: number }
  /** A field of smooth stones to crawl over, `size` their height above ground (0.15 to 0.5). */
  | { kind: 'rocks'; length: number; width: number; size: number; count: number }
  /** The way leans sideways by `lean` (rise over run, positive drops to the right), up to 0.3. */
  | { kind: 'lean'; length: number; width: number; lean: number }
  /** Just a winch post, for a steep pitch. */
  | { kind: 'post' }
);

export interface MapDef {
  id: string;
  name: string;
  /** One short line for the map list. */
  blurb: string;
  palette: Record<PaletteKey, number>;

  /** On bare rock, `dirt` cover shows as this colour: sand dusted and polished by tyres, so a way over slickrock can be read. Steep rock then darkens too. */
  worn?: number;
  /** Colour of the water in a `pool`. Left out, it is brown from the `dirt` around it. */
  pool?: number;

  /** Direction from the ground to the sun; need not be normalised. */
  sun: [number, number, number];
  sunIntensity: number;
  ambientIntensity: number;
  /** 0..1. How far ground normals lean toward a low sun so flat fields still glow. High sun wants about 0.1. */
  sunLean: number;

  /** How bright the headlights are, against 1. White ground needs less. */
  beams?: number;
  /** Changes to the shared dusk and night (T cycles through them). The palette above is the day. */
  times?: { dusk?: Partial<TimeOfDay>; night?: Partial<TimeOfDay> };

  /** `distance` is metres to 63 % fog. `fade` is the height over which it thins out. `near`/`far` bound the shift from fogNear to fogFar. */
  fog: { distance: number; fade: number; near: number; far: number };
  /** 0..1 */
  clouds: number;
  /** Particles around the camera, each 0..1, and wind in roughly 0..2 (1 is a breeze). */
  weather: { rain?: number; snow?: number; leaves?: number; dust?: number; wind: number };
  /** Final colour grade. 1 and 0 are neutral. */
  grade?: { saturation?: number; lift?: [number, number, number] };

  start: { x: number; z: number; heading: number };
  /** Opening shot: camera and target as x, metres above ground, z. The lookout should be in frame. */
  opening: { from: [number, number, number]; to: [number, number, number]; fov?: number };
  /** The goal. Ground within 9 m must be nearly level and drivable. */
  lookout: { x: number; z: number; turn: number };
  /** The intended way there, for the test driver: x, z, and optionally how. */
  route: { x: number; z: number; speed?: number; low?: boolean; winch?: boolean }[];

  /** What stands between the start and the lookout, in order. Shaped into the land after the trail. */
  obstacles?: Obstacle[];
  /** Supply crates to find, a short detour off the way each: three per map. Level ground within 3 m. */
  finds?: { x: number; z: number; name: string }[];

  /** Height of the raw land. Must be continuous and valid out to 9 km, where it becomes the horizon. */
  height(x: number, z: number): number;
  /** Centre line of a worn track, which the engine settles into the land. Omit for none. */
  trail?: [number, number][];
  /** Steepest climb of the trail, rise over run. The engine digs it down to this; 0.34 by default. High range climbs about 0.45, low range about 0.75. */
  trailGrade?: number;

  /** Flat water covering the given rectangle wherever the land is lower. `frozen` makes it solid ice. */
  water?: { level: number; x: number; z: number; width: number; depth: number; frozen?: boolean };
  /** Metres above the water that are beach. 0 for none. */
  beach: number;

  /** What the ground looks like, each 0..1: grass blades, hue along fieldA..C, bare dirt, rock. */
  cover(x: number, z: number, at: Spot): { grass: number; hue: number; dirt: number; rock: number };
  /** Depth in metres that tyres can press in here: 0.02 grass, 0.05 dirt, 0.1 sand, 0.3 deep snow, 0.4 bog. */
  soft(x: number, z: number, at: Spot): number;
  /** 0..1 shine of standing water on the ground. */
  wet?(x: number, z: number, at: Spot): number;
  /** What open ground and deep soft ground count as for grip. */
  field: Surface;
  deep: Surface;
  /** Optional overrides of the default grip and rolling drag. */
  grip?: Partial<Record<Surface, { grip: number; drag: number }>>;

  /** Blade height range in metres, and a colour the blades lean to by `tint` 0..1. */
  grass: { short: number; tall: number; color?: number; tint?: number };
  /** Far mountains: rock takes over from field above `rock` metres, `peak` colour above `peak`; `strata` 0..1 draws bands. */
  backdrop: { rock: number; peak: number; strata: number; /** 0..1. Layers and joints in the bare rock of the playable land itself; from `strata` when left out. */ layers?: number };
}
