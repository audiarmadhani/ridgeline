import { Color } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { map } from '../maps/current';
import type { PaletteKey } from '../maps/types';

/** The current map's colours as shader uniforms. The look is a handful of flat hues held together by fog. */
const color = (value: number) => uniform(new Color(value));
export const palette = Object.fromEntries(Object.entries(map.palette).map(([k, v]) => [k, color(v)])) as Record<PaletteKey, ReturnType<typeof color>>;

/** Plain hex values for assets that bake colour into vertices. */
export const hex = {
  pineDark: 0x1f4a3a,
  pineLight: 0x4f8a4a,
  leafRed: 0xd8412f,
  leafOrange: 0xf08a2c,
  leafYellow: 0xf6c23c,
  birchBark: 0xf0e6dc,
  bark: 0x5b4238,
  rock: 0x9a8f9e,
  rockWarm: 0xb59a94,
  paintBlue: 0x4f8fc4,
  paintCream: 0xf2e6cf,
  paintRed: 0xc94a35,
  rubber: 0x26232b,
  trim: 0x35323c,
  glass: 0x2b3b52,
  chrome: 0xc9c4cc,
  canoe: 0xa9b04a,
} as const;
