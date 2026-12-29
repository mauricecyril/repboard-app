// What the coach wears to match the user's body: a prosthesis, a sling, a boot, a chest strap, or a blue band on a side that needs care.
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type Bone as Joint, type Material, type Object3D } from 'three';
import type { Able } from '../engine/able.ts';
import type { Solved } from './pose.ts';
import { shadow } from './rigs.ts';
import { BONES, LEG_DIR, REST, type Bone } from './skeleton.ts';

const mat = (color: number, roughness = 0.6, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const UP = new Vector3(0, 1, 0);
export class Aids extends Group {
  private made: Object3D[] = []; private mats = { steel: mat(0xc4c9d0, 0.35, 0.4), shell: mat(0x2b2f36, 0.5), cloth: mat(0x35507a, 0.9), care: mat(0x4aa3ff, 0.8), rubber: mat(0x17181b, 0.9) }; private slings: { S: 'L' | 'R'; lines: Mesh[] }[] = [];
  constructor(private joints: Joint[], a?: Able) {
    super(); if (!a) return; const { steel, shell, cloth, care, rubber } = this.mats;
    for (const S of ['L', 'R'] as const) {
      const arm = S === 'L' ? a.al : a.ar, leg = S === 'L' ? a.ll : a.lr;
      if (arm > 3 && a.armOn) {
        if (arm === 4) { this.along('fore', S, shell, 0.31, 0.45, 0.047, 0.036); this.along('fore', S, steel, 0.45, 0.56, 0.013, 0.013); } else { this.along('upper', S, shell, 0.08, 0.23, 0.056, 0.038); this.along('upper', S, steel, 0.23, 0.29, 0.016, 0.016); this.ball('fore', S, shell, 0.29, 0.028); this.along('fore', S, steel, 0.3, 0.56, 0.014, 0.012); }
        for (const x of [-1, 1]) { const g = new Mesh(new TorusGeometry(0.03, 0.0075, 8, 20, Math.PI * 0.85), steel); g.position.copy(this.point('hand', S, 0.6)); g.rotation.set(0, 0, (S === 'L' ? -0.785 : -2.356) + (x > 0 ? 0 : Math.PI)); this.put('hand', g); }
      }
      if (arm === 3) { this.along('fore', S, cloth, 0.3, 0.56, 0.056, 0.05); const lines = [0, 1, 2].map(() => new Mesh(new CylinderGeometry(0.009, 0.009, 1, 8), cloth)); this.add(...lines); this.slings.push({ S, lines }); }
      if (arm === 1 || arm === 2) this.along('fore', S, care, 0.36, 0.43, 0.05, 0.046);
      if (leg > 3 && a.legOn) {
        if (leg === 4) { this.along('shin', S, shell, 0.47, 0.64, 0.068, 0.045); this.along('shin', S, steel, 0.64, 0.84, 0.015, 0.015); } else { this.along('thigh', S, shell, 0.13, 0.33, 0.092, 0.05); this.along('thigh', S, steel, 0.33, 0.42, 0.02, 0.02); this.ball('shin', S, shell, 0.43, 0.038); this.along('shin', S, steel, 0.44, 0.84, 0.016, 0.015); }
        const foot = new Mesh(new SphereGeometry(1, 20, 12), shell), sole = new Mesh(new SphereGeometry(1, 20, 12), rubber), f = REST[`foot${S}` as Bone]; foot.scale.set(0.042, 0.042, 0.122); foot.position.set(0, 0.036 - f[1], 0.045); sole.scale.set(0.044, 0.016, 0.128); sole.position.set(0, 0.014 - f[1], 0.045); const heel = new Mesh(new CylinderGeometry(0.024, 0.034, 0.075, 16), shell); heel.position.set(0, 0.052 - f[1], -0.005); this.put('foot', heel, S); this.put('foot', foot, S); this.put('foot', sole, S);
      }
      if (leg === 3) { this.along('shin', S, shell, 0.62, 0.83, 0.066, 0.056); for (const t of [0.66, 0.74]) this.along('shin', S, steel, t, t + 0.02, 0.069, 0.066); const f = REST[`foot${S}` as Bone], b = new Mesh(new SphereGeometry(1, 20, 12), shell); b.scale.set(0.062, 0.062, 0.15); b.position.set(0, 0.052 - f[1], 0.045); this.put('foot', b, S); }
      if (leg === 1 || leg === 2) this.along('shin', S, care, 0.5, 0.58, 0.066, 0.063);
    }
    if (a.trunk) { const t = new Mesh(new TorusGeometry(1, 0.09, 8, 40), cloth); t.scale.set(0.168, 0.128, 0.22); t.rotation.x = Math.PI / 2; t.position.set(0, 1.215 - REST.chest[1], 0.012); this.put('chest', t); }
    this.traverse(shadow); this.made.forEach((m) => m.traverse(shadow));
  }
  private put(b: string, m: Object3D, S?: 'L' | 'R') { this.joints[BONES.indexOf((S && !/[LR]$/.test(b) ? `${b}${S}` : b) as Bone)]?.add(m); this.made.push(m); }
  /** A point on the resting limb, measured from the shoulder or hip, as its bone sees it. */
  private point(b: string, S: 'L' | 'R', t: number) { const leg = b === 'thigh' || b === 'shin' || b === 'foot', o = REST[`${leg ? 'thigh' : 'upper'}${S}` as Bone], s = S === 'L' ? 1 : -1, d = leg ? new Vector3(LEG_DIR[0] * s, LEG_DIR[1], 0) : new Vector3(Math.SQRT1_2 * s, -Math.SQRT1_2, 0), r = REST[`${b}${S}` as Bone]; return new Vector3(...o).addScaledVector(d, t).sub(new Vector3(...r)); }
  private along(b: string, S: 'L' | 'R', m: Material, from: number, to: number, r0: number, r1: number) { const p = this.point(b, S, from), q = this.point(b, S, to), c = new Mesh(new CylinderGeometry(r0, r1, to - from, 22), m); c.position.copy(p).add(q).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(UP, p.sub(q).normalize()); this.put(b, c, S); }
  private ball(b: string, S: 'L' | 'R', m: Material, t: number, r: number) { const c = new Mesh(new SphereGeometry(r, 16, 12), m); c.position.copy(this.point(b, S, t)); this.put(b, c, S); }
  /** The sling's strap goes from both ends of the forearm around the neck. */
  follow(s: Solved) { for (const { S, lines } of this.slings) { const x = S === 'L' ? 1 : -1, on = (a: number, y: number, z: number) => new Vector3(a, y, z).applyQuaternion(s.quat.chest).add(s.pos.chest), chest = on(-0.05 * x, 0.12, 0.15), ends: [Vector3, Vector3][] = [[s.pos[`hand${S}`], chest], [chest, on(-0.075 * x, 0.262, 0.05)], [s.pos[`fore${S}`], on(0.09 * x, 0.25, -0.045)]]; lines.forEach((l, i) => { const [a, b] = ends[i], d = b.clone().sub(a), n = d.length(); l.position.copy(a).addScaledVector(d, 0.5); l.scale.set(1, n, 1); l.quaternion.setFromUnitVectors(UP, d.divideScalar(n)); }); } }
  /** Shown only with the body it belongs to. */
  show(on: boolean) { this.visible = on; this.made.forEach((m) => { m.visible = on; }); }
  dispose() { for (const m of [...this.made, ...this.slings.flatMap((x) => x.lines)]) { m.removeFromParent(); (m as Mesh).geometry?.dispose(); } Object.values(this.mats).forEach((m) => m.dispose()); }
}
