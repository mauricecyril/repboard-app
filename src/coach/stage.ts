// The animated coach: one WebGL canvas, one skinned body, dumbbells, bench and a soft floor shadow.
import {
  Bone, BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, Quaternion, Matrix4, Scene, SphereGeometry, TorusGeometry, ShadowMaterial, Skeleton, Vector3, WebGLRenderer,
} from 'three';
import { Aids } from './aids.ts';
import { guardFor } from './guard.ts';
import { ABLE, adapt, fit, type Able, type Fit } from '../engine/able.ts';
import { decode, encode, type Figure } from './figure.ts';
import { Model } from './model.ts';
import { cycle, mirrorFrame, poseAt, Solved, type Frame, type Guard } from './pose.ts';
import { BandRig, BeltRig, Bike, Dome, Gym, HackRig, HyperRig, Pivot, RackRig, makeBarbell, Rope, Roller, StepRig, Wall, makeBar, makeDips, makeSeats, poleOnly, shadow, Straps, tube } from './rigs.ts';
import { BoxRig, CableRig, CardioRig, MachineRig, SmithRig } from './machines.ts';
import { BONES, REST } from './skeleton.ts';
import { BY_ID, HITS, RIDES, type Exercise, type Muscle, type Seat } from '../data/exercises.ts';
import type { Tool } from '../engine/weights.ts';

export interface StageOptions { tool?: Tool; figure?: Figure; lowPower?: boolean; shadows?: boolean }

export class Stage {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(26, 1, 0.1, 30);
  private rig = new Group();
  private bones: Bone[] = [];
  private skeleton: Skeleton;
  private model: Model; private aids!: Aids;
  /** The user's own body, and the plain one for moves that do not suit it. */
  private cast = new Map<string, { model: Model; aids: Aids }>(); private able?: Able; private uses: Fit = { al: true, ar: true, ll: true, lr: true };
  /** How far the hands close for this move. */
  private grip = 0;
  private bells: Group[] = [];
  private bench = new Group();
  private seats = makeSeats();
  private rigs = { bar: makeBar(), dips: makeDips(), straps: new Straps(), gym: new Gym(), bike: new Bike(), rope: new Rope(), roller: new Roller(), rack: new RackRig(), land: new Pivot(), belt: new BeltRig(), hack: new HackRig(), hyper: new HyperRig(), dome: new Dome(), band: new BandRig(), cable: new CableRig(), smith: new SmithRig(), mach: new MachineRig(), cardio: new CardioRig(), box: new BoxRig(), step: new StepRig(), wall: new Wall() };
  private barbell = makeBarbell();
  private solved = new Solved();
  private frames: Frame[] = []; private guard?: Guard; private last: { mirrored?: boolean; weighted?: boolean; seat?: Seat } = {};
  private ex?: Exercise;
  private mirrored = false;
  private centre = new Vector3(0, 0.9, 0);
  private corners: Vector3[] = [];
  private light = new DirectionalLight(0xffffff, 2.1);

  constructor(readonly canvas: HTMLCanvasElement, private opt: StageOptions = {}) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.setClearColor(0, 0);
    this.renderer.shadowMap.enabled = opt.shadows !== false;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    for (const b of BONES) { const o = new Bone(); o.position.set(...REST[b]); this.bones.push(o); this.rig.add(o); }
    this.scene.add(this.rig); this.rig.updateMatrixWorld(true); this.skeleton = new Skeleton(this.bones);
    this.model = undefined as unknown as Model; this.wear(opt.figure ?? 'm');

    for (let i = 0; i < 2; i++) { const b = makeBell(opt.tool ?? 'db'); this.bells.push(b); this.scene.add(b); }
    this.bench.add(...Object.values(this.seats)); this.scene.add(this.bench, ...Object.values(this.rigs), this.barbell);

