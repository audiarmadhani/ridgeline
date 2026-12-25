import { Quaternion, Vector3 } from 'three/webgpu';
import { mireAt } from '../world/ground';
import { wadeAt } from '../world/height';
import type { Spec } from '../vehicles/types';
import type { Contact, Solid } from './solid';

/**
 * A 4x4 as one rigid body on four sprung wheels, stepped at a fixed 240 Hz.
 * Nothing here knows about rendering: give it input, call `step`, read the pose.
 * Local axes: +X right, +Y up, -Z forward. The body origin is on the ground between the axles.
 */
export interface Input { steer: number; throttle: number; brake: number; handbrake: boolean }

export const STEP = 1 / 240;
const GRAVITY = 9.81;
// Tyre: a bristle that stretches with slip, lets go at the grip limit, and holds still on a slope.
const CONTACT_LENGTH = 0.36;
/** Ground that mud tyres dig into. */
const SOFT = new Set<Contact['cover']>(['mud', 'snow', 'sand', 'grass', 'water']);
const GEARS = [4.1, 2.45, 1.52, 1.0], REVERSE = 4.3, FINAL = 4.3, LOW = 2.6;
const IDLE = 800, REDLINE = 4400;
const torqueAt = (rpm: number) => 330 * Math.max(0, 1 - ((rpm - 2100) / 3300) ** 2);

/** The physics was tuned on a 2150 kg wagon with 0.4 m tyres; everything that carries weight scales from there. */
const derive = (spec: Spec) => {
  const s = spec.mass / 2150, r = spec.radius / 0.4, length = spec.rear - spec.front, width = spec.half * 2, height = spec.roof - 0.4;
  return {
    s, r, mass: spec.mass, radius: spec.radius, width: spec.width, bump: spec.bump, droop: spec.droop,
    com: new Vector3(0, ...spec.com),
    // about X (pitch), Y (yaw), Z (roll)
    inertia: new Vector3(0.83 * (length ** 2 + height ** 2), 0.94 * (length ** 2 + width ** 2), 0.98 * (width ** 2 + height ** 2)).multiplyScalar(spec.mass / 12),
    wheelInertia: 3.2 * r * r * Math.sqrt(s), load: (spec.mass * GRAVITY) / 4,
    spring: 27000 * s, dampIn: 2700 * s, dampOut: 3900 * s, stop: 220000 * s, antiroll: [5200 * s, 2600 * s],
    eager: clamp(0.8 * (spec.power[0] / spec.mass / 0.0135) ** 1.3, 0.52, 1.15), bristle: 115000 * s, bristleDamp: 1500 * s, brake: s * r,
    hull: spec.hull.map(([x, y, z]) => new Vector3(x, y, z)), hook: new Vector3(0, ...spec.hook),
  };
};

export interface Wheel {
  rest: Vector3; travel: number; speed: number; spin: number; angle: number; load: number; compression: number; lastCompression: number;
  grounded: boolean; slip: number; contact: Vector3; normal: Vector3; surface: Contact; bristle: { x: number; y: number };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class Vehicle {
  position = new Vector3(); // of the body origin
  rotation = new Quaternion();
  velocity = new Vector3(); // of the centre of mass
  angular = new Vector3(); // world space
  wheels!: Wheel[];
  gear = 1; rpm = IDLE; steer = 0; lowRange = false; locked = false; throttle = 0;
  /** Metres per second along the nose. */
  forwardSpeed = 0;
  /** How hard the body last hit something, for sound and camera shake. */
  impact = 0;

  private com = new Vector3();
  private force = new Vector3();
  private torque = new Vector3();
  private shift = 0;
  private held = true;
  private turn = 0;
  /** Seconds a pedal that brought the truck to a stop must stay down before it drives the other way. */
  private wait = 0;
  /** The cable, while one is attached. */
  winch: { anchor: Vector3; length: number; tension: number } | null = null;

  spec!: Spec;
  private k!: ReturnType<typeof derive>;

  constructor(private solid: Solid, spec: Spec) { this.become(spec); }

  /** Turns this into another vehicle. Call `place` or `recover` next: the new one may not fit where the old one stood. */
  become(spec: Spec) {
    this.spec = spec; this.k = derive(spec); this.winch = null; this.angular.set(0, 0, 0); this.velocity.set(0, 0, 0);
    this.wheels = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({
      rest: new Vector3(x * spec.track, spec.radius, z * spec.axle), travel: 0, speed: 0, spin: 0, angle: 0, load: this.k.load, compression: 0, lastCompression: 0, grounded: false, slip: 0,
      contact: new Vector3(), normal: new Vector3(0, 1, 0), surface: { grip: 0.8, drag: 0.03, cover: 'grass', soft: 0, suck: 0 }, bristle: { x: 0, y: 0 },
    }));
  }

