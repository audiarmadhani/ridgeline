import type { Input } from './vehicle';

export type Action = 'range' | 'lockers' | 'lights' | 'reset' | 'winch' | 'menu' | 'garage' | 'time' | 'back' | 'workshop';
/** What the keys and the pad do while the workshop is open. */
export interface Panel { isOpen: boolean; move(dx: number, dy: number): void; press(): void; close(): void }

/** Keyboard and gamepad, merged. `pressed` fires once per press. */
export function createControls(pressed: (action: Action) => void, panel: Panel) {
  const down = new Set<string>();
  const actions: Record<string, Action> = { KeyQ: 'range', KeyE: 'lockers', KeyL: 'lights', KeyR: 'reset', KeyF: 'winch', KeyM: 'menu', KeyT: 'time', KeyV: 'garage', KeyC: 'back', KeyB: 'workshop' };
  const arrows: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  let used = false;
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    if (panel.isOpen) {
      if (arrows[e.code]) { e.preventDefault(); panel.move(...arrows[e.code]); }
      if (!e.repeat && (e.code === 'KeyB' || e.code === 'Escape')) panel.close();
      if (!e.repeat && ['KeyL', 'KeyT'].includes(e.code)) pressed(actions[e.code]);
      return;
    }
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (!e.repeat && actions[e.code]) pressed(actions[e.code]);
    down.add(e.code); if (!['KeyM', 'KeyV', 'KeyB', 'KeyT', 'KeyL', 'Tab', 'Enter', 'Escape'].includes(e.code)) used = true;
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => down.clear());

  const key = (...codes: string[]) => (codes.some((c) => down.has(c)) ? 1 : 0);
  const dead = (v: number) => (Math.abs(v) < 0.12 ? 0 : (v - Math.sign(v) * 0.12) / 0.88);
  const pads: Record<number, Action> = { 2: 'range', 3: 'lockers', 1: 'lights', 8: 'reset', 5: 'winch', 9: 'menu', 13: 'time', 12: 'garage', 14: 'back', 15: 'workshop' };
  let before: boolean[] = [];

  return {
    /** Look around with the right stick, as [x, y]. */
    look: [0, 0] as [number, number],
    get used() { return used; },
    read(): Input {
      const input: Input = {
        steer: key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'), throttle: key('KeyW', 'ArrowUp'), brake: key('KeyS', 'ArrowDown'), handbrake: down.has('Space'),
      };
      const pad = navigator.getGamepads?.().find((p) => p?.connected);
      this.look = [0, 0];
      if (pad) {
        const b = pad.buttons.map((x) => x.pressed);
        if (panel.isOpen) {
          const hit = (i: number) => b[i] && !before[i];
          if (hit(12)) panel.move(0, -1); if (hit(13)) panel.move(0, 1); if (hit(14)) panel.move(-1, 0); if (hit(15)) panel.move(1, 0);
          if (hit(0)) panel.press(); if (hit(1)) panel.close();
          before = b; this.look = [dead(pad.axes[2] ?? 0), dead(pad.axes[3] ?? 0)];
          return { steer: 0, throttle: 0, brake: 0, handbrake: true };
        }
        for (const [i, action] of Object.entries(pads)) if (b[+i] && !before[+i]) { pressed(action); used = true; }
        before = b;
        const s = dead(pad.axes[0]);
        if (s) input.steer = s * Math.abs(s) ** 0.4;
        input.throttle = Math.max(input.throttle, pad.buttons[7]?.value ?? 0);
        input.brake = Math.max(input.brake, pad.buttons[6]?.value ?? 0);
        input.handbrake ||= b[0];
        this.look = [dead(pad.axes[2] ?? 0), dead(pad.axes[3] ?? 0)];
        if (input.throttle + input.brake > 0.1) used = true;
      }
      return panel.isOpen ? { steer: 0, throttle: 0, brake: 0, handbrake: true } : input;
    },
  };
}
