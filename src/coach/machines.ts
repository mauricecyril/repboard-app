// Commercial gym machines, cardio machines and boxing bags. Handles, pads, cables and pedals follow the coach.
import { BoxGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import type { Exercise } from '../data/exercises.ts';
import type { Solved } from './pose.ts';
import { box, disc, FRAME, GOLD, link, mat, PAD, PLATE, shadow, span, STEEL, tube, WEB } from './rigs.ts';

const Z = new Vector3(0, 0, 1), X = new Vector3(1, 0, 0), LEATHER = mat(0x23262c, 0.42), GLOVE = mat(0xf4f3ef, 0.45), DARK = mat(0x202329, 0.55), SCREEN = mat(0x5cc8e8, 0.3), BELT = mat(0x17191d, 0.95);
type S = 'L' | 'R'; const SIDES: S[] = ['L', 'R'], V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const grip = (s: Solved, h: S) => (h === 'L' ? s.gripL : s.gripR), axis = (s: Solved, h: S) => (h === 'L' ? s.axisL : s.axisR);
const aim = (m: Group | Mesh, at: Vector3, dir: Vector3) => { m.position.copy(at); m.quaternion.setFromUnitVectors(Z, dir.clone().normalize()); };
const beam = (m: typeof FRAME, r: number, a: Vector3, b: Vector3) => { const l = link(m, r); span(l, a, b); return l; };
const flipOf = (on: Exercise['on'], flip: boolean): S | null => (on === 'L' || on === 'R' ? (flip ? (on === 'L' ? 'R' : 'L') : on) : null);
/** A column of plates in a frame. The top ones rise with the pin. */
class Stack extends Group {
  private lift = new Group();
  constructor(w = 0.3, h = 2.1) {
    super(); for (const x of [-w / 2 - 0.05, w / 2 + 0.05]) this.add(tube(FRAME, 0.026, h, x, h / 2, 0, 'y')); this.add(tube(FRAME, 0.026, w + 0.12, 0, h, 0, 'x'), box(FRAME, w + 0.22, 0.05, 0.34, 0, 0.025, 0));
    for (const x of [-w * 0.3, w * 0.3]) this.add(tube(STEEL, 0.008, h - 0.05, x, h / 2, 0, 'y'));
    for (let i = 0; i < 7; i++) this.add(box(PLATE, w, 0.05, 0.12, 0, 0.09 + i * 0.056, 0)); for (let i = 0; i < 4; i++) this.lift.add(box(i ? PLATE : GOLD, w, 0.05, 0.125, 0, 0.482 + i * 0.056, 0)); this.add(this.lift);
  }
  raise(y: number) { this.lift.position.y = Math.max(0, Math.min(1.1, y)); }
}
/** Tracks how far a handle has moved from its resting place. */
class Travel { private low = 9; reset() { this.low = 9; } at(v: number) { this.low = Math.min(this.low, v); return v - this.low; } }

/** Two towers with pulleys that slide up and down, or one when both hands share it. */
export class CableRig extends Group {
  private towers = [new Stack(0.24), new Stack(0.24)]; private trolleys = [0, 1].map(() => { const g = new Group(); g.add(box(GOLD, 0.12, 0.14, 0.09, 0, 0, 0), tube(STEEL, 0.045, 0.03, 0, 0, 0.09, 'x')); return g; });
  private cables = [0, 1, 2, 3].map(() => link(WEB, 0.006)); private handles = [0, 1].map(() => { const g = new Group(); g.add(tube(PAD, 0.017, 0.13, 0, 0, 0, 'z')); return g; }); private cuff = new Mesh(new TorusGeometry(0.056, 0.016, 10, 24), GOLD);
  private from = [V(0, 0, 0), V(0, 0, 0)]; private move = [new Travel(), new Travel()]; private hold: S | null = null; private mode: 'two' | 'one' | 'leg' | 'both' = 'two';
  constructor() { super(); this.add(...this.towers, ...this.trolleys, ...this.cables, ...this.handles, this.cuff); this.traverse(shadow); }
  set(ex: Exercise, flip: boolean) {
    const [x, y, z] = ex.at!, k = flip ? -1 : 1; this.hold = flipOf(ex.on, flip); this.mode = ex.on === 'hands' || (!ex.on && x === 0) ? 'both' : ex.on ? (ex.back ? 'leg' : 'one') : 'two';
    const two = this.mode === 'two', side = Math.abs(x) > Math.abs(z);
    [0, 1].forEach((i) => {
      const sx = two ? (i ? -x : x) : x * k, out = side ? V(Math.sign(sx), 0, 0) : V(0, 0, Math.sign(z)); this.from[i].set(sx, y, z); this.towers[i].visible = this.trolleys[i].visible = two || !i;
      // Towers close together stand a little apart, so they do not run into each other.
      const wide = two && !side ? Math.max(0.3, Math.abs(sx)) * Math.sign(sx) : sx; this.towers[i].position.set(wide, 0, z).addScaledVector(out, 0.17); this.trolleys[i].position.set(sx, y, z).addScaledVector(out, 0.09); this.towers[i].rotation.y = this.trolleys[i].rotation.y = side ? (-Math.sign(sx) * Math.PI) / 2 : z > 0 ? Math.PI : 0; this.move[i].reset();
    });
    this.handles.forEach((h, i) => { h.visible = two || this.mode === 'both' || (this.mode === 'one' && !i); }); this.cuff.visible = this.mode === 'leg'; this.cables.forEach((c, i) => { c.visible = i < 2 ? two || !i : this.mode === 'both'; });
  }
  /** Where the towers stand, for the camera. */
  room() { return this.towers.filter((t) => t.visible).map((t) => t.position); }
  follow(s: Solved) {
    if (this.mode === 'leg') { const f = s.pos[`foot${this.hold!}`].clone(); f.y += 0.05; this.cuff.position.copy(f); this.cuff.rotation.set(Math.PI / 2, 0, 0); span(this.cables[0], f, this.from[0]); this.towers[0].raise(this.move[0].at(f.distanceTo(this.from[0]))); return; }
    if (this.mode === 'both') {
      const d = this.from[0].clone().sub(s.gripL.clone().add(s.gripR).multiplyScalar(0.5)).normalize(), knot = s.gripL.clone().add(s.gripR).multiplyScalar(0.5).addScaledVector(d, 0.14); span(this.cables[0], knot, this.from[0]);
      SIDES.forEach((h, i) => { aim(this.handles[i], grip(s, h), axis(s, h)); span(this.cables[2 + i], grip(s, h), knot); }); this.towers[0].raise(this.move[0].at(knot.distanceTo(this.from[0]))); return;
    }
    (this.hold ? [this.hold] : SIDES).forEach((h, i) => { const g = grip(s, h), d = this.from[i].clone().sub(g).normalize(); aim(this.handles[i], g, axis(s, h)); span(this.cables[i], g.clone().addScaledVector(d, 0.02), this.from[i]); this.towers[i].raise(this.move[i].at(g.distanceTo(this.from[i])) * 0.8); });
  }
}

/** A bar that slides on two rails. */
export class SmithRig extends Group {
  private bar = new Group(); private pad = tube(PAD, 0.045, 0.4, 0, 0, 0, 'x'); private ex!: Exercise;
  constructor() {
    super(); for (const x of [-0.6, 0.6]) { this.add(tube(STEEL, 0.017, 2.15, x, 1.08, 0, 'y'), box(FRAME, 0.07, 2.2, 0.07, x, 1.1, -0.1), box(FRAME, 0.07, 0.05, 1.2, x, 0.025, 0)); for (let i = 0; i < 10; i++) this.add(box(GOLD, 0.03, 0.025, 0.05, x, 0.42 + i * 0.16, -0.05)); }
    this.add(box(FRAME, 1.27, 0.07, 0.07, 0, 2.2, -0.1)); this.bar.add(tube(STEEL, 0.0145, 1.4, 0, 0, 0, 'x')); for (const s of [-1, 1]) { const a = disc(0.2, 0.05), b = disc(0.15, 0.035, GOLD); a.position.x = s * 0.72; b.position.x = s * 0.77; this.bar.add(a, b, box(FRAME, 0.05, 0.09, 0.05, s * 0.6, 0, 0)); }
    this.add(this.bar, this.pad); this.traverse(shadow);
  }
  /** Where the bar is: across the upper back, on the hips or in the hands. */
  private spot(s: Solved) { return this.ex.back ? V(0, 0.225, -0.115).applyQuaternion(s.quat.chest).add(s.pos.chest) : this.ex.on === 'feet' ? V(0, 0.03, 0.14).applyQuaternion(s.quat.pelvis).add(s.pos.pelvis) : s.gripL.clone().add(s.gripR).multiplyScalar(0.5); }
  set(ex: Exercise, s: Solved) { this.ex = ex; this.pad.visible = ex.on === 'feet'; this.position.z = this.spot(s).z; }
  follow(s: Solved) { const p = this.spot(s); this.bar.position.set(0, p.y, p.z - this.position.z); this.pad.position.copy(this.bar.position); }
}

/** Machines with one job: a seat, a stack and the part that moves. */
export class MachineRig extends Group {
  private stack = new Stack(0.34, 1.7); private seat = new Group(); private back = box(PAD, 0.3, 0.66, 0.07, 0, 0.84, -0.2); private chest = new Group(); private sled = new Group(); private plate = new Group(); private calf = new Group(); private yoke = new Group(); private glute = new Group(); private push = box(FRAME, 0.2, 0.26, 0.03, 0, 0, 0);
  private arms = [link(FRAME, 0.022), link(FRAME, 0.022)]; private links = [link(FRAME, 0.02), link(FRAME, 0.02)]; private grips = [0, 1].map(() => tube(PAD, 0.019, 0.15, 0, 0, 0, 'z')); private pads = [0, 1].map(() => box(PAD, 0.05, 0.15, 0.2, 0, 0, 0)); private roller = tube(PAD, 0.05, 0.4, 0, 0, 0, 'x'); private thigh = tube(PAD, 0.05, 0.4, 0, 0.72, 0.3, 'x'); private ex!: Exercise; private move = new Travel(); private one: S | null = null;
  constructor() {
    super(); this.seat.add(box(PAD, 0.36, 0.07, 0.42, 0, 0.435, 0.05), box(FRAME, 0.07, 0.4, 0.07, 0, 0.2, 0.08), box(FRAME, 0.07, 0.05, 0.9, 0, 0.03, -0.12), box(FRAME, 0.5, 0.05, 0.07, 0, 0.03, 0.26));
    this.chest.add(box(PAD, 0.24, 0.32, 0.06, 0, 1.08, 0.24), beam(FRAME, 0.025, V(0, 1.0, 0.27), V(0, 0.05, 0.6)), box(FRAME, 0.5, 0.05, 0.07, 0, 0.03, 0.6));
    // Leg press: rails at 45 degrees, a reclined seat and a carriage that carries the foot plate.
    const rest = box(PAD, 0.38, 0.09, 0.78, 0, 0.58, -0.62); rest.rotation.x = 0.8; const sit = box(PAD, 0.38, 0.09, 0.32, 0, 0.27, -0.16); sit.rotation.x = -0.14; this.sled.add(rest, sit, box(FRAME, 0.08, 0.28, 0.08, 0, 0.13, -0.2), box(FRAME, 0.08, 0.6, 0.08, 0, 0.3, -0.86), box(FRAME, 0.08, 0.05, 2.1, 0, 0.025, 0.1), box(FRAME, 0.9, 0.05, 0.08, 0, 0.025, -0.86), box(FRAME, 0.9, 0.05, 0.08, 0, 0.025, 1.1));
    for (const x of [-0.36, 0.36]) this.sled.add(beam(STEEL, 0.022, V(x, 0.2, 0.0), V(x, 1.42, 1.22)), tube(FRAME, 0.028, 1.4, x, 0.7, 1.2, 'y'), tube(PAD, 0.018, 0.16, x * 0.83, 0.46, -0.1, 'z')); this.sled.add(tube(FRAME, 0.028, 0.72, 0, 1.4, 1.2, 'x'));
    this.plate.add(box(FRAME, 0.66, 0.52, 0.035, 0, 0, 0), box(BELT, 0.6, 0.46, 0.01, 0, 0, -0.022), box(FRAME, 0.8, 0.06, 0.05, 0, -0.05, 0.05)); for (const s of [-1, 1]) for (const k of [0, 1]) { const d = disc(0.19, 0.05, k ? GOLD : PLATE); d.position.set(s * (0.46 + k * 0.055), -0.05, 0.05); this.plate.add(d); }
    this.calf.add(box(FRAME, 0.5, 0.1, 0.26, 0, 0.05, 0.13), box(BELT, 0.46, 0.012, 0.22, 0, 0.106, 0.13)); for (const x of [-0.15, 0.15]) this.yoke.add(box(PAD, 0.12, 0.08, 0.26, x, 0, 0)); this.yoke.add(tube(FRAME, 0.022, 0.5, 0, 0.05, 0.12, 'x'));
    this.glute.add(box(PAD, 0.26, 0.08, 0.46, 0, 0.99, 0.3), box(FRAME, 0.07, 0.96, 0.07, 0, 0.48, 0.44), box(FRAME, 0.5, 0.05, 0.07, 0, 0.03, 0.44), box(FRAME, 0.07, 0.05, 0.9, 0, 0.03, 0.1), tube(PAD, 0.017, 0.5, 0, 0.98, 0.56, 'x')); (this.glute.children[0] as Mesh).rotation.x = -0.35;
    this.add(this.stack, this.seat, this.back, this.chest, this.sled, this.plate, this.calf, this.yoke, this.glute, this.push, ...this.arms, ...this.links, ...this.grips, ...this.pads, this.roller, this.thigh); this.traverse(shadow);
  }
  /** Where the stack stands. */
  static spot(ex: Exercise) { return ({ sled: [0, 1.5], over: [0, -0.5], row: [0, 0.95], ham: [0, -0.5], hip: [0, -0.5], calf: [0, 0.62], glute: [0, 0.8], abs: [0, -0.5], dip: [0, -0.5] } as Record<string, [number, number]>)[ex.station!]; }
  set(ex: Exercise, flip: boolean) {
    this.ex = ex; this.one = flipOf(ex.on, flip); const st = ex.station!, on = (o: { visible: boolean }, v: boolean) => { o.visible = v; }, sit = !['sled', 'calf', 'glute'].includes(st); this.move.reset(); const [x, z] = MachineRig.spot(ex); this.stack.position.set(x, 0, z);
    on(this.stack, st !== 'sled'); on(this.seat, sit); on(this.back, sit && st !== 'row'); on(this.chest, st === 'row'); on(this.sled, st === 'sled'); on(this.plate, st === 'sled'); on(this.calf, st === 'calf'); on(this.yoke, st === 'calf'); on(this.glute, st === 'glute'); on(this.push, st === 'glute'); on(this.roller, st === 'ham'); on(this.thigh, st === 'ham');
    const arms = ['over', 'row', 'dip', 'abs'].includes(st); this.arms.forEach((a) => on(a, arms || st === 'hip' || st === 'calf')); this.links.forEach((l, i) => on(l, st === 'ham' || (st === 'glute' && !i))); this.grips.forEach((g) => on(g, arms)); this.pads.forEach((p) => on(p, st === 'hip'));
  }
  follow(s: Solved) {
    const st = this.ex.station!; let len = 0; const hands = () => SIDES.map((h) => grip(s, h)), mean = (f: (h: S) => number) => (this.one ? f(this.one) : (f('L') + f('R')) / 2);
    if (st === 'sled') { const d = V(0, 0.7071, 0.7071), sole = (h: S) => s.pos[`foot${h}`].clone().dot(d), far = this.ex.sides === 'each' ? Math.max(sole('L'), sole('R')) : (sole('L') + sole('R')) / 2; // The balls of the feet stay on the plate when the heels move.
      const reach = this.ex.id === 'leg-press-calf' ? SIDES.map((h) => V(0, -0.075, 0.13).applyQuaternion(s.quat[`foot${h}`]).add(s.pos[`foot${h}`]).dot(d)).reduce((a, b) => a + b) / 2 : far + 0.078; const mid = V(0, 0.4, -0.26); this.plate.position.copy(mid).addScaledVector(d, reach - mid.dot(d) + 0.028); this.plate.rotation.x = -Math.PI / 4; return; }
    if (st === 'calf') { const y = s.pos.chest.y + 0.28, z = s.pos.chest.z + 0.02; this.yoke.position.set(0, y, z); this.arms.forEach((a, i) => span(a, V(i ? -0.2 : 0.2, y + 0.05, z + 0.12), V(i ? -0.2 : 0.2, 1.5, 0.62))); len = y; }
    else if (st === 'glute') { const h = this.one ?? 'L', f = s.pos[`foot${h}`], q = s.quat[`foot${h}`]; this.push.quaternion.copy(q).multiply(new Quaternion().setFromAxisAngle(X, Math.PI / 2)); this.push.position.copy(V(0, -0.09, 0.05).applyQuaternion(q).add(f)); span(this.links[0], this.push.position, V(f.x + (h === 'L' ? 0.16 : -0.16), 1.0, 0.2)); len = -f.z; }
    else if (st === 'ham') { const f = s.pos.footL.clone().add(s.pos.footR).multiplyScalar(0.5), k = s.pos.shinL.clone().add(s.pos.shinR).multiplyScalar(0.5), d = f.clone().sub(k).normalize(), behind = V(0, d.z, -d.y).multiplyScalar(-1); if (behind.dot(V(0, -1, -1)) < 0) behind.negate(); this.roller.position.copy(f).addScaledVector(d, -0.03).addScaledVector(behind, 0.1); this.thigh.position.copy(s.pos.thighL.clone().add(s.pos.thighR).multiplyScalar(0.5).lerp(k, 0.62)).add(V(0, 0.12, 0)); SIDES.forEach((_, i) => span(this.links[i], V(i ? -0.22 : 0.22, this.roller.position.y, this.roller.position.z), V(i ? -0.22 : 0.22, k.y, k.z))); len = -f.z; }
    else if (st === 'hip') { SIDES.forEach((h, i) => { const k = s.pos[`shin${h}`], x = i ? -1 : 1, side = this.ex.back ? -1 : 1; this.pads[i].position.set(k.x + x * side * 0.085, k.y + 0.01, k.z - 0.05); this.pads[i].rotation.y = Math.atan2(k.x, k.z); span(this.arms[i], V(this.pads[i].position.x + x * side * 0.03, k.y - 0.02, k.z - 0.05), V(x * 0.06, 0.3, 0.16)); }); len = Math.abs(s.pos.shinL.x) * (this.ex.back ? -1.4 : 1.4); }
    else {
      hands().forEach((g, i) => { const x = i ? -1 : 1, h = SIDES[i]; this.grips[i].position.copy(g); this.grips[i].quaternion.setFromUnitVectors(V(0, 1, 0), axis(s, h).clone().normalize()); const out = g.clone().add(V(x * (st === 'abs' ? 0.02 : 0.06), 0, 0)); span(this.arms[i], out, st === 'over' ? V(x * 0.36, 0.92, -0.42) : st === 'row' ? V(x * 0.3, 0.3, 0.92) : st === 'dip' ? V(x * 0.34, 0.7, -0.44) : V(x * 0.2, 1.2, -0.42)); });
      len = mean((h) => { const g = grip(s, h); return st === 'over' ? g.y : st === 'row' ? -g.z : st === 'dip' ? -g.y : g.z - g.y; });
    }
    this.stack.raise(this.move.at(len) * 0.8);
  }
}

/** Rower, treadmill, elliptical, stair climber and air bike. `turn` counts cycles. */
export class CardioRig extends Group {
  private rower = new Group(); private tread = new Group(); private ellip = new Group(); private stairs = new Group(); private air = new Group();
  private seat = new Group(); private handle = tube(PAD, 0.016, 0.46, 0, 0, 0, 'x'); private chain = link(WEB, 0.006); private wheel = new Group(); private fan = new Group(); private deck = new Group(); private stripes: Mesh[] = []; private steps: Mesh[] = []; private pedals = [0, 1].map(() => box(DARK, 0.15, 0.03, 0.34, 0, 0, 0)); private rods = [link(FRAME, 0.022), link(FRAME, 0.022)]; private poles = [link(STEEL, 0.019), link(STEEL, 0.019)]; private tops = [link(PAD, 0.023), link(PAD, 0.023)]; private cranks = [link(STEEL, 0.015), link(STEEL, 0.015)]; private feet = [0, 1].map(() => box(PLATE, 0.1, 0.022, 0.09, 0, 0, 0));
  private ex!: Exercise;
  constructor() {
    super(); const screen = (g: Group, y: number, z: number, w = 0.26) => { const s = box(DARK, w, 0.17, 0.035, 0, y, z), l = box(SCREEN, w - 0.05, 0.11, 0.005, 0, y, z - 0.021); s.rotation.x = l.rotation.x = -0.25; g.add(s, l); };
    // Rower: a rail with a sliding seat, foot plates and a flywheel in its cage.
    this.rower.add(box(STEEL, 0.075, 0.06, 1.55, 0, 0.27, -0.03), box(FRAME, 0.5, 0.04, 0.06, 0, 0.02, -0.76), box(FRAME, 0.06, 0.25, 0.06, 0, 0.13, -0.76), box(FRAME, 0.5, 0.04, 0.06, 0, 0.02, 1.08), box(FRAME, 0.07, 0.3, 0.07, 0, 0.16, 0.8)); const cage = new Mesh(new CylinderGeometry(0.27, 0.27, 0.13, 40), DARK); cage.rotation.z = Math.PI / 2; cage.position.set(0, 0.4, 1.02); this.wheel.position.copy(cage.position); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; for (const x of [-0.07, 0.07]) { const b = box(STEEL, 0.006, 0.17, 0.03, x, Math.cos(a) * 0.13, Math.sin(a) * 0.13); b.rotation.x = a; this.wheel.add(b); } } this.rower.add(cage, this.wheel); screen(this.rower, 0.98, 0.98); this.rower.add(beam(FRAME, 0.018, V(0, 0.62, 1.04), V(0, 0.95, 1.0)));
    for (const x of [-0.1, 0.1]) { const p = box(DARK, 0.115, 0.31, 0.02, x, 0.29, 0.69), strap = box(GOLD, 0.12, 0.03, 0.09, x, 0.33, 0.62); p.rotation.x = 0.82; strap.rotation.x = 0.82; this.rower.add(p, strap); } const pad = box(PAD, 0.27, 0.05, 0.24, 0, 0, 0); this.seat.add(pad, box(STEEL, 0.13, 0.05, 0.16, 0, -0.045, 0)); this.rower.add(this.seat, this.handle, this.chain);
    // Treadmill: a deck that tilts, a belt whose marks run back, rails and a screen.
    this.deck.add(box(FRAME, 0.62, 0.1, 1.5, 0, -0.056, 0), box(BELT, 0.46, 0.012, 1.46, 0, 0, 0), box(STEEL, 0.06, 0.03, 1.5, 0.27, 0.005, 0), box(STEEL, 0.06, 0.03, 1.5, -0.27, 0.005, 0), box(DARK, 0.6, 0.14, 0.26, 0, -0.01, 0.78)); for (let i = 0; i < 6; i++) { const m = box(PLATE, 0.44, 0.002, 0.035, 0, 0.0075, 0); this.stripes.push(m); this.deck.add(m); } this.tread.add(this.deck);
    for (const x of [-0.33, 0.33]) this.tread.add(beam(FRAME, 0.028, V(x, 0.05, 0.62), V(x, 1.16, 0.74)), beam(PAD, 0.019, V(x, 1.05, 0.72), V(x, 1.0, 0.22)), beam(FRAME, 0.02, V(x, 1.0, 0.22), V(x, 0.72, 0.68)), box(FRAME, 0.07, 0.05, 1.3, x, 0.025, 0.08)); this.tread.add(box(DARK, 0.7, 0.1, 0.12, 0, 1.17, 0.74)); screen(this.tread, 1.32, 0.76, 0.42);
    // Elliptical: long pedals on a flywheel, and handles that swing.
    const drum = new Mesh(new CylinderGeometry(0.27, 0.27, 0.16, 40), DARK), rim = new Mesh(new TorusGeometry(0.2, 0.012, 8, 40), GOLD); drum.rotation.z = Math.PI / 2; rim.rotation.y = Math.PI / 2; rim.position.x = 0.082; drum.position.set(0, 0.36, 0.78); rim.position.y = 0.36; rim.position.z = 0.78; this.ellip.add(drum, rim, box(FRAME, 0.08, 0.05, 1.7, 0, 0.025, 0.05), box(FRAME, 0.55, 0.05, 0.07, 0, 0.025, -0.78), box(FRAME, 0.55, 0.05, 0.07, 0, 0.025, 0.9), beam(FRAME, 0.035, V(0, 0.5, 0.74), V(0, 1.3, 0.56)), beam(PAD, 0.018, V(-0.16, 1.27, 0.5), V(0.16, 1.27, 0.5))); screen(this.ellip, 1.44, 0.56);
    // Stair climber: rolling stairs between two side panels.
    for (let i = 0; i < 6; i++) { const m = new Mesh(new BoxGeometry(0.46, 0.05, 0.25), DARK); m.add(box(GOLD, 0.46, 0.012, 0.02, 0, 0.022, -0.115)); this.steps.push(m); this.stairs.add(m); } for (const x of [-0.29, 0.29]) this.stairs.add(beam(FRAME, 0.06, V(x, 0.12, -0.34), V(x, 0.85, 0.42)), box(FRAME, 0.06, 0.06, 1.1, x, 0.03, 0.1), beam(FRAME, 0.026, V(x, 0.3, 0.6), V(x, 1.42, 0.62)), beam(PAD, 0.019, V(x, 1.22, 0.5), V(x, 1.22, 0.02)), beam(FRAME, 0.02, V(x, 1.22, 0.02), V(x, 0.42, -0.06)), beam(PAD, 0.019, V(x, 1.22, 0.5), V(x, 1.4, 0.6)));
    const hood = box(DARK, 0.52, 0.3, 0.4, 0, 0.17, 0.5); this.stairs.add(hood, box(DARK, 0.66, 0.08, 0.1, 0, 1.42, 0.62)); screen(this.stairs, 1.56, 0.64, 0.36);
    // Air bike: a big fan in a cage, a saddle and swinging handles.
    const hoop = (r: number, x: number) => { const t = new Mesh(new TorusGeometry(r, 0.009, 8, 48), STEEL); t.rotation.y = Math.PI / 2; t.position.set(x, 0.42, 0.62); return t; }; for (const x of [-0.055, 0.055]) this.air.add(hoop(0.31, x), hoop(0.2, x), hoop(0.09, x)); this.fan.position.set(0, 0.42, 0.62); for (let i = 0; i < 8; i++) { const b = box(DARK, 0.07, 0.21, 0.012, 0, 0, 0), a = (i / 8) * Math.PI * 2; b.position.set(0, Math.cos(a) * 0.18, Math.sin(a) * 0.18); b.rotation.x = a; this.fan.add(b); }
    this.air.add(this.fan, box(PAD, 0.22, 0.06, 0.25, 0, 0.865, -0.14), beam(STEEL, 0.02, V(0, 0.85, -0.14), V(0, 0.55, -0.06)), beam(FRAME, 0.034, V(0, 0.6, -0.07), V(0, 0.33, 0.27)), beam(FRAME, 0.034, V(0, 0.33, 0.1), V(0, 0.05, -0.4)), beam(FRAME, 0.034, V(0, 0.33, 0.27), V(0, 0.42, 0.62)), beam(FRAME, 0.034, V(0, 0.42, 0.62), V(0, 0.05, 0.86)), box(FRAME, 0.5, 0.05, 0.07, 0, 0.025, -0.4), box(FRAME, 0.5, 0.05, 0.07, 0, 0.025, 0.86), beam(FRAME, 0.026, V(0, 0.7, 0.5), V(0, 1.22, 0.56)), tube(STEEL, 0.017, 0.5, 0, 0.5, 0.34, 'x')); screen(this.air, 1.3, 0.56);
    this.add(this.rower, this.tread, this.ellip, this.stairs, this.air, ...this.pedals, ...this.rods, ...this.poles, ...this.tops, ...this.cranks, ...this.feet); this.traverse(shadow);
  }
  /** The space each machine takes, for the camera. */
  static room(ex: Exercise): [Vector3, Vector3] { return ({ rower: [V(-0.28, 0, -0.8), V(0.28, 1.1, 1.3)], tread: [V(-0.36, 0, -0.76), V(0.36, 1.45, 0.92)], ellip: [V(-0.32, 0, -0.8), V(0.32, 1.7, 1.05)], stairs: [V(-0.36, 0, -0.42), V(0.36, 1.7, 0.72)], airbike: [V(-0.3, 0, -0.45), V(0.3, 1.5, 0.95)] } as Record<string, [Vector3, Vector3]>)[ex.rig!]; }
  set(ex: Exercise) {
    this.ex = ex; const r = ex.rig; this.rower.visible = r === 'rower'; this.tread.visible = r === 'tread'; this.ellip.visible = r === 'ellip'; this.stairs.visible = r === 'stairs'; this.air.visible = r === 'airbike';
    const swing = r === 'ellip' || r === 'airbike'; for (const l of [this.pedals, this.rods]) l.forEach((o) => { o.visible = r === 'ellip'; }); for (const l of [this.poles, this.tops]) l.forEach((o) => { o.visible = swing; }); for (const l of [this.cranks, this.feet]) l.forEach((o) => { o.visible = r === 'airbike'; });
    if (r === 'tread') { const slope = ex.at![1]; this.deck.position.set(0, 0.15, 0); this.deck.rotation.x = -Math.atan(slope); }
  }
  follow(s: Solved, turn: number) {
    const r = this.ex.rig;
    if (r === 'rower') { const p = s.pos.pelvis, m = s.gripL.clone().add(s.gripR).multiplyScalar(0.5); this.seat.position.set(0, 0.345, p.z - 0.02); this.handle.position.copy(m); span(this.chain, m, V(0, 0.46, 0.78)); this.wheel.rotation.x = turn * 14; }
    else if (r === 'tread') { const back = this.ex.back ? -1 : 1, len = 1.4 / 6; this.stripes.forEach((m, i) => { const z = 0.66 - ((((i * len + back * turn * 1.05) % 1.4) + 1.4) % 1.4); m.position.z = z; m.visible = z > -0.72; }); }
    else if (r === 'stairs') { const t = ((turn % 0.5) + 0.5) % 0.5; this.steps.forEach((m, i) => { const k = (i - 2) * 0.2 - 0.4 * t; m.position.set(0, 0.404 + k, 0.21 + k); m.visible = m.position.y > 0.05; }); }
    else SIDES.forEach((h, i) => {
      const x = i ? -1 : 1, f = s.pos[`foot${h}`], g = grip(s, h), low = r === 'ellip' ? V(x * 0.25, 0.5, 0.62) : V(x * 0.22, 0.5, 0.36), d = g.clone().sub(low).normalize();
      if (r === 'ellip') { const rest = g.y < 1.36 && Math.abs(g.x) < 0.2, c = Math.cos(turn * Math.PI * 2 * (this.ex.id === 'ellip-back' ? -1 : 1)) * x, top = rest ? V(x * 0.25, 1.42, 0.34 - 0.15 * c) : g; const dir = top.clone().sub(low).normalize(); this.pedals[i].position.set(x * 0.11, f.y - 0.088, f.z + 0.05); this.pedals[i].quaternion.copy(s.quat[`foot${h}`]); span(this.rods[i], this.pedals[i].position.clone().add(V(x * 0.06, -0.02, 0.1)), V(x * 0.17, 0.4 + f.y * 0.2 - 0.07, 0.7)); span(this.poles[i], low.clone().addScaledVector(dir, -0.12), top.clone().addScaledVector(dir, -0.05)); span(this.tops[i], top.clone().addScaledVector(dir, -0.1), top.clone().addScaledVector(dir, 0.12)); return; }
      const p = V(x * 0.115, f.y - 0.075, f.z + 0.05), arms = this.ex.id === 'air-arms', a = turn * Math.PI * 2 + (i ? Math.PI : 0), at = arms ? V(x * 0.115, 0.33 - 0.165 * Math.cos(a), 0.27 + 0.165 * Math.sin(a)) : p; this.feet[i].position.copy(at); span(this.cranks[i], V(x * 0.06, 0.33, 0.27), V(x * 0.06, at.y, at.z));
      span(this.poles[i], low, g.clone().addScaledVector(d, -0.05)); span(this.tops[i], g.clone().addScaledVector(d, -0.1), g.clone().addScaledVector(d, 0.1));
    });
    if (r === 'airbike') this.fan.rotation.x = turn * 22;
  }
}