  /** New tyres or a lift on the same vehicle, right where it stands: the wheels still touch the ground at the origin. */
  retune(spec: Spec) { this.spec = spec; this.k = derive(spec); for (const w of this.wheels) w.rest.y = spec.radius; }

  /** Stands the truck on the ground at (x, z), lined up with the slope. The brakes hold until the first input. */
  place(x: number, z: number, heading: number) {
    const n = this.fit(x, z, heading).normal;
    this.rotation.setFromUnitVectors(UP, n).multiply(qs.setFromAxisAngle(UP, heading));
    this.position.set(x, this.solid.height(x, z), z);
    // lift until every wheel and the belly are clear
    let lift = 0;
    const raise = (p: Vector3, gap: number) => { v1.copy(p).applyQuaternion(this.rotation).add(this.position); lift = Math.max(lift, this.solid.height(v1.x, v1.z) - v1.y + gap); };
    for (const w of this.wheels) raise(w.rest, this.k.radius - 0.06);
    for (const p of this.k.hull) raise(p, 0.02);
    this.position.y += lift;
    this.velocity.set(0, 0, 0); this.angular.set(0, 0, 0); this.steer = 0; this.gear = 1; this.winch = null; this.held = true;
    for (const w of this.wheels) { w.spin = 0; w.bristle.x = w.bristle.y = 0; w.compression = w.lastCompression = 0; }
  }

  /** The plane under a parked truck, and how far the ground strays from it. */
  private fit(x: number, z: number, heading: number) {
    const s = Math.sin(heading), c = Math.cos(heading), h = (rx: number, rz: number) => this.solid.height(x + rx * c + rz * s, z - rx * s + rz * c);
    const { axle: a, track: t, front, rear } = this.spec, fl = h(-t, -a), fr = h(t, -a), bl = h(-t, a), br = h(t, a);
    const nx = (fl + bl - fr - br) / (4 * t), nz = (fl + fr - bl - br) / (4 * a);
    const normal = new Vector3(nx * c + nz * s, 1, -nx * s + nz * c).normalize(), mean = (fl + fr + bl + br) / 4;
    return { normal, rough: Math.abs(fl - fr - bl + br) / 4 + Math.max(0, h(0, 0) - mean, h(0, front) - (fl + fr) / 2, h(0, rear) - (bl + br) / 2) };
  }

  /** Puts the truck back on its wheels at the nearest spot that is level and clear. */
  recover() {
    v1.set(0, 0, -1).applyQuaternion(this.rotation);
    const heading = Math.atan2(-v1.x, -v1.z), { x, z } = this.position;
    let best = { x, z, cost: Infinity };
    this.solid.limit(this.position.y + 2); // a bridge overhead is no place to stand
    for (let r = 0; r <= 14; r += 1.4) for (let k = 0; k < (r ? 12 : 1); k++) {
      const px = x + Math.cos(k * 0.524 + r) * r, pz = z + Math.sin(k * 0.524 + r) * r, f = this.fit(px, pz, heading), y = this.solid.height(px, pz);
      // the posts of a bridge stand beside the way, so only the truck's width counts there
      const tree = this.solid.trunksNear(px, pz).some((t) => Math.hypot(t.x - px, t.z - pz) < t.r + (t.y === undefined ? this.spec.rear : this.spec.half));
      const cost = r * 0.12 + Math.max(0, 0.95 - f.normal.y) * 120 + f.rough * 6 + (tree ? 50 : 0) + Math.max(0, wadeAt(px, pz) - y - 0.5) * 30 + (mireAt(px, pz) > 0.05 ? 6 : 0) + Math.abs(y - this.position.y) * 0.3 + Math.max(0, Math.abs(y - this.position.y) - 3) * 12; // never off a bridge or a ledge
      if (cost < best.cost) best = { x: px, z: pz, cost };
    }
    this.place(best.x, best.z, heading);
    this.solid.limit(Infinity);
  }

