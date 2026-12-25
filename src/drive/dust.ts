import { Color, InstancedBufferAttribute, NormalBlending, Sprite, SpriteNodeMaterial, Vector3, type Scene } from 'three/webgpu';
import { Fn, cameraWorldMatrix, positionView, float, instancedDynamicBufferAttribute, smoothstep, texture, uv, vec4 } from 'three/tsl';
import { map } from '../maps/current';
import { daylight } from '../look/lights';
import { palette } from '../look/palette';
import { groundHeight, noiseTex } from '../world/ground';
import type { Vehicle } from './vehicle';

type N = any;
const MAX = 260;
const dry = map.weather.rain ? 0.15 : 1; // rain keeps the dust down

/** Soft puffs thrown up by the wheels: dust on dirt, spray in water. */
export function createDust(scene: Scene) {
  const place = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4), look = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: NormalBlending });
  const p = instancedDynamicBufferAttribute(place, 'vec4') as N, l = instancedDynamicBufferAttribute(look, 'vec4') as N;
  m.positionNode = p.xyz; m.scaleNode = p.w;
  m.colorNode = Fn(() => {
    const c = uv().sub(0.5) as N, r = c.length() as N;
    const n = (texture(noiseTex, uv().mul(0.22).add(l.a.mul(7.3))) as N).b as N;
    const soft = smoothstep(0.5, 0.12, r.add(n.sub(0.5).mul(0.35))) as N;
    // thins out toward the ground, which would otherwise cut the puff off in a straight line
    const w = (cameraWorldMatrix as N).mul(vec4(positionView, 1)).xyz as N, above = w.y.sub(groundHeight(w.xz)) as N;
    return vec4(l.rgb.mul(daylight), soft.mul(l.a).mul(float(0.36)).mul(smoothstep(0, 0.45, above)));
  })();
  const sprite = new Sprite(m);
  sprite.count = MAX; sprite.frustumCulled = false; sprite.renderOrder = 5;
  scene.add(sprite);

  const puffs = Array.from({ length: MAX }, () => ({ at: new Vector3(0, -999, 0), v: new Vector3(), age: 9, life: 1, size: 1, color: new Color(), strength: 0 }));
  let next = 0, debt = [0, 0, 0, 0];
  const dirt = new Color().copy(palette.dirt.value).lerp(new Color(0xffe2c4), 0.25), sand = new Color().copy(palette.shore.value).lerp(new Color(0xffffff), 0.2), mudClod = new Color().copy(palette.dirt.value).multiplyScalar(0.45), snow = new Color(0xffffff), spray = new Color(0xe9f0f5);

  return {
    update(v: Vehicle, dt: number) {
      v.wheels.forEach((w, i) => {
        const roll = Math.abs(w.spin) * v.spec.radius;
        const kind = w.surface.cover;
        const amount = !w.grounded ? 0 : kind === 'water' ? roll * 5 : kind === 'mud' ? roll * 0.8 + w.slip * 9 : kind === 'ice' || kind === 'rock' ? w.slip : (kind === 'dirt' || kind === 'sand' || kind === 'snow') ? (Math.max(0, roll - 1.8) * 2.6 + w.slip * 9) * dry : w.slip * 4 * dry;
        debt[i] = Math.min(4, debt[i] + amount * dt);
        while (debt[i] >= 1) {
          debt[i]--;
          const f = puffs[next = (next + 1) % MAX], wet = kind === 'water' || kind === 'mud';
          f.at.copy(w.contact); f.at.y += wet ? 0.35 : 0.12; f.at.x += (Math.random() - 0.5) * 0.3; f.at.z += (Math.random() - 0.5) * 0.3;
          f.v.copy(v.velocity).multiplyScalar(wet ? 0.45 : 0.22); f.v.x += (Math.random() - 0.5) * 1.1; f.v.z += (Math.random() - 0.5) * 1.1; f.v.y = wet ? 1.8 + Math.random() * 1.6 : 0.5 + Math.random() * 0.8;
          f.age = 0; f.life = wet ? 0.5 + Math.random() * 0.4 : 1.1 + Math.random() * 1.5; f.size = kind === 'mud' ? 0.16 : wet ? 0.5 : 0.7 + Math.random() * 0.6;
          f.color.copy(kind === 'water' ? spray : kind === 'mud' ? mudClod : kind === 'snow' ? snow : kind === 'sand' ? sand : dirt); f.strength = Math.min(1, 0.35 + amount * 0.02);
        }
      });
      puffs.forEach((f, i) => {
        f.age += dt;
        const t = f.age / f.life;
        if (t >= 1) { place.setXYZW(i, 0, -999, 0, 0); return; }
        f.v.multiplyScalar(1 - 1.6 * dt); if (f.life < 1) f.v.y -= 7 * dt;
        f.at.addScaledVector(f.v, dt); f.at.x += 0.5 * dt;
        place.setXYZW(i, f.at.x, f.at.y, f.at.z, f.size * (0.6 + 1.7 * Math.sqrt(t)));
        look.setXYZW(i, f.color.r, f.color.g, f.color.b, f.strength * (1 - t) * Math.min(1, t * 9));
      });
      place.needsUpdate = look.needsUpdate = true;
    },
  };
}
