import type { MapDef } from './types';

const files = import.meta.glob<{ default: MapDef }>('./*/map.ts');
export const MAP_IDS = ['valley', 'forest', 'jungle', 'snow', 'desert'].filter((id) => files[`./${id}/map.ts`]);
/** The address wins, then the map played last, then the first one. */
const remembered = () => { try { return localStorage.getItem('ridgeline.map'); } catch { return null; } };
const asked = new URLSearchParams(location.search).get('map') ?? remembered() ?? 'valley';
/** `lab` is a flat field with one of every obstacle, for testing. It is not on the list. */
export const mapId = MAP_IDS.includes(asked) || (import.meta.env.DEV && asked === 'lab') ? asked : 'valley';
export const map: MapDef = (await files[`./${mapId}/map.ts`]()).default;
/** Every map that loads, for the list. */
export const allMaps = async () => (await Promise.allSettled(MAP_IDS.map((id) => files[`./${id}/map.ts`]()))).flatMap((r) => (r.status === 'fulfilled' ? [r.value.default] : []));