  private push(f: Vector3, at: Vector3) { this.force.add(f); this.torque.add(tq.subVectors(at, this.com).cross(f)); }
  private velocityAt(p: Vector3, out: Vector3) { const x = p.x - this.com.x, y = p.y - this.com.y, z = p.z - this.com.z, a = this.angular, v = this.velocity;
    return out.set(a.y * z - a.z * y + v.x, a.z * x - a.x * z + v.y, a.x * y - a.y * x + v.z);
  }

  step(input: Input) {
    const dt = STEP, q = this.rotation;
    this.com.copy(this.k.com).applyQuaternion(q).add(this.position);
    this.force.set(0, -this.k.mass * GRAVITY, 0); this.torque.set(0, 0, 0);
    const up = bodyUp.set(0, 1, 0).applyQuaternion(q), forward = bodyFwd.set(0, 0, -1).applyQuaternion(q);
    this.forwardSpeed = this.velocity.dot(forward);
    const speed = Math.abs(this.forwardSpeed);

    // steering: quick at a crawl, calm and narrower at speed
    const lock = this.spec.lock / (1 + (speed / 13) ** 1.6);
    this.steer += clamp(input.steer * lock - this.steer, -dt * 1.9, dt * 1.9);

    this.drivetrain(input, dt);
    this.suspension(dt, up);
    for (let i = 0; i < 4; i++) this.tyre(i, dt);
    this.differentials(dt);
    this.hull(dt);

    // A quiet helping hand: past 20 degrees of lean the truck resists going further, as if the driver shifted their weight.
    // It fades beyond 70 degrees, so a real tumble still ends on its side.
    const lean = clamp((0.94 - up.y) / 0.3, 0, 1) * clamp((up.y - 0.3) / 0.25, 0, 1);
    if (lean > 0 && this.wheels.some((w) => w.grounded)) {
      const roll = this.angular.dot(forward), side = v1.crossVectors(up, UP).dot(forward);
      this.torque.addScaledVector(forward, lean * this.k.s * (15000 * side - 3800 * roll));
    }

    // air and water
    this.force.addScaledVector(this.velocity, -0.9 * this.velocity.length());
    this.pull(dt);
    const wade = wadeAt(this.position.x, this.position.z) - this.position.y;
    if (wade > 0) {
      const deep = clamp(wade / 1.2, 0, 1);
      this.force.addScaledVector(this.velocity, -this.k.mass * (0.5 + 1.6 * deep) * deep);
      this.force.y += this.k.mass * GRAVITY * 0.35 * deep;
    }

    this.velocity.addScaledVector(this.force, dt / this.k.mass);
    // torque to body space, divide by inertia, back to world
    const inv = qi.copy(q).conjugate();
    const w = v1.copy(this.angular).applyQuaternion(inv), t = v2.copy(this.torque).applyQuaternion(inv);
    const lw = v3.set(w.x * this.k.inertia.x, w.y * this.k.inertia.y, w.z * this.k.inertia.z);
    t.sub(v4.crossVectors(w, lw));
    w.x += (t.x / this.k.inertia.x) * dt; w.y += (t.y / this.k.inertia.y) * dt; w.z += (t.z / this.k.inertia.z) * dt;
    this.angular.copy(w.applyQuaternion(q)).multiplyScalar(1 - (this.winch ? 2.2 : 0.12) * dt); // a taut cable steadies the truck

    this.com.addScaledVector(this.velocity, dt);
    const a = this.angular, h = dt / 2;
    qd.set(a.x * h, a.y * h, a.z * h, 0).multiply(q);
    q.set(q.x + qd.x, q.y + qd.y, q.z + qd.z, q.w + qd.w).normalize();
    this.position.copy(this.com).sub(v1.copy(this.k.com).applyQuaternion(q));
    this.impact *= 1 - 6 * dt;
  }

  private drive = [0, 0, 0, 0];
  private brakes = [0, 0, 0, 0];

