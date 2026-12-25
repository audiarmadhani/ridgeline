/**
 * One opaque material covers the whole truck; per-vertex `fx` picks the finish. Reflections are painted
 * into the diffuse colour, not added as light, so the truck still goes dark at night.
 */
import { Color, MeshLambertNodeMaterial } from 'three/webgpu';
import {
  abs, attribute, cameraPosition, clamp, dot, float, fwidth, length, max, mix, mx_noise_float, normalGeometry, normalWorld, normalize,
  oneMinus, positionGeometry, positionWorld, pow, reflect, smoothstep, step, uniform, vec3, vec4,
} from 'three/tsl';

import { daylight } from '../look/lights';

export function createUniforms(stripe: number) {
  return {
    head: uniform(0),
    brake: uniform(0),
    mud: uniform(0),
    stripe: uniform(new Color(stripe)),
  };
}
export type TruckUniforms = ReturnType<typeof createUniforms>;

const lin = (h: number) => { const c = new Color(h); return vec3(c.r, c.g, c.b); };

const view = normalize(positionWorld.sub(cameraPosition));
const facing = clamp(dot(normalWorld, view.negate()), 0, 1);
const fresnel = pow(oneMinus(facing), 4);
const mirrorY = reflect(view, normalWorld).y;

/** Crisp antialiased band of half width w around d = 0. */
const band = (d: any, w: number) => {
  const aa = fwidth(d).mul(0.75).add(0.0004);
  return oneMinus(smoothstep(float(w).sub(aa), float(w).add(aa), abs(d)));
};

/** Side decal: runs over both arches and drops along the doors, echoing the arch line. */
export function wagonStripe(base: any, stripe: any) {
  const { y, z } = positionGeometry;
  const drop = clamp(z.add(0.93).div(0.17), 0, 1).mul(oneMinus(clamp(z.sub(0.72).div(0.17), 0, 1)));
  const line = y.sub(1.124).add(drop.mul(0.2));
  const red = band(line.sub(0.022), 0.0165);
  const orange = band(line.add(0.0145), 0.0125);
  const yellow = band(line.add(0.0415), 0.0075);
  return mix(mix(mix(base, stripe, red), lin(0xe8832f), orange), lin(0xf3c25a), yellow);
}

export function createBodyMaterial(u: TruckUniforms, wheel = false, stripes?: (base: any, stripe: any) => any, radius = 0.4) {
  const m = new MeshLambertNodeMaterial();
  const fx = attribute('fx', 'vec4') as any;
  const p = positionGeometry;
  let c: any = attribute('color', 'vec3');
  if (!wheel && stripes) c = mix(c, stripes(c, u.stripe), fx.y.mul(step(0.6, max(abs(normalGeometry.x), normalGeometry.z))));

  const paint = step(0.25, fx.x).mul(oneMinus(step(0.75, fx.x)));
  const chrome = step(0.75, fx.x);
  // Painted-in depth: the flanks sink towards the sill.
  if (!wheel) c = mix(c, c.mul(mix(vec3(0.58, 0.62, 0.76), vec3(1.06), smoothstep(0.5, 1.3, p.y))), paint);
  c = mix(c, lin(0xe9e4f2), paint.mul(fresnel).mul(0.3));
  const mirror = mix(lin(0x8d7f8c), lin(0xffffff), smoothstep(-0.12, 0.1, mirrorY)).mul(mix(1, 0.72, smoothstep(0.2, 0.9, mirrorY)));
  c = mix(c, c.mul(mirror).mul(1.15), chrome);

  // Mud: a dusty film that fades upwards, and hard-edged splatter whose top edge is broken up by noise.
  const reach = wheel ? float(0.2) : float(0.85 + radius);
  const n1 = mx_noise_float(p.mul(vec3(9, 9, 7))), n2 = mx_noise_float(p.mul(vec3(34, 34, 26)));
  const height = wheel ? length(p.yz).sub(0.3 * radius).div(0.7 * radius).oneMinus().mul(0.35) : p.y.sub(0.5).div(reach.sub(0.5));
  const level = u.mud.mul(wheel ? 0.8 : 1.05).sub(height).add(n1.mul(0.22));
  const film = clamp(level.mul(0.8), 0, 0.42).mul(smoothstep(0, 0.05, u.mud));
  const splat = smoothstep(0.0, 0.05, clamp(level.mul(0.8), -1, 0.6).add(n2.mul(0.46)).sub(0.3)).mul(smoothstep(0, 0.05, u.mud));
  c = mix(mix(c, lin(0xa9805f), film), lin(0x80573d), splat.mul(0.92));

  m.colorNode = vec4(c, 1);
  const headGlow = lin(0xffdc9c).mul(attribute('color', 'vec3') as any).mul(fx.z).mul(u.head).mul(3.5);
  const tailGlow = lin(0xff2a18).mul(fx.w).mul(max(u.brake.mul(4), u.head.mul(0.8)));
  // moonlight alone leaves it a black shape from behind, and it is what the eye follows: it keeps a little light of its own at night
  const lift = c.mul(lin(0x9fb0ff)).mul(smoothstep(0.7, 0.2, daylight)).mul(normalWorld.y.mul(0.35).add(0.65)).mul(0.3);
  m.emissiveNode = headGlow.add(tailGlow).add(lift);
  return m;
}

export function createGlassMaterial(from = 1.28, to = 1.9) {
  const m = new MeshLambertNodeMaterial({ transparent: true, depthWrite: false });
  const { x, y, z } = positionGeometry;
  // A soft gradient up the pane, a pair of slanted sheens, and more sky at grazing angles.
  const up = smoothstep(from, to, y);
  const slant = x.add(z).add(y.mul(0.55)).add(dot(view, vec3(0.5, 0, 0.5)));
  const sheen = smoothstep(0.0, 0.012, slant.mul(1.1).fract().sub(0.62)).mul(oneMinus(smoothstep(0.0, 0.012, slant.mul(1.1).fract().sub(0.8))));
  const amount = up.mul(0.2).add(sheen.mul(0.09)).add(fresnel.mul(0.5));
  m.colorNode = vec4(mix(lin(0x1c2738), lin(0xa9bbdc), clamp(amount, 0, 1)), 1);
  m.opacityNode = clamp(float(0.82).add(amount.mul(0.4)), 0, 0.96);
  return m;
}
