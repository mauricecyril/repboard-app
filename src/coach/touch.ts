// Keeps hands and forearms on the outside of the body. The body is measured once from its mesh as slices of the torso, tapered legs and a round head, and every pose is then checked against it.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { BONES, LEG_DIR, REST, SEG, type Bone } from './skeleton.ts';

/** One slice: its middle and size in the rest pose, and the bones that carry it. */
interface Slice { at: Vector3; wide: number; front: number; back: number; on: [number, number][] }
interface Limb { bone: number; at: Vector3[]; r: number[] }
export interface Shape { torso: Slice[]; limbs: Limb[]; head: { at: Vector3; r: Vector3 }; /** Thickness of the forearm near the elbow, in the middle and at the wrist. */ arm: [number, number, number] }
/** How far cloth and rounding stand off the skin. */
const GAP = 0.006;

/** Measures a rest-pose body. `solid` says which points are skin rather than eyes or shoes. */
export function measure(P: ArrayLike<number>, si: ArrayLike<number>, sw: ArrayLike<number>, solid: (i: number) => boolean): Shape {
  const n = P.length / 3, core = ['pelvis', 'spine', 'chest'].map((b) => BONES.indexOf(b as Bone)), pts: { x: number; y: number; z: number; b: Bone; i: number }[] = [];
  for (let i = 0; i < n; i++) { if (!solid(i)) continue; let q = 0; for (let k = 1; k < 4; k++) if (sw[i * 4 + k] > sw[i * 4 + q]) q = k; pts.push({ x: P[i * 3], y: P[i * 3 + 1], z: P[i * 3 + 2], b: BONES[si[i * 4 + q]], i }); }
  /** Nearly the largest, so one stray point does not count. */
  const top = (l: number[], or: number) => { if (l.length < 4) return or; l.sort((a, b) => b - a); return l[Math.min(l.length - 1, Math.floor(l.length * 0.03))]; };
  const torso: Slice[] = [];
  for (let y = 0.86; y < 1.555; y += 0.04) {
    const l = pts.filter((p) => Math.abs(p.y - y) < 0.026 && !/^(upper|fore|hand|shin|foot)/.test(p.b) && Math.abs(p.x) < (y > 1.47 ? 0.075 : 0.2)); if (l.length < 8) continue;
    const sum = [0, 0, 0]; for (const p of l) for (let k = 0; k < 4; k++) { const c = core.indexOf(si[p.i * 4 + k]); if (c >= 0) sum[c] += sw[p.i * 4 + k]; } const all = sum[0] + sum[1] + sum[2] || 1; if (all === 1 && !sum[2]) sum[y > 1.1 ? 2 : 0] = 1;
    const front = top(l.map((p) => p.z), 0.1), back = top(l.map((p) => -p.z), 0.1), mid = (front - back) / 2, half = (front + back) / 2;
    torso.push({ at: new Vector3(0, y, mid), wide: Math.min(top(l.filter((p) => Math.abs(p.z - mid) < 0.05).map((p) => Math.abs(p.x)), 0.12), y > 1.36 && y < 1.47 ? 0.15 : 1), front: half, back: half, on: core.map((b, k): [number, number] => [b, sum[k] / all]).filter((x) => x[1] > 0.02) });
  }
  const limbs: Limb[] = [];
  for (const S of ['L', 'R'] as const) for (const [name, len] of [['thigh', SEG.thigh], ['shin', SEG.shin]] as const) {
    const bone = `${name}${S}` as Bone, o = new Vector3(...REST[bone]), d = new Vector3(LEG_DIR[0] * (S === 'L' ? 1 : -1), LEG_DIR[1], 0), at: Vector3[] = [], r: number[] = [], mine = pts.filter((p) => p.b === bone).map((p) => { const v = new Vector3(p.x, p.y, p.z).sub(o), t = v.dot(d); return { t, v: v.addScaledVector(d, -t) }; });
    for (let k = 0; k <= 6; k++) { const t = len * (name === 'thigh' ? 0.16 + 0.84 * (k / 6) : k / 6), l = mine.filter((p) => Math.abs(p.t - t) < 0.03); if (l.length < 8) { if (at.length) { at.push(o.clone().addScaledVector(d, t)); r.push(r[r.length - 1]); } continue; } const x = l.map((p) => p.v.x), z = l.map((p) => p.v.z), c = new Vector3((Math.max(...x) + Math.min(...x)) / 2, 0, (Math.max(...z) + Math.min(...z)) / 2); at.push(o.clone().addScaledVector(d, t).add(c)); r.push(top(l.map((p) => Math.hypot(p.v.x - c.x, p.v.z - c.z)), 0.05) * 0.97); }
    if (at.length > 1) limbs.push({ bone: BONES.indexOf(bone), at, r });
  }
  const h = pts.filter((p) => p.b === 'head' && p.y > 1.53), lo = (f: (p: (typeof h)[0]) => number) => Math.min(...h.map(f)), hi = (f: (p: (typeof h)[0]) => number) => Math.max(...h.map(f)), head = h.length ? { at: new Vector3(0, (lo((p) => p.y) + hi((p) => p.y)) / 2, (lo((p) => p.z) + hi((p) => p.z)) / 2), r: new Vector3(Math.min(0.085, hi((p) => p.x)), (hi((p) => p.y) - lo((p) => p.y)) / 2, (hi((p) => p.z) - lo((p) => p.z)) / 2) } : { at: new Vector3(0, 1.62, 0.02), r: new Vector3(0.078, 0.115, 0.1) };
  const e = new Vector3(...REST.foreL), ad = new Vector3(Math.SQRT1_2, -Math.SQRT1_2, 0), fore = pts.filter((p) => p.b === 'foreL').map((p) => { const v = new Vector3(p.x, p.y, p.z).sub(e), t = v.dot(ad); return { t, r: v.addScaledVector(ad, -t).length() }; }), thick = (u: number, or: number) => top(fore.filter((p) => Math.abs(p.t - u * SEG.fore) < 0.03).map((p) => p.r), or);
  return { torso, limbs, head, arm: [thick(0.2, 0.045), thick(0.55, 0.04), thick(0.9, 0.03)] };
}

