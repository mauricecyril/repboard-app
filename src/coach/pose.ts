// Turns a compact pose (pelvis, spine, hand and foot targets) into bone transforms with two-bone IK.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { ARM_DIR, BONES, LEG_DIR, REST, SEG, type Bone, type V3 } from './skeleton.ts';

/** Hand target. w: world point. c: offset from the shoulder in the chest's frame. s: offset from the shoulder in world axes. */
export type Hand = ['w' | 'c' | 's', number, number, number];
/** Foot target: ankle position, then pitch (+ toes down), yaw (+ toes to the coach's left) and roll in degrees. */
export type Foot = [number, number, number, number?, number?, number?];

export interface Pose {
  p: V3; // hip centre
  r: V3; // pelvis pitch (+ forward), yaw, roll
  s: V3; // spine flexion, twist, side bend
  n: V3; // neck pitch, yaw, roll
  hl: Hand; hr: Hand;
  fl: Foot; fr: Foot;
  el: V3; er: V3; // elbow direction, chest frame
  kl?: V3; kr?: V3; // knee direction, world
  al: V3; ar: V3; // thumb direction, world
  lift?: number; // extra shoulder shrug in degrees
  flat?: number; // 1 = palms flat on the floor
  wall?: number; // 1 = palms flat on a wall in front
  arc?: boolean; // feet swing around the hips on the way to this frame
}
export interface Frame extends Pose { d: number; ease?: 'io' | 'in' | 'out' | 'lin'; label?: string }

const D = Math.PI / 180;
const v = (a: readonly number[]) => new Vector3(a[0], a[1], a[2]);
const REST_V = Object.fromEntries(BONES.map((b) => [b, v(REST[b])])) as Record<Bone, Vector3>;
const mx = (a: V3): V3 => [-a[0], a[1], a[2]];

export const mirrorHand = (h: Hand): Hand => [h[0], -h[1], h[2], h[3]];
export const mirrorFoot = (f: Foot): Foot => [-f[0], f[1], f[2], f[3] ?? 0, -(f[4] ?? 0), -(f[5] ?? 0)];
const flipR = (r: V3): V3 => [r[0], -r[1], -r[2]];
export function mirrorFrame(f: Frame): Frame {
  return {
    ...f, p: mx(f.p), r: flipR(f.r), s: flipR(f.s), n: flipR(f.n),
    hl: mirrorHand(f.hr), hr: mirrorHand(f.hl), fl: mirrorFoot(f.fr), fr: mirrorFoot(f.fl),
    el: mx(f.er), er: mx(f.el), al: mx(f.ar), ar: mx(f.al),
    kl: f.kr && mx(f.kr), kr: f.kl && mx(f.kl),
  };
}

const EASE = {
  io: (t: number) => t * t * (3 - 2 * t), lin: (t: number) => t,
  in: (t: number) => t * t, out: (t: number) => 1 - (1 - t) * (1 - t),
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpA = (a: readonly (number | undefined)[], b: readonly (number | undefined)[], t: number, n: number) =>
  Array.from({ length: n }, (_, i) => lerp(a[i] ?? 0, b[i] ?? 0, t));

/** Blend two offsets along an arc, so hands and feet swing instead of cutting the corner. */
function arcLerp(a: Vector3, b: Vector3, t: number) {
  const la = a.length(), lb = b.length(), l = lerp(la, lb, t);
  if (la < 1e-4 || lb < 1e-4) return a.clone().lerp(b, t);
  const ua = a.clone().divideScalar(la), ub = b.clone().divideScalar(lb), w = Math.acos(Math.max(-1, Math.min(1, ua.dot(ub))));
  if (w < 1e-3 || w > 3.05) return ua.lerp(ub, t).multiplyScalar(l);
  return ua.multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(ub, Math.sin(t * w) / Math.sin(w)).multiplyScalar(l);
}

/** Basis whose Y is dir and whose Z is pole made perpendicular. */
function basis(dir: Vector3, pole: Vector3) {
  const y = dir.clone().normalize();
  let z = pole.clone().addScaledVector(y, -pole.dot(y));
  if (z.lengthSq() < 1e-6) { z = new Vector3(0, 0, 1).addScaledVector(y, -y.z); if (z.lengthSq() < 1e-6) z.set(1, 0, 0); }
  z.normalize();
  const x = y.clone().cross(z);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}
const restQ = (dir: V3, pole: V3) => basis(v(dir), v(pole)).invert();
const armR = (s: number): V3 => [ARM_DIR[0] * s, ARM_DIR[1], 0];
const legR = (s: number): V3 => [LEG_DIR[0] * s, LEG_DIR[1], 0];
const palmR = (s: number): V3 => [-Math.SQRT1_2 * s, -Math.SQRT1_2, 0];
const RQ = {
  armL: restQ(armR(1), [0, 0, -1]), armR: restQ(armR(-1), [0, 0, -1]),
  legL: restQ(legR(1), [0, 0, 1]), legR: restQ(legR(-1), [0, 0, 1]),
  palmL: restQ(armR(1), palmR(1)), palmR: restQ(armR(-1), palmR(-1)),
  thumbL: restQ(armR(1), [0, 0, 1]), thumbR: restQ(armR(-1), [0, 0, 1]),
};

export class Solved {
  pos = Object.fromEntries(BONES.map((b) => [b, new Vector3()])) as Record<Bone, Vector3>;
  quat = Object.fromEntries(BONES.map((b) => [b, new Quaternion()])) as Record<Bone, Quaternion>;
  gripL = new Vector3(); gripR = new Vector3();
  axisL = new Vector3(); axisR = new Vector3();
  /** Largest distance by which a hand or foot target was out of reach. */
  miss = 0;
  /** Lowest joint height, for ground checks. */
  low = 0;
}

function ik(root: Vector3, target: Vector3, a: number, b: number, pole: Vector3) {
  const d = target.clone().sub(root), L = d.length(), max = (a + b) * 0.9995, min = Math.abs(a - b) + 0.02;
  const l = Math.max(min, Math.min(max, L));
  const dir = L > 1e-6 ? d.divideScalar(L) : new Vector3(0, -1, 0);
  const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x));
  const pp = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (pp.lengthSq() < 1e-6) pp.set(0, 0, 1).addScaledVector(dir, -dir.z);
  pp.normalize();
  return { mid: root.clone().addScaledVector(dir, x).addScaledVector(pp, h), end: root.clone().addScaledVector(dir, l), pole: pp, miss: Math.max(0, L - max) };
}

