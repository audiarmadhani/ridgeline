import type { Object3D } from 'three/webgpu';
import { show } from './build';
import { createCairn, createLog, createSign, createWinchPost } from './index';

/** Everything small in one row. only=cairn|post|log|sign, text=..., len=metres. */
export const preview = () => {
  const q = new URLSearchParams(location.search), only = q.get('only');
  const all: Record<string, () => Object3D> = {
    cairn: createCairn, post: () => createWinchPost().root, log: () => createLog(Number(q.get('len') ?? 3.2)), sign: () => createSign(q.get('text') ?? 'Lookout 2'),
  };
  const place: Record<string, [number, number]> = { cairn: [-2.3, 0.4], post: [-1.1, 0.7], log: [0.2, 2.1], sign: [1.0, 0] };
  return show(...Object.entries(all).filter(([k]) => !only || k === only).map(([k, make]) => {
    const o = make();
    if (!only) o.position.set(place[k][0], 0, place[k][1]);
    return o;
  }));
};
