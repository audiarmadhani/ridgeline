import { Frustum, GPUTimer, Matrix4, Object3D, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { createChase } from './drive/chase';
import { createControls } from './drive/controls';
import { createDriver } from './drive/driver';
import { createSolid } from './drive/solid';
import { createWinch } from './drive/winch';
import { createFinds } from './game/finds';
import { createGoal } from './game/goal';
import { createHud } from './game/hud';
import { createScout } from './game/scout';
import { createWorkshop } from './game/workshop';
import { createDaytime, type TimeName } from './look/daytime';
import { addLights } from './look/lights';
import { createPost } from './look/post';
import { addSky } from './look/sky';
import { addWeather } from './look/weather';
import { map, mapId } from './maps/current';
import { createTrail } from './game/trail';
import { build, chosen, keepSetup, remember } from './vehicles';
import { createBeams } from './vehicles/rig';
import type { Spec } from './vehicles/types';
import { createBackdrop } from './world/backdrop';
import { createGrass } from './world/grass';
import { heightAt } from './world/height';
import { createPatch } from './world/patch';
import { createScatter, SHADOWS } from './world/scatter';
import { createTerrain } from './world/terrain';
import { createPools, createWater } from './world/water';

const q = new URLSearchParams(location.search);
const nums = (k: string) => (q.has(k) ? q.get(k)!.split(',').map(Number) : null);

const renderer = new WebGPURenderer({ antialias: true });
renderer.setPixelRatio(Number(q.get('dpr') ?? Math.min(devicePixelRatio, 1.5)));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.append(renderer.domElement);
await renderer.init();

const scene = new Scene();
const lights3 = addLights(scene), { sun } = lights3, daytime = createDaytime(lights3);
if (q.has('time')) daytime.set(q.get('time') as TimeName, true);
addSky(scene);
createBackdrop(scene);
const terrain = createTerrain(scene);
const grass = createGrass(scene);
const patch = createPatch(scene);
const pools = createPools(scene); // they read the depth of the picture, which a reflection does not have
const water = map.water ? createWater(scene, () => [...grass.meshes, ...pools, patch.mesh]) : null;
const scatter = createScatter(scene);
addWeather(scene);
const hud = createHud((spec) => void change(spec), () => modify()), goal = createGoal(scene, (all) => hud.arrive(all));
scatter.trunks.push(...goal.legs);

const say = (text: string, seconds?: number) => hud.say(text, seconds);
const beams = createBeams(), first = await build(chosen(), beams);
const solid = createSolid(scatter);
const driver = createDriver(scene, first, solid, grass.truckAt);
const [sx, sz, sh = 0] = nums('at') ?? [map.start.x, map.start.z, map.start.heading];
driver.vehicle.place(sx, sz, sh); driver.snap();
const winch = createWinch(scene, driver.vehicle, solid), trail = createTrail(scene, solid, say), finds = createFinds(scene, say), scout = createScout(say, winch);

const camera = new PerspectiveCamera(Number(q.get('fov') ?? map.opening.fov ?? 34), innerWidth / innerHeight, 0.2, 14000);
const chase = createChase(camera, renderer.domElement, solid);

let lights = q.get('time') === 'night';
/** Trades the truck for another one from the garage, right where it stands. */
let changing = false;
async function change(spec: Spec) {
  hud.closeMenu();
  if (changing || spec.id === driver.vehicle.spec.id) return;
  changing = true;
  driver.swap(await build(spec, beams)); driver.truck.setHeadlights(lights);
  remember(spec); settle(); showState(); hud.say(spec.name, 2.5, true);
  changing = false;
}
const settle = () => { const s = driver.vehicle.spec; chase.fit((s.rear - s.front) / 4.42); hud.driving(s); };
settle();
driver.truck.setHeadlights(lights);
const workshop = createWorkshop((setup) => { driver.refit(setup); driver.truck.setHeadlights(lights); keepSetup(driver.truck.spec, setup); }, (view, panel) => chase.show(view, panel));
function modify() { hud.closeMenu(); goal.skip(); workshop.open(driver.truck.spec, driver.truck.setup); }
const controls = createControls((action) => {
  const v = driver.vehicle;
  if (action === 'range') v.lowRange = !v.lowRange;
  if (action === 'lockers') v.locked = !v.locked;
  if (action === 'lights') driver.truck.setHeadlights(lights = !lights);
  if (action === 'reset') { v.recover(); driver.snap(); }
  if (action === 'back') { const c = trail.last; v.place(c.x, c.z, c.heading); driver.snap(); }
  if (action === 'winch') hud.say(!winch.toggle() ? 'Nothing ahead to hook the winch to' : v.winch ? 'Winch hooked on. Keep a little throttle, F lets go' : 'Winch off', 3, true);
  if (action === 'time') { const t = daytime.next(); if ((t === 'night') !== lights) driver.truck.setHeadlights(lights = t === 'night'); return; }
  if (action === 'menu') { hud.toggleMaps(); return; }
  if (action === 'garage') { hud.toggleGarage(); return; }
  if (action === 'workshop') { modify(); return; }
  goal.skip();
  showState();
}, workshop);
function showState() {
  const v = driver.vehicle;
  hud.state({ winch: !!v.winch, low: v.lowRange, locked: v.locked });
}

/** A word of help after a few seconds of spinning on the spot. */
let stuck = 0, hinted = -60;
function watchForTrouble(trying: boolean, dt: number, now: number) {
  const v = driver.vehicle;
  stuck = trying && Math.abs(v.forwardSpeed) < 0.35 && !v.winch ? stuck + dt : 0;
  if (stuck < 2.5 || now - hinted < 20 || scout.speaking) return;
  hinted = now; stuck = 0;
  const upright = new Vector3(0, 1, 0).applyQuaternion(v.rotation).y > 0.5;
  hud.say(!upright ? 'R puts it back on its wheels' : !v.lowRange ? 'Stuck? Q for low range' : !v.locked ? 'Stuck? E locks the diffs' : winch.find() ? `Stuck? F hooks the winch to ${winch.post ? 'the post' : 'something ahead'}` : 'Stuck? Back up and pick another line, or R to recover', 6);
}

// Three shadow maps: sharp around the truck, softer out to the tree line.
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { near: 1, far: 1200 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
const cascades = new CSMShadowNode(sun, { cascades: 3, maxFar: SHADOWS, mode: 'practical', lightMargin: 260 });
cascades.fade = true;
(sun.shadow as any).shadowNode = cascades;

// ?off=grass,shadow,trees,water,post for profiling
const off = new Set((q.get('off') ?? '').split(','));
if (off.has('shadow')) sun.castShadow = false;
if (off.has('grass')) grass.meshes.forEach((m) => { m.visible = false; });
if (off.has('water') && water) water.visible = false;

const post = createPost(renderer, scene, camera, q.has('photo'));

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); cascades.updateFrustums(); renderer.setSize(innerWidth, innerHeight); });

