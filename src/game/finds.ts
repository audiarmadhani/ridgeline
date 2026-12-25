import { Color, Group, MathUtils, Mesh, MeshBasicNodeMaterial, SphereGeometry, Vector3, type Scene } from 'three/webgpu';
import { Kit, box, tube, circle, type P3 } from '../truck/geo';
import { bar, beam, solid, spin, wood } from '../landmarks/build';
import { map } from '../maps/current';
import { heightAt } from '../world/height';

const KEY = 'ridgeline.finds', NEAR = 4.6;
type Found = Record<string, number[]>;
const all = (): Found => { try { const f = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return f && typeof f === 'object' && !Array.isArray(f) ? f : {}; } catch { return {}; } };
export const foundIn = (id: string): number[] => { const f = all()[id]; return Array.isArray(f) ? [...new Set(f)].filter((i) => Number.isInteger(i) && i >= 0 && i < 20) : []; };

/** A supply crate with a rolled tarp and a storm lantern on top. */
function crateModel() {
  const kit = new Kit(), W = 1.15, D = 0.8, H = 0.62;
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const y = 0.12 + i * 0.205;
    kit.add(box(W, 0.19, 0.045, 0.01).move(0, y, (s * D) / 2), { color: [wood.plank, wood.honey, wood.plank][i] });
    kit.add(box(0.045, 0.19, D - 0.06, 0.01).move((s * W) / 2, y, 0), { color: [wood.honey, wood.plank, wood.honey][i] });
  }
  for (let i = 0; i < 4; i++) kit.add(box(W + 0.06, 0.04, 0.2, 0.01).move(0, H + 0.03, -0.31 + i * 0.207), { color: i % 2 ? wood.plank : wood.honey });
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.add(box(0.08, H + 0.04, 0.08, 0.012).move((x * (W - 0.02)) / 2, H / 2, (z * (D - 0.02)) / 2), { color: wood.beam });
  for (const x of [-0.3, 0.3]) kit.add(box(0.07, 0.012, D + 0.14, 0.003).move(x, H + 0.058, 0), { color: 0xd9661f });
  kit.add(bar([-0.4, H + 0.15, 0.2], [0.42, H + 0.15, 0.2], 0.1, 12, 0.03), { color: 0x6f7d4c, crease: 60 });
  // the lantern
  const x = 0.18, z = -0.16, y = H + 0.05;
  kit.add(spin([[0.1, y], [0.1, y + 0.05], [0.07, y + 0.07]], 12).move(x, 0, z), { color: 0xc94a35 });
  kit.add(spin([[0.075, y + 0.29], [0.09, y + 0.3], [0.05, y + 0.36], [0, y + 0.37]], 12).move(x, 0, z), { color: 0xc94a35 });
  for (const a of [0, 1, 2, 3]) kit.add(bar([x + Math.cos(a * 1.571) * 0.078, y + 0.06, z + Math.sin(a * 1.571) * 0.078], [x + Math.cos(a * 1.571) * 0.078, y + 0.3, z + Math.sin(a * 1.571) * 0.078], 0.006, 5), { color: wood.iron });
  kit.add(tube(circle(0.1, 14).map(([u, v]): P3 => [x + u, y + 0.4 + v * 0.9, z]), 0.007, 5, [0, 0, 1], true), { color: wood.iron });
  kit.add(beam([-0.62, 0.03, 0], [0.62, 0.03, 0], 0.7, 0.06), { color: wood.dark });
  return { mesh: solid(kit), lamp: [x, y + 0.18, z] as P3 };
}

/** Three crates per map, each a short way off the trail. Driving up to one picks it up. */
export function createFinds(scene: Scene, say: (text: string, seconds?: number) => void) {
  const have = new Set(foundIn(map.id)), model = crateModel(), glow = new SphereGeometry(0.062, 12, 10).scale(1, 1.5, 1);
  const lit = new Color(0xffc861).multiplyScalar(1.6), out = new Color(0x4a4038);
  const list = (map.finds ?? []).map((f, i) => {
    const g = new Group(), lamp = new Mesh(glow, new MeshBasicNodeMaterial({ color: have.has(i) ? out : lit }));
    lamp.position.set(...model.lamp);
    const beacon = new Mesh(new SphereGeometry(0.13, 14, 10), new MeshBasicNodeMaterial({ color: 0xffd06a, transparent: true, opacity: 0.95 }));
    beacon.visible = !have.has(i);
    g.add(model.mesh.clone(), lamp, beacon); g.position.set(f.x, heightAt(f.x, f.z) - 0.02, f.z); g.rotation.y = i * 2.1 + 0.4; g.scale.setScalar(1.25);
    g.traverse((o) => { if (o !== lamp && o !== beacon) o.castShadow = true; });
    scene.add(g);
    return { ...f, i, lamp, beacon };
  });
  let clock = 0;
  return {
    total: list.length,
    get count() { return have.size; },
    /** The nearest crate still to be found, within sight. */
    near(p: Vector3) {
      let best: { x: number; z: number } | null = null, d = 75;
      for (const f of list) { const r = Math.hypot(f.x - p.x, f.z - p.z); if (!have.has(f.i) && r < d) { d = r; best = f; } }
      return best;
    },
    update(p: Vector3, dt: number) {
      clock += dt;
      for (const f of list) {
        if (have.has(f.i)) continue;
        f.beacon.position.y = 2.1 + Math.sin(clock * 2 + f.i) * 0.12;
        const d = Math.hypot(f.x - p.x, f.z - p.z, heightAt(f.x, f.z) - p.y); f.beacon.scale.setScalar(MathUtils.clamp(d / 22, 1, 3));
        if (!(d <= NEAR)) continue;
        have.add(f.i); f.beacon.visible = false; (f.lamp.material as MeshBasicNodeMaterial).color.copy(out);
        try { localStorage.setItem(KEY, JSON.stringify({ ...all(), [map.id]: [...have] })); } catch { /* private window */ }
        say(have.size === list.length ? `${f.name}. That was the last crate here` : `${f.name}. Crate ${have.size} of ${list.length}`, 5);
      }
    },
  };
}
