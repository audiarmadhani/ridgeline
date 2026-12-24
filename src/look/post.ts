import { RenderPipeline, type Camera, type Scene, type WebGPURenderer } from 'three/webgpu';
import { Fn, float, luminance, mix, pass, screenUV, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';

import { map } from '../maps/current';

import { stars } from './lights';

type N = any;

export function createPost(renderer: WebGPURenderer, scene: Scene, camera: Camera, photo = false) {
  const focus = uniform(14), focusRange = uniform(160), blur = uniform(1.0);
  const scenePass = pass(scene, camera) as N;
  const color = scenePass.getTextureNode();
  // Depth of field is for photos only: it costs about a fifth of the frame.
  const soft = (photo ? dof(color, scenePass.getViewZNode(), focus, focusRange, blur) : color) as N;
  const glow = bloom(soft, 0.16, 0.7, 0.95) as N;

  const pipeline = new RenderPipeline(renderer);
  pipeline.outputNode = Fn(() => {
    let c: N = soft.rgb.add(glow.rgb);
    // roll highlights off gently, so palette colours below white stay exactly as chosen
    const over = c.sub(0.8).max(0) as N;
    c = c.min(0.8).add(over.div(over.mul(3.2).add(1)));
    // shadows lean violet, saturation up a touch
    const l = luminance(c) as N;
    c = mix(vec3(l), c, float(map.grade?.saturation ?? 1.08));
    c = c.add(vec3(...(map.grade?.lift ?? [0.018, 0.006, 0.030])).mul(smoothstep(0.35, 0.0, l)));
    // moonlight: whatever no lamp reaches turns blue
    const dark = stars.mul(smoothstep(0.42, 0.08, l)).mul(0.55) as N;
    c = mix(c, l.mul(vec3(0.42, 0.62, 1.55)), dark);
    const d = screenUV.sub(0.5).length() as N;
    c = c.mul(smoothstep(0.95, 0.35, d).mul(0.16).add(0.84));
    return vec4(c, 1);
  })();
  return { pipeline, focus, focusRange, blur };
}
