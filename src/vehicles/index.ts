import type { createBeams } from './rig';
import { assemble, type Truck } from './rig';
import type { Paint, Parts, Setup, Spec } from './types';
import { choices, standard } from './workshop';

const KEY = 'ridgeline.vehicle';
const specs = import.meta.glob<{ default: Spec }>('./*/spec.ts', { eager: true });
const models = import.meta.glob<{ default: (paint: Paint) => Parts }>('./*/model.ts');

/** Every vehicle in the garage, in order. */
export const garage: Spec[] = Object.values(specs).map((s) => s.default).filter((s) => models[`./${s.id}/model.ts`]).sort((a, b) => a.order - b.order);

/** The one in the address bar, else the last one driven, else the first. */
export function chosen(): Spec {
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* private window */ }
  const id = new URLSearchParams(location.search).get('car') ?? saved;
  return garage.find((s) => s.id === id) ?? garage[0];
}
export const remember = (spec: Spec) => { try { localStorage.setItem(KEY, spec.id); } catch { /* private window */ } };

const SETUP = (spec: Spec) => `ridgeline.setup.${spec.id}`;
/** What this vehicle last left the workshop with. `?setup=front:steel,snorkel:true` overrides single parts. */
export function setupOf(spec: Spec): Setup {
  const setup: Setup = { ...standard, ...spec.comes };
  // only what the workshop still sells: an old or broken save must never keep the game from starting
  const sold = (k: keyof Setup, v: unknown) => { const o = choices.find((c) => c.key === k)?.options; return o ? o.some(([value]) => value === v) : typeof v === typeof setup[k]; };
  const lay = (from: Record<string, unknown> | null) => { if (from) for (const k of Object.keys(setup) as (keyof Setup)[]) if (sold(k, from[k])) (setup as any)[k] = from[k]; };
  try { lay(JSON.parse(localStorage.getItem(SETUP(spec)) ?? '{}')); } catch { /* private window, or an old save */ }
  const asked = new URLSearchParams(location.search).get('setup');
  if (asked) lay(Object.fromEntries(asked.split(',').map((p) => { const [k, v] = p.split(':'); return [k, v === 'true' ? true : v === 'false' ? false : k === 'paint' ? Number(v) : v]; })));
  if (!spec.paints[setup.paint]) setup.paint = 0;
  return setup;
}
export const keepSetup = (spec: Spec, setup: Setup) => { try { localStorage.setItem(SETUP(spec), JSON.stringify(setup)); } catch { /* private window */ } };

export async function build(spec: Spec, beams?: ReturnType<typeof createBeams>): Promise<Truck> {
  return assemble(spec, (await models[`./${spec.id}/model.ts`]()).default, setupOf(spec), beams);
}