    const floor = new Mesh(new PlaneGeometry(8, 8), new ShadowMaterial({ opacity: 0.3 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor);
    this.scene.add(new HemisphereLight(0xffffff, 0x8a8f99, 1.25));
    const l = this.light; l.position.set(1.6, 4.2, 2.6); l.castShadow = true;
    l.shadow.mapSize.setScalar(opt.lowPower ? 512 : 1024); l.shadow.radius = 5; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02;
    Object.assign(l.shadow.camera, { left: -1.6, right: 1.6, top: 1.9, bottom: -1.4, near: 0.5, far: 9 });
    this.scene.add(l, l.target);
    const rim = new DirectionalLight(0xffffff, 1.1); rim.position.set(-2.5, 2.2, -2.5); this.scene.add(rim);
  }

  /** Puts a body on the skeleton. It keeps the last few, so going back to one is quick. */
  private wear(f: Figure) {
    let c = this.cast.get(f); if (!c) { const spec = decode(f), model = new Model(spec, this.skeleton), aids = new Aids(this.bones, spec.able); c = { model, aids }; this.scene.add(model, aids); model.ratio(this.renderer.getPixelRatio()); }
    this.cast.delete(f); this.cast.set(f, c); while (this.cast.size > 2) { const [k, o] = [...this.cast][0]; this.scene.remove(o.model, o.aids); o.model.dispose(); o.aids.dispose(); this.cast.delete(k); }
    for (const o of this.cast.values()) { o.model.visible = o === c; o.aids.show(o === c); } this.model = c.model; this.aids = c.aids;
  }
  setExercise(ex: Exercise, opts: { mirrored?: boolean; weighted?: boolean; seat?: Seat } = {}) {
    const weighted = opts.weighted ?? true;
    const spec = decode(this.opt.figure), use = spec.able && fit(ex, spec.able, !!opts.mirrored); this.last = { ...opts }; this.able = use ? spec.able : undefined; this.wear(spec.able && !use ? encode({ ...spec, able: spec.able.preg ? { ...ABLE, preg: spec.able.preg } : undefined }) : this.opt.figure ?? 'm');
    if (use?.side) opts = { ...opts, mirrored: use.side === 'R' }; this.uses = use || { al: true, ar: true, ll: true, lr: true };
    this.ex = ex; this.mirrored = !!opts.mirrored; const turned = opts.mirrored ? ex.frames.map(mirrorFrame) : ex.frames;
    this.frames = this.able ? adapt(turned, ex, this.able, this.uses) : turned;
    this.model.setLevels(Object.fromEntries([...ex.also.map((m) => [m, 0.42]), ...ex.muscles.map((m) => [m, 1])])); this.grip = holding(ex, weighted); this.guard = guardFor(ex, this.model.shape, this.grip, this.mirrored, this.frames);
    this.bells[0].visible = weighted && !!ex.db; this.bells[1].visible = weighted && ex.db === 'two'; if (ex.db === 'two' && this.able) { const [a, b] = this.mirrored ? [this.uses.ar, this.uses.al] : [this.uses.al, this.uses.ar]; if (!a) this.bells[0].visible = false; if (!b) this.bells[1].visible = false; }
    this.bench.visible = !!ex.seat; const seat = opts.seat && ex.seat?.includes(opts.seat) ? opts.seat : ex.seat?.includes('chair') && ex.seat[0] === 'wheel' && !this.able?.chair ? 'chair' : ex.seat?.[0];
    for (const k of Object.keys(this.seats) as Seat[]) this.seats[k].visible = k === seat;
    // A chair's back faces away from the coach, or stands behind them when they sit on it.
    if (ex.benchAt) this.seats.chair.rotation.y = -(ex.benchAt.rot * Math.PI) / 180 + (Math.abs(ex.benchAt.x) > 0.3 ? (Math.PI / 2) * (ex.benchAt.x > 0 === this.mirrored ? 1 : -1) : ex.benchAt.z > 0.1 && !ex.back ? 0 : Math.PI);
    if (ex.benchAt) this.seats.wheel.rotation.y = -(ex.benchAt.rot * Math.PI) / 180;
    this.rigs.bar.visible = ex.rig === 'bar'; if (ex.rig === 'bar') poleOnly(this.rigs.bar, !!ex.back, this.mirrored); this.rigs.dips.visible = ex.rig === 'dips';
    this.rigs.straps.visible = ex.rig === 'straps' || ex.rig === 'rings'; this.rigs.gym.visible = ex.rig === 'gym';
    this.rigs.bike.visible = ex.rig === 'bike'; this.rigs.rope.visible = ex.rig === 'rope'; this.rigs.roller.visible = ex.rig === 'wheel' || ex.rig === 'ball'; if (this.rigs.roller.visible) this.rigs.roller.set(ex);
    const R = this.rigs; R.rack.visible = ex.rig === 'rack'; R.land.visible = ex.rig === 'land'; R.belt.visible = ex.rig === 'belt'; R.hack.visible = ex.rig === 'hack'; R.hyper.visible = ex.rig === 'hyper' || ex.rig === 'ghd'; R.dome.visible = ex.rig === 'dome'; R.band.visible = ex.rig === 'band'; R.step.visible = ex.rig === 'step'; R.wall.visible = ex.rig === 'wall'; this.barbell.visible = !!ex.bb;
    if (R.rack.visible) R.rack.set(ex); if (R.land.visible) R.land.set(ex, this.mirrored); if (R.hack.visible) R.hack.set(ex); if (R.hyper.visible) R.hyper.set(ex, weighted); if (R.dome.visible) R.dome.set(ex, this.mirrored); if (R.step.visible) R.step.set(ex, this.mirrored); if (R.wall.visible) R.wall.set(ex); if (R.band.visible) R.band.set(ex, this.mirrored, { L: this.uses.al, R: this.uses.ar });
    if (this.rigs.straps.visible) this.rigs.straps.set(ex, ex.rig === 'rings' || this.opt.tool === 'rings', this.mirrored);
    if (ex.rig === 'gym') { this.rigs.gym.set(ex, this.mirrored); this.rigs.gym.follow(poseAt(this.frames, 0, this.solved, this.guard).solved, true); }
    R.cable.visible = ex.rig === 'cable'; R.smith.visible = ex.rig === 'smith'; R.mach.visible = ex.rig === 'mach'; R.cardio.visible = RIDES.has(ex.rig) && ex.rig !== 'bike'; R.box.visible = HITS.has(ex.rig);
    const first = () => poseAt(this.frames, 0, this.solved, this.guard).solved; if (R.cable.visible) R.cable.set(ex, this.mirrored); if (R.smith.visible) R.smith.set(ex, first()); if (R.mach.visible) R.mach.set(ex, this.mirrored); if (R.cardio.visible) R.cardio.set(ex); if (R.box.visible) R.box.set(ex, this.opt.tool === 'stand');
    if (R.cable.visible || R.mach.visible) { const c = cycle(this.frames); for (let i = 0; i < 8; i++) (R.cable.visible ? R.cable : R.mach).follow(poseAt(this.frames, (i / 8) * c, this.solved, this.guard).solved); }
    if (ex.benchAt) {
      const s = opts.mirrored ? -1 : 1;
      this.bench.position.set(ex.benchAt.x * s, 0, ex.benchAt.z); this.bench.rotation.y = (ex.benchAt.rot * Math.PI) / 180;
    }
    // Frame the whole movement once, so the camera never jumps mid-rep.
    const lo = new Vector3(9, 9, 9), hi = new Vector3(-9, -9, -9), c = cycle(this.frames);
    for (let i = 0; i < 16; i++) {
      const s = poseAt(this.frames, (i / 16) * c, this.solved, this.guard).solved;
      for (const b of BONES) { const p = s.pos[b], pad = b === 'head' ? 0.24 : b.startsWith('hand') ? (weighted && ex.db ? (this.opt.tool === 'kb' ? 0.25 : 0.2) : 0.13) : b.startsWith('foot') ? 0.12 : 0.1; lo.min(p.clone().subScalar(pad)); hi.max(p.clone().addScalar(pad)); }
    }
    lo.y = Math.min(0, lo.y); hi.y = Math.max(hi.y, 0.7);
    const across = Math.abs(ex.benchAt?.rot ?? 0) === 90, bx = across ? 0.5 : 0.2, bz = across ? 0.2 : 0.5;
    if (seat === 'incline' || seat === 'decline') { lo.min(new Vector3(-0.3, 0, -0.75)); hi.max(new Vector3(0.3, 0.9, 0.6)); }
    else if (this.bench.visible) { if (seat === 'chair') hi.y = Math.max(hi.y, 0.95); lo.min(new Vector3(this.bench.position.x - bx, 0, this.bench.position.z - bz)); hi.max(new Vector3(this.bench.position.x + bx, 0.45, this.bench.position.z + bz)); }
    if (ex.rig === 'bar') { hi.y = Math.max(hi.y, 2.36); if (ex.back) { lo.x = Math.min(lo.x, this.mirrored ? 0 : -1.05); hi.x = Math.max(hi.x, this.mirrored ? 1.05 : 0); } }
    if (this.rigs.straps.visible) { hi.y = Math.max(hi.y, ex.at![1] + 0.05); lo.z = Math.min(lo.z, ex.at![2]); hi.z = Math.max(hi.z, ex.at![2]); lo.x = Math.min(lo.x, -0.5); hi.x = Math.max(hi.x, 0.5); }
    if (ex.rig === 'bike') { lo.set(-0.32, 0, Math.min(lo.z, -0.4)); hi.set(0.32, hi.y, 0.9); }
    if (ex.rig === 'rope') { hi.y = 2.0; lo.x = Math.min(lo.x, -0.6); hi.x = Math.max(hi.x, 0.6); }
    if (ex.rig === 'ball') { lo.x = Math.min(lo.x, -0.32); hi.x = Math.max(hi.x, 0.32); if (ex.on === 'feet') lo.z -= ex.frames[0].fl[2] < 0 ? 0.2 : 0; if (ex.on === 'hands') { hi.z += 0.2; if (ex.back) hi.y += 0.25; } }
    if (ex.rig === 'gym') { const z = Gym.spot(ex); hi.y = 2.18; lo.z = Math.min(lo.z, z - 0.1); hi.z = Math.max(hi.z, z + 0.1); lo.x = Math.min(lo.x, -0.36); hi.x = Math.max(hi.x, 0.36); }
    // The plates may run off the sides a little, so the coach stays large.
    if (ex.bb) { lo.x = Math.min(lo.x, -0.8); hi.x = Math.max(hi.x, 0.8); }
    if (ex.rig === 'rack') { hi.y = Math.max(hi.y, Math.min(1.75, hi.y + 0.1)); lo.z = Math.min(lo.z, ex.at![2] - 0.05); hi.z = Math.max(hi.z, ex.at![2] + 0.05); lo.x = Math.min(lo.x, -0.8); hi.x = Math.max(hi.x, 0.8); }
    if (ex.rig === 'land') { lo.z = Math.min(lo.z, ex.at![2] + 0.25); hi.z = Math.max(hi.z, ex.at![2] - 0.25); }
    if (ex.rig === 'belt') { lo.z = Math.min(lo.z, -0.9); hi.z = Math.max(hi.z, 0.42); lo.x = Math.min(lo.x, -0.4); hi.x = Math.max(hi.x, 0.4); }
    if (ex.rig === 'hack') { lo.z = Math.min(lo.z, -0.95); hi.z = Math.max(hi.z, 0.85); lo.x = Math.min(lo.x, -0.48); hi.x = Math.max(hi.x, 0.48); }
    if (ex.rig === 'dome') { const z = ex.at![2]; lo.x = Math.min(lo.x, -0.35); hi.x = Math.max(hi.x, 0.35); lo.z = Math.min(lo.z, z - 0.35); hi.z = Math.max(hi.z, z + 0.35); }
    if (R.cable.visible) { hi.y = Math.max(hi.y, 1.95); for (const p of R.cable.room()) { lo.x = Math.min(lo.x, p.x - 0.14); hi.x = Math.max(hi.x, p.x + 0.14); lo.z = Math.min(lo.z, p.z - 0.1); hi.z = Math.max(hi.z, p.z + 0.1); } }
    if (R.smith.visible) { hi.y = Math.max(hi.y, 1.9); lo.x = Math.min(lo.x, -0.78); hi.x = Math.max(hi.x, 0.78); }
    if (R.mach.visible) { const z = MachineRig.spot(ex)[1]; if (ex.station === 'sled') { lo.min(new Vector3(-0.5, 0, -0.95)); hi.max(new Vector3(0.5, 1.45, 1.25)); } else { hi.y = Math.max(hi.y, 1.72); lo.x = Math.min(lo.x, -0.3); hi.x = Math.max(hi.x, 0.3); lo.z = Math.min(lo.z, z - 0.1); hi.z = Math.max(hi.z, z + 0.1); } }
    if (R.cardio.visible) { const [a, b] = CardioRig.room(ex); lo.min(a); hi.max(b); } if (R.box.visible) { const [a, b] = R.box.room(); lo.min(a); hi.max(b); }
    if (seat === 'wheel') { lo.min(new Vector3(-0.32, 0, -0.38)); hi.max(new Vector3(0.32, 0.9, 0.56)); }
    if (ex.rig === 'step') { const [x, , z] = ex.at!, t = StepRig.turned(ex), c = new Vector3(x * (this.mirrored ? -1 : 1), 0, z); lo.min(c.clone().sub(new Vector3(t ? 0.2 : 0.42, 0, t ? 0.42 : 0.2))); hi.max(c.add(new Vector3(t ? 0.2 : 0.42, 0.15, t ? 0.42 : 0.2))); }
    if (ex.rig === 'wall') { const z = ex.at![2]; lo.z = Math.min(lo.z, z); hi.z = Math.max(hi.z, z); hi.y = Math.max(hi.y, 1.9); }
    const fixed = ex.rig === 'band' && BandRig.anchor(ex, this.mirrored); if (fixed) { const pad = 0.04; lo.min(fixed.clone().subScalar(pad)); hi.max(fixed.clone().addScalar(pad)); }
    this.centre.copy(lo).add(hi).multiplyScalar(0.5);
    this.corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z));
    this.light.target.position.set(this.centre.x, 0.4, this.centre.z);
    this.light.position.set(this.centre.x + 1.6, 4.2, this.centre.z + 2.6);
  }

  /** A standing body with nothing in its hands, lit up muscle by muscle. The frame is round, so it can turn without zooming. */
  showBody(levels: Partial<Record<Muscle, number>>) {
    const j = BY_ID['lateral-raise'], a = j.frames[0];
    this.setExercise({ ...j, muscles: [], also: [], db: undefined, cam: 0, frames: [a, a] }, { weighted: false }); this.model.setLevels(levels);
    const r = 0.5; this.centre.set(0, 0.89, 0); this.corners = Array.from({ length: 32 }, (_, i) => new Vector3(Math.cos((i / 16) * Math.PI) * r, i < 16 ? 0 : 1.82, Math.sin((i / 16) * Math.PI) * r));
  }

  setFigure(f: Figure) {
    if ((this.opt.figure ?? 'm') === f) return; this.opt.figure = f;
    const lit = this.model.levels; if (this.ex) this.setExercise(this.ex, this.last); else this.wear(f); this.model.setLevels(lit);
  }
  /** Call before setExercise, which frames the shot around the weight. */
  setTool(tool: Tool) {
    if ((this.opt.tool ?? 'db') === tool) return;
    this.opt.tool = tool;
    this.bells = this.bells.map((old) => { const b = makeBell(tool); b.visible = old.visible; this.scene.remove(old); this.scene.add(b); return b; });
  }

  size(w: number, h: number, ratio: number) {
    this.renderer.setPixelRatio(ratio); for (const c of this.cast.values()) c.model.ratio(ratio); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }

  /** Draws the exercise at `sec` into its movement. Returns the phase being performed. */
  draw(sec: number, orbit = 0) {
    if (!this.ex) return null;
    const { solved: s, to, q } = poseAt(this.frames, sec, this.solved, this.guard);
    BONES.forEach((b, i) => { this.bones[i].position.copy(s.pos[b]); this.bones[i].quaternion.copy(s.quat[b]); });
    this.aids.follow(s);
    // Palms open on the floor and rest half closed when empty. One weight in one hand leaves the other free.
    const flat = this.frames[to].flat ?? 0, one = this.ex.db === 'one' && this.grip === 1, main = this.mirrored ? 'R' : 'L', shut = (S: 'L' | 'R') => (this.grip ? (one && S !== main ? 0.25 : this.grip) : 0.25) * (1 - flat); this.model.hold(shut('L'), shut('R'));
    if (this.rigs.straps.visible) this.rigs.straps.follow(s); if (this.rigs.gym.visible) this.rigs.gym.follow(s); if (this.rigs.bike.visible) this.rigs.bike.follow(s); if (this.rigs.roller.visible) this.rigs.roller.follow(s);
    if (this.rigs.rope.visible) { const hop = this.frames[0].d + this.frames[1].d; this.rigs.rope.follow(s, ((sec - this.frames[1].d) / hop) * Math.PI * 2); }
    if (this.rigs.band.visible) this.rigs.band.follow(s); if (this.rigs.land.visible) this.rigs.land.follow(s); if (this.rigs.belt.visible) this.rigs.belt.follow(s); if (this.rigs.hack.visible) this.rigs.hack.follow(s); if (this.rigs.hyper.visible) this.rigs.hyper.follow(s);
    const R = this.rigs, turn = sec / cycle(this.frames); if (R.cable.visible) R.cable.follow(s); if (R.smith.visible) R.smith.follow(s); if (R.mach.visible) R.mach.follow(s); if (R.cardio.visible) R.cardio.follow(s, turn); if (R.box.visible) R.box.follow(s, turn);
    if (this.ex.bb) {
      const across = s.gripL.clone().sub(s.gripR).normalize();
      if (this.ex.bb === 'back') this.barbell.position.set(0, 0.225, -0.115).applyQuaternion(s.quat.chest).add(s.pos.chest); else this.barbell.position.copy(s.gripL).add(s.gripR).multiplyScalar(0.5);
      this.barbell.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), across);
    }
    const mode = this.ex.db;
    if (mode && (this.bells[0].visible || this.bells[1].visible)) {
      const main = this.mirrored ? 'R' : 'L';
      if (mode === 'two' || mode === 'one') {
        this.hold(this.bells[0], main);
        if (mode === 'two') this.hold(this.bells[1], main === 'L' ? 'R' : 'L');
      } else {
        const mid = s.gripL.clone().add(s.gripR).multiplyScalar(0.5);
        // Two hands on one weight: it lines up with the hands' shared direction.
        const ax = mode === 'goblet' ? s.axisL.clone().add(s.axisR) : s.gripL.clone().sub(s.pos.handL).normalize().add(s.gripR.clone().sub(s.pos.handR).normalize());
        if (ax.lengthSq() < 0.05) ax.set(1, 0, 0);
        if (this.opt.tool === 'kb') {
          // Both hands share the handle: the ball follows the arms, or sits below the hands when held at the chest.
          const across = s.gripL.clone().sub(s.gripR); if (across.lengthSq() < 1e-4) across.set(1, 0, 0);
          this.placeKb(this.bells[0], mid, across, mode === 'goblet' ? ax.negate() : ax);
        } else { if (mode === 'swing') mid.addScaledVector(ax.clone().normalize(), 0.1); this.place(this.bells[0], mid, ax); }
      }
    }
    const az = ((this.mirrored ? -this.ex.cam : this.ex.cam) + orbit) * (Math.PI / 180), elv = this.ex.elv ?? 0.16;
    const dir = new Vector3(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv));
    const rt = new Vector3(Math.cos(az), 0, -Math.sin(az)), upv = dir.clone().cross(rt);
    const tv = Math.tan((this.cam.fov * Math.PI) / 360), th = tv * this.cam.aspect;
    let dist = 0;
    for (const c of this.corners) { const d = c.clone().sub(this.centre), z = d.dot(dir); dist = Math.max(dist, z + Math.abs(d.dot(rt)) / th, z + Math.abs(d.dot(upv)) / tv); }
    dist *= 1.04;
    this.cam.position.copy(this.centre).addScaledVector(dir, dist); this.cam.lookAt(this.centre);
    this.renderer.render(this.scene, this.cam);
    return { label: this.frames[to].label ?? '', q, to };
  }

  /** Where parts of the body were in the last drawing, from 0 to 1 across and down. */
  spots(): Record<'handL' | 'handR' | 'pelvis' | 'footL' | 'footR' | 'head' | 'shinL' | 'shinR', [number, number]> {
    const at = (p: Vector3): [number, number] => { const v = p.clone().project(this.cam); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, s = this.solved, o = s.pos;
    return { handL: at(s.gripL), handR: at(s.gripR), pelvis: at(o.pelvis), footL: at(o.footL), footR: at(o.footR), head: at(o.head), shinL: at(o.shinL), shinR: at(o.shinR) };
  }
  private hold(b: Group, S: 'L' | 'R') {
    const s = this.solved, grip = S === 'L' ? s.gripL : s.gripR, axis = S === 'L' ? s.axisL : s.axisR;
    if (this.opt.tool !== 'kb') { this.place(b, grip, axis); return; }
    // Hanging, a kettlebell carries on from the arm. Once the hand is above the elbow it rests on the back of the forearm.
    const d = s.pos[`hand${S}`].clone().sub(s.pos[`fore${S}`]).normalize(), up = Math.max(0, Math.min(1, (d.y - 0.25) / 0.5));
    const out = new Vector3(S === 'L' ? 1 : -1, 0, 0).applyQuaternion(s.quat.chest), rest = d.clone().multiplyScalar(-0.72).addScaledVector(out, 0.8);
    const h = axis.clone().lerp(new Vector3(0, 0, 1).applyQuaternion(s.quat.chest), up);
    this.placeKb(b, grip, h, d.multiplyScalar(1 - up).addScaledVector(rest, up).addScaledVector(out, up * (1 - up)));
  }
  /** Handle along `axis`, ball toward `ball`. */
  private placeKb(b: Group, at: Vector3, axis: Vector3, ball: Vector3) {
    const y = ball.clone().normalize().negate(), z = axis.clone().addScaledVector(y, -axis.dot(y)); if (z.lengthSq() < 1e-4) z.set(0, 0, 1).addScaledVector(y, -y.z);
    z.normalize(); b.position.copy(at); b.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z), y, z));
  }
  private place(b: Group, at: Vector3, axis: Vector3) {
    b.position.copy(at); b.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), axis.clone().normalize()));
  }
  dispose() { for (const c of this.cast.values()) { c.model.dispose(); c.aids.dispose(); } this.renderer.dispose(); }
}

