import { BufferAttribute, BufferGeometry, Mesh, MeshLambertNodeMaterial, type Scene } from 'three/webgpu';
import { Fn, mix, vec2, normalWorldGeometry, positionWorld, smoothstep, texture, transformNormalToView } from 'three/tsl';
import { map } from '../maps/current';
import { palette } from '../look/palette';
import { fieldColor, leanToSun, noiseTex } from './ground';
import { HALF, heightAt } from './height';
import { clamp01 } from './noise';

const RINGS = 300, SPOKES = 1300, R0 = 470, R1 = 9500;

/** The mountains: one ring mesh from the edge of the map to the horizon, denser nearby. */
export function createBackdrop(scene: Scene) {
  const pos = new Float32Array(RINGS * SPOKES * 3), idx: number[] = [];
  for (let r = 0; r < RINGS; r++) {
    const rad = R0 * Math.pow(R1 / R0, r / (RINGS - 1));
    for (let s = 0; s < SPOKES; s++) {
      const a = (s / SPOKES) * Math.PI * 2, x = Math.cos(a) * rad, z = Math.sin(a) * rad, k = (r * SPOKES + s) * 3;
      // tuck under the playable square, then meet it at the edge
      const inside = clamp01((HALF - 1 - Math.max(Math.abs(x), Math.abs(z))) / 9);
      pos[k] = x; pos[k + 1] = heightAt(x, z) - inside * 14; pos[k + 2] = z;
      if (r < RINGS - 1) {
        const b = r * SPOKES + ((s + 1) % SPOKES), c = (r + 1) * SPOKES + s, d = (r + 1) * SPOKES + ((s + 1) % SPOKES), a0 = r * SPOKES + s;
        idx.push(a0, b, c, b, d, c);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();

  const m = new MeshLambertNodeMaterial();
  m.colorNode = Fn(() => {
    const p = positionWorld, up = normalWorldGeometry.y;
    const n = texture(noiseTex, p.xz.div(620)).g.sub(0.5) as any, f = texture(noiseTex, p.xz.div(130)).b.sub(0.5) as any;
    const rock = mix(palette.rock, palette.rockWarm, n.add(0.5)).mul(f.mul(0.12).add(1));
    const field = fieldColor(p.xz, n.mul(0.9).add(0.55)).mul(0.86);
    // strata: thin darker bands that follow height, strongest on cliffs
    const band = (texture(noiseTex, vec2(p.y.div(900).add(n.mul(0.22)), 0.37)) as any).b.sub(0.5);
    const cliff = rock.mul(band.mul(map.backdrop.strata).mul(smoothstep(0.85, 0.55, up)).add(1));
    const high = smoothstep(map.backdrop.rock, map.backdrop.rock + 210, p.y.add(n.mul(260)));
    let c: any = mix(cliff, field, smoothstep(0.76, 0.79, up.add(f.mul(0.22))).mul(high.oneMinus()));
    const snow = smoothstep(map.backdrop.peak, map.backdrop.peak + 180, p.y.add(n.mul(300))).mul(smoothstep(0.52, 0.66, up.add(f.mul(0.25))));
    c = mix(c, palette.peak, snow);
    return c;
  })();
  m.normalNode = transformNormalToView(leanToSun(normalWorldGeometry));
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  scene.add(mesh);
}
