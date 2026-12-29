// Things that stand still while the coach moves: bars, straps, rings and a home gym machine. Straps, cables and arms follow the hands or feet.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3, type Object3D } from 'three';
import type { Band, Exercise, Seat, Station } from '../data/exercises.ts';
import type { Solved } from './pose.ts';

export function shadow(o: Object3D) { if ((o as Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }
export const mat = (color: number, roughness = 0.6, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
export const STEEL = mat(0xcfd2d6, 0.4, 0.3), FRAME = mat(0x3a3e45), PAD = mat(0x24272c, 0.8), WEB = mat(0x1c1e22, 0.9), GOLD = mat(0xffcf1a, 0.5), WOOD = mat(0xc99a5e, 0.7), PLATE = mat(0x2d3036, 0.5);
const UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export function tube(m: MeshStandardMaterial, r: number, len: number, x: number, y: number, z: number, along: 'x' | 'y' | 'z') {
  const t = new Mesh(new CylinderGeometry(r, r, len, 14), m); t.position.set(x, y, z); if (along === 'x') t.rotation.z = Math.PI / 2; if (along === 'z') t.rotation.x = Math.PI / 2; return t;
}
export const box = (m: MeshStandardMaterial, w: number, h: number, d: number, x: number, y: number, z: number) => { const b = new Mesh(new BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
/** A line of unit length, stretched between two points on every frame. */
export const link = (m: MeshStandardMaterial, r: number) => new Mesh(new CylinderGeometry(r, r, 1, 10), m);
export function span(l: Mesh, a: Vector3, b: Vector3) { const d = b.clone().sub(a), n = Math.max(1e-4, d.length()); l.position.copy(a).addScaledVector(d, 0.5); l.scale.set(1, n, 1); l.quaternion.setFromUnitVectors(UP, d.divideScalar(n)); }

/** Free-standing pull-up bar. */
export function makeBar() {
  const g = new Group(); g.add(tube(STEEL, 0.017, 1.44, 0, 2.275, 0, 'x'));
  for (const x of [-0.72, 0.72]) g.add(tube(FRAME, 0.026, 2.3, x, 1.15, 0, 'y'), tube(FRAME, 0.026, 0.8, x, 0.026, 0, 'z'));
  g.traverse(shadow); return g;
}
/** For flags only one upright is used, further out. */
export function poleOnly(g: Group, on: boolean, flip: boolean) { g.children.forEach((c, i) => { c.visible = !on || i === 1 || i === 2; }); const x = on ? (flip ? 0.98 : -0.98) : -0.72; g.children[1].position.x = g.children[2].position.x = x; }
/** Two parallel dip bars. */
export function makeDips() {
  const g = new Group();
  for (const x of [-0.29, 0.29]) { g.add(tube(STEEL, 0.02, 0.7, x, 1.02, 0, 'z'), tube(FRAME, 0.024, 0.4, x * 1.15, 0.024, 0, 'x')); for (const z of [-0.33, 0.33]) g.add(tube(FRAME, 0.02, 1.02, x, 0.51, z, 'y')); g.add(tube(FRAME, 0.024, 0.8, x, 0.024, 0, 'z')); }
  g.traverse(shadow); return g;
}

/** A flat, inclined and declined bench, a chair and a stool. Every seat is 0.43 m high, so the poses fit all of them. The tilted benches hinge at the hips. */
/** A light, active wheelchair with its brakes on. */
function makeWheelchair() {
  const g = new Group(), cloth = mat(0x2a3a55, 0.85), rubber = mat(0x17181b, 0.9);
  g.add(box(cloth, 0.4, 0.045, 0.42, 0, 0.44, 0.01), box(cloth, 0.38, 0.3, 0.025, 0, 0.68, -0.21), tube(STEEL, 0.012, 0.52, 0, 0.3, 0.0, 'x'));
  for (const x of [-1, 1]) {
    const w = new Group(), tire = new Mesh(new TorusGeometry(0.295, 0.014, 10, 48), rubber), rim = new Mesh(new TorusGeometry(0.265, 0.007, 8, 48), STEEL), hub = tube(STEEL, 0.022, 0.05, 0, 0, 0, 'x'); tire.rotation.y = rim.rotation.y = Math.PI / 2; rim.position.x = 0.026 * x; w.add(tire, rim, hub);
    for (let i = 0; i < 8; i++) { const s = tube(STEEL, 0.0025, 0.58, 0, 0, 0, 'y'); s.rotation.x = (i / 8) * Math.PI; w.add(s); }
    w.position.set(0.255 * x, 0.309, -0.06); w.rotation.z = 0.05 * x; g.add(w);
    const c = new Mesh(new TorusGeometry(0.05, 0.014, 8, 24), rubber); c.rotation.y = Math.PI / 2; c.position.set(0.17 * x, 0.064, 0.3);
    g.add(c, tube(FRAME, 0.013, 0.3, 0.17 * x, 0.27, 0.27, 'y'), tube(FRAME, 0.013, 0.46, 0.19 * x, 0.41, 0.03, 'z'), tube(FRAME, 0.013, 0.42, 0.19 * x, 0.64, -0.215, 'y'), tube(PAD, 0.016, 0.1, 0.19 * x, 0.85, -0.26, 'z'));
    const leg = link(FRAME, 0.011); span(leg, new Vector3(0.17 * x, 0.41, 0.25), new Vector3(0.13 * x, 0.07, 0.4)); g.add(leg);
  }
  g.add(box(FRAME, 0.32, 0.014, 0.16, 0, 0.052, 0.44)); return g;
}
export function makeSeats(): Record<Seat, Group> {
  const g = { bench: new Group(), incline: new Group(), decline: new Group(), chair: new Group(), stool: new Group(), wheel: makeWheelchair() }, wood = mat(0xb98a55, 0.7);
  const foot = (z: number, y = 0.36) => [box(STEEL, 0.06, y, 0.06, 0, y / 2, z), box(STEEL, 0.42, 0.04, 0.06, 0, 0.02, z)];
  /** A pad running back from the hinge at angle `up`. */
  const back = (up: number, len: number, y: number, z: number) => { const p = box(PAD, 0.3, 0.08, len, 0, 0, 0), a = (up * Math.PI) / 180; p.position.set(0, y + Math.sin(a) * len * 0.5, z - Math.cos(a) * len * 0.5); p.rotation.x = a; return p; };
  g.bench.add(box(PAD, 0.3, 0.09, 1.15, 0, 0.385, 0), ...foot(-0.42), ...foot(0.42));
  g.incline.add(box(PAD, 0.3, 0.08, 0.34, 0, 0.39, 0.13), back(42, 0.82, 0.4, -0.06), ...foot(0.2), ...foot(-0.62, 0.3), box(STEEL, 0.05, 0.05, 0.85, 0, 0.3, -0.2), tube(STEEL, 0.02, 0.5, 0, 0.5, -0.45, 'y'));
  g.decline.add(back(-17, 0.95, 0.53, 0.12), ...foot(-0.62, 0.22), box(STEEL, 0.06, 0.62, 0.06, 0, 0.31, 0.42), box(STEEL, 0.42, 0.04, 0.06, 0, 0.02, 0.42), box(STEEL, 0.05, 0.05, 0.4, 0, 0.45, 0.24), tube(PAD, 0.05, 0.42, 0, 0.52, 0.47, 'x'), tube(PAD, 0.05, 0.42, 0, 0.5, 0.62, 'x'), box(STEEL, 0.05, 0.05, 0.24, 0, 0.5, 0.53));
  g.chair.add(box(wood, 0.42, 0.045, 0.42, 0, 0.408, 0), box(wood, 0.42, 0.16, 0.03, 0, 0.8, 0.2), box(wood, 0.42, 0.06, 0.03, 0, 0.62, 0.2)); for (const x of [-0.185, 0.185]) g.chair.add(box(wood, 0.036, 0.39, 0.036, x, 0.195, -0.185), box(wood, 0.036, 0.88, 0.036, x, 0.44, 0.2));
  const top = new Mesh(new CylinderGeometry(0.18, 0.18, 0.05, 32), wood); top.position.y = 0.405; g.stool.add(top); for (const x of [-0.12, 0.12]) for (const z of [-0.12, 0.12]) { const l = tube(FRAME, 0.015, 0.4, x * 1.15, 0.195, z * 1.15, 'y'); l.rotation.set(-z * 0.9, 0, x * 0.9); g.stool.add(l); } const ring = new Mesh(new TorusGeometry(0.17, 0.01, 8, 28), FRAME); ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; g.stool.add(ring);
  Object.values(g).forEach((x) => x.traverse(shadow)); return g;
}

/** Point the strap or cable pulls on: the grip, or the ankle when a foot is hooked in. */
const end = (s: Solved, S: 'L' | 'R', foot: boolean) => (foot ? s.pos[`foot${S}`] : S === 'L' ? s.gripL : s.gripR);
const other = (S: 'L' | 'R') => (S === 'L' ? 'R' : 'L') as 'L' | 'R';

/** A beam with two straps, ending in handles, foot loops or gymnastic rings. */
export class Straps extends Group {
  private beam = tube(STEEL, 0.02, 1.86, 0, 0, 0, 'x'); private posts: Mesh[] = [];
  private ropes = [link(WEB, 0.0085), link(WEB, 0.0085)];
  private rings = [0, 1].map(() => new Mesh(new TorusGeometry(0.1, 0.0145, 12, 36), WOOD));
  private handles = [0, 1].map(() => { const g = new Group(); g.add(tube(GOLD, 0.017, 0.13, 0, 0, 0, 'z')); return g; });
  private webs = [0, 1, 2, 3].map(() => link(WEB, 0.007));
  private loops = [0, 1].map(() => { const t = new Mesh(new TorusGeometry(0.06, 0.011, 10, 24), GOLD); t.scale.y = 1.25; return t; });
  private at = new Vector3(); private wide = 0; private ex!: Exercise; private real = false; private flip = false;
  constructor() { super(); this.posts = [-0.9, 0.9].flatMap((x) => [tube(FRAME, 0.026, 1, x, 0.5, 0, 'y'), tube(FRAME, 0.026, 0.8, x, 0.026, 0, 'z')]); this.add(this.beam, ...this.posts, ...this.ropes, ...this.rings, ...this.handles, ...this.webs, ...this.loops); this.traverse(shadow); }
  set(ex: Exercise, rings: boolean, flip: boolean) {
    this.ex = ex; this.real = rings; this.flip = flip; this.at.set(...ex.at!); this.wide = rings ? 0.24 : 0.05;
    this.beam.position.set(0, this.at.y, this.at.z); this.posts.forEach((p, i) => { p.position.z = this.at.z; if (i % 2 === 0) { p.scale.y = this.at.y; p.position.y = this.at.y / 2; } });
    const foot = !!ex.on; this.rings.forEach((r) => { r.visible = rings; }); this.handles.forEach((h) => { h.visible = !rings && !foot; }); this.webs.forEach((w) => { w.visible = !rings && !foot; }); this.loops.forEach((l) => { l.visible = !rings && foot; });
    const one = ex.on === 'L' || ex.on === 'R'; for (const l of [this.ropes, this.rings, this.loops]) l[1].visible = l[1].visible && !one; this.ropes[1].visible = !one;
  }
  follow(s: Solved) {
    const on = this.ex.on, first = on === 'L' || on === 'R' ? (this.flip ? other(on) : on) : 'L';
    for (const i of [0, 1]) {
      const S = i ? other(first) : first, p = end(s, S, !!on).clone(), top = this.at.clone(); top.x = S === 'L' ? this.wide : -this.wide;
      const dir = top.clone().sub(p).normalize(), axis = on ? new Vector3(1, 0, 0) : S === 'L' ? s.axisL : s.axisR;
      if (this.real) {
        // The hand closes around the bottom of the ring, so the ring stands up from the grip.
        const hang = p.clone().addScaledVector(dir, on ? 0.07 : 0.1), n = dir.clone().cross(axis).normalize();
        this.rings[i].position.copy(hang); this.rings[i].quaternion.setFromUnitVectors(Z, n.lengthSq() ? n : Z); span(this.ropes[i], hang.clone().addScaledVector(dir, 0.1), top);
      } else if (on) { const c = p.clone().addScaledVector(dir, 0.03); this.loops[i].position.copy(c); this.loops[i].quaternion.setFromUnitVectors(Z, new Vector3(0, 0, 1).addScaledVector(dir, -dir.z).normalize()); span(this.ropes[i], c.clone().addScaledVector(dir, 0.07), top); }
      else {
        const j = p.clone().addScaledVector(dir, 0.17); this.handles[i].position.copy(p); this.handles[i].quaternion.setFromUnitVectors(Z, axis.clone().normalize());
        for (const k of [0, 1]) span(this.webs[i * 2 + k], p.clone().addScaledVector(axis, k ? 0.062 : -0.062), j); span(this.ropes[i], j, top);
      }
    }
  }
}

/** A stationary bike. The cranks follow the feet. */
export class Bike extends Group {
  private wheel = new Group(); private cranks = [link(STEEL, 0.013), link(STEEL, 0.013)]; private pedals = [0, 1].map(() => box(PLATE, 0.1, 0.022, 0.09, 0, 0, 0)); private hub = new Vector3(0, 0.33, 0.27);
  constructor() {
    super(); const beam = (m: MeshStandardMaterial, r: number, a: [number, number, number], b: [number, number, number]) => { const l = link(m, r); span(l, new Vector3(...a), new Vector3(...b)); return l; };
    const seat = new Mesh(new BoxGeometry(0.2, 0.05, 0.25), PAD); seat.position.set(0, 0.865, -0.14);
    this.add(seat, beam(STEEL, 0.02, [0, 0.85, -0.14], [0, 0.6, -0.07]), beam(FRAME, 0.032, [0, 0.62, -0.075], [0, 0.33, 0.02]), beam(FRAME, 0.034, [0, 0.33, 0.0], [0, 0.33, 0.3]), beam(FRAME, 0.034, [0, 0.33, 0.02], [0, 0.05, -0.3]), beam(FRAME, 0.034, [0, 0.33, 0.27], [0, 0.55, 0.62]), beam(FRAME, 0.032, [0, 0.05, 0.8], [0, 1.08, 0.5]), beam(FRAME, 0.03, [-0.25, 0.03, -0.32], [0.25, 0.03, -0.32]), beam(FRAME, 0.03, [-0.25, 0.03, 0.82], [0.25, 0.03, 0.82]),
      beam(STEEL, 0.017, [-0.2, 1.08, 0.5], [0.2, 1.08, 0.5]), beam(PAD, 0.021, [-0.2, 1.08, 0.48], [-0.2, 1.12, 0.66]), beam(PAD, 0.021, [0.2, 1.08, 0.48], [0.2, 1.12, 0.66]), box(PLATE, 0.16, 0.1, 0.025, 0, 1.2, 0.5));
    const disc = new Mesh(new CylinderGeometry(0.23, 0.23, 0.045, 40), PLATE); disc.rotation.z = Math.PI / 2; const rim = new Mesh(new TorusGeometry(0.225, 0.02, 10, 40), STEEL); rim.rotation.y = Math.PI / 2; const dot = box(GOLD, 0.05, 0.05, 0.12, 0, 0.13, 0); this.wheel.add(disc, rim, dot); this.wheel.position.set(0, 0.33, 0.64);
    this.add(this.wheel, ...this.cranks, ...this.pedals); this.traverse(shadow);
  }
  follow(s: Solved) {
    (['L', 'R'] as const).forEach((S, i) => { const f = s.pos[`foot${S}`], x = i ? -1 : 1, p = new Vector3(0.115 * x, f.y - 0.075, f.z + 0.05); this.pedals[i].position.copy(p); span(this.cranks[i], new Vector3(0.06 * x, this.hub.y, this.hub.z), new Vector3(0.06 * x, p.y, p.z)); if (!i) this.wheel.rotation.x = -Math.atan2(p.z - this.hub.z, -(p.y - this.hub.y)) * 3; });
  }
}
/** A skipping rope that passes under the feet at the top of each hop. */
export class Rope extends Group {
  private bits = Array.from({ length: 22 }, () => link(GOLD, 0.0075)); private grips = [tube(PAD, 0.014, 0.13, 0, 0, 0, 'x'), tube(PAD, 0.014, 0.13, 0, 0, 0, 'x')];
  constructor() { super(); this.add(...this.bits, ...this.grips); this.traverse(shadow); }
  follow(s: Solved, turn: number) {
    const n = this.bits.length, a = s.gripL, b = s.gripR, down = Math.max(a.y, b.y) - 0.045, up = 1.02, r = Math.cos(turn) > 0 ? down : down + (up - down) * -Math.cos(turn), d = new Vector3(0, -Math.cos(turn), Math.sin(turn));
    const at = (u: number) => a.clone().lerp(b, u).addScaledVector(d, r * Math.pow(Math.sin(Math.PI * u), 0.55)).add(new Vector3((u < 0.5 ? 1 : -1) * 0.12 * Math.sin(Math.PI * 2 * Math.min(u, 1 - u)), 0, 0));
    this.bits.forEach((l, i) => span(l, at(i / n), at((i + 1) / n))); this.grips[0].position.copy(a); this.grips[1].position.copy(b);
  }
}
/** An ab roller wheel, or an exercise ball that sits still, rolls under the feet or hands, or is held. */
export class Roller extends Group {
  private spin = new Group(); private bar = tube(PAD, 0.016, 0.34, 0, 0, 0, 'x'); private ball = new Mesh(new SphereGeometry(0.3, 40, 28), mat(0x4f7fd1, 0.45)); private seam = [0, 1, 2].map((i) => { const t = new Mesh(new TorusGeometry(0.299, 0.004, 6, 60), mat(0x3b66b3, 0.6)); t.rotation.y = Math.PI / 2; t.position.x = (i - 1) * 0.09; t.scale.setScalar(Math.sqrt(0.09 - t.position.x ** 2) / 0.3); return t; });
  private ex!: Exercise;
  constructor() { super(); const w = new Mesh(new CylinderGeometry(0.09, 0.09, 0.05, 32), PLATE), t = new Mesh(new TorusGeometry(0.083, 0.014, 10, 32), GOLD); w.rotation.z = Math.PI / 2; t.rotation.y = Math.PI / 2; this.spin.add(w, t, box(STEEL, 0.056, 0.09, 0.012, 0, 0, 0)); this.ball.add(...this.seam); this.add(this.spin, this.bar, this.ball); this.traverse(shadow); }
  set(ex: Exercise) { this.ex = ex; this.spin.visible = this.bar.visible = ex.rig === 'wheel'; this.ball.visible = ex.rig === 'ball'; }
  follow(s: Solved) {
    const hands = s.gripL.clone().add(s.gripR).multiplyScalar(0.5);
    if (this.ex.rig === 'wheel') { this.spin.position.set(hands.x, 0.097, hands.z); this.bar.position.copy(this.spin.position); const d = s.gripL.clone().sub(s.gripR).setY(0).normalize(); this.bar.quaternion.setFromUnitVectors(UP, d); this.spin.rotation.set(hands.z / 0.097, 0, 0); return; }
    if (this.ex.on === 'feet') { const f = s.pos.footL.clone().add(s.pos.footR).multiplyScalar(0.5); this.ball.position.set(f.x, 0.3, f.z); } else if (this.ex.on === 'hands' && this.ex.back) this.ball.position.copy(hands); else if (this.ex.on === 'hands') this.ball.position.set(hands.x, 0.3, hands.z - 0.08); else this.ball.position.set(...this.ex.at!);
    this.ball.rotation.x = this.ball.position.z / 0.3;
  }
}

/** A weight-stack home gym. Only the station in use is shown moving. */
export class Gym extends Group {
  private tower = new Group(); private seat = new Group(); private low = new Group(); private high = new Group(); private legs = new Group(); private lift = new Group(); private horns = new Group();
  private cable = link(WEB, 0.006); private bar = tube(STEEL, 0.015, 1, 0, 0, 0, 'x'); private arms = [link(FRAME, 0.022), link(FRAME, 0.022)]; private grips = [tube(GOLD, 0.017, 0.15, 0, 0, 0, 'z'), tube(GOLD, 0.017, 0.15, 0, 0, 0, 'z')];
  private pads = [0, 1].map(() => box(PAD, 0.09, 0.26, 0.05, 0, 0, 0)); private roller = tube(PAD, 0.05, 0.42, 0, 0, 0, 'x'); private lever = link(FRAME, 0.02); private cuff = new Mesh(new TorusGeometry(0.052, 0.014, 10, 24), GOLD);
  private ex!: Exercise; private flip = false; private from = new Vector3(); private rest = 0;
  constructor() {
    super();
    for (const x of [-0.27, 0.27]) this.tower.add(tube(FRAME, 0.028, 2.12, x, 1.06, 0, 'y')); this.tower.add(tube(FRAME, 0.028, 0.6, 0, 2.12, 0, 'x'), tube(FRAME, 0.028, 0.72, 0, 0.03, 0, 'x'));
    for (const x of [-0.13, 0.13]) this.tower.add(tube(STEEL, 0.01, 2.06, x, 1.06, 0, 'y'));
    for (let i = 0; i < 8; i++) this.tower.add(box(PLATE, 0.36, 0.055, 0.13, 0, 0.1 + i * 0.062, 0));
    for (let i = 0; i < 4; i++) this.lift.add(box(i ? PLATE : GOLD, 0.36, 0.055, 0.135, 0, 0.6 + i * 0.062, 0)); this.tower.add(this.lift);
    this.seat.add(box(PAD, 0.36, 0.07, 0.42, 0, 0.435, 0.05), box(FRAME, 0.07, 0.4, 0.07, 0, 0.2, 0.08), box(FRAME, 0.07, 0.05, 0.75, 0, 0.03, -0.1), box(FRAME, 0.4, 0.05, 0.07, 0, 0.03, 0.24));
    this.legs.add(box(PAD, 0.26, 0.66, 0.07, 0, 0.84, -0.2));
    this.high.add(tube(FRAME, 0.026, 0.34, 0, 2.12, -0.15, 'z'), tube(STEEL, 0.05, 0.03, 0, 2.08, -0.3, 'x'));
    for (const x of [-0.34, 0.34]) this.horns.add(tube(FRAME, 0.022, 0.36, x, 1.8, -0.25, 'z')); this.horns.add(tube(FRAME, 0.022, 0.68, 0, 1.8, -0.42, 'x'));
    this.low.add(tube(FRAME, 0.022, 0.12, 0, 0.1, -0.12, 'z'), tube(STEEL, 0.045, 0.03, 0, 0.14, -0.16, 'x'));
    this.add(this.tower, this.seat, this.legs, this.high, this.horns, this.low, this.cable, this.bar, ...this.arms, ...this.grips, ...this.pads, this.roller, this.lever, this.cuff); this.traverse(shadow);
  }
  /** Where the tower stands: behind the seat, or in front for the pulleys. */
  static spot(ex: Exercise) { const s = ex.station!, sit = ex.frames[0].p[1] < 0.7 && ex.frames[0].p[1] > 0.5; return s === 'press' || s === 'fly' ? -0.42 : s === 'leg' ? (sit ? -0.42 : 0.62) : s === 'lat' ? (sit ? 0.5 : 0.62) : ex.back ? -0.95 : ex.frames[0].p[1] < 0.3 ? 0.85 : 0.72; }
  set(ex: Exercise, flip: boolean) {
    this.ex = ex; this.flip = flip; const s = ex.station as Station, z = Gym.spot(ex), sit = ex.frames[0].p[1] < 0.7 && ex.frames[0].p[1] > 0.5, turn = z < 0 ? -1 : 1;
    this.tower.position.z = z; for (const g of [this.high, this.low]) { g.position.z = z; g.scale.z = turn; }
    this.seat.visible = sit; this.legs.visible = sit && z < 0; this.high.visible = s === 'lat'; this.low.visible = s === 'low'; this.horns.visible = s === 'fly';
    const cable = s === 'lat' || s === 'low', arm = s === 'press' || s === 'fly', strap = !!ex.on && s === 'low';
    this.cable.visible = cable; this.bar.visible = cable && !strap; this.cuff.visible = strap; this.arms.forEach((a) => { a.visible = arm; }); this.grips.forEach((g) => { g.visible = s === 'press'; }); this.pads.forEach((p) => { p.visible = s === 'fly'; }); this.roller.visible = this.lever.visible = s === 'leg';
    this.from.set(0, s === 'lat' ? 2.03 : 0.14, z - (s === 'lat' ? 0.3 : 0.2) * turn); this.rest = 0;
  }
  /** The stack rises with the distance the user moves it. `first` measures the bottom of the rep. */
  follow(s: Solved, first = false) {
    const st = this.ex.station, mid = s.gripL.clone().add(s.gripR).multiplyScalar(0.5); let len = 0;
    if (st === 'press' || st === 'fly') [0, 1].forEach((i) => {
      const S = i ? 'R' : 'L', x = i ? -1 : 1, g = i ? s.gripR : s.gripL, top = new Vector3(0.26 * x, 1.72, this.tower.position.z);
      if (st === 'press') { this.grips[i].position.copy(g); this.grips[i].quaternion.setFromUnitVectors(Z, (i ? s.axisR : s.axisL).clone().normalize()); span(this.arms[i], g, top); len += g.z; }
      else { const f = s.pos[`fore${S}`].clone().lerp(s.pos[`hand${S}`], 0.45), ch = s.pos.chest, out = f.clone().sub(ch).setY(0).normalize(), d = s.pos[`hand${S}`].clone().sub(s.pos[`fore${S}`]).normalize(), nz = new Vector3(0, 0, 1).applyQuaternion(s.quat.chest).addScaledVector(out, 0.25), n = nz.addScaledVector(d, -nz.dot(d)).normalize(); this.pads[i].quaternion.setFromUnitVectors(Z, n); this.pads[i].position.copy(f).addScaledVector(n, 0.072); span(this.arms[i], this.pads[i].position.clone().addScaledVector(n, 0.03), top.set(0.34 * x, 1.78, -0.1)); len -= Math.abs(f.x) * 0.8; }
    });
    else if (st === 'leg') {
      const S = this.ex.on ? (this.flip ? 'R' : 'L') : null, one = !!S, foot = S ? s.pos[`foot${S}`] : s.pos.footL.clone().add(s.pos.footR).multiplyScalar(0.5), knee = S ? s.pos[`shin${S}`] : s.pos.shinL.clone().add(s.pos.shinR).multiplyScalar(0.5);
      const shin = foot.clone().sub(knee).normalize(), front = new Vector3(0, 0, 1).addScaledVector(shin, -shin.z).normalize(); if (front.y < 0 && !one) front.negate();
      const at = foot.clone().addScaledVector(shin, -0.05).addScaledVector(front, one ? -0.095 : 0.095); this.roller.position.copy(at); this.roller.scale.y = one ? 0.55 : 1;
      const side = one ? (S === 'L' ? 0.15 : -0.15) : 0; span(this.lever, new Vector3(at.x + side, at.y, at.z), one ? new Vector3(at.x + side, knee.y, knee.z + 0.02) : new Vector3(0, 0.42, 0.24)); len = one ? foot.y : foot.z;
    } else {
      let to = mid; if (this.ex.on) { to = s.pos[`foot${this.flip ? other(this.ex.on as 'L') : (this.ex.on as 'L')}`].clone(); to.y += 0.05; this.cuff.position.copy(to); this.cuff.rotation.set(Math.PI / 2, 0, 0); }
      else { const w = Math.max(0.3, Math.abs(s.gripL.x - s.gripR.x) + 0.2); this.bar.position.copy(mid); this.bar.scale.set(1, w, 1); this.bar.quaternion.copy(new Quaternion().setFromUnitVectors(UP, s.gripL.clone().sub(s.gripR).setZ(0).normalize())); }
      span(this.cable, to, this.from); len = to.distanceTo(this.from);
    }
    if (first) this.rest = len;
    this.rest = Math.min(this.rest, len);
    this.lift.position.y = Math.min(1.1, Math.max(0, len - this.rest) * 0.9);
  }
}

export const disc = (r: number, w: number, m = PLATE) => { const g = new Group(), d = new Mesh(new CylinderGeometry(r, r, w, 36), m), hub = new Mesh(new CylinderGeometry(r * 0.3, r * 0.3, w * 1.12, 24), STEEL), rim = new Mesh(new TorusGeometry(r * 0.94, w * 0.36, 8, 40), PAD); d.rotation.z = hub.rotation.z = Math.PI / 2; rim.rotation.y = Math.PI / 2; g.add(d, hub, rim); return g; };
/** A bar 1.8 m long with plates, along x. Shorter than a real one, so the coach stays large on screen. */
export function makeBarbell() {
  const g = new Group(); g.add(tube(STEEL, 0.0145, 1.3, 0, 0, 0, 'x'));
  for (const s of [-1, 1]) { g.add(tube(STEEL, 0.024, 0.27, s * 0.785, 0, 0, 'x'), tube(FRAME, 0.034, 0.025, s * 0.645, 0, 0, 'x'), tube(GOLD, 0.032, 0.03, s * 0.8, 0, 0, 'x')); const a = disc(0.2, 0.05), b = disc(0.15, 0.035, GOLD); a.position.x = s * 0.692; b.position.x = s * 0.742; g.add(a, b); }
  g.traverse(shadow); return g;
}
/** Two notched posts with hooks and safety arms. The posts stand in front of the coach, or behind the head of a bench. */
export class RackRig extends Group {
  private hooks = new Group(); private arms = new Group(); private bar = tube(STEEL, 0.0145, 1.5, 0, 0, 0, 'x');
  constructor() {
    super();
    for (const x of [-0.56, 0.56]) {
      this.add(box(FRAME, 0.06, 2.24, 0.06, x, 1.12, 0), box(FRAME, 0.06, 0.05, 1.1, x, 0.025, 0.3));
      for (let i = 0; i < 9; i++) this.add(box(STEEL, 0.02, 0.02, 0.064, x, 0.5 + i * 0.17, 0));
      this.hooks.add(box(GOLD, 0.05, 0.1, 0.035, x, 0, 0.045), box(GOLD, 0.05, 0.03, 0.08, x, -0.04, 0.08)); this.arms.add(box(GOLD, 0.05, 0.05, 0.6, x, 0, 0.32));
    }
    this.add(tube(STEEL, 0.018, 1.12, 0, 2.2, 0, 'x'), box(FRAME, 1.12, 0.05, 0.06, 0, 0.025, -0.22), this.hooks, this.arms, this.bar); this.traverse(shadow);
  }
  set(ex: Exercise) {
    const [, hook, z] = ex.at!, row = !ex.bb, low = Math.min(...ex.frames.map((f) => (f.p[1])));
    // Posts in front of the coach open backwards.
    this.position.z = z; this.rotation.y = z > 0 ? Math.PI : 0; this.hooks.position.y = hook; this.bar.visible = row; this.bar.position.set(0, hook + 0.005, 0.08);
    this.arms.visible = !row; this.arms.position.y = ex.id === 'bb-rack-pull' ? 0.36 : z < 0 ? 0.5 : Math.max(0.5, Math.min(hook - 0.45, low + 0.22));
  }
}
/** A bar anchored to the floor at one end. The coach holds the other. */
export class Pivot extends Group {
  private rod = link(STEEL, 0.0145); private sleeve = link(STEEL, 0.024); private plates = [disc(0.18, 0.045), disc(0.13, 0.035, GOLD)]; private base = new Group(); private ex!: Exercise; private flip = false;
  constructor() { super(); this.base.add(box(FRAME, 0.34, 0.03, 0.34, 0, 0.015, 0), box(GOLD, 0.09, 0.09, 0.09, 0, 0.06, 0)); this.add(this.rod, this.sleeve, ...this.plates, this.base); this.traverse(shadow); }
  set(ex: Exercise, flip: boolean) { this.ex = ex; this.flip = flip; this.base.position.set(0, 0, ex.at![2]); }
  follow(s: Solved) {
    const hand = this.ex.on ? (this.flip ? s.gripR : s.gripL) : s.gripL.clone().add(s.gripR).multiplyScalar(0.5), to = new Vector3(...this.ex.at!), d = to.clone().sub(hand).normalize(), along = new Vector3(1, 0, 0);
    span(this.sleeve, hand.clone().addScaledVector(d, -0.06), hand.clone().addScaledVector(d, 0.34)); span(this.rod, hand, to);
    this.plates.forEach((p, i) => { p.position.copy(hand).addScaledVector(d, 0.2 + i * 0.05); p.quaternion.setFromUnitVectors(along, d); });
  }
}
/** Two platforms with a loaded lever between them that hangs from a belt. */
export class BeltRig extends Group {
  private belt = new Mesh(new TorusGeometry(0.175, 0.022, 10, 36), GOLD); private strap = [link(WEB, 0.012), link(WEB, 0.012)]; private lever = link(FRAME, 0.028); private plates = [-1, 1].map(() => disc(0.17, 0.045)); private hinge = new Vector3(0, 0.3, -1.05);
  constructor() {
    super(); for (const x of [-0.27, 0.27]) this.add(box(FRAME, 0.26, 0.18, 0.62, x, 0.09, 0), box(PAD, 0.26, 0.012, 0.62, x, 0.176, 0), box(FRAME, 0.05, 0.05, 1.3, x * 1.3, 0.025, -0.4), tube(FRAME, 0.022, 1.2, x * 1.2, 0.6, 0.36, 'y'));
    this.add(tube(STEEL, 0.018, 0.66, 0, 1.25, 0.36, 'x'), box(FRAME, 0.75, 0.06, 0.06, 0, 0.3, -1.05), box(FRAME, 0.06, 0.3, 0.06, -0.35, 0.15, -1.05), box(FRAME, 0.06, 0.3, 0.06, 0.35, 0.15, -1.05), this.belt, ...this.strap, this.lever, ...this.plates); this.traverse(shadow);
  }
  follow(s: Solved) {
    const p = s.pos.pelvis.clone(), up = new Vector3(0, 1, 0).applyQuaternion(s.quat.pelvis), c = p.clone().addScaledVector(up, 0.05); this.belt.position.copy(c); this.belt.scale.set(1.02, 0.82, 1); this.belt.quaternion.copy(s.quat.pelvis).multiply(new Quaternion().setFromUnitVectors(Z, UP));
    const end = new Vector3(0, Math.max(0.1, p.y - 0.62), 0.05); [1, -1].forEach((x, i) => span(this.strap[i], c.clone().add(new Vector3(x * 0.05, -0.03, 0.12)), end)); span(this.lever, this.hinge, end);
    const at = this.hinge.clone().lerp(end, 0.32); this.plates.forEach((d, i) => d.position.set(i ? 0.09 : -0.09, at.y + 0.04, at.z));
  }
}
/** A sled that slides on two sloping rails, with a fixed foot plate. */
export class HackRig extends Group {
  private sled = new Group(); private plates = [-1, 1].map(() => disc(0.17, 0.05)); private from = new Vector3(); private dir = new Vector3(0, 0.766, -0.643);
  constructor() {
    super(); const rail = (x: number) => { const l = link(STEEL, 0.02); span(l, new Vector3(x, 0.1, 0.36), new Vector3(x, 1.62, -0.92)); return l; };
    const foot = box(FRAME, 0.6, 0.03, 0.42, 0, 0.215, 0.68); foot.rotation.x = -0.45; this.add(rail(-0.33), rail(0.33), foot, box(FRAME, 0.5, 0.18, 0.06, 0, 0.1, 0.72), box(FRAME, 0.7, 0.05, 0.06, 0, 0.025, -0.92), box(FRAME, 0.05, 0.05, 1.7, 0, 0.025, -0.1));
    for (const x of [-0.33, 0.33]) this.add(tube(FRAME, 0.024, 1.62, x, 0.81, -0.92, 'y'));
    const pad = box(PAD, 0.34, 0.86, 0.07, 0, 0.2, -0.165); this.sled.add(pad, box(FRAME, 0.7, 0.06, 0.05, 0, 0.3, -0.225), box(FRAME, 0.7, 0.06, 0.05, 0, -0.1, -0.225));
    for (const s of [-1, 1]) this.sled.add(box(PAD, 0.1, 0.09, 0.26, s * 0.16, 0.59, -0.03), tube(STEEL, 0.015, 0.16, s * 0.26, 0.56, 0.12, 'z'), tube(STEEL, 0.022, 0.2, s * 0.44, 0.1, -0.22, 'x'));
    this.plates.forEach((p, i) => { p.position.set((i ? 1 : -1) * 0.43, 0.1, -0.22); this.sled.add(p); }); this.add(this.sled); this.traverse(shadow);
  }
  set(ex: Exercise) { this.from.set(...ex.frames[0].p); }
  follow(s: Solved) { this.sled.position.copy(this.from).addScaledVector(this.dir, s.pos.pelvis.clone().sub(this.from).dot(this.dir)); this.sled.rotation.x = -0.698; }
}
/** A high pad with a loaded pendulum behind the legs, or with foot rollers for back extensions. */
export class HyperRig extends Group {
  private hyper = new Group(); private ghd = new Group(); private arm = [link(FRAME, 0.02), link(FRAME, 0.02)]; private roll = tube(PAD, 0.045, 0.36, 0, 0, 0, 'x'); private plates = [-1, 1].map(() => disc(0.15, 0.045)); private feet = new Group(); private pad = new Group(); private stand = new Group(); private loaded = false;
  constructor() {
    super(); const post = (g: Group, z: number, h: number) => g.add(box(FRAME, 0.07, h, 0.07, -0.2, h / 2, z), box(FRAME, 0.07, h, 0.07, 0.2, h / 2, z), box(FRAME, 0.62, 0.05, 0.07, 0, 0.025, z));
    this.hyper.add(box(PAD, 0.44, 0.1, 0.62, 0, 0.87, 0.2), tube(STEEL, 0.016, 0.62, 0, 0.84, 0.54, 'x')); post(this.hyper, 0.44, 0.82); post(this.hyper, 0.02, 0.82); this.hyper.add(...this.arm, this.roll, ...this.plates);
    const half = new Mesh(new CylinderGeometry(0.15, 0.15, 0.42, 32), PAD); half.rotation.z = Math.PI / 2; this.pad.add(half); post(this.stand, 0, 0.8); this.ghd.add(this.stand, box(FRAME, 0.07, 0.07, 1.0, 0, 0.32, -0.42), this.pad);
    this.feet.add(box(FRAME, 0.4, 0.4, 0.03, 0, 0, -0.11), tube(PAD, 0.045, 0.4, 0, 0.12, 0.05, 'x'), tube(PAD, 0.045, 0.4, 0, -0.12, 0.05, 'x'), box(FRAME, 0.07, 0.95, 0.07, 0, -0.5, -0.15), box(FRAME, 0.55, 0.05, 0.07, 0, -0.965, -0.15)); this.ghd.add(this.feet); this.add(this.hyper, this.ghd); this.traverse(shadow);
  }
  set(ex: Exercise, loaded: boolean) {
    this.loaded = loaded && !!ex.plates; this.hyper.visible = ex.rig === 'hyper'; this.ghd.visible = ex.rig === 'ghd'; const up = !!ex.at; this.ghd.rotation.y = up ? Math.PI : 0;
    const f = ex.frames[0].fl; this.feet.position.set(0, f[1], up ? -f[2] : f[2]); this.pad.position.set(0, ex.back ? 0.86 : 0.8, ex.back ? -0.42 : 0.04); if (ex.id === 'ghd-situp') this.pad.position.set(0, 0.765, 0); this.stand.position.z = this.pad.position.z;
    for (const o of [...this.arm, this.roll, ...this.plates]) o.visible = this.loaded;
  }
  follow(s: Solved) {
    if (!this.loaded) return; const a = s.pos.footL.clone().add(s.pos.footR).multiplyScalar(0.5), hinge = new Vector3(0, 0.84, -0.02), d = a.clone().sub(hinge).normalize(), back = new Vector3(0, d.z, -d.y).multiplyScalar(d.y < 0 ? -0.09 : -0.09), e = a.clone().add(back);
    this.roll.position.copy(e); this.arm.forEach((l, i) => { const x = i ? 0.2 : -0.2; span(l, hinge.clone().setX(x), e.clone().setX(x)); }); const at = hinge.clone().lerp(e, 0.82); this.plates.forEach((p, i) => p.position.set(i ? 0.25 : -0.25, at.y, at.z));
  }
}
/** Half a ball on a flat base, either way up. */
export class Dome extends Group {
  private body = new Group();
  constructor() {
    super(); const top = new Mesh(new SphereGeometry(0.33, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x4f7fd1, 0.45)); top.scale.y = 0.6; top.position.y = 0.035; const base = new Mesh(new CylinderGeometry(0.345, 0.345, 0.04, 44), PAD); base.position.y = 0.02; this.body.add(top, base);
    for (const r of [0.14, 0.24]) { const t = new Mesh(new TorusGeometry(r, 0.004, 6, 48), mat(0x3b66b3, 0.6)); t.rotation.x = Math.PI / 2; t.position.y = 0.035 + 0.6 * Math.sqrt(0.33 ** 2 - r * r); this.body.add(t); }
    this.add(this.body); this.traverse(shadow);
  }
  set(ex: Exercise, flip: boolean) { this.position.set(ex.at![0] * (flip ? -1 : 1), 0, ex.at![2]); this.body.rotation.x = ex.back ? Math.PI : 0; this.body.position.y = ex.back ? 0.235 : 0; }
}

/** A wall to lean on. It fades into the background, since the coach is what matters. */
export class Wall extends Group {
  constructor() { super(); const m = mat(0xb9bec6, 0.95); m.transparent = true; m.opacity = 0.55; const b = box(m, 1.5, 2.05, 0.05, 0, 1.025, 0), s = box(FRAME, 1.5, 0.09, 0.062, 0, 0.045, 0); b.receiveShadow = true; this.add(b, s); }
  set(ex: Exercise) { const z = ex.at![2]; this.position.set(0, 0, z + (z > 0 ? 0.025 : -0.025)); }
}
/** An aerobic step platform, long side to the coach or turned a quarter. */
export class StepRig extends Group {
  constructor() { super(); const top = mat(0x35393f, 0.95), side = mat(0x4f7fd1, 0.6); this.add(box(side, 0.98, 0.05, 0.38, 0, 0.115, 0), box(top, 0.94, 0.012, 0.35, 0, 0.144, 0)); for (const x of [-0.36, 0.36]) for (const y of [0.025, 0.07]) this.add(box(y > 0.05 ? PAD : FRAME, 0.22, 0.042, 0.4, x, y, 0)); this.traverse(shadow); }
  static turned(ex: Exercise) { return ex.at![0] !== 0 || !!ex.back; }
  set(ex: Exercise, flip: boolean) { this.position.set(ex.at![0] * (flip ? -1 : 1), 0, ex.at![2]); this.rotation.y = StepRig.turned(ex) ? Math.PI / 2 : 0; }
}
const TONES = [mat(0xf0c419, 0.7), mat(0xe0483e, 0.7), mat(0x2f7fe0, 0.7)];
/** Resistance bands: tubes with handles, on an anchor, or short loops around the legs. */
export class BandRig extends Group {
  private lines = Array.from({ length: 6 }, () => link(TONES[0], 0.0075)); private grips = [0, 1].map(() => tube(PAD, 0.015, 0.11, 0, 0, 0, 'z')); private hoops = [0, 1].map(() => new Mesh(new TorusGeometry(1, 0.011, 8, 28), TONES[0]));
  private post = new Group(); private knob = new Mesh(new SphereGeometry(0.03, 14, 10), GOLD); private ex!: Exercise; private flip = false; private use = { L: true, R: true };
  constructor() { super(); this.post.add(tube(FRAME, 0.026, 2.16, 0, 1.08, 0, 'y'), tube(FRAME, 0.1, 0.03, 0, 0.015, 0, 'y')); this.add(this.post, this.knob, ...this.lines, ...this.grips, ...this.hoops); this.traverse(shadow); }
  /** Where the band is fixed, if it is fixed to something. */
  static anchor(ex: Exercise, flip = false): Vector3 | null { const sit = !!ex.seat && ex.benchAt!.z < 0.1, y = sit ? 1.0 : 1.22; const p = ({ front: [0, y, 1.1], high: [0, 2.08, 0.72], low: [0, 0.12, 0.95], behind: [0, y, -0.95], side: [flip ? -1.0 : 1.0, ex.on ? 1.12 : y, 0.12] } as Partial<Record<Band, number[]>>)[ex.band!]; return p ? new Vector3(...(p as [number, number, number])) : null; }
  set(ex: Exercise, flip: boolean, use: { L: boolean; R: boolean }) {
    this.ex = ex; this.flip = flip; this.use = use; const a = BandRig.anchor(ex, flip), t = TONES[(ex.pull ?? 2) - 1]; this.post.visible = this.knob.visible = !!a; if (a) { this.post.position.set(a.x + (ex.band === 'side' ? (flip ? -0.03 : 0.03) : 0), 0, a.z + Math.sign(a.z) * (ex.band === 'side' ? 0 : 0.03)); this.knob.position.copy(a); }
    for (const l of [...this.lines, ...this.hoops]) l.material = t;
  }
  follow(s: Solved) {
    const { band, on } = this.ex, S = on === 'L' || on === 'R' ? (this.flip ? other(on) : on) : null, segs: [Vector3, Vector3][] = [], held: ('L' | 'R')[] = [], g = (h: 'L' | 'R') => (h === 'L' ? s.gripL : s.gripR), a = BandRig.anchor(this.ex, this.flip);
    const sole = (h: 'L' | 'R') => s.pos[`foot${h}`].clone().add(new Vector3(0, -0.06, 0.05).applyQuaternion(s.quat[`foot${h}`])), chest = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(s.quat.chest).add(s.pos.chest), hands = (['L', 'R'] as const).filter((h) => this.use[h]); this.hoops.forEach((h) => { h.visible = false; });
    if (band === 'feet') { for (const h of hands) { segs.push([g(h), sole(h)]); held.push(h); } segs.push([sole('L'), sole('R')]); }
    else if (band === 'hips') for (const h of hands) { const x = h === 'L' ? 0.17 : -0.17, q = new Vector3(x, 0.47, -0.02); segs.push([g(h), q], [q, new Vector3(0, 0.468, -0.02)]); held.push(h); }
    else if (band === 'foot') { for (const h of this.ex.back ? [S!] : hands) { segs.push([g(h), sole(S!)]); held.push(h); } }
    else if (band === 'hands') { segs.push([s.gripL, s.gripR]); held.push('L', 'R'); }
    else if (band === 'back') for (const h of hands) { const x = h === 'L' ? 1 : -1, q = chest(0.19 * x, 0.1, -0.02); segs.push([g(h), q], [q, chest(0, 0.1, -0.15)]); held.push(h); }
    else if (band === 'behind') for (const h of hands) { const q = chest(h === 'L' ? 0.23 : -0.23, 0.12, -0.04); segs.push([g(h), q], [q, a!]); held.push(h); }
    else if (band === 'low') { segs.push([s.pos[`foot${S!}`].clone().add(new Vector3(0, 0.05, 0)), a!]); this.hoop(0, s, S!, 'foot'); }
    else if (band === 'knees' || band === 'ankles') {
      const p = (['L', 'R'] as const).map((h, i) => this.hoop(i, s, h, band === 'knees' ? 'knee' : 'foot')), d = p[0].at.clone().sub(p[1].at).normalize(), up = p[0].along, f = d.clone().cross(up).normalize(); for (const k of [1, -1]) segs.push([p[0].at.clone().addScaledVector(f, k * p[0].r), p[1].at.clone().addScaledVector(f, k * p[1].r)]);
    } else if (a) for (const h of S ? [S] : hands) { segs.push([g(h), a]); held.push(h); }
    this.lines.forEach((l, i) => { l.visible = i < segs.length; if (l.visible) span(l, ...segs[i]); });
    this.grips.forEach((m, i) => { const h = i ? 'R' : 'L'; m.visible = held.includes(h); if (m.visible) { m.position.copy(g(h)); m.quaternion.setFromUnitVectors(UP, (h === 'L' ? s.axisL : s.axisR).clone().normalize()); } });
  }
  /** A loop just above one knee or ankle. */
  private hoop(i: number, s: Solved, S: 'L' | 'R', where: 'knee' | 'foot') {
    const [a, b, k, r] = where === 'knee' ? [s.pos[`thigh${S}`], s.pos[`shin${S}`], 0.8, 0.07] as const : [s.pos[`shin${S}`], s.pos[`foot${S}`], 0.86, 0.045] as const, at = a.clone().lerp(b, k), along = b.clone().sub(a).normalize(), h = this.hoops[i];
    h.visible = true; h.position.copy(at); h.quaternion.setFromUnitVectors(Z, along); h.scale.set(r, r, 1); return { at, along, r };
  }
}