/** How far the hands close: around a weight, a bar or a handle, or 0 when they are empty. */
function holding(e: Exercise, weighted: boolean) {
  if (e.db && weighted) return e.db === 'goblet' ? 0.55 : 1; if (e.bb) return 1;
  if (e.rig === 'straps' || e.rig === 'rings') return e.on === 'feet' ? 0 : 1; if (e.rig === 'gym') return e.station === 'fly' || e.station === 'leg' || e.on ? 0 : 1;
  if (e.rig === 'mach') return ['over', 'row', 'dip', 'abs', 'sled', 'glute'].includes(e.station!) || e.station === 'calf' ? 1 : 0; if (e.rig === 'cable') return e.back && e.on === 'L' ? 0 : 1; if (e.rig === 'tread') return 0.4;
  return e.rig && ['smith', 'rower', 'ellip', 'stairs', 'airbike', 'bag', 'jab', 'dend', 'speed', 'bar', 'dips', 'rope', 'wheel', 'bike', 'rack', 'land', 'hack', 'belt'].includes(e.rig) ? 1 : 0;
}
/** A hex dumbbell, an adjustable block dumbbell or a kettlebell. */
function makeBell(tool: Tool) {
  const blocks = tool === 'pb';
  const g = new Group(), dark = new MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.55 }), steel = new MeshStandardMaterial({ color: 0xd4d7db, roughness: 0.35, metalness: 0.35 });
  if (tool === 'kb') {
    // The grip is the origin and the ball hangs below it.
    const ball = new Mesh(new SphereGeometry(0.093, 28, 20), dark); ball.position.y = -0.155; ball.scale.y = 0.95; g.add(ball);
    const band = new Mesh(new CylinderGeometry(0.0945, 0.0945, 0.026, 32, 1, true), new MeshStandardMaterial({ color: 0xffcf1a, roughness: 0.5 })); band.position.y = -0.155; g.add(band);
    const foot = new Mesh(new CylinderGeometry(0.056, 0.056, 0.014, 24), dark); foot.position.y = -0.24; g.add(foot);
    const arch = new Mesh(new TorusGeometry(0.056, 0.0145, 10, 24, Math.PI), steel); arch.rotation.y = Math.PI / 2; arch.position.y = -0.045; arch.scale.y = 0.8; g.add(arch);
    for (const z of [-0.056, 0.056]) g.add(tube(steel, 0.0145, 0.05, 0, -0.066, z, 'y'));
    g.traverse(shadow); return g;
  }
  const bar = new Mesh(new CylinderGeometry(0.014, 0.014, 0.2, 12), steel); bar.rotation.x = Math.PI / 2; g.add(bar);
  if (blocks) {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const p = new Mesh(new BoxGeometry(0.125 + i * 0.008, 0.125 + i * 0.008, 0.011), i === 3 ? new MeshStandardMaterial({ color: 0xffcf1a, roughness: 0.5 }) : dark);
      p.position.z = s * (0.074 + i * 0.016); g.add(p);
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) { const r = new Mesh(new BoxGeometry(0.008, 0.012, 0.25), steel); r.position.set(x * 0.068, y * 0.05, 0); g.add(r); }
  } else for (const s of [-1, 1]) {
    const h = new Mesh(new CylinderGeometry(0.062, 0.062, 0.085, 6), dark); h.rotation.x = Math.PI / 2; h.position.z = s * 0.108; g.add(h);
    const c = new Mesh(new CylinderGeometry(0.03, 0.03, 0.006, 16), steel); c.rotation.x = Math.PI / 2; c.position.z = s * 0.153; g.add(c);
  }
  g.traverse(shadow); return g;
}
