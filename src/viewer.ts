/**
 * Turntable for a single asset, lit like the game.
 * /viewer.html?asset=truck&az=35&el=12&dist=9&y=1&fov=30
 * Each asset registers a loader below that resolves to an Object3D sitting on y = 0.
 */
import { Color, Mesh, MeshLambertNodeMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowNodeMaterial, WebGPURenderer } from 'three/webgpu';
import { positionWorld } from 'three/tsl';
import { addLights } from './look/lights';

const loaders = import.meta.glob<{ preview: () => Object3D | Promise<Object3D> }>('./*/*.preview.ts');

const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
const asset = q.get('asset') ?? 'truck';

const renderer = new WebGPURenderer({ antialias: true });
renderer.setPixelRatio(num('dpr', 1));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.append(renderer.domElement);
await renderer.init();

const scene = new Scene();
scene.background = new Color(0xf0c0b0);
const { sun } = addLights(scene);
const span = num('span', 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 500 });
sun.shadow.normalBias = 0.03;

const ground = new Mesh(new PlaneGeometry(400, 400), new MeshLambertNodeMaterial({ color: 0xd9a45a }));
ground.rotation.x = -Math.PI / 2;
// bare=1 leaves only the asset and its shadow, for cut-out pictures
if (q.has('bare')) { scene.background = null; document.documentElement.style.background = document.body.style.background = 'none'; const m = new ShadowNodeMaterial({ transparent: true }) as any; m.opacityNode = positionWorld.xz.length().smoothstep(3.1, 1.2).mul(0.4); ground.material = m; }
ground.receiveShadow = true;
scene.add(ground);

const key = Object.keys(loaders).find((k) => k.endsWith(`/${asset}.preview.ts`));
if (!key) throw new Error(`no preview for ${asset}; have ${Object.keys(loaders).join(', ')}`);
scene.add(await (await loaders[key]()).preview());

const camera = new PerspectiveCamera(num('fov', 30), innerWidth / innerHeight, 0.1, 1000);
let az = (num('az', 35) * Math.PI) / 180, el = (num('el', 12) * Math.PI) / 180, dist = num('dist', 12);
const ty = num('y', 1);
const place = () => {
  camera.position.set(Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(0, ty, 0);
};
addEventListener('pointermove', (e) => { if (e.buttons) { az -= e.movementX * 0.01; el = Math.min(1.5, Math.max(-0.1, el + e.movementY * 0.01)); } });
addEventListener('wheel', (e) => { dist *= 1 + e.deltaY * 0.001; });

let frames = 0;
renderer.setAnimationLoop(() => {
  place();
  renderer.render(scene, camera);
  if (++frames === 10) {
    (window as any).__stats = { triangles: renderer.info.render.triangles, calls: renderer.info.render.drawCalls };
    (window as any).__ready = true;
  }
});
