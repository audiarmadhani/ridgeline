import { show } from './build';
import { createLookout } from './lookout';

/** beacon=0..1, t=seconds, night=1, turn=radians, oy=metres. */
export const preview = () => {
  const q = new URLSearchParams(location.search);
  const l = createLookout();
  l.setBeacon(Number(q.get('beacon') ?? 0));
  l.update(Number(q.get('t') ?? 0.6));
  l.root.rotation.y = Number(q.get('turn') ?? 0);
  l.root.position.y = Number(q.get('oy') ?? 0);
  return show(l.root);
};
