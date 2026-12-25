import type { Input } from './vehicle';

export type Action = 'range' | 'lockers' | 'lights' | 'reset' | 'winch' | 'pause' | 'maps' | 'garage' | 'time' | 'back' | 'workshop' | 'horn';
/** Something in front of the game that takes the keys and the pad while it is open. `passes` lists what still goes through. */
export interface Panel { isOpen: boolean; passes: Action[]; move(dx: number, dy: number): void; press(): void; close(): void; turn?(by: number): void }

const KEYS: Record<string, Action> = {
  KeyQ: 'range', KeyE: 'lockers', KeyL: 'lights', KeyR: 'reset', KeyF: 'winch', KeyM: 'maps', KeyT: 'time', KeyV: 'garage', KeyC: 'back', KeyB: 'workshop', KeyH: 'horn', KeyP: 'pause', Escape: 'pause',
};
const PADS: Record<number, Action> = { 2: 'range', 3: 'lockers', 1: 'lights', 8: 'reset', 5: 'winch', 4: 'horn', 9: 'pause', 13: 'time', 12: 'garage', 14: 'back', 15: 'workshop' };
const ARROWS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
/** Opening one of these is not driving yet: the opening shot stays. */
const BROWSING = new Set<Action>(['pause', 'maps', 'garage', 'workshop', 'time', 'lights', 'horn']);

/** What each control is called, for the list in the menu: name, keys, pad. */
export const CONTROLS: [string, string, string][] = [
  ['Drive', 'W A S D', 'RT, LT, left stick'], ['Handbrake', 'Space', 'A'], ['Look around', 'drag, scroll', 'right stick'],
  ['Low range', 'Q', 'X'], ['Lock the diffs', 'E', 'Y'], ['Winch', 'F', 'RB'],
  ['Back on its wheels', 'R', 'View'], ['Last checkpoint', 'C', 'D-pad left'], ['Horn', 'H', 'LB'],
  ['Lights', 'L', 'B'], ['Time of day', 'T', 'D-pad down'], ['Workshop', 'B', 'D-pad right'],
  ['Vehicles', 'V', 'D-pad up'], ['Maps', 'M', 'Menu, then RB'],
];
const PAD_NAMES: Record<string, string> = { Q: 'X', E: 'Y', F: 'RB', R: 'View', C: 'D-pad left', B: 'D-pad right', Esc: 'Menu', M: 'Menu' };

/** Keyboard and gamepad, merged. `pressed` fires once per press; `front` is the panel that has the keys right now, if any. */
export function createControls(pressed: (action: Action) => void, front: () => Panel | undefined) {
  const down = new Set<string>();
  let used = false, padLast = false;
  const press = (a: Action) => { if (!BROWSING.has(a)) used = true; pressed(a); };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    padLast = false;
    const panel = front(), action = KEYS[e.code];
    if (panel) {
      if (e.repeat && e.code.endsWith('Enter')) { e.preventDefault(); return; } // a held key presses a button once
      if (ARROWS[e.code]) { e.preventDefault(); panel.move(...ARROWS[e.code]); }
      else if (!e.repeat && e.code === 'Escape') panel.close();
      else if (!e.repeat && action && panel.passes.includes(action)) press(action);
      return;
    }
    if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
    if (!e.repeat && action) press(action);
    if (/^(Arrow|Space|Key[WASD]$)/.test(e.code)) { down.add(e.code); used = true; }
  });
  // macOS never reports letting go of a key while Cmd is down, so letting go of Cmd lets go of everything
  addEventListener('keyup', (e) => { if (e.key === 'Meta') down.clear(); else down.delete(e.code); });
  addEventListener('blur', () => down.clear());

  const key = (...codes: string[]) => (codes.some((c) => down.has(c)) ? 1 : 0);
  const dead = (v = 0) => (Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88);
  let before: boolean[] = [], leaned = false;
  // only pads with the usual layout: a pedal set or a flight stick rests at odd values and would steer by itself
  const pad = () => navigator.getGamepads?.().find((p) => p?.connected && p.mapping === 'standard');

  return {
    /** Look around with the right stick, as [x, y]. */
    look: [0, 0] as [number, number],
    get used() { return used; },
    /** Puts the names of the pad's buttons into a hint when the pad was used last. */
    words: (text: string) => (padLast ? text.replace(/\b(Esc|[QEFRCBM])\b/g, (k) => PAD_NAMES[k]) : text),
    /** A knock in the hands, each 0..1. */
    rumble(strong: number, weak: number, ms: number) { if (padLast) void (pad() as any)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {}); },
    read(): Input {
      const input: Input = { steer: key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'), throttle: key('KeyW', 'ArrowUp'), brake: key('KeyS', 'ArrowDown'), handbrake: down.has('Space') };
      const p = pad(), panel = front();
      this.look = [0, 0];
      if (p) {
        const b = p.buttons.map((x) => x.pressed), hit = (i: number) => b[i] && !before[i], [sx = 0, sy = 0] = p.axes;
        if (b.some(Boolean) || Math.abs(dead(sx)) + Math.abs(dead(sy)) > 0.3) padLast = true;
        this.look = [dead(p.axes[2]), dead(p.axes[3])];
        if (panel) {
          const lean = Math.max(Math.abs(sx), Math.abs(sy)) > 0.6; // the stick steps once per push
          if (hit(12)) panel.move(0, -1); if (hit(13)) panel.move(0, 1); if (hit(14)) panel.move(-1, 0); if (hit(15)) panel.move(1, 0);
          if (lean && !leaned) { if (Math.abs(sx) > Math.abs(sy)) panel.move(Math.sign(sx), 0); else panel.move(0, Math.sign(sy)); }
          leaned = lean;
          if (hit(4)) panel.turn?.(-1); if (hit(5)) panel.turn?.(1);
          if (hit(0)) panel.press(); else if (hit(1) || hit(9)) panel.close();
        } else {
          for (const [i, action] of Object.entries(PADS)) if (hit(+i)) press(action);
          const s = dead(sx);
          if (s) input.steer = Math.sign(s) * Math.min(1, Math.abs(s)) ** 1.4;
          input.throttle = Math.max(input.throttle, p.buttons[7]?.value ?? 0);
          input.brake = Math.max(input.brake, p.buttons[6]?.value ?? 0);
          input.handbrake ||= b[0];
          if (input.throttle + input.brake > 0.1) used = true;
        }
        before = b;
      }
      return front() ? { steer: 0, throttle: 0, brake: 0, handbrake: true } : input;
    },
  };
}
