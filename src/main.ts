import { Frustum, GPUTimer, Matrix4, Object3D, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { createChase } from './drive/chase';
import { createControls } from './drive/controls';
import { createDriver } from './drive/driver';
import { createSolid } from './drive/solid';
import { createWinch } from './drive/winch';
import { createSound } from './audio';
import { createFinds } from './game/finds';
import { createGoal } from './game/goal';
import { createHud } from './game/hud';
import { createMenu } from './game/menu';
import { endTrip, saveTrip, savedTrip, settings } from './game/save';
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
import { createScatter, SHADOW_LAYER, SHADOWS } from './world/scatter';
import { createTerrain } from './world/terrain';
import { createPools, createWater } from './world/water';

const q = new URLSearchParams(location.search);
const nums = (k: string) => { const n = q.has(k) ? q.get(k)!.split(',').map(Number) : []; return n.length > 1 && n.every(Number.isFinite) ? n : null; };

const renderer = new WebGPURenderer({ antialias: true });
renderer.setPixelRatio(Number(q.get('dpr') ?? Math.min(devicePixelRatio, 1.5)));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.append(renderer.domElement);
await renderer.init();

const scene = new Scene();
const lights3 = addLights(scene), { sun } = lights3, daytime = createDaytime(lights3);
if (['day', 'dusk', 'night'].includes(q.get('time') ?? '')) daytime.set(q.get('time') as TimeName, true);
addSky(scene);
createBackdrop(scene);
const terrain = createTerrain(scene);
const grass = createGrass(scene);
const patch = createPatch(scene);
const pools = createPools(scene); // they read the depth of the picture, which a reflection does not have
const water = map.water ? createWater(scene, () => [...grass.meshes, ...pools, patch.mesh, ...scatter.small], (on) => scatter.simple(on)) : null;
const scatter = createScatter(scene);
addWeather(scene);
const signs = scene.children.filter((o) => o.name === 'sign');
let controls!: ReturnType<typeof createControls>;
const hud = createHud((text) => controls.words(text)), goal = createGoal(scene, scatter.trunks, (all) => { driver.vehicle.winch = null; hud.arrive(all, finds.count, finds.total); endTrip(); sound.cue('beacon'); });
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

const sound = createSound(settings);
renderer.onDeviceLost = (info) => {
  console.error('The graphics device was lost:', info.message);
  renderer.setAnimationLoop(null); sound.hush();
  (window as any).__stop('The picture stopped', 'The graphics card let go of the game. Reloading brings it back, at your last checkpoint.');
};

// Go on where the last visit ended, unless the address asks for something else.
const kept = q.has('at') || q.has('chase') || q.has('cam') || q.has('time') ? null : savedTrip(trail.checkpoints.length);
if (kept) daytime.set(kept.time, true);
const trip = kept?.next ? kept : null;
if (trip) { trail.restore(trip.next); const c = trail.last; driver.vehicle.place(c.x, c.z, c.heading); driver.snap(); }
const keepTrip = () => { if (goal.arrived) return; if (trail.next || daytime.now !== 'day') saveTrip({ next: trail.next, of: trail.checkpoints.length, time: daytime.now }); else endTrip(); };

let lights = daytime.now === 'night';
/** Trades the truck for another one from the garage, right where it stands. */
let changing = false;
async function change(spec: Spec) {
  if (changing || spec.id === driver.vehicle.spec.id) return;
  changing = true;
  try {
    driver.swap(await build(spec, beams)); driver.truck.setHeadlights(lights);
    remember(spec); settle(); showState(); hud.say(spec.name, 2.5, true);
    if (workshop.isOpen) modify(); // opened while this one was on its way
  } catch (e) { console.error(e); hud.say('That one would not start. Try again', 4, true); } finally { changing = false; }
}
const settle = () => { const s = driver.vehicle.spec; chase.fit((s.rear - s.front) / 4.42); menu.driving(s); sound.become(s); };
driver.truck.setHeadlights(lights);
const workshop = createWorkshop((setup) => { driver.refit(setup); driver.truck.setHeadlights(lights); keepSetup(driver.truck.spec, setup); }, chase.show);
function modify() { goal.skip(true); driver.vehicle.winch = null; showState(); workshop.open(driver.truck.spec, driver.truck.setup); }
/** Stands the truck on a checkpoint or the start. */
function putAt(c: { x: number; z: number; heading: number }) { ease = 0; driver.vehicle.place(c.x, c.z, c.heading); driver.snap(); chase.settle(); showState(); }
const menu = createMenu({
  pick: (spec) => void change(spec), modify, back: () => putAt(trail.last),
  restart() { trail.restore(0); goal.rearm(); keepTrip(); scout.forget(); driver.clean(); driver.vehicle.lowRange = driver.vehicle.locked = false; putAt(map.start); if (!opening) hud.fresh(); },
  changed() { sound.volumes(settings); }, tick: () => sound.cue('tick'),
  progress: () => ({ next: trail.next, of: trail.checkpoints.length, arrived: goal.arrived }),
});
settle();
controls = createControls((action) => {
  const v = driver.vehicle;
  if (action === 'pause' || action === 'maps' || action === 'garage') { menu.toggle(action); return; }
  if (action === 'workshop') { if (workshop.isOpen) workshop.close(); else { menu.close(); modify(); } return; }
  if (action === 'horn') { sound.cue('horn'); return; }
  if (action === 'lights') { driver.truck.setHeadlights(lights = !lights); sound.cue('switch'); return; }
  if (goal.playing) { goal.skip(); return; } // the same press should not also move a lever nobody can see
  if (action === 'range') { v.lowRange = !v.lowRange; sound.cue('lever'); hud.say(v.lowRange ? 'Low range: slow and strong' : 'High range', 1.8, true); }
  if (action === 'lockers') { v.locked = !v.locked; sound.cue('lever'); hud.say(v.locked ? 'Diffs locked: all wheels pull together' : 'Diffs open', 1.8, true); }
  if (action === 'reset') { const from = v.position.clone(); v.recover(); driver.snap(); sound.cue('lever'); if (from.distanceTo(v.position) > 3) chase.settle(); }
  if (action === 'back') { if (goal.arrived) hud.say('You reached the lookout already. The menu can start this map over', 4, true); else putAt(trail.last); }
  if (action === 'winch') hud.say(!winch.toggle() ? 'Nothing ahead to hook the winch to' : v.winch ? 'Winch hooked on. Keep a little throttle, F lets go' : 'Winch off', 3, true);
  if (action === 'time') { const was = daytime.now, t = daytime.next(); if (t === 'night' || was === 'night') driver.truck.setHeadlights(lights = t === 'night'); keepTrip(); return; }
  showState();
}, () => (workshop.isOpen ? workshop : menu.isOpen ? menu : undefined));
function showState() {
  const v = driver.vehicle;
  hud.state({ winch: !!v.winch, low: v.lowRange, locked: v.locked });
}

/** A word of help after a few seconds of spinning on the spot. */
let stuck = 0, hinted = -60, clock = 0, turning = 0;
function watchForTrouble(trying: boolean, dt: number, now: number) {
  const v = driver.vehicle;
  if (v.winch || Math.abs(v.forwardSpeed) > 0.8) stuck = 0; else stuck = trying && Math.abs(v.forwardSpeed) < 0.35 ? stuck + dt : Math.max(0, stuck - dt * 0.5); // tapping the pedal counts too
  if (stuck < 2.5 || now - hinted < 20 || scout.speaking) return;
  hinted = now; stuck = 0;
  const upright = new Vector3(0, 1, 0).applyQuaternion(v.rotation).y > 0.5;
  hud.say(!upright ? 'R puts it back on its wheels' : !v.lowRange ? 'Stuck? Q for low range' : !v.locked ? 'Stuck? E locks the diffs' : winch.find() ? `Stuck? F hooks the winch to ${winch.post ? 'the post' : 'something ahead'}` : 'Stuck? Back up and try another line, or C for the last checkpoint', 6);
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
if ((renderer.backend as any).isWebGLBackend) off.add('grass'); // it is grown by a compute shader that WebGL 2 does not have
if (off.has('shadow')) sun.castShadow = false;
if (off.has('grass')) grass.meshes.forEach((m) => { m.visible = false; });
if (off.has('water') && water) water.mesh.visible = false;

const post = createPost(renderer, scene, camera, q.has('photo'));

addEventListener('resize', () => { if (!innerWidth || !innerHeight) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); cascades.updateFrustums(); renderer.setSize(innerWidth, innerHeight); scatter.resort(); stale = 3; });

/** Lines the three shadow maps up with the camera before anything is sorted for them. */
function aimShadows() {
  if (!cascades.camera) return; // not built yet
  (cascades as any).updateBefore();
  scatter.shadowsFrom(cascades.lights.map((l, i) => { const s = l.shadow!; s.updateMatrices(l as any); s.camera.layers.mask = 1 | (1 << (SHADOW_LAYER + i)); return s.camera; }), off.has('fit'));
}

const forward = new Vector3(), frustum = new Frustum(), viewProjection = new Matrix4();
function draw() {
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
  patch.update(driver.vehicle.position.x, driver.vehicle.position.z);
  terrain.update(camera.position, frustum);
  if (!off.has('water')) water?.look(camera.position, frustum);
  if (!off.has('grass')) grass.update(renderer, camera);
  if (sun.castShadow) aimShadows();
  if (!off.has('trees')) scatter.update(camera.position, camera.getWorldDirection(forward), frustum, opening || goal.playing ? undefined : driver.view.position);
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
let opening = !q.has('chase'), ease = 0, widen = true, shot = false, fished = 0;
const from = new Object3D(), CHASE_FOV = 44;

// Keep up with the display by drawing fewer pixels: a step down after each slow stretch, never back up, so it settles.
// When even the fewest pixels do not help, the screen is slow or the processor busy, and it goes back to all of them.
const paces: number[] = [];
let begun: { ratio: number; ms: number } | null = null, slow = 0, settled = false;
function keepPace(ms: number) {
  if (settled || q.has('dpr') || q.has('bench') || frames < 90 || ms > 250 || menu.isOpen) return; // still warming up, or the tab was hidden
  if (paces.push(ms) < 90) return;
  const mean = paces.sort((a, b) => a - b).slice(0, 82).reduce((a, b) => a + b, 0) / 82, ratio = renderer.getPixelRatio(); paces.length = 0; // single hitches do not count
  if (mean <= 18.5) { slow = 0; return; }
  if (ratio > 1) {
    if (++slow < 2) return; // two slow stretches in a row before the first step
    begun ??= { ratio, ms: mean }; renderer.setPixelRatio(Math.max(1, ratio * 0.87)); slow = 1; return;
  }
  if (begun && mean > begun.ms * 0.9) renderer.setPixelRatio(begun.ratio);
  settled = true;
}
/** Another screen or another zoom: start over with the pixels that one has. */
let shown = devicePixelRatio;
function sharpen() {
  if (shown === devicePixelRatio) return;
  shown = devicePixelRatio;
  if (!q.has('dpr')) renderer.setPixelRatio(Math.min(shown, 1.5));
  paces.length = slow = 0; begun = null; settled = false; stale = 3;
}
/** Pictures still to draw while the menu is open: it stands still behind it. */
let stale = 0;

let last = performance.now(), frames = 0;
const still = { steer: 0, throttle: 0, brake: 0, handbrake: true }, rollOut = { steer: 0, throttle: 0, brake: 0.25, handbrake: false };
renderer.setAnimationLoop(async (now) => {
  sharpen(); keepPace(now - last);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  const input = controls.read(), paused = menu.isOpen;
  goal.drive(input.throttle + input.brake + Math.abs(input.steer) > 0.3);
  if (opening && (controls.used || chase.touched || workshop.isOpen) && !q.has('cam')) { opening = false; hud.begin(); ease = trip ? 0 : 1; widen = true; from.position.copy(camera.position); from.quaternion.copy(camera.quaternion); }
  if (!paused) {
    const before = driver.vehicle.winch, at = trail.next, had = finds.count;
    // nobody drives during the opening and arrival shots
    const halt = goal.playing && Math.abs(driver.vehicle.forwardSpeed) > 0.7 ? rollOut : still; // it rolls to a stop at the lookout
    driver.update(opening || goal.playing ? halt : input, dt); if (driver.fished !== fished) { fished = driver.fished; chase.settle(); sound.cue('lever'); hud.say('Too deep. Back on dry ground', 4, true); } winch.update(dt); goal.update(driver.vehicle.position, dt); finds.update(driver.vehicle.position, dt);
    if (!opening && !goal.playing) scout.update(driver.vehicle, input.throttle > 0.4, dt);
    trail.update(driver.vehicle, driver.view.position, camera, !opening && !goal.playing && !workshop.isOpen, goal.arrived, dt);
    if (before && !driver.vehicle.winch) { showState(); hud.say('Winch off', 2, true); }
    if (trail.next !== at) { keepTrip(); if (!goal.playing) sound.cue('checkpoint'); }
    if (finds.count !== had) sound.cue('crate');
    clock += dt;
    if (!opening && !goal.playing && !workshop.isOpen) watchForTrouble(input.throttle + input.brake > 0.4, dt, clock);
    // long shadows fall into the picture from other trees than short ones do
    const turned = daytime.update(dt); if (turned) turning += dt; if (turning > 0.3 || (turning && !turned)) { turning = 0; scatter.resort(); }
    if (lights) driver.truck.shine();
    hud.update(driver.view, camera, dt, trail, finds.near(driver.vehicle.position));
    if (driver.vehicle.impact > 1.2 && input.throttle + input.brake > 0) controls.rumble(driver.vehicle.impact * 0.15, 0.3, 90);
  }
  sound.update(driver.vehicle, { paused, workshop: workshop.isOpen, opening, wood: scout.inside(driver.vehicle.position)?.kind === 'bridge', eye: camera.position, time: daytime.now }, dt);
  // the arrival shot hands over to the chase in one long glide
  if (shot && !goal.playing && goal.arrived) { ease = 1; widen = false; from.position.copy(camera.position); from.quaternion.copy(camera.quaternion); }
  shot = goal.playing;
  if (paused) { /* the picture stands still behind the menu */ } else if (opening && !trip) { camera.position.set(cx, heightAt(cx, cz) + cy, cz); camera.lookAt(target); } else if (goal.playing) goal.shoot(camera, driver.vehicle.position); else {
    chase.update(driver.view, controls.look, dt);
    // glide from the opening shot into the chase view
    if (ease > 0) { ease = Math.max(0, ease - dt / 1.6); const k = ease * ease * (3 - 2 * ease); camera.position.lerp(from.position, k); camera.quaternion.slerp(from.quaternion, k); }
    const fov = CHASE_FOV + ((map.opening.fov ?? 34) - CHASE_FOV) * (widen ? ease * ease * (3 - 2 * ease) : 0);
    if (!q.has('fov') && Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); cascades.updateFrustums(); }
  }
  if (!paused) { stale = 3; for (const s of signs) s.visible = !workshop.isOpen; } // nothing stands in front of the vehicle there
  if (stale > 0 || frames < 30) { draw(); stale--; }
  if (++frames === 4) { document.getElementById('loading')?.classList.add('done'); if (trip) hud.say(`Going on from checkpoint ${trail.next} of ${trail.checkpoints.length - 1}. Esc for the menu`, 7, true); }
  if (frames === 30) {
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
  get lights() { return lights; }, scene, bench, cascades, off, resort: () => scatter.resort(), water, terrain, grass, patch, driver, chase, camera, draw, solid, renderer, stop: () => renderer.setAnimationLoop(null), follow: () => { opening = false; hud.begin(); if (!q.has('fov')) { camera.fov = CHASE_FOV; camera.updateProjectionMatrix(); } }, winch, goal, hud, menu, workshop, sound, controls, trail, finds, scout, scatter, map, mapId, ground: heightAt,
};
