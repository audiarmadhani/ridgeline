import { allMaps, map } from '../maps/current';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { Followed } from '../drive/chase';
import { foundIn } from './finds';
import { litMaps } from './goal';
import { garage } from '../vehicles';
import type { Spec } from '../vehicles/types';

// Our own truck, drawn from the side and from behind, standing on the ground line of each gauge.
const SIDE = '<path d="M-21 -7V-15L-12 -16L-7 -25H18L20 -15V-7Z"/><path d="M-6 -27H17V-29.5H-6Z"/><circle cx="-12" cy="-6" r="6"/><circle cx="12" cy="-6" r="6"/>';
const REAR = '<path d="M-13 -7V-16L-10 -26H10L13 -16V-7Z"/><path d="M-10 -28H10V-30.5H-10Z"/><path d="M-14 -9H-8V0H-14ZM8 -9H14V0H8Z"/>';
const gauge = (id: string, truck: string) => `<svg viewBox="-40 -40 80 80" aria-hidden="true"><clipPath id="c-${id}"><circle r="37"/></clipPath><circle r="37" class="dial"/>
  <g clip-path="url(#c-${id})"><g id="${id}"><rect x="-60" y="8" width="120" height="80" class="land"/><g transform="translate(0 8)">${truck}</g></g></g>
  <path d="M-37 8h6M31 8h6M-33 -9l5 2M33 -9l-5 2" class="tick"/></svg>`;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], SPAN = 1.15;

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** All text on screen: the map's name, short notes, and the menu of maps (M) and vehicles (V). */
export function createHud(pick: (spec: Spec) => void, modify: () => void) {
  const note = el('note'), menu = el('menu'), title = el('title');
  title.querySelector('h1')!.textContent = map.name; title.querySelector('p')!.textContent = map.blurb;
  let timer = 0, waiting = 0, shownAt = -1e4, holds = 0, shown = '';
  el('gauges').innerHTML = gauge('pitch', SIDE) + gauge('roll', REAR);
  const compass = el('compass'), marks = COMPASS.map((name) => { const m = document.createElement('span'); m.textContent = name; if (name.length > 1) m.className = 'minor'; compass.append(m); return m; });
  const flag = document.createElement('i'), goal = document.createElement('i'); flag.className = 'flag'; compass.append(flag, goal);
  const crate = document.createElement('i'); crate.className = 'crate'; crate.hidden = true; compass.append(crate);
  const pitch = el<HTMLElement>('pitch'), roll = el<HTMLElement>('roll'), nose = new Vector3(), side = new Vector3();
  /** Puts a mark on the strip at a bearing in radians, fading toward its ends. */
  const place = (m: HTMLElement, bearing: number, heading: number, stay = false) => {
    let d = MathUtils.euclideanModulo(bearing - heading + Math.PI, Math.PI * 2) - Math.PI;
    if (stay) d = MathUtils.clamp(d, -SPAN, SPAN);
    m.style.transform = `translate(-50%, -50%) translateX(${(d / SPAN) * 190}px)`; m.style.opacity = String(stay ? 1 : MathUtils.clamp((SPAN - Math.abs(d)) * 5, 0, 1));
  };
  const cars = garage.map((spec) => {
    const b = document.createElement('button'), pic = document.createElement('img'), name = document.createElement('b'), blurb = document.createElement('span');
    b.type = 'button'; b.dataset.id = spec.id; pic.src = `${import.meta.env.BASE_URL}garage/${spec.id}.png`; pic.alt = ''; name.textContent = spec.name; blurb.textContent = spec.blurb;
    b.append(pic, name, blurb); b.onclick = () => pick(spec);
    return b;
  });
  el('cars').replaceChildren(...cars);
  el('modify').onclick = modify;
  addEventListener('keydown', (e) => { if (e.code === 'Escape') menu.removeAttribute('open'); });
  menu.addEventListener('click', (e) => { if (e.target === menu) menu.removeAttribute('open'); });
  const open = (first: string) => { menu.toggleAttribute('open'); if (menu.hasAttribute('open')) menu.querySelector<HTMLElement>(`${first} [aria-current]`)?.focus(); };
  void allMaps().then((maps) => {
    const lit = litMaps();
    el('maps').replaceChildren(...maps.map((m) => {
      const a = document.createElement('a'), dot = document.createElement('i'), name = document.createElement('b'), blurb = document.createElement('span');
      a.href = `?map=${m.id}`; if (m.id === map.id) a.setAttribute('aria-current', 'page');
      const hex = (v: number) => `#${v.toString(16).padStart(6, '0')}`, p = m.palette;
      a.style.background = `linear-gradient(#2b1c3300 45%, #2b1c3370), linear-gradient(${hex(p.skyMid)} 0 34%, ${hex(p.fogFar)} 46%, ${hex(p.fieldB)} 58%, ${hex(p.fieldA)} 100%)`;
      dot.className = lit.includes(m.id) ? 'lit' : ''; dot.title = dot.className ? 'Beacon lit' : 'Beacon dark';
      name.textContent = m.name; blurb.textContent = m.blurb;
      a.append(dot, name, blurb);
      if (m.finds?.length) { const n = document.createElement('small'), have = foundIn(m.id).length; n.textContent = `${have} of ${m.finds.length} crates`; dot.after(n); }
      return a;
    }));
  });
  return {
    /** Shows a note. `now` is for answers to a key: anything else waits until the last note has been up long enough to read. */
    say(text: string, seconds = 4, now = false) {
      clearTimeout(waiting);
      const wait = shownAt + Math.min(3000, holds * 600) - performance.now();
      if (!now && wait > 0) { waiting = window.setTimeout(() => this.say(text, seconds, true), wait); return; }
      shownAt = performance.now(); holds = seconds;
      note.textContent = text; note.classList.add('on'); clearTimeout(timer); timer = window.setTimeout(() => note.classList.remove('on'), seconds * 1000);
    },
    begin() { document.body.classList.add('driving'); title.classList.add('gone'); el('help').classList.add('gone'); },
    state(s: { winch: boolean; low: boolean; locked: boolean }) {
      el('high').classList.toggle('on', !s.low); el('low').classList.toggle('on', s.low); el('lock').classList.toggle('on', s.locked); el('cable').classList.toggle('on', s.winch);
    },
    update(v: Followed, camera: PerspectiveCamera, _dt: number, way?: { target: { x: number; z: number }; next: number; checkpoints: unknown[] }, find?: { x: number; z: number } | null) {
      nose.set(0, 0, -1).applyQuaternion(v.rotation); side.set(1, 0, 0).applyQuaternion(v.rotation);
      // the side view faces left: nose up turns it clockwise
      pitch.style.transform = `rotate(${Math.asin(MathUtils.clamp(nose.y, -1, 1))}rad)`; roll.style.transform = `rotate(${-Math.asin(MathUtils.clamp(side.y, -1, 1))}rad)`;
      camera.getWorldDirection(nose);
      const heading = Math.atan2(nose.x, -nose.z);
      marks.forEach((m, i) => place(m, (i * Math.PI) / 4, heading));
      place(goal, Math.atan2(map.lookout.x - v.position.x, v.position.z - map.lookout.z), heading, true);
      crate.hidden = !find;
      if (find) place(crate, Math.atan2(find.x - v.position.x, v.position.z - find.z), heading, true);
      if (!way) return;
      const last = way.next >= way.checkpoints.length - 1, d = Math.hypot(way.target.x - v.position.x, way.target.z - v.position.z);
      flag.hidden = last;
      place(flag, Math.atan2(way.target.x - v.position.x, v.position.z - way.target.z), heading, true);
      const text = `${last ? 'Lookout' : `Checkpoint ${way.next + 1} of ${way.checkpoints.length - 1}`} · ${d < 100 ? Math.round(d) : Math.round(d / 10) * 10} m`;
      if (text !== shown) el('next').textContent = shown = text;
    },
    arrive(all: boolean) {
      document.body.classList.add('arrived');
      title.querySelector('h1')!.textContent = all ? 'Every beacon is lit' : 'The beacon is lit';
      title.querySelector('p')!.textContent = all ? 'You made it to every lookout. Keep driving, the hills are yours.' : 'Drive on, or press M for the other maps.';
      title.classList.remove('gone'); setTimeout(() => title.classList.add('gone'), 14000);
      if (!litMaps().includes(map.id)) return;
      el('maps').querySelector('[aria-current] i')?.classList.add('lit');
    },
    toggleMaps() { open('#maps'); }, toggleGarage() { open('#cars'); }, closeMenu() { menu.removeAttribute('open'); },
    /** Marks the vehicle now being driven. */
    driving(spec: Spec) { for (const b of cars) if (b.dataset.id === spec.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); },
  };
}
