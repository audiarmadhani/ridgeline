import type { Panel } from '../drive/controls';
import type { Setup, Spec } from '../vehicles/types';
import { choices, standard } from '../vehicles/workshop';

type Key = keyof Setup;
/** Where to look from while changing a part: yaw from behind the vehicle, pitch, and how far back. */
const views: Partial<Record<Key, [number, number, number]>> = {
  front: [2.6, 0.12, 7.4], lamps: [2.6, 0.2, 7.8], rear: [0.55, 0.16, 7.4], can: [-0.45, 0.18, 7.4], wheels: [2.0, 0.06, 7.2], tyres: [2.0, 0.06, 7.2],
  roof: [2.35, 0.42, 9], snorkel: [2.2, 0.2, 8], awning: [-1.9, 0.26, 8.6], flag: [-2.5, 0.2, 9], gear: [-0.8, 0.3, 9],
};
const usual: [number, number, number] = [2.45, 0.17, 8.8];
const css = (v: number) => `#${v.toString(16).padStart(6, '0')}`;

/** The panel where parts are swapped (B). Every change is fitted at once through `fit`; `look` swings the camera round to it. */
export function createWorkshop(fit: (setup: Setup) => void, look: (view: [number, number, number] | null, width: number, height: number) => void) {
  const panel = document.getElementById('workshop')!;
  let spec!: Spec, setup!: Setup, rows: { key: Key | null; buttons: HTMLButtonElement[]; row: HTMLElement }[] = [], at = 0;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
  const mark = () => { for (const { buttons } of rows) for (const b of buttons) if (b.dataset.key) {
    const v = setup[b.dataset.key as Key], on = typeof v === 'boolean' ? v : String(v) === b.dataset.value;
    b.setAttribute('aria-pressed', String(on));
  } };
  let shown: Key | null = null;
  /** On a narrow screen the panel lies along the bottom. */
  const tall = () => panel.offsetWidth > innerWidth * 0.9;
  const face = (key: Key | null) => { shown = key; look((key && views[key]) ?? usual, tall() ? 0 : panel.offsetWidth, tall() ? panel.offsetHeight : 0); };
  function set(next: Setup, key: Key | null) { setup = next; fit(setup); mark(); face(key); }

  function draw() {
    rows = [];
    const list = make('div', '', 'rows'), title = make('h2', spec.name);
    const add = (label: string, hint: string, key: Key | null, buttons: HTMLButtonElement[]) => {
      const row = make('div', '', 'row'), name = make('h3', label), set = make('div', '', 'set'), index = rows.length;
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
      set.append(...buttons); row.append(name, set); if (hint) row.append(make('p', hint));
      row.addEventListener('focusin', () => { at = index; });
      rows.push({ key, buttons, row }); list.append(row);
    };
    const option = (key: Key, value: string | number | null, text: string) => {
      const b = make('button', text); b.type = 'button'; b.dataset.key = key; if (value !== null) b.dataset.value = String(value);
      b.onclick = () => set({ ...setup, [key]: value === null ? !setup[key] : value }, key);
      return b;
    };
    add('Paint', '', 'paint', spec.paints.map((p, i) => {
      const b = option('paint', i, ''); b.className = 'paint'; b.title = p.name; b.setAttribute('aria-label', p.name);
      b.style.background = `linear-gradient(${css(p.second)} 0 36%, ${css(p.main)} 36%)`;
      return b;
    }));
    for (const c of choices) if (c.options) add(c.label, c.hint ?? '', c.key, c.options.map(([value, text]) => option(c.key, value, text)));
    add('Extras', 'A snorkel lets you wade deeper.', null, choices.filter((c) => !c.options).map((c) => option(c.key, null, c.label)));
    const reset = make('button', 'Back to standard'), done = make('button', 'Done', 'done'), foot = make('div', '', 'foot');
    reset.type = done.type = 'button';
    reset.onclick = () => set({ ...standard, ...spec.comes }, null); done.onclick = () => api.close();
    foot.append(reset, done); rows.push({ key: null, buttons: [reset, done], row: foot });
    foot.addEventListener('focusin', () => { at = rows.length - 1; });
    panel.replaceChildren(title, list, foot);
    mark();
  }

  addEventListener('resize', () => { if (api.isOpen) face(shown); });
  const api: Panel & { open(s: Spec, current: Setup): void } = {
    passes: ['workshop', 'lights', 'time'],
    get isOpen() { return panel.hasAttribute('open'); },
    open(s, current) {
      spec = s; setup = { ...current }; panel.setAttribute('open', ''); document.body.classList.add('working');
      draw(); at = 0; rows[0].buttons[setup.paint]?.focus({ preventScroll: true }); face(null);
    },
    close() { if (!api.isOpen) return; panel.removeAttribute('open'); document.body.classList.remove('working'); (document.activeElement as HTMLElement | null)?.blur(); look(null, 0, 0); },
    /** Arrow keys and the d-pad: up and down between rows, left and right between options. `press` picks the one in focus. */
    move(dx, dy) {
      const row = rows[at], here = Math.max(0, row.buttons.indexOf(document.activeElement as HTMLButtonElement));
      if (dy) {
        at = Math.min(rows.length - 1, Math.max(0, at + dy));
        const next = rows[at], picked = next.buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? next.buttons[0];
        picked.focus(); if (next.key) face(next.key);
      } else if (dx) {
        const b = row.buttons[(here + dx + row.buttons.length) % row.buttons.length]; b.focus();
        if (b.dataset.value !== undefined) b.click(); else if (b.dataset.key) face(b.dataset.key as Key);
      }
    },
    press() { const b = document.activeElement; if (b instanceof HTMLButtonElement && panel.contains(b)) b.click(); },
  };
  return api;
}