/** Boxing gloves, and the bag that takes the hits. */
export class BoxRig extends Group {
  private gloves = [0, 1].map((i) => { const g = new Group(), palm = new Mesh(new SphereGeometry(0.075, 24, 18), GLOVE), thumb = new Mesh(new SphereGeometry(0.034, 16, 12), GLOVE), cuff = new Mesh(new CylinderGeometry(0.05, 0.056, 0.085, 24), DARK); palm.scale.set(0.92, 1.18, 0.98); thumb.position.set(i ? 0.0 : 0.0, -0.01, 0.062); thumb.scale.set(1, 1.6, 1); cuff.position.y = -0.105; g.add(palm, thumb, cuff); return g; });
  private hang = new Group(); private stand = new Group(); private post = new Group(); private jab = new Group(); private dend = new Group(); private speed = new Group(); private ball = new Mesh(new SphereGeometry(0.115, 28, 20), mat(0x8e2a22, 0.4)); private rod = link(STEEL, 0.012); private spring: Mesh[] = []; private cords = [link(WEB, 0.008), link(WEB, 0.008)]; private drop = new Group();
  private ex!: Exercise; private standing = false; private sway = V(0, 0, 0);
  constructor() {
    super(); const body = (r: number, y0: number, y1: number) => { const h = y1 - y0, p = [[0.02, 0], [r * 0.7, 0.01], [r * 0.95, 0.05], [r, 0.12], [r, h - 0.12], [r * 0.95, h - 0.05], [r * 0.7, h - 0.01], [0.02, h]].map(([a, b]) => new Vector2(a, b)); const m = new Mesh(new LatheGeometry(p, 40), LEATHER); m.position.y = y0; return m; };
    const band = (g: Group, r: number, y: number) => { const t = new Mesh(new CylinderGeometry(r + 0.002, r + 0.002, 0.05, 40, 1, true), GOLD); t.position.y = y; g.add(t); };
    // The hanging bag turns about the point its chains meet.
    this.hang.position.set(0, 2.35, 0); const hb = body(0.17, 0.52 - 2.35, 1.78 - 2.35); this.hang.add(hb); band(this.hang, 0.17, 1.5 - 2.35); band(this.hang, 0.17, 0.8 - 2.35); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; this.hang.add(beam(STEEL, 0.006, V(Math.cos(a) * 0.13, 1.76 - 2.35, Math.sin(a) * 0.13), V(0, -0.2, 0))); } this.hang.add(tube(STEEL, 0.009, 0.2, 0, -0.1, 0, 'y')); this.post.add(tube(FRAME, 0.035, 0.9, 0, 2.36, 0.4, 'z'), tube(FRAME, 0.045, 2.36, 0, 1.18, 0.84, 'y'), box(FRAME, 0.7, 0.06, 0.09, 0, 0.03, 0.84), box(FRAME, 0.09, 0.06, 0.7, 0, 0.03, 0.62));
    this.stand.add(body(0.16, 0.42, 1.76)); band(this.stand, 0.16, 1.48); band(this.stand, 0.16, 0.75); const base = new Mesh(new CylinderGeometry(0.24, 0.32, 0.34, 40), DARK); base.position.y = 0.17; this.jab.add(base.clone()); const neck = tube(FRAME, 0.06, 0.12, 0, 0.38, 0, 'y'); this.stand.add(neck); this.drop.add(base, this.stand);
    for (let i = 0; i < 7; i++) { const t = new Mesh(new TorusGeometry(0.032, 0.0075, 8, 20), STEEL); t.rotation.x = Math.PI / 2; this.spring.push(t); this.jab.add(t); } this.jab.add(tube(FRAME, 0.022, 0.6, 0, 0.62, 0, 'y'));
    this.dend.add(tube(FRAME, 0.03, 2.3, 0.55, 1.15, 0.1, 'y'), tube(FRAME, 0.03, 0.6, 0.28, 2.28, 0.05, 'x'), box(FRAME, 0.6, 0.05, 0.6, 0.32, 0.025, 0.05), ...this.cords);
    const board = new Mesh(new CylinderGeometry(0.33, 0.33, 0.035, 40), mat(0xb98a55, 0.7)); board.position.set(0, 1.86, 0.02); this.speed.add(board, tube(FRAME, 0.04, 2.0, 0, 1.0, 0.4, 'y'), box(FRAME, 0.07, 0.07, 0.4, 0, 1.92, 0.2), box(FRAME, 0.7, 0.05, 0.6, 0, 0.025, 0.35), tube(STEEL, 0.02, 0.04, 0, 1.825, 0.02, 'y'));
    this.add(...this.gloves, this.hang, this.post, this.drop, this.jab, this.dend, this.speed, this.ball, this.rod); this.traverse(shadow);
  }
  static centre(ex: Exercise) { return ex.rig === 'bag' ? 0.95 : ex.rig === 'speed' ? 0.44 : 0.86; }
  set(ex: Exercise, standing: boolean) {
    this.ex = ex; this.standing = standing; const r = ex.rig, z = BoxRig.centre(ex); this.sway.set(0, 0, 0); this.hang.visible = this.post.visible = r === 'bag' && !standing; this.drop.visible = r === 'bag' && standing; this.jab.visible = r === 'jab'; this.dend.visible = r === 'dend'; this.speed.visible = r === 'speed'; this.ball.visible = r !== 'bag'; this.rod.visible = r === 'jab' || r === 'speed'; for (const g of [this.hang, this.post, this.drop, this.jab, this.dend, this.speed]) g.position.z = z; this.ball.scale.setScalar(r === 'speed' ? 0.95 : 1); this.gloves.forEach((g) => { g.visible = r !== 'speed' && ex.id !== 'bag-knee'; });
  }
  room(): [Vector3, Vector3] { const z = BoxRig.centre(this.ex), r = this.ex.rig; return r === 'bag' ? [V(-0.2, 0, 0), V(0.2, this.standing ? 1.8 : 2.1, z + 0.25)] : r === 'speed' ? [V(-0.34, 0, 0), V(0.34, 1.95, z + 0.4)] : [V(-0.2, 0, 0), V(r === 'dend' ? 0.5 : 0.2, r === 'dend' ? 2.2 : 1.65, z + 0.3)]; }
  follow(s: Solved, turn: number) {
    const r = this.ex.rig, z = BoxRig.centre(this.ex), tips = SIDES.map((h) => { const g = grip(s, h), hand = s.pos[`hand${h}`], d = g.clone().sub(hand).normalize(); return { g, d }; });
    tips.forEach(({ g, d }, i) => { const o = this.gloves[i], ax = axis(s, SIDES[i]).clone().normalize(); o.position.copy(g).addScaledVector(d, 0.012); const y = d, zz = ax.addScaledVector(y, -ax.dot(y)).normalize(); o.quaternion.setFromUnitVectors(V(0, 1, 0), y); const now = Z.clone().applyQuaternion(o.quaternion); o.quaternion.premultiply(new Quaternion().setFromUnitVectors(now, zz)); });
    // How deep the nearest fist, shin or foot has gone into the bag pushes it away.
    const push = V(0, 0, 0), R = r === 'bag' ? (this.standing ? 0.16 : 0.17) : 0.115, y0 = r === 'jab' ? 1.5 : 1.45, hit = (p: Vector3, size: number) => { if (r !== 'bag' && Math.abs(p.y - y0) > 0.16) return; const d = V(p.x, 0, p.z - z), l = d.length(), deep = R + size - l; if (deep > 0) push.addScaledVector(d.normalize(), -deep); };
    if (r !== 'speed') { tips.forEach(({ g, d }) => hit(g.clone().addScaledVector(d, 0.02), 0.078)); if (this.ex.on === 'feet') SIDES.forEach((h) => { for (const k of [0.45, 0.75, 1]) hit(s.pos[`shin${h}`].clone().lerp(s.pos[`foot${h}`], k), 0.05); hit(V(0, -0.06, 0.08).applyQuaternion(s.quat[`foot${h}`]).add(s.pos[`foot${h}`]), 0.03); hit(s.pos[`shin${h}`], 0.07); }); }
    // It swings away at once and drifts back.
    this.sway.lerp(push, push.length() > this.sway.length() ? 0.75 : 0.14); const w = this.sway;
    if (r === 'bag') { const a = this.standing ? 1.3 : 1.05; this.hang.rotation.set(-Math.atan2(w.z, a), 0, Math.atan2(w.x, a)); this.stand.rotation.set(Math.atan2(w.z, a), 0, -Math.atan2(w.x, a)); return; }
    if (r === 'speed') { const a = turn * Math.PI * 2, k = 0.8 * Math.sin(a * 2), top = V(0, 1.8, z + 0.02), at = top.clone().add(V(0, -Math.cos(k) * 0.2, Math.sin(k) * 0.2)); this.ball.position.copy(at); span(this.rod, top, at); return; }
    const c = V(w.x * 1.25, y0 - w.length() * 0.2, z + w.z * 1.25); this.ball.position.copy(c);
    if (r === 'jab') { const foot = V(0, 0.92, z), n = this.spring.length; this.spring.forEach((t, i) => { const k = i / (n - 1), p = foot.clone().lerp(c, k * 0.42); p.z -= Math.sin(k * 1.5) * w.z * 0.12; t.position.set(p.x, p.y, p.z - z); }); span(this.rod, foot.clone().lerp(c, 0.42), c); }
    else { span(this.cords[0], V(c.x, c.y + 0.1, c.z - z), V(0, 2.26, 0.05)); span(this.cords[1], V(c.x, c.y - 0.1, c.z - z), V(0, 0.05, 0)); }
  }
}
