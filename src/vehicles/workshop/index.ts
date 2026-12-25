import type { Kit } from '../../truck/geo';
import type { Parts, Setup, Spec } from '../types';
import { frontSteel, frontTube, rearSteel, rearTube } from './bumpers';
import { awning, canHolder, flagWhip, snorkel } from './extras';
import { bar, roofLamps, spots } from './lamps';
import { load, rack, tent } from './roof';
import { shodWheel } from './wheels';

export const standard: Setup = { paint: 0, front: 'stock', rear: 'stock', wheels: 'stock', tyres: 'stock', lamps: 'none', roof: 'stock', snorkel: false, awning: false, can: false, flag: false, gear: true };

/** What the workshop offers, in the order it is shown. `stock` options read as the vehicle's own part. */
export const choices: { key: Exclude<keyof Setup, 'paint'>; label: string; options?: [string, string][]; hint?: string }[] = [
  { key: 'front', label: 'Front bumper', options: [['stock', 'Own'], ['steel', 'Steel, winch'], ['tube', 'Tube']] },
  { key: 'rear', label: 'Rear bumper', options: [['stock', 'Own'], ['steel', 'Steel'], ['tube', 'Tube']] },
  { key: 'wheels', label: 'Wheels', options: [['stock', 'Own'], ['white', 'White steel'], ['black', 'Black steel'], ['alloy', 'Five-spoke'], ['beadlock', 'Beadlock']] },
  { key: 'tyres', label: 'Tyres', options: [['stock', 'All-terrain'], ['mud', 'Mud, lifted']], hint: 'Mud tyres grip better on soft ground and lift the body, but are a little slower.' },
  { key: 'lamps', label: 'Extra lights', options: [['none', 'None'], ['spots', 'Bumper'], ['roof', 'Roof'], ['bar', 'Light bar'], ['all', 'Bumper and bar']], hint: 'They light more of the way at night (L).' },
  { key: 'roof', label: 'Roof', options: [['stock', 'Own'], ['none', 'Empty'], ['rack', 'Rack'], ['loaded', 'Rack, loaded'], ['tent', 'Roof tent']] },
  { key: 'snorkel', label: 'Snorkel', hint: 'Lets you wade deeper' },
  { key: 'awning', label: 'Awning' }, { key: 'can', label: 'Fuel can' }, { key: 'flag', label: 'Whip flag' }, { key: 'gear', label: 'Own gear' },
];

/** The physics side of a setup. */
export function tune(spec: Spec, s: Setup): Spec {
  const mud = s.tyres === 'mud', radius = mud ? spec.radius * 1.08 : spec.radius, lift = mud ? radius - spec.radius + 0.045 : 0;
  const up = <T extends [number, number]>([y, z]: T): [number, number] => [y + lift, z];
  return {
    ...spec, radius, width: mud ? spec.width * 1.1 : spec.width, lift, com: up(spec.com), hook: up(spec.hook), roof: spec.roof + lift,
    hull: lift ? spec.hull.map(([x, y, z]) => [x, y + lift, z]) : spec.hull,
    top: mud ? [spec.top[0] * 0.93, spec.top[1]] : spec.top, bite: mud ? 1.16 : 1, wade: s.snorkel ? 0.45 : 0,
    glow: { none: 1, spots: 1.6, roof: 2, bar: 2.3, all: 3 }[s.lamps],
  };
}

/** Everything that is bolted to the body. */
export function bolt(kit: Kit, parts: Parts, s: Setup) {
  const m = parts.mounts;
  ({ stock: parts.bumperFront, steel: (k: Kit) => frontSteel(k, m), tube: (k: Kit) => frontTube(k, m) })[s.front](kit);
  ({ stock: parts.bumperRear, steel: (k: Kit) => rearSteel(k, m), tube: (k: Kit) => rearTube(k, m) })[s.rear](kit);
  if (s.roof === 'stock') parts.roof?.(kit, s);
  if (s.roof === 'rack' || s.roof === 'loaded') rack(kit, m);
  if (s.roof === 'loaded') load(kit, m);
  if (s.roof === 'tent') tent(kit, m);
  if (s.lamps === 'spots' || s.lamps === 'all') spots(kit, m, s.front === 'stock');
  if (s.lamps === 'roof') roofLamps(kit, m);
  if (s.lamps === 'bar' || s.lamps === 'all') bar(kit, m);
  if (s.snorkel) snorkel(kit, m);
  if (s.awning) awning(kit, m);
  if (s.can) canHolder(kit, m);
  if (s.flag) flagWhip(kit, m);
  if (s.gear) parts.gear?.(kit, s);
}

export const wheelFor = (kit: Kit, parts: Parts, spec: Spec, s: Setup, spare: boolean) => shodWheel(kit, parts, spec, s, spare);
