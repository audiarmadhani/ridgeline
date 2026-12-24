import { DoubleSide, MeshLambertNodeMaterial, type NodeBuilder } from 'three/webgpu';
import {
  attribute, cameraPosition, diffuseColor, dot, Fn, frontFacing, instanceColor, mix, modelWorldMatrix, normalViewGeometry,
  positionLocal, positionWorld, select, sin, time, uniform, vec2, vec3, vec4, vertexColor,
} from 'three/tsl';
import { palette } from '../look/palette';
import { sunDirection } from '../look/lights';

const sun = uniform(sunDirection);
const plant = attribute<'vec4'>('plant', 'vec4');

/**
 * three multiplies instanceColor over the whole surface. Trunks must keep their own colour, so this
 * replaces that step: the tint is applied where the `plant` attribute says there is a leaf.
 */
class FoliageMaterial extends MeshLambertNodeMaterial {
  underside = 0.62;

  override setupDiffuseColor(builder: NodeBuilder) {
    // Undersides sit in the shade of their own leaf.
    const base = vertexColor().rgb.mul(select(frontFacing, 1, mix(1, this.underside, plant.x)));
    const tinted = (builder.object as { instanceColor?: unknown }).instanceColor ? mix(base, base.mul(instanceColor), plant.x) : base;
    diffuseColor.assign(vec4(tinted, 1));
  }
}

export interface FoliageOptions {
  /** Strength of the glow when looking into the sun through the leaves. */
  glow: number;
  /** Metres the shadow lookup moves toward the sun. Hides leaf-on-leaf shadow noise, keeps shadows of other things. */
  shadowLift: number;
  /** Brightness of the back of a leaf. */
  underside: number;
}

export function foliageMaterial({ glow, shadowLift, underside }: FoliageOptions) {
  const m = new FoliageMaterial({ side: DoubleSide });
  m.underside = underside;

  // Leaves carry the normal of the crown they belong to, so it must not flip on back faces.
  m.normalNode = normalViewGeometry;

  // instancedMesh() has already run when positionNode is evaluated: positionLocal is past the instance matrix.
  m.positionNode = Fn(() => {
    const w = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz;
    const phase = dot(w.xz, vec2(0.13, 0.09));
    const gust = sin(time.mul(0.8).add(phase)).mul(0.5).add(sin(time.mul(1.9).add(phase.mul(2.7))).mul(0.22)).add(0.35);
    const cross = sin(time.mul(1.3).add(phase.mul(1.9)));
    const push = vec3(gust, 0, cross.mul(0.35)).mul(plant.y);
    const f = time.mul(5.5).add(plant.w.mul(6.283)).add(phase.mul(6));
    const shiver = vec3(sin(f), sin(f.mul(1.31).add(1)), sin(f.mul(0.83).add(2))).mul(plant.z);
    return positionLocal.add(push).add(shiver);
  })();

  m.receivedShadowPositionNode = positionWorld.add(sun.mul(plant.x.mul(shadowLift)));

  // Low sun behind the tree: leaves light up around it.
  const view = positionWorld.sub(cameraPosition).normalize();
  const facing = dot(view, sun).max(0);
  m.emissiveNode = diffuseColor.rgb.mul(palette.sun).mul(facing.pow(3).mul(glow).mul(plant.x));
  return m;
}
