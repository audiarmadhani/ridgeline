import { MAP_IDS, mapId } from '../maps/current';

/** Where the player is on each map, so closing the page never costs more than the way from the last checkpoint. */
export interface Trip { next: number; of: number; time: 'day' | 'dusk' | 'night' }
const TRIP = `ridgeline.trip.${mapId}`, SETTINGS = 'ridgeline.settings';
const read = <T>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } };

/** A trip saved on an older shape of the map, with other checkpoints, is not worth resuming. */
export const savedTrip = (of: number): Trip | null => { const t = read<Trip>(TRIP); return t && t.of === of && Number.isInteger(t.next) && t.next >= 0 && t.next < of && ['day', 'dusk', 'night'].includes(t.time) ? t : null; };
export const saveTrip = (t: Trip) => write(TRIP, t);
export const endTrip = () => { try { localStorage.removeItem(TRIP); } catch { /* private window */ } };
/** The map to open next time when the address does not name one. */
if (MAP_IDS.includes(mapId)) try { localStorage.setItem('ridgeline.map', mapId); } catch { /* private window */ }

export interface Settings { sound: number; music: number }
const kept = read<Partial<Settings>>(SETTINGS), step = (v: unknown, or: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 5 ? (v as number) : or);
export const settings: Settings = { sound: step(kept?.sound, 4), music: step(kept?.music, 3) };
export const keepSettings = () => write(SETTINGS, settings);
