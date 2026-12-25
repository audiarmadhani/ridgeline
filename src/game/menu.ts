import type { Panel } from '../drive/controls';
import { CONTROLS } from '../drive/controls';
import { allMaps, map } from '../maps/current';
import { garage } from '../vehicles';
import type { Spec } from '../vehicles/types';
import { foundIn } from './finds';
import { litMaps } from './goal';
import { keepSettings, settings, type Settings } from './save';

export type Tab = 'pause' | 'maps' | 'garage';
const TABS: [Tab, string][] = [['pause', 'Paused'], ['maps', 'Maps'], ['garage', 'Vehicles']];

export interface MenuDeps {
  pick(spec: Spec): void; modify(): void; back(): void; restart(): void;
  /** Called after the menu opens or closes, and when a volume changes. */
  changed(): void;
  tick(): void;
  progress(): { next: number; of: number; arrived: boolean };
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const button = (text: string, cls: string, go: () => void) => { const b = make('button', text, cls); b.type = 'button'; b.onclick = go; return b; };

/** Everything that stops the game while it is open: pause, maps (M) and vehicles (V). */
export function createMenu(deps: MenuDeps) {
  const root = document.getElementById('menu')!, bar = make('div', '', 'tabs'), body = make('div', '', 'pages'), pages = {} as Record<Tab, HTMLElement>, heads = {} as Record<Tab, HTMLButtonElement>;
  let tab: Tab = 'pause';
  bar.setAttribute('role', 'tablist');
  for (const [id, label] of TABS) {
    const h = (heads[id] = button(label, '', () => show(id))), p = (pages[id] = make('section', '', id));
    h.setAttribute('role', 'tab'); h.id = `tab-${id}`; h.tabIndex = -1; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', h.id);
    bar.append(h); body.append(p);
  }
  root.replaceChildren(bar, body);

  // ---- paused
  const status = make('p', '', 'status'), list = make('div', '', 'list');
  const resume = button('Keep driving', 'main', () => api.close()), back = button('Back to the last checkpoint', '', () => { api.close(); deps.back(); });
  const again = button('Start this map over', '', () => { if (again.dataset.sure) { api.close(); deps.restart(); } else { again.dataset.sure = '1'; again.textContent = 'Sure? Press again to start over'; } });
  const calm = () => { delete again.dataset.sure; again.textContent = 'Start this map over'; };
  again.addEventListener('blur', calm);
  const level = (key: keyof Settings, label: string) => {
    const row = make('div', '', 'level'), set = make('div', '', 'steps'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
    const bs = [0, 1, 2, 3, 4, 5].map((v) => button(v ? String(v) : 'Off', '', () => { settings[key] = v; keepSettings(); mark(); deps.changed(); deps.tick(); }));
    const mark = () => bs.forEach((b, v) => b.setAttribute('aria-pressed', String(v === settings[key])));
    mark(); set.append(...bs); row.append(make('span', label), set);
    return row;
  };
  list.append(resume, back, button('Workshop', '', () => { api.close(); deps.modify(); }), again, level('sound', 'Sound'), level('music', 'Music'));
  const table = make('table'), head = make('tr');
  head.append(make('th'), make('th', 'Keyboard'), make('th', 'Gamepad')); table.append(head);
  for (const [what, keys, pad] of CONTROLS) { const r = make('tr'), k = make('td'); for (const w of keys.split(', ')) { if (/^[a-z]/.test(w)) k.append(w === 'drag' ? 'drag, ' : w); else for (const c of w.split(' ')) k.append(make('kbd', c)); } r.append(make('th', what), k, make('td', pad)); table.append(r); }
  const left = make('div', '', 'left'); left.append(make('h2', map.name), status, list);
  pages.pause.append(left, table);

  // ---- vehicles
  const cars = garage.map((spec) => {
    const b = button('', '', () => { api.close(); deps.pick(spec); }), pic = make('img');
    b.dataset.id = spec.id; pic.src = `${import.meta.env.BASE_URL}garage/${spec.id}.png`; pic.alt = ''; pic.loading = 'lazy';
    b.append(pic, make('b', spec.name), make('span', spec.blurb));
    return b;
  });
  const rack = make('div', '', 'cars'); rack.append(...cars);
  pages.garage.append(rack, button('Change its parts in the workshop', 'wide', () => { api.close(); deps.modify(); }));

  // ---- maps
  const shelf = make('div', '', 'maps'), dots = new Map<string, HTMLElement>(), counts = new Map<string, HTMLElement>(), trips = new Map<string, HTMLElement>();
  pages.maps.append(shelf);
  void allMaps().then((maps) => shelf.replaceChildren(...maps.map((m) => {
    const a = make('a'), dot = make('i'), trip = make('em'), n = make('small');
    a.href = `?map=${m.id}`; if (m.id === map.id) { a.setAttribute('aria-current', 'page'); a.onclick = (e) => { e.preventDefault(); api.close(); }; }
    const hex = (v: number) => `#${v.toString(16).padStart(6, '0')}`, p = m.palette;
    a.style.background = `linear-gradient(#2b1c3366, #2b1c3300 24%, #2b1c3300 34%, #2b1c33d9 88%), url(${import.meta.env.BASE_URL}maps/${m.id}.jpg) center / cover, linear-gradient(${hex(p.skyMid)} 0 34%, ${hex(p.fogFar)} 46%, ${hex(p.fieldB)} 58%, ${hex(p.fieldA)} 100%)`;
    dots.set(m.id, dot); counts.set(m.id, n); trips.set(m.id, trip); n.dataset.of = String(m.finds?.length ?? 0);
    a.append(dot, n, make('b', m.name), make('span', m.blurb), trip);
    return a;
  }))).then(refresh);

  /** Brings beacons, crates and progress up to date. */
  function refresh() {
    const lit = litMaps(), { next, of, arrived } = deps.progress();
    for (const [id, dot] of dots) { dot.className = lit.includes(id) ? 'lit' : ''; dot.title = dot.className ? 'Beacon lit' : 'Beacon dark'; }
    for (const [id, n] of counts) n.textContent = Number(n.dataset.of) ? `${foundIn(id).length} of ${n.dataset.of} crates` : '';
    for (const [id, t] of trips) {
      let at = 0; try { at = JSON.parse(localStorage.getItem(`ridgeline.trip.${id}`) ?? '{}')?.next ?? 0; } catch { /* private window */ }
      t.textContent = id === map.id ? 'You are here' : at > 0 ? 'Drive under way' : '';
    }
    const crates = map.finds?.length ? `, ${foundIn(map.id).length} of ${map.finds.length} crates` : '';
    status.textContent = (arrived ? 'You reached the lookout' : next ? `Checkpoint ${next} of ${of - 1}` : 'At the start') + crates;
    back.textContent = next && !arrived ? 'Back to the last checkpoint' : 'Back to the start';
    if (arrived) back.hidden = true; else back.hidden = false;
  }
  function show(id: Tab) {
    tab = id;
    for (const [t] of TABS) { heads[t].setAttribute('aria-selected', String(t === id)); pages[t].hidden = t !== id; }
    calm(); refresh();
    (pages[id].querySelector<HTMLElement>('[aria-current]') ?? pages[id].querySelector<HTMLElement>('a, button'))?.focus({ preventScroll: true });
    body.scrollTop = 0;
  }

  const api: Panel & { open(t: Tab): void; toggle(t: Tab): void; driving(spec: Spec): void; refresh(): void } = {
    passes: ['pause', 'maps', 'garage'],
    refresh,
    get isOpen() { return root.hasAttribute('open'); },
    open(t) { const was = api.isOpen; root.setAttribute('open', ''); document.body.classList.add('paused'); show(t); if (!was) deps.changed(); deps.tick(); },
    /** The same key closes the page it opened, and another one turns to its own page. */
    toggle(t) { if (api.isOpen && tab === t) api.close(); else api.open(t); },
    close() { if (!api.isOpen) return; root.removeAttribute('open'); document.body.classList.remove('paused'); (document.activeElement as HTMLElement | null)?.blur(); deps.changed(); },
    turn(by) { const i = TABS.findIndex(([t]) => t === tab); show(TABS[(i + by + TABS.length) % TABS.length][0]); deps.tick(); },
    /** Arrow keys, the d-pad and the stick: to the nearest thing on that side. */
    move(dx, dy) {
      const all = [...pages[tab].querySelectorAll<HTMLElement>('a, button')].filter((e) => e.offsetParent), now = document.activeElement as HTMLElement;
      if (!all.includes(now)) { all[0]?.focus(); return; }
      const r = now.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      let best: HTMLElement | null = null, score = Infinity;
      for (const e of all) if (e !== now) {
        const q = e.getBoundingClientRect(), gap = { x: Math.max(q.x - r.right, r.x - q.right, 0), y: Math.max(q.y - r.bottom, r.y - q.bottom, 0) }, ahead = dx ? (q.x + q.width / 2 - x) * dx : (q.y + q.height / 2 - y) * dy;
        if (ahead < 4 || (dx ? gap.y > 0 : gap.y === 0)) continue;
        const s = dx ? ahead : gap.y * 3 + Math.abs(q.x + q.width / 2 - x);
        if (s < score) { score = s; best = e; }
      }
      if (best) { best.focus(); deps.tick(); }
    },
    press() { const e = document.activeElement; if (e instanceof HTMLElement && root.contains(e)) e.click(); },
    /** Marks the vehicle now being driven. */
    driving(spec) { for (const b of cars) if (b.dataset.id === spec.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); },
  };
  root.addEventListener('click', (e) => { if (e.target === root || e.target === body) api.close(); });
  show('pause');
  return api;
}