type Bones = { pos: Record<Bone, Vector3>; quat: Record<Bone, Quaternion> };
interface Ring { c: Vector3; x: Vector3; z: Vector3; w: number; f: number; b: number }
/** The body in one pose, ready to be asked about points. */
export class Skin {
  readonly arm: [number, number, number];
  private rings: Ring[]; private limbs: { a: Vector3[]; r: number[] }[]; private head: Vector3; private hq: Quaternion; private hr: Vector3; private p = new Vector3(); private q = new Vector3(); private best = new Vector3();
  constructor(s: Shape, o: Bones) {
    this.arm = s.arm;
    const M = BONES.map((b) => new Matrix4().compose(o.pos[b], o.quat[b], new Vector3(1, 1, 1)).multiply(new Matrix4().makeTranslation(-REST[b][0], -REST[b][1], -REST[b][2])));
    this.rings = s.torso.map((t) => { const c = new Vector3(), x = new Vector3(), z = new Vector3(), v = new Vector3(); for (const [b, w] of t.on) { c.addScaledVector(v.copy(t.at).applyMatrix4(M[b]), w); x.addScaledVector(v.setFromMatrixColumn(M[b], 0), w); z.addScaledVector(v.setFromMatrixColumn(M[b], 2), w); } return { c, x: x.normalize(), z: z.normalize(), w: t.wide, f: t.front, b: t.back }; });
    this.limbs = s.limbs.map((l) => ({ a: l.at.map((v) => v.clone().applyMatrix4(M[l.bone])), r: l.r })); this.head = s.head.at.clone().applyMatrix4(M[BONES.indexOf('head')]); this.hq = o.quat.head.clone().invert(); this.hr = s.head.r;
  }
  /** How far a ball of size `r` at `at` has to move to be outside, written to `out`. Returns the distance. */
  push(at: Vector3, r: number, out: Vector3): number {
    let most = 0; const { p, q, best } = this; r += GAP; const take = (d: number, dir: Vector3) => { if (d > most) { most = d; best.copy(dir).multiplyScalar(d); } };
    // Torso: the nearest stretch between two slices, then outwards from its middle.
    let near = 9, k = 0, u = 0; const R = this.rings; for (let i = 0; i + 1 < R.length; i++) { const a = R[i].c, b = R[i + 1].c; q.subVectors(b, a); const t = p.subVectors(at, a).dot(q) / q.lengthSq(), c = Math.max(0, Math.min(1, t)), d = p.addScaledVector(q, -c).length() + (c === t ? 0 : 1e-4); if (d < near) { near = d; k = i; u = t; } }
    if (R.length > 1) {
      const a = R[k], b = R[k + 1], t = Math.max(0, Math.min(1, u)), past = Math.abs(u - t) * a.c.distanceTo(b.c), mix = (m: number, n: number) => m + (n - m) * t; p.copy(a.c).lerp(b.c, t).negate().add(at); const x = mix(a.x.x, b.x.x) * p.x + mix(a.x.y, b.x.y) * p.y + mix(a.x.z, b.x.z) * p.z, z = mix(a.z.x, b.z.x) * p.x + mix(a.z.y, b.z.y) * p.y + mix(a.z.z, b.z.z) * p.z, l = Math.hypot(x, z), W = mix(a.w, b.w), F = z > 0 ? mix(a.f, b.f) : mix(a.b, b.b), e = (Math.abs(x / W) ** 2.4 + Math.abs(z / F) ** 2.4) ** (1 / 2.4);
      if (past < 0.03) { q.copy(a.x).lerp(b.x, t).multiplyScalar(l > 1e-3 ? x / l : 0).addScaledVector(p.copy(a.z).lerp(b.z, t), l > 1e-3 ? z / l : 1).normalize(); const need = (l > 1e-3 ? l / e : F) + r - l; take(need * (1 - past / 0.03), q); }
    }
    for (const L of this.limbs) { let nd = 9, nr = 0; for (let i = 0; i + 1 < L.a.length; i++) { q.subVectors(L.a[i + 1], L.a[i]); const t = Math.max(0, Math.min(1, p.subVectors(at, L.a[i]).dot(q) / q.lengthSq())); p.addScaledVector(q, -t); const d = p.length(), rr = L.r[i] + (L.r[i + 1] - L.r[i]) * t; if (d - rr < nd - nr) { nd = d; nr = rr; this.dir.copy(p); } } if (nd < nr + r && nd > 1e-4) take(nr + r - nd, this.dir.divideScalar(nd)); }
    p.subVectors(at, this.head).applyQuaternion(this.hq); const l = p.length(), e = Math.hypot(p.x / this.hr.x, p.y / this.hr.y, p.z / this.hr.z); if (l > 1e-4 && l / e + r > l) take(l / e + r - l, q.subVectors(at, this.head).divideScalar(l));
    out.copy(best); return most;
  }
  private dir = new Vector3();
}
