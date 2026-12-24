import { Color, DirectionalLight, HemisphereLight, Mesh, type InstancedMesh, type Scene } from 'three/webgpu';
import { build, chosen } from '.';

/** /viewer.html?asset=garage&car=<id>. Extra query flags: mud=0..1, lights=1, brake=1, steer=radians, flex=metres, spin=radians,
 * bump=metres, night=1; ox/oy/oz move the truck under the camera. */
export const preview = async () => {
  const q = new URLSearchParams(location.search);
  const num = (k: string) => Number(q.get(k) ?? 0);
  const t = await build(chosen());
  t.setMud(num('mud'));
  t.setHeadlights(num('lights') > 0);
  t.setBrake(num('brake') > 0);
  t.wheels.forEach((w, i) => {
    if (i < 2) w.rotation.y = num('steer');
    w.rotation.x = num('spin');
    w.position.y += num('flex') * (i === 0 || i === 3 ? 1 : -1) + num('bump');
  });
  t.update();
  t.root.position.set(num('ox'), num('oy'), num('oz'));
  let triangles = 0, draws = 0;
  t.root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    draws++;
    triangles += (o.geometry.index!.count / 3) * ((o as InstancedMesh).count ?? 1);
  });
  console.warn(`${t.spec.id}: ${triangles} triangles, ${draws} draws`);
  if (num('night')) {
    setTimeout(() => {
      const scene = t.root.parent as Scene;
      scene.background = new Color(0x1d3a66);
      for (const o of scene.children) {
        if (o instanceof DirectionalLight) { o.intensity = 0.7; o.color.set(0x7fa8ff); }
        if (o instanceof HemisphereLight) { o.intensity = 0.6; o.color.set(0x5f86d8); o.groundColor.set(0x1c2c55); }
      }
    });
  }
  return t.root;
};