  private drivetrain(input: Input, dt: number) {
    const v = this.forwardSpeed, W = this.wheels;
    // one pedal pair: "brake" becomes reverse once stopped, and the other way round
    let go = input.throttle, stop = input.brake;
    const back = this.gear > 0 ? input.brake : input.throttle, other = this.gear > 0 ? input.throttle : input.brake, rolling = v * this.gear > 0.6;
    if (back < 0.05) this.wait = 0; else if (rolling) this.wait = 0.7; else this.wait -= dt;
    if (back > 0.05 && other < 0.05 && !rolling && this.wait <= 0) this.gear = -Math.sign(this.gear);
    if (this.gear < 0) [go, stop] = [stop, go];
    if (go > 0.03 || stop > 0.03 || this.winch) this.held = false;
    this.throttle += clamp(go - this.throttle, -dt * 4, dt * this.k.eager); // an unhurried right foot

    const range = this.lowRange ? LOW : 1;
    const ratio = (this.gear < 0 ? REVERSE : GEARS[this.gear - 1]) * FINAL * range, dir = Math.sign(this.gear);
    const mean = (W[0].spin + W[1].spin + W[2].spin + W[3].spin) / 4;
    const turning = Math.max(0, (mean * dir * ratio * 60) / (2 * Math.PI));
    // below idle speed the converter slips, so the engine still pulls from rest
    const target = Math.max(turning, IDLE + 1500 * this.throttle);
    this.rpm += (target - this.rpm) * Math.min(1, dt * 14);
    this.shift = Math.max(0, this.shift - dt);
    if (this.gear > 0 && this.shift === 0) {
      const road = (Math.abs(v) / this.k.radius) * FINAL * range * (30 / Math.PI);
      if (road * GEARS[this.gear - 1] > 2500 + 1500 * this.throttle && this.gear < GEARS.length) { this.gear++; this.shift = 0.55; }
      else if (this.gear > 1 && road * GEARS[this.gear - 2] < 1900 + 900 * this.throttle) { this.gear--; this.shift = 0.4; }
    }
    let out = turning > REDLINE ? 0 : torqueAt(Math.min(this.rpm, REDLINE)) * this.throttle * ratio * 0.86;
    if (this.shift > 0.25) out *= 0.25;
    // A modest engine: full pull at a crawl, less the faster it goes, and none past its top speed.
    const gentle = this.lowRange ? 1 : 0, top = this.spec.top[gentle] * (dir < 0 ? 0.6 : 1), pace = Math.abs(v);
    out = Math.min(out * this.k.brake, (this.spec.power[gentle] * 1000 * this.throttle) / Math.max(1.5, Math.abs(mean))) * clamp((top - pace) / (0.16 * top) + 0.12, 0, 1);
    // engine braking
    const hold = this.throttle < 0.05 ? clamp(mean * 6, -1, 1) * 34 * this.k.brake * ratio * clamp((Math.abs(mean) * ratio) / 60, 0, 1) : 0;
    const each = (out * dir - hold) / 4;

    this.drive.fill(each);

    const winching = this.winch !== null;
    const pedal = stop * 1900, // off the pedals, or rolling back against the gear, the brakes ease on so hills never carry you away
      coasting = go < 0.03 && stop < 0.03, slope = Math.abs(bodyFwd.y), wrong = v * dir < -0.1,
      // rolling out it stops softly, and only then holds with everything it has
      firm = wrong || pace < 0.1 ? 1500 : Math.min(1500, 400 + 2200 * slope), idleHold = winching ? 0 : coasting || wrong ? firm * clamp(1.25 - pace / 2.6, wrong ? 0.35 : 0, 1) : 0;
    // downhill it holds its pace by itself, like a driver riding the brakes
    const down = clamp((-bodyFwd.y * Math.sign(v)) / 0.2, 0, 1), easy = coasting && !winching;
    const riding = clamp((pace - top * (easy ? 1.04 - 0.59 * down : 1.04)) * (easy ? 900 - 500 * down : 900), 0, 1500);
    for (let i = 0; i < 4; i++) this.brakes[i] = this.k.brake * (pedal * (i < 2 ? 1 : 0.7) + riding + (input.handbrake && i > 1 ? 4200 : 0) + (this.held ? 4200 : idleHold));
  }