const forward = new Vector3(), frustum = new Frustum(), viewProjection = new Matrix4();
function draw() {
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
  patch.update(driver.vehicle.position.x, driver.vehicle.position.z);
  terrain.update(camera.position, frustum);
  if (!off.has('grass')) grass.update(renderer, camera);
  if (!off.has('trees')) scatter.update(camera.position, camera.getWorldDirection(forward), frustum);
  post.focus.value = camera.position.distanceTo(driver.truck.root.position);
  if (off.has('post')) renderer.render(scene, camera); else post.pipeline.render();
}

/** ?bench=1 renders back to back and reads GPU timestamps, so CPU load does not distort the numbers. */
async function bench() {
  const timer = new GPUTimer(renderer), gpu: number[] = [], cpu: number[] = [];
  for (let i = 0; i < 60; i++) {
    timer.begin();
    const a = performance.now(); draw(); cpu.push(performance.now() - a);
    gpu.push((await timer.end())?.delta ?? 0);
  }
  const at = (t: number[], k: number) => Math.round(t.sort((a, b) => a - b)[k] * 10) / 10;
  return { gpu: at(gpu, 30), gpuBest: at(gpu, 3), cpu: at(cpu, 30) };
}

// The opening shot: truck in the grass, lake and mountains behind. The chase camera takes over on the first input.
// ?cam=x,heightAboveGround,z & look=x,heightAboveGround,z fix the camera anywhere instead.
const [cx, cy, cz] = nums('cam') ?? map.opening.from, [lx, ly, lz] = nums('look') ?? map.opening.to;
const target = new Vector3(lx, heightAt(lx, lz) + ly, lz);
let opening = !q.has('chase'), ease = 0;
const from = new Object3D(), CHASE_FOV = 44;