const E = (r: readonly number[]) => new Quaternion().setFromEuler(new Euler(r[0] * D, r[1] * D, r[2] * D, 'YXZ'));

export function solve(A: Frame, B: Frame, t: number, out = new Solved()): Solved {
  const k = EASE[B.ease ?? 'io'](t), o = out;
  const L3 = (a: readonly (number | undefined)[], b: readonly (number | undefined)[]) => lerpA(a, b, k, 3);
  o.miss = 0;
  const r = L3(A.r, B.r), s = L3(A.s, B.s);
  const put = (b: Bone, parent: Bone, q: Quaternion) => {
    o.pos[b].copy(REST_V[b]).sub(REST_V[parent]).applyQuaternion(o.quat[parent]).add(o.pos[parent]);
    o.quat[b].copy(q);
  };
  o.pos.pelvis.copy(v(L3(A.p, B.p))); o.quat.pelvis.copy(E(r));
  const half = E(s.map((q) => q / 2));
  put('spine', 'pelvis', o.quat.pelvis.clone().multiply(half));
  put('chest', 'spine', o.quat.spine.clone().multiply(half));
  put('head', 'chest', o.quat.chest.clone().multiply(E(L3(A.n, B.n))));
  const Qc = o.quat.chest, Qi = Qc.clone().invert();
  const flat = lerp(A.flat ?? 0, B.flat ?? 0, k), wall = lerp(A.wall ?? 0, B.wall ?? 0, k);

  for (const S of ['L', 'R'] as const) {
    const sg = S === 'L' ? 1 : -1, hk = S === 'L' ? 'hl' : 'hr', clav = `clav${S}` as Bone, up = `upper${S}` as Bone, fo = `fore${S}` as Bone, ha = `hand${S}` as Bone;
    const base = REST_V[up].clone().sub(REST_V.chest).applyQuaternion(Qc).add(o.pos.chest);
    const tgt = (h: Hand) => {
      const q = new Vector3(h[1], h[2], h[3]);
      return h[0] === 'w' ? q : h[0] === 'c' ? q.applyQuaternion(Qc).add(base) : q.add(base);
    };
    const target = A[hk][0] !== 'w' && B[hk][0] !== 'w'
      ? arcLerp(tgt(A[hk]).sub(base), tgt(B[hk]).sub(base), k).add(base) : tgt(A[hk]).lerp(tgt(B[hk]), k);
    const local = target.clone().sub(base).applyQuaternion(Qi);
    const reach = local.length(), dn = local.clone().divideScalar(Math.max(reach, 1e-6));
    const lift = Math.max(0, Math.min(1, (dn.y + 0.15) / 1.15)) * Math.min(1, reach / 0.4) * 24 + lerp(A.lift ?? 0, B.lift ?? 0, k);
    const fwd = Math.max(0, dn.z) * Math.min(1, reach / 0.5) * 8;
    put(clav, 'chest', Qc.clone().multiply(E([0, -fwd * sg, lift * sg])));
    put(up, clav, Qc);
    const pole = v(S === 'L' ? L3(A.el, B.el) : L3(A.er, B.er)).applyQuaternion(Qc);
    const a = ik(o.pos[up], target, SEG.upper, SEG.fore, pole);
    o.miss = Math.max(o.miss, a.miss);
    const ud = a.mid.clone().sub(o.pos[up]), fd = a.end.clone().sub(a.mid);
    const RA = S === 'L' ? RQ.armL : RQ.armR;
    o.quat[up].copy(basis(ud, a.pole).multiply(RA));
    o.pos[fo].copy(a.mid); o.pos[ha].copy(a.end);
    const thumb = v(S === 'L' ? L3(A.al, B.al) : L3(A.ar, B.ar));
    const Qh = basis(fd, thumb).multiply(S === 'L' ? RQ.thumbL : RQ.thumbR);
    // The forearm carries half of the wrist's rotation, as the radius does.
    o.quat[fo].copy(basis(fd, a.pole).multiply(RA)).slerp(Qh, 0.55);
    if (flat > 0) {
      // Fingers point where the coach faces, projected onto the floor.
      const fdn = new Vector3(0, 0, 1).applyQuaternion(E([0, r[1], 0])).add(new Vector3(sg * 0.12, 0, 0));
      if (A.r[0] < -60) fdn.negate();
      Qh.slerp(basis(fdn, new Vector3(0, -1, 0)).multiply(S === 'L' ? RQ.palmL : RQ.palmR), flat);
    }
    if (wall > 0) Qh.slerp(basis(new Vector3(sg * 0.12, 1, 0), new Vector3(0, 0, 1)).multiply(S === 'L' ? RQ.palmL : RQ.palmR), wall);
    o.quat[ha].copy(Qh);
    const hd = v(armR(sg)).applyQuaternion(Qh);
    (S === 'L' ? o.gripL : o.gripR).copy(a.end).addScaledVector(hd, 0.075);
    (S === 'L' ? o.axisL : o.axisR).set(0, 0, 1).applyQuaternion(Qh);
  }

  const Qk = E([r[0] / 2, r[1], r[2]]);
  for (const S of ['L', 'R'] as const) {
    const th = `thigh${S}` as Bone, si = `shin${S}` as Bone, ft = `foot${S}` as Bone, fk = S === 'L' ? 'fl' : 'fr', kk = S === 'L' ? 'kl' : 'kr';
    put(th, 'pelvis', o.quat.pelvis);
    const f = lerpA(A[fk], B[fk], k, 6);
    const foot = B.arc ? arcLerp(v(A[fk] as unknown as V3).sub(o.pos[th]), v(B[fk] as unknown as V3).sub(o.pos[th]), k).add(o.pos[th]) : v(f);
    const poleOf = (F: Frame) => (F[kk] ? v(F[kk]!) : new Vector3(Math.sin((F[fk][4] ?? 0) * D), 0, Math.cos((F[fk][4] ?? 0) * D)).applyQuaternion(Qk));
    const a = ik(o.pos[th], foot, SEG.thigh, SEG.shin, poleOf(A).lerp(poleOf(B), k));
    o.miss = Math.max(o.miss, a.miss);
    const RL = S === 'L' ? RQ.legL : RQ.legR;
    o.quat[th].copy(basis(a.mid.clone().sub(o.pos[th]), a.pole).multiply(RL));
    o.quat[si].copy(basis(a.end.clone().sub(a.mid), a.pole).multiply(RL));
    o.pos[si].copy(a.mid); o.pos[ft].copy(a.end);
    o.quat[ft].copy(E([f[3], f[4], f[5]]));
  }
  o.low = Math.min(...BONES.map((b) => o.pos[b].y));
  return o;
}

/** Poses the coach at `sec` into the exercise cycle. Returns the active frame index and its progress. */
export function poseAt(frames: Frame[], sec: number, out?: Solved) {
  const total = cycle(frames);
  let t = ((sec % total) + total) % total;
  for (let i = 0; i < frames.length; i++) {
    const next = frames[(i + 1) % frames.length];
    if (t < next.d || i === frames.length - 1) {
      const q = next.d > 0 ? Math.min(1, t / next.d) : 1;
      return { solved: solve(frames[i], next, q, out), to: (i + 1) % frames.length, q };
    }
    t -= next.d;
  }
  throw new Error('no frames');
}
/** Seconds for one full cycle. A frame's `d` is the time taken to arrive at it. */
export const cycle = (frames: Frame[]) => frames.reduce((a, f) => a + f.d, 0);