  /** Diffs: a little limited slip normally, almost solid when locked. Trades spin directly, so it cannot blow up. */
  private differentials(dt: number) {
    const W = this.wheels, cap = ((this.locked ? 5200 : 240) * this.k.brake * dt) / this.k.wheelInertia, centre = (2600 * this.k.brake * dt) / this.k.wheelInertia;
    for (const a of [0, 2]) { const d = clamp((W[a + 1].spin - W[a].spin) / 2, -cap, cap); W[a].spin += d; W[a + 1].spin -= d; }
    const d = clamp((W[2].spin + W[3].spin - W[0].spin - W[1].spin) / 4, -centre, centre);
    W[0].spin += d; W[1].spin += d; W[2].spin -= d; W[3].spin -= d;
  }

  private suspension(dt: number, up: Vector3) {
    this.turn = (this.turn + 1) % 4; // each wheel marks the ground every fourth step
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      const steer = i < 2 ? this.steer : 0;
      const side = axle.set(1, 0, 0).applyQuaternion(qs.setFromAxisAngle(UP, -steer)).applyQuaternion(this.rotation);
      const roll = v3.crossVectors(up, side).normalize(); // forward, in the wheel's plane
      const centre = hub.copy(w.rest).applyQuaternion(this.rotation).add(this.position);

      // Rest the lower half of the tyre on the ground: the deepest of several points along its rim wins.
      // Anything far above the tyre's present height is a wall in its way, not ground to stand on.
      this.solid.limit(centre.y + w.compression + 0.35);
      let need = -Infinity, bx = 0, bz = 0, by = 0, wall = 0;
      for (let k = -4; k <= 4; k++) {
        const a = k * 0.33, s = Math.sin(a) * this.k.radius, c = Math.cos(a) * this.k.radius;
        for (let e = -1; e <= 1; e += 2) {
          const px = centre.x + roll.x * s - up.x * c + side.x * e * this.k.width * 0.36, pz = centre.z + roll.z * s - up.z * c + side.z * e * this.k.width * 0.36;
          const py = centre.y + roll.y * s - up.y * c + side.y * e * this.k.width * 0.36;
          const g = this.solid.tyreHeight(px, pz, w.surface.soft), lift = (g - py) * Math.max(0.3, up.y);
          if (Math.abs(k) > 1 && lift > w.compression + 0.3 && w.grounded) { wall = Math.sign(k); continue; }
          if (lift > need) { need = lift; bx = px; bz = pz; by = g; }
        }
      }
      if (wall) this.block(v2.copy(centre), v3.copy(roll).multiplyScalar(-wall).setY(0).normalize(), 0, 0);
      w.lastCompression = w.compression;
      w.grounded = need > -this.k.droop && up.y > 0.05;
      w.compression = w.grounded ? Math.min(need, this.k.bump + 0.12) : Math.max(-this.k.droop, w.compression - dt * 2.2);
      w.travel = Math.min(w.compression, this.k.bump);
      if (w.grounded) {
        w.contact.set(bx, by, bz);
        const hard = this.solid.surface(bx, bz, w.surface);
        // in soft ground the tyre carves its own bed, so it feels the slope of the land and not the wall of its rut
        if (w.surface.soft > 0.03 && !hard) this.solid.landNormal(bx, bz, w.normal);
        else {
          this.solid.normal(bx, bz, w.normal);
          // a rock edge pushes along the line to the hub more than along its own steep face
          v4.copy(centre).addScaledVector(up, w.travel).sub(w.contact).normalize();
          w.normal.lerp(v4, 0.55).normalize();
        }
        if (i === this.turn) this.solid.mark(centre.x - up.x * this.k.radius, centre.z - up.z * this.k.radius, w.surface.soft, w.load / this.k.load, w.slip);
      }
    }
    this.solid.limit(Infinity);
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i];
      if (!w.grounded) { w.load = 0; continue; }
      const rate = clamp((w.compression - w.lastCompression) / dt, -4, 4);
      const other = this.wheels[i ^ 1];
      let f = this.k.load + this.k.spring * w.compression + (rate > 0 ? this.k.dampIn : this.k.dampOut) * rate + this.k.antiroll[i >> 1] * (w.compression - other.compression);
      if (w.compression > this.k.bump - 0.05) f += this.k.stop * (w.compression - this.k.bump + 0.05);
      w.load = clamp(f, 0, this.k.load * 3.6);
      this.push(v1.copy(w.normal).multiplyScalar(w.load), v2.copy(w.contact));
    }
  }

  private tyre(i: number, dt: number) {
    const w = this.wheels[i];
    const steer = i < 2 ? this.steer : 0;
    let grip = 0, along = 0;
    if (w.grounded && w.load > 0) {
      const side = axle.set(1, 0, 0).applyQuaternion(qs.setFromAxisAngle(UP, -steer)).applyQuaternion(this.rotation);
      const fwd = v3.crossVectors(w.normal, side).normalize(), lat = v4.crossVectors(fwd, w.normal);
      const vel = this.velocityAt(w.contact, v1);
      const vf = vel.dot(fwd), vl = vel.dot(lat), roll = w.spin * this.k.radius;
      const sx = roll - vf, sy = -vl;
      const fade = Math.exp((-Math.max(Math.abs(roll), Math.abs(vf)) * dt) / CONTACT_LENGTH);
      const b = w.bristle;
      b.x = b.x * fade + sx * dt; b.y = b.y * fade + sy * dt;
      let fx = this.k.bristle * b.x + this.k.bristleDamp * sx, fy = this.k.bristle * b.y + this.k.bristleDamp * sy;
      const slide = Math.hypot(sx, sy);
      // grip falls off a little once the tyre is really sliding, and heavy load is used less efficiently
      const mu = w.surface.grip * (SOFT.has(w.surface.cover) ? this.spec.bite ?? 1 : 1) * (1 - 0.22 * clamp((slide - 0.8) / 5, 0, 1)) * (1 - 0.06 * clamp(w.load / this.k.load - 1, 0, 3));
      const max = mu * w.load, f = Math.hypot(fx, fy);
      if (f > max) { const k = max / f; fx *= k; fy *= k; b.x = clamp(fx / this.k.bristle, -0.2, 0.2); b.y = clamp(fy / this.k.bristle, -0.2, 0.2); }
      w.slip = f > max ? slide : 0;
      grip = fx; along = vf;
      const held = w.surface.suck * w.load * clamp(vf * 12, -1, 1);
      this.push(v2.copy(fwd).multiplyScalar(fx - held).addScaledVector(lat, fy), v1.copy(w.contact));
    } else { w.slip = 0; w.bristle.x = w.bristle.y = 0; }

    // wheel spin: engine, road, then brakes, which can stop it but never reverse it
    const resist = w.grounded ? w.surface.drag * w.load * this.k.radius * clamp(w.spin * 2, -1, 1) : w.spin * 0.6;
    w.spin += ((this.drive[i] - grip * this.k.radius - resist) / this.k.wheelInertia) * dt;
    const brake = (this.brakes[i] / this.k.wheelInertia) * dt;
    w.spin = Math.abs(w.spin) <= brake ? 0 : w.spin - Math.sign(w.spin) * brake;
    w.spin = clamp(w.spin, -120, 120);
    w.angle -= w.spin * dt;
    w.speed = along;
  }

  /** World position of the winch's fairlead in the front bumper. */
  hook(out: Vector3) { return out.copy(this.k.hook).applyQuaternion(this.rotation).add(this.position); }

  /** The winch reels in at a walking pace and stalls before it can throw the truck about. */
  private pull(dt: number) {
    const w = this.winch;
    if (!w) return;
    const at = this.hook(hp), line = v2.subVectors(w.anchor, at), dist = line.length();
    line.divideScalar(dist);
    w.length = Math.min(dist, Math.max(w.length - 0.85 * dt, dist - 0.24));
    const stretch = dist - w.length, away = -this.velocityAt(at, v1).dot(line);
    w.tension = this.k.s * clamp(stretch * 160000 + away * 9000, 0, 27000);
    this.push(v3.copy(line).multiplyScalar(w.tension), v4.copy(at));
  }

  private hull(dt: number) {
    const n = hn;
    for (const local of this.k.hull) {
      const p = hp.copy(local).applyQuaternion(this.rotation).add(this.position);
      this.solid.limit(p.y + (local.y > 1 ? 0.2 : 0.7));
      const depth = this.solid.height(p.x, p.z) - p.y;
      if (depth > 0) {
        this.solid.normal(p.x, p.z, n);
        if (n.y < 0.6 && depth > 0.25) this.block(p, n, depth * n.y, 0.25);
        else {
          // the edge of a log or a low stone lifts the bumper over it instead of stopping it dead
          const low = n.y < 0.6; if (low) n.setY(1.35 * Math.hypot(n.x, n.z)).normalize();
          this.bump(p, n, Math.min(depth * n.y, 0.35), low ? 0.2 : 0.45, dt);
        }
      }
    }
    this.solid.limit(Infinity);
    // tree trunks: treat the truck as a box seen from above
    const { half, front, rear } = this.spec;
    for (const t of this.solid.trunksNear(this.position.x, this.position.z)) {
      if (t.y !== undefined && t.y > this.position.y + this.spec.roof * 0.7) continue; // the railing of a bridge overhead
      const rel = hp.set(t.x - this.position.x, 0, t.z - this.position.z).applyQuaternion(qi.copy(this.rotation).conjugate());
      const cx = clamp(rel.x, -half, half), cz = clamp(rel.z, front, rear), dx = cx - rel.x, dz = cz - rel.z, dist = Math.hypot(dx, dz);
      let depth = t.r - dist;
      if (depth <= 0) continue;
      if (dist > 1e-4) n.set(dx / dist, 0, dz / dist);
      else { // already inside: out through the nearest side
        const sideways = half - Math.abs(rel.x), ahead = rel.z - front, back = rear - rel.z, least = Math.min(sideways, ahead, back);
        depth = least + t.r;
        if (least === sideways) n.set(-Math.sign(rel.x) || 1, 0, 0); else n.set(0, 0, least === ahead ? 1 : -1);
      }
      // a post that catches only the corner of a bumper turns the truck aside
      const edge = half - Math.abs(rel.x), glance = Math.abs(n.z) > 0.7 && edge < 0.35;
      if (glance) n.set(-Math.sign(rel.x) * 0.87, 0, Math.sign(n.z) * 0.5);
      const at = hp.set(cx, this.k.com.y, cz).applyQuaternion(this.rotation).add(this.position);
      n.applyQuaternion(this.rotation); n.y = 0; n.normalize();
      this.block(at, n, depth, glance ? 0.05 : 0.2);
    }
  }

  /** Something that will not give way: takes out the speed into it at once and eases the overlap apart. */
  private block(p: Vector3, n: Vector3, depth: number, friction: number) {
    const vel = this.velocityAt(p, new Vector3()), into = -vel.dot(n);
    if (into > 0) {
      this.impact = Math.max(this.impact, into);
      this.kick(p, n, into);
      const slide = vel.addScaledVector(n, into), s = slide.length();
      if (s > 0.05 && friction) this.kick(p, slide.multiplyScalar(-1 / s), Math.min(s, into * friction));
    }
    this.com.addScaledVector(n, Math.min(depth, 0.06) * 0.35);
  }

  /** Changes the velocity of the point p by `amount` along n. */
  private kick(p: Vector3, n: Vector3, amount: number) {
    const inv = qi.copy(this.rotation).conjugate(), arm = new Vector3().subVectors(p, this.com);
    const turn = new Vector3().crossVectors(arm, n).applyQuaternion(inv);
    turn.set(turn.x / this.k.inertia.x, turn.y / this.k.inertia.y, turn.z / this.k.inertia.z).applyQuaternion(this.rotation);
    const j = amount / (1 / this.k.mass + new Vector3().crossVectors(turn, arm).dot(n));
    this.velocity.addScaledVector(n, j / this.k.mass); this.angular.addScaledVector(turn, j);
  }

  private bump(p: Vector3, n: Vector3, depth: number, friction: number, dt: number) {
    const vel = this.velocityAt(p, v1), into = vel.dot(n);
    const f = this.k.s * clamp(190000 * depth - 11000 * into, 0, 160000);
    this.impact = Math.max(this.impact, -into);
    const slide = v2.copy(vel).addScaledVector(n, -into), s = slide.length();
    const drag = Math.min(friction * f, (s * this.k.mass * 0.2) / dt);
    v3.copy(n).multiplyScalar(f); if (s > 1e-4) v3.addScaledVector(slide, -drag / s);
    this.push(v3, v4.copy(p));
  }
}

const UP = new Vector3(0, 1, 0);
const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), tq = new Vector3(), hn = new Vector3(), hp = new Vector3();
const bodyUp = new Vector3(), bodyFwd = new Vector3(), axle = new Vector3(), hub = new Vector3();
const qi = new Quaternion(), qd = new Quaternion(), qs = new Quaternion();