// Keep up with the display by drawing fewer pixels: a step down after each slow stretch, never back up, so it settles.
let slow = 0, timed = 0;
function keepPace(ms: number) {
  if (q.has('dpr') || q.has('bench') || frames < 90 || ms > 250) return; // still warming up, or the tab was hidden
  slow += ms;
  if (++timed < 90) return;
  const ratio = renderer.getPixelRatio();
  if (slow / timed > 18.5 && ratio > 1) renderer.setPixelRatio(Math.max(1, ratio * 0.87));
  slow = timed = 0;
}

let last = performance.now(), frames = 0;
const still = { steer: 0, throttle: 0, brake: 0, handbrake: true };
renderer.setAnimationLoop(async (now) => {
  keepPace(now - last);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  const input = controls.read();
  if (opening && (controls.used || chase.touched || workshop.isOpen) && !q.has('cam')) { opening = false; hud.begin(); ease = 1; from.position.copy(camera.position); from.quaternion.copy(camera.quaternion); }
  const before = driver.vehicle.winch;
  driver.update(opening ? still : input, dt); winch.update(dt); goal.update(driver.vehicle.position, dt); finds.update(driver.vehicle.position, dt);
  if (!opening && !goal.playing) scout.update(driver.vehicle, input.throttle > 0.4, dt);
  trail.update(driver.vehicle, driver.view.position, camera, !opening && !goal.playing && !workshop.isOpen, goal.arrived, dt);
  if (before && !driver.vehicle.winch) { showState(); hud.say('Winch off', 2, true); }
  daytime.update(dt); hud.update(driver.view, camera, dt, trail, finds.near(driver.vehicle.position));
  watchForTrouble(input.throttle + input.brake > 0.4, dt, now / 1000);
  if (opening) { camera.position.set(cx, heightAt(cx, cz) + cy, cz); camera.lookAt(target); } else if (goal.playing) goal.shoot(camera, driver.vehicle.position); else {
    chase.update(driver.view, controls.look, dt);
    // glide from the opening shot into the chase view
    if (ease > 0) { ease = Math.max(0, ease - dt / 1.6); const k = ease * ease * (3 - 2 * ease); camera.position.lerp(from.position, k); camera.quaternion.slerp(from.quaternion, k); }
    const fov = CHASE_FOV + ((map.opening.fov ?? 34) - CHASE_FOV) * ease * ease * (3 - 2 * ease);
    if (!q.has('fov') && Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); cascades.updateFrustums(); }
  }
  draw();
  if (++frames === 30) {
    if (q.has('bench')) renderer.setAnimationLoop(null);
    (window as any).__stats = {
      triangles: renderer.info.render.triangles, calls: renderer.info.render.drawCalls, scatter: scatter.counts(), ms: q.has('bench') ? await bench() : undefined,
    };
    (window as any).__ready = true;
  }
});

showState();

// Handle for tools/drive.mjs, which drives scripted routes and records telemetry.
if (import.meta.env.DEV) (window as any).__game = {
  driver, chase, camera, draw, solid, renderer, stop: () => renderer.setAnimationLoop(null), follow: () => { opening = false; hud.begin(); if (!q.has('fov')) { camera.fov = CHASE_FOV; camera.updateProjectionMatrix(); } }, winch, goal, hud, workshop, trail, finds, scout, map, mapId, ground: heightAt,
};
