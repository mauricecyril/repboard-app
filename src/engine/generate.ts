import { BY_ID, EXERCISES, familyOf, HITS, plainId, RIDES, rootOf, type Exercise, type Muscle, type Pattern, type Rig, type Seat, type Tag, type Way } from '../data/exercises.ts';
import { cycle } from '../coach/pose.ts';
import { ABLE, capOf, fit as fitTo, onFloor, plain, sideText, type Able } from './able.ts';
import { soften, type Ease } from './ease.ts';
import { ache, kind, type Sore } from './joints.ts';
import { canTempo, lighten, NORMAL, tempoOf, total as repTime, type Tempo } from './tempo.ts';
import { bounded, chooseWeight, inLb, KINDS, lightest, within, type GearSet, type Level, type Lift, type Ride, type Tool, type Unit } from './weights.ts';

export type Focus = 'hiit' | 'strength' | 'cardio' | 'lean' | 'abs' | 'tempo' | 'mobility' | 'recovery';
export type Area = 'full' | 'upper' | 'lower' | 'push' | 'pull';
/** Body parts the user can aim a workout at. */
export const PARTS = {
  chest: { name: 'Chest', m: ['chest'] }, back: { name: 'Back', m: ['back'] }, shoulders: { name: 'Shoulders', m: ['shoulders'] }, arms: { name: 'Arms', m: ['biceps', 'triceps'] },
  abs: { name: 'Abs', m: ['abs', 'obliques'] }, lowerback: { name: 'Lower back', m: ['lowerback'] }, legs: { name: 'Legs', m: ['quads', 'hamstrings'] }, glutes: { name: 'Glutes', m: ['glutes'] }, calves: { name: 'Calves', m: ['calves'] },
} as const satisfies Record<string, { name: string; m: readonly Muscle[] }>;
export type Part = keyof typeof PARTS;
/** Workout types that can be aimed at body parts. */
export const AIMED: Focus[] = ['strength', 'lean', 'tempo', 'hiit', 'mobility'];
const hits = (l: readonly Muscle[], parts: readonly Part[]) => l.some((m) => parts.some((p) => (PARTS[p].m as readonly Muscle[]).includes(m)));
export const partNames = (l: readonly Part[]) => { const n = l.map((p, i) => (i ? PARTS[p].name.toLowerCase() : PARTS[p].name)); return n.length < 2 ? n[0] ?? '' : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };
export type Kind = 'ready' | 'warm' | 'work' | 'rest' | 'cool';
export type Zone = 'easy' | 'base' | 'push' | 'max' | 'lift';

export interface Segment {
  kind: Kind; sec: number; ex?: string; block: number; zone?: Zone;
  /** Reps to aim for. `required` sets are complete at this count, `optional` ones run on the clock. */
  reps?: number; goal?: 'required' | 'optional' | 'hold' | 'time';
  /** Seconds each rep takes at the coach's pace. */
  repSec?: number;
  /** Time under tension: how long each part of the rep takes. */
  tempo?: Tempo;
  /** Go on for as many good reps as possible. */ most?: boolean;
  /** "Right arm only", when the user's body works one side. */ side?: string;
  /** The exercise is done on both sides, swapping halfway. */
  split?: boolean;
  weight?: number; unit?: Unit; tool?: Tool; seat?: Seat; atMax?: boolean; /** How to load the bar. */ plates?: string;
  round?: number; rounds?: number; station?: number; stations?: number; note?: string;
}
export interface Block { name: string; detail: string; kind: 'warm' | 'main' | 'cool' }
export interface Workout {
  id: string; title: string; focus: Focus; area: Area; format: string; why: string; minutes: number;
  blocks: Block[]; segments: Segment[]; seed: number;
}
export interface Request {
  focus: Focus; minutes: number; area: Area; format: string; level: Level; lowImpact: boolean;
  /** Furniture the user has: a bench and how it tilts, a chair, a stool. */
  seats: Seat[]; bar: boolean; dips: boolean; rings: boolean; straps: boolean; bike: boolean; rope: boolean; wheel: boolean; ball: boolean; dome: boolean; rack: boolean; land: boolean; belt: boolean; hack: boolean; hyper: boolean; ghd: boolean; band: boolean; /** The band can be fixed to a door or a post. */ anchor: boolean; /** Short bands that go around the legs. */ loop: boolean; step: boolean; rower?: boolean; tread?: boolean; ellip?: boolean; stairs?: boolean; airbike?: boolean; bag?: boolean; /** The heavy bag stands on the floor. */ stand?: boolean; jab?: boolean; dend?: boolean; speed?: boolean; kicks?: boolean;
  /** How often a workout uses an easier, harder or different version of a move: never, sometimes or often. */ vary?: 0 | 1 | 2;
  /** Do the cardio on this. */
  cardioOn?: Ride;
  /** Weights to use. Empty means bodyweight only. */
  sets: GearSet[];
  /** Allow bodyweight moves among the lifts. */
  mix: boolean; seed: number;
  /** Exercise ids from past sessions, newest session first. */
  recent?: string[][]; /** Every hand weight the user has, for the light part of a warm-up or cool-down, whatever the main work uses. */ hand?: GearSet[]; saved?: Record<string, Lift>; /** What the user works toward. */ goals?: Record<string, Goal>; /** Scales suggested weights the user has not set. */ start?: number; avoid?: string[]; phase?: Phase; tune?: Tune;
  /** Sore joints to go easy on. */ sore?: Sore; /** Reps added to counted sets as the user gets stronger. */ extra?: Record<string, number>;
  /** What the user's body can do. */ able?: Able; /** Advanced calisthenics may appear. */ skills?: boolean; /** Gentler while ill or recovering. */ ease?: Ease; /** Every move counts as open, to check equipment alone. */ any?: boolean;
  /** Leave out moves done on the floor. */ noFloor?: boolean; /** Every move of the main work uses weights, a machine or other equipment. `must` skips the check that there is enough of it. */ onlyGear?: boolean | 'must';
  /** Weights are for a warm-up or cool-down, so they stay below the minimum for main moves. */ below?: boolean;
  /** Body parts to work. Replaces `area` when set. */
  parts?: Part[];
}
/** A target weight and target reps for one exercise. */
export interface Goal { v?: number; u?: Unit; r?: number }
/** The user's own numbers. 0 leaves a value to the generator. */
export interface Tune { sets: number; reps: number; setRest: number; work: number; rest: number; ready: number; warm: boolean; cool: boolean;
  /** Add lighter weights to the warm-up or cool-down, at a percentage of the workout's own weights. */ warmLoad: boolean; coolLoad: boolean; /** No warm-up or cool-down move goes without a weight. */ always?: boolean; /** Main moves use at least this much, and light weights stay below it, as far as the user's equipment allows. */ least?: Lift; light: number; lightReps: number;
  /** Reps follow a set tempo. */ slow: boolean; tempo: Tempo; /** Seconds of work in each set. 0 keeps sets between 40 and 60 seconds. */ under: number }
export const AUTO: Tune = { sets: 0, reps: 0, setRest: 0, work: 0, rest: 0, ready: 10, warm: true, cool: true, warmLoad: false, coolLoad: false, light: 50, lightReps: 10, slow: false, tempo: NORMAL, under: 0 };
/** Week-by-week progression used by plans. */
export interface Phase { name: string; reps: number; rest: number; load: number }

export const FOCUS: Record<Focus, { name: string; blurb: string }> = {
  hiit: { name: 'HIIT', blurb: 'Hard intervals, full recovery' },
  strength: { name: 'Strength', blurb: 'Heavier sets with counted reps' },
  cardio: { name: 'Cardio', blurb: 'Heart rate up, no weights' },
  lean: { name: 'Lean out', blurb: 'Weights and cardio, short rests' },
  abs: { name: 'Abs', blurb: 'Core from every angle' },
  tempo: { name: 'Time under tension', blurb: 'Slow, controlled reps with set lowering, pause and lifting times' },
  mobility: { name: 'Mobility', blurb: 'Loosen up and stretch' },
  recovery: { name: 'Recovery', blurb: 'Very easy movement for tired or healing days' },
};
export const FORMATS: Record<Focus, { id: string; name: string; why: string }[]> = {
  hiit: [
    { id: 'stations', name: 'Station rounds', why: 'Timed stations in the style of studio circuit classes: 45 seconds on, 15 to move.' },
    { id: 'pods', name: 'Pods', why: 'Three exercises, three laps, then a new pod. Laps let you pace yourself and beat round one.' },
    { id: 'tabata', name: 'Tabata blocks', why: 'Eight rounds of 20 seconds on and 10 off, the protocol from Tabata’s 1996 study.' },
    { id: 'pyramid', name: 'Pyramid', why: 'Work climbs from 20 to 50 seconds and back down, so effort changes with every interval.' },
    { id: 'emom', name: 'Every minute', why: 'Finish the reps, rest for what is left of the minute. Faster work earns longer rest.' },
  ],
  strength: [
    { id: 'supersets', name: 'Supersets', why: 'Pairs that work opposite muscles, so one side rests while the other lifts.' },
    { id: 'straight', name: 'Straight sets', why: 'Three to four sets of one lift with full rest. The simplest way to lift heavier.' },
    { id: 'trisets', name: 'Tri-sets', why: 'Three lifts back to back, then a longer rest. More weekly sets in less time.' },
    { id: 'emom', name: 'Every minute', why: 'A set at the top of each minute keeps rest honest and the session moving.' },
    { id: 'skills', name: 'Calisthenics skills', why: 'Levers, planches, muscle-ups and the steps toward them. Few reps, short holds and full rests, so each try is a good one.' },
  ],
  cardio: [
    { id: 'zones', name: 'Base, push, all out', why: 'Effort zones like a treadmill class: settle in, push, then empty the tank.' },
    { id: 'fourbyfour', name: 'Four by four', why: 'Four-minute hard efforts with three easy minutes, a well-studied way to raise VO2 max.' },
    { id: 'tentwenty', name: '30-20-10', why: '30 seconds easy, 20 steady, 10 flat out, five times over.' },
    { id: 'flow', name: 'Steady flow', why: 'A new move every minute at a pace where you can still talk.' },
  ],
  lean: [
    { id: 'metcon', name: 'Lift and move', why: 'A weighted lift, then a cardio move. Lifting helps keep muscle while you lose fat.' },
    { id: 'density', name: 'Density supersets', why: 'Counted reps with short rests to fit more work into every minute.' },
    { id: 'pods', name: 'Pods', why: 'Lift, move, brace. Three laps each, then a new pod.' },
    { id: 'pyramid', name: 'Pyramid', why: 'Intervals climb and fall so you never settle into one effort.' },
  ],
  abs: [
    { id: 'circuit', name: 'Core circuit', why: 'Bracing, curling and twisting in turn, so every part of your core gets sets.' },
    { id: 'trisets', name: 'Core tri-sets', why: 'Three moves in a row, then a real rest so quality stays high.' },
    { id: 'tabata', name: 'Tabata core', why: 'Short 20-second bursts with 10 seconds off.' },
  ],
  tempo: [
    { id: 'slow', name: 'Slow sets', why: 'One lift at a time: three seconds down, one second still, two seconds up.' },
    { id: 'pairs', name: 'Slow supersets', why: 'Two lifts for opposite muscles at a steady tempo, so one side rests while the other works.' },
    { id: 'lower', name: 'Slow lowering', why: 'Five seconds down and one second up. Muscles can handle more on the way down.' },
    { id: 'ladder', name: 'Tempo ladder', why: 'Each set has its own tempo: slow lowering, then a long pause, then steady, then fast up.' },
    { id: 'circuit', name: 'Slow circuit', why: 'Stations on the clock at a set tempo. It works well with light weights or none.' },
  ],
  mobility: [{ id: 'flow', name: 'Stretch flow', why: 'Slow moves first, then held stretches for the areas that tighten most.' }],
  recovery: [
    { id: 'easy', name: 'Easy movement', why: 'Light moves at an effort where you could chat the whole time. Easy movement keeps blood flowing without adding to your fatigue.' },
    { id: 'joints', name: 'Joint by joint', why: 'Slow circles, reaches and gentle strength from neck to ankles, then long stretches.' },
    { id: 'breathe', name: 'Breathe and stretch', why: 'A few easy moves, then longer holds and slow breathing.' },
  ],
};
export const AREAS: Record<Area, string> = { full: 'Full body', upper: 'Upper body', lower: 'Lower body', push: 'Push', pull: 'Pull' };
export const ZONES: Record<Zone, { name: string; rpe: string }> = {
  easy: { name: 'Easy', rpe: 'Effort 3 of 10' }, base: { name: 'Base', rpe: 'Effort 5 of 10, you can talk' },
  push: { name: 'Push', rpe: 'Effort 7 of 10, short phrases only' }, max: { name: 'All out', rpe: 'Effort 9 of 10' }, lift: { name: 'Lift', rpe: 'Stop with 2 good reps left' },
};

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const AREA_PATTERNS: Record<Area, Pattern[]> = {
  full: ['squat', 'hinge', 'lunge', 'push', 'press', 'pull', 'arms', 'full', 'core', 'cardio'],
  upper: ['push', 'press', 'pull', 'arms', 'core'], lower: ['squat', 'hinge', 'lunge', 'core'],
  push: ['push', 'press', 'arms', 'core'], pull: ['pull', 'arms', 'hinge', 'core'],
};
const areaOk = (e: Exercise, a: Area) => {
  if (!AREA_PATTERNS[a].includes(e.pattern)) return false;
  if (e.pattern === 'arms' && a === 'push') return e.muscles.includes('triceps');
  if (e.pattern === 'arms' && a === 'pull') return e.muscles.includes('biceps');
  return true;
};
/** Pattern order for each area, so consecutive picks work different muscles. */
const ORDER: Record<Area, Pattern[]> = {
  full: ['squat', 'push', 'hinge', 'pull', 'lunge', 'press', 'full', 'arms', 'core'],
  upper: ['push', 'pull', 'press', 'pull', 'arms', 'push', 'arms', 'core'],
  lower: ['squat', 'hinge', 'lunge', 'hinge', 'squat', 'lunge', 'core'],
  push: ['push', 'press', 'arms', 'push', 'press', 'core'], pull: ['pull', 'arms', 'pull', 'hinge', 'arms', 'core'],
};
const pairs: Partial<Record<Pattern, Pattern[]>> = {
  squat: ['pull', 'push', 'hinge', 'core'], hinge: ['push', 'press', 'squat', 'core'], lunge: ['pull', 'press', 'hinge', 'core'],
  push: ['pull', 'squat', 'core', 'arms'], press: ['pull', 'lunge', 'core', 'arms'], pull: ['push', 'press', 'arms', 'core'], arms: ['arms', 'pull', 'push', 'core'], full: ['core', 'arms'], core: ['press', 'pull', 'squat'],
};
export const repSeconds = (e: Exercise) => cycle(e.frames) / e.repsPerCycle;
const weighted = (e: Exercise) => !!e.db || !!e.station || !!e.bb || !!e.plates;
/** Strap moves work on rings too. A machine station is checked through its weight stack. */
const FIXED = new Set(['front', 'high', 'low', 'side', 'behind']);
const rigOk = (e: Exercise, r: Request) => !e.rig || e.rig === 'gym' || e.rig === 'mach' || e.rig === 'cable' || e.rig === 'smith' || e.rig === 'wall' || (e.rig === 'bag' ? !!(r.bag || r.stand) && (e.on !== 'feet' || !!r.kicks) : e.rig === 'band' ? (e.band === 'knees' || e.band === 'ankles' ? r.loop : r.band && (r.anchor || !FIXED.has(e.band!))) : r[e.rig]) || (e.rig === 'straps' && r.rings);
const BENCHES = new Set<Seat>(['bench', 'incline', 'decline']);
const seatOk = (e: Exercise, r: Request) => !e.seat || e.seat.some((s) => r.seats.includes(s));
/** Moves this person can be given at all: ones that suit their body, and advanced calisthenics only when asked for. Moves made for other bodies join recovery workouts. */
const open = (e: Exercise, r: Request) => { if (r.any) return true; if (r.noFloor && onFloor(e)) return false; const a = r.able ?? ABLE, rec = r.focus === 'recovery'; if (e.skill) return plain(a) && (r.format === 'skills' || (!!r.skills && (r.focus === 'strength' || r.focus === 'abs'))); if (plain(a)) return !e.own || e.own.includes('all') || (rec && e.own.includes('rehab')); return !!fitTo(e, a); };
const primary = (e: Exercise) => e.muscles[0];

export class Builder {
  segs: Segment[] = []; blocks: Block[] = []; used = new Map<string, number>(); last?: Muscle;
  rand: () => number; readonly r: Request;
  /** Every move that this person can be given. */ readonly all: Exercise[]; private ids: Set<string>;
  constructor(r: Request) { /* Easy movement needs at least a seat. */ if (r.focus === 'recovery' && !r.seats.length) r = { ...r, seats: ['chair'] }; if (r.recent) r = { ...r, recent: r.recent.map((l) => l.map(plainId)) }; /* An illness lowers weights on purpose, so the minimum waits. */ r = { ...r, sets: bounded(r.sets, r.ease && !r.below ? undefined : r.tune?.least, r.below) }; this.r = r; this.rand = rng(r.seed); this.all = EXERCISES.filter((e) => open(e, r)); this.ids = new Set(this.all.map((e) => e.id)); this.geared = this.enough(); this.settle(r); }
  /** Only moves with equipment. Off when the user asked for it but owns too little for this kind of workout. */ readonly geared: boolean;
  private enough() {
    const r = this.r; if (!r.onlyGear || r.any || r.focus === 'mobility' || r.focus === 'recovery') return false; if (r.onlyGear === 'must') return true;
    const l = this.all.filter((e) => e.pattern !== 'mobility' && this.uses(e) && this.can(e)); return (r.focus === 'abs' ? l.filter((e) => e.tags.includes('core')) : r.focus === 'cardio' ? l.filter((e) => e.tags.includes('cardio') || e.tags.includes('hiit')) : l).length >= (r.focus === 'cardio' ? 1 : 3);
  }
  /** Needs equipment that the user has: a weight, a machine, a bench, a band, a bar and so on. Walls and chairs do not count. */
  uses(e: Exercise) { return weighted(e) ? this.loadable(e) : (!!e.rig && e.rig !== 'wall') || !!e.seat?.some((s) => BENCHES.has(s) && this.r.seats.includes(s)); }
  /** `can`, and with equipment when the user wants only that. */ suits(e: Exercise) { return this.can(e) && (!this.geared || this.uses(e)); }
  has(id: string) { return this.ids.has(id); }
  /** Done on both sides, and this person can do both. */
  two(e: Exercise) { return e.sides === 'each' && !(this.r.able && fitTo(e, this.r.able)?.side); }
  side(e: Exercise): Partial<Segment> { const t = this.r.able && sideText(e, this.r.able); return t ? { side: t } : {}; }
  get total() { return this.segs.reduce((a, s) => a + s.sec, 0); }

  private ok(e: Exercise) { if (this.geared && !this.uses(e)) return false; if (this.r.focus === 'tempo' && !e.hold && e.pattern !== 'mobility' && e.pattern !== 'cardio' && !canTempo(e)) return false; return !this.skip.has(e.rig) && !(this.r.level === 2 && e.level === 3 && this.rand() < 0.6) && this.can(e); }
  /** Cardio stays on one machine and one bag a workout, so nobody changes machines every minute. */
  private skip = new Set<Rig | undefined>();
  private settle(r: Request) {
    if (r.any) return; const rand = rng(r.seed ^ 0x5bd1e995), mine = this.all.filter((e) => this.can(e));
    for (const set of [RIDES, HITS]) { const own = [...new Set(mine.filter((e) => set.has(e.rig)).map((e) => e.rig))]; const chosen = r.cardioOn && r.cardioOn !== 'box' && set.has(r.cardioOn) ? r.cardioOn : own[Math.floor(rand() * own.length)]; if (own.length > 1) for (const x of own) if (x !== chosen) this.skip.add(x); }
  }
  /** Suits the user's level and equipment. */
  can(e: Exercise, /** Any owned weight will do, even a heavy one. */ heavy = false) {
    const r = this.r;
    if (!this.ids.has(plainId(e.id)) || (e.of && !open(e, r)) || e.level > r.level + (r.level === 1 ? 0 : 1)) return false;
    if ((r.lowImpact || r.ease) && e.impact) return false; if (r.ease && !r.any && e.level > 2) return false;
    if (!seatOk(e, r) || !rigOk(e, r)) return false;
    if (r.avoid?.includes(e.id) || (e.of && r.avoid?.includes(e.of)) || !kind(e, r.sore)) return false;
    return !weighted(e) || (!heavy && bodyweightOk(e)) || (heavy ? !!lightest(e, this.r.sets) : this.loadable(e));
  }
  /** The weights to choose from. With dumbbells and kettlebells that both fit, moves take turns, so everything the user picked gets used. */
  handy(e: Exercise): GearSet[] {
    const { sets } = this.r; if (!e.db || e.kb !== 'ok' || e.db === 'swing') return sets; const l = within(e, sets).map((x) => x.s), kb = l.filter((s) => KINDS[s.kind].tool === 'kb'); if (!kb.length || kb.length === l.length) return sets;
    let h = this.r.seed | 0; for (const c of e.of ?? e.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const pool = (h >>> 13) & 1 ? kb : l.filter((s) => !kb.includes(s)), at = (x: GearSet[]) => chooseWeight(e, x, this.r.level, this.start(e), this.saved(e)), a = at(pool), b = at(l);
    return a && b && Math.abs(Math.log(inLb(a.weight, a.unit) / inLb(b.weight, b.unit))) < 0.23 ? pool : sets;
  }
  loadable(e: Exercise) { return !!chooseWeight(e, this.r.sets, this.r.level, this.start(e), this.saved(e)); }
  /** What the user last lifted. A version that is new to them starts from its plain move. */
  private saved(e: Exercise): Lift | undefined { const own = this.r.saved?.[e.id], from = e.of && !own ? this.r.saved?.[e.of] : undefined; return own ?? (from && e.load && rootOf(e).load ? { v: from.v * (e.load / rootOf(e).load!), u: from.u } : undefined); }
  private start(e: Exercise) { return this.saved(e) ? 1 : this.r.start ?? 1; }
  /** Weighted random pick. Recent and already used exercises are strongly discouraged. */
  pick(filter: (e: Exercise) => boolean, opt: { loaded?: number } = {}): Exercise {
    let pool = this.all.filter((e) => this.ok(e) && filter(e));
    const own = this.r.cardioOn && pool.filter((e) => (this.r.cardioOn === 'box' ? HITS.has(e.rig) : e.rig === this.r.cardioOn)); if (own && own.length) pool = own;
    const bare = (e: Exercise) => !weighted(e) && (!e.seat || (!!e.own && seatOk(e, this.r))) && !e.rig && !((this.r.lowImpact || this.r.ease) && e.impact) && kind(e, this.r.sore);
    if (!pool.length && this.geared) {
      // Nothing with equipment does exactly this job, so the nearest lift or machine stands in.
      const { focus, area, parts } = this.r, l = this.all.filter((e) => this.suits(e) && !this.skip.has(e.rig) && !e.hold && e.pattern !== 'mobility'), quick = focus === 'hiit' || focus === 'cardio' || focus === 'lean', tag = (e: Exercise) => e.tags.includes(quick ? 'hiit' : 'str');
      const aim = (e: Exercise) => (parts?.length && AIMED.includes(focus) ? hits(e.muscles, parts) : areaOk(e, focus === 'strength' || focus === 'lean' || focus === 'tempo' ? area : 'full')); pool = [(e: Exercise) => aim(e) && tag(e), aim, tag, () => true].map((t) => l.filter(t)).find((x) => x.length) ?? [];
    }
    if (!pool.length) pool = this.all.filter((e) => bare(e) && e.level === 1 && filter(e));
    if (!pool.length) pool = this.all.filter((e) => bare(e) && e.level === 1 && !e.impact && !e.hold && e.tags.includes('hiit'));
    // Several sore joints can rule out nearly everything, but marching and easy floor work remain.
    if (!pool.length) pool = this.all.filter((e) => bare(e) && e.level < 3 && e.pattern !== 'mobility');
    // With very many sore spots, the gentlest moves for them stand in.
    if (!pool.length) { const l = this.all.filter((e) => !weighted(e) && (!e.seat || !!e.own) && !e.rig && e.level === 1 && !((this.r.lowImpact || this.r.ease) && e.impact)), low = Math.min(...l.map((e) => ache(e, this.r.sore))); pool = l.filter((e) => ache(e, this.r.sore) === low); }
    // A body that suits few moves gets the nearest of those, never a move that does not suit it.
    if (!pool.length) pool = this.all.filter((e) => (!e.rig || rigOk(e, this.r)) && (!weighted(e) || this.loadable(e)) && seatOk(e, this.r)); if (!pool.length) pool = this.all;
    if (!this.r.mix && opt.loaded! >= 4) { const db = pool.filter((e) => this.loadable(e)); if (db.length) pool = db; }
    const least = Math.min(...pool.map((e) => this.used.get(e.id) ?? 0));
    pool = pool.filter((e) => (this.used.get(e.id) ?? 0) === least);
    const score = pool.map((e) => {
      let s = 1;
      const ago = this.r.recent?.findIndex((l) => l.includes(e.id)) ?? -1;
      if (ago >= 0) s *= [0.06, 0.2, 0.4, 0.65][ago] ?? 0.85;
      if (this.last && primary(e) === this.last) s *= 0.25;
      // Calf raises belong in a session, but seldom as one of its main lifts.
      if (opt.loaded === 6 && primary(e) === 'calves' && !this.r.parts?.length) s *= 0.3;
      if (e.skill) s *= 3;
      if (opt.loaded && weighted(e) && this.loadable(e)) s *= opt.loaded;
      return s;
    });
    let t = this.rand() * score.reduce((a, b) => a + b, 0), i = 0;
    while (i < pool.length - 1 && (t -= score[i]) > 0) i++;
    const e = pool[i];
    this.used.set(e.id, (this.used.get(e.id) ?? 0) + 1); this.last = primary(e);
    return this.vary(e);
  }
  /** Sometimes a version of the move instead: easier for beginners, harder for people who are used to it. */
  vary(e: Exercise): Exercise {
    const r = this.r, often = r.vary ?? 0; if (!often || e.of || e.skill || r.any || this.tempo || ['tempo', 'recovery', 'mobility'].includes(r.focus)) return e;
    if (this.rand() > (often === 2 ? 0.7 : 0.3)) return e; const each = (x: Exercise) => x.sides === 'each';
    const l = familyOf(e).filter((v) => v.auto && !!v.hold === !!e.hold && each(v) === each(e) && this.suits(v) && (v.way !== 'harder' || (r.level > 1 && !r.ease)) && (v.way !== 'easier' || r.level < 3 || !!r.ease) && (!weighted(e) || weighted(v)) && (repSeconds(v) <= 7)); if (!l.length) return e;
    const w = l.map((v) => (v.way === 'easier' ? (r.level === 1 || r.ease ? 3 : 0.4) : v.way === 'harder' ? r.level - 1 : 1.5)); let t = this.rand() * w.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (t -= w[i]) > 0) i++; return l[i];
  }
  many(n: number, order: Pattern[], tag: Tag | Tag[], opt: { loaded?: number } = {}) {
    const tags = Array.isArray(tag) ? tag : [tag], off = Math.floor(this.rand() * Math.min(order.length, 3));
    return Array.from({ length: n }, (_, i) => {
      const p = order[(i + off) % order.length];
      const has = this.all.some((e) => e.pattern === p && e.tags.some((t) => tags.includes(t)) && this.ok(e));
      return this.pick((e) => e.tags.some((t) => tags.includes(t)) && (has ? e.pattern === p : areaOk(e, this.r.area)) && !(e.hold && !tags.includes('core')), opt);
    });
  }
  /** The next exercise for each chosen body part in turn. Helpers join only when a part has few moves of its own. */
  private turn = 0;
  aimed(parts: Part[], tags: Tag[], loaded = 1.5) {
    const p = [parts[this.turn++ % parts.length]], fits = (e: Exercise) => e.pattern !== 'mobility' && !e.hold, tag = (e: Exercise) => e.tags.some((t) => tags.includes(t));
    const main = (e: Exercise) => fits(e) && hits(e.muscles, p), tests = [(e: Exercise) => main(e) && tag(e), main, (e: Exercise) => main(e) || (fits(e) && hits(e.also, p))];
    const test = tests.find((t) => this.all.filter((e) => t(e) && this.suits(e)).length >= 3) ?? tests[2];
    return this.pick(test, { loaded });
  }
  weight(e: Exercise, factor: number): Partial<Segment> { const seat = e.seat?.find((s) => this.r.seats.includes(s)); return { ...this.load(e, factor), ...(seat ? { seat } : {}), ...this.side(e) }; }
  private load(e: Exercise, factor: number): Partial<Segment> {
    if (!weighted(e)) return e.rig === 'straps' && !this.r.straps ? { tool: 'rings' } : e.rig === 'bag' && !this.r.bag ? { tool: 'stand' } : {};
    const pick = (f: number) => chooseWeight(e, this.handy(e), this.r.level, f * this.start(e), this.saved(e));
    // A light week can fall below the lightest bar. The lightest weight that works is still better than none.
    return pick(factor * (this.r.phase?.load ?? 1) * ((this.r.ease?.weight ?? 100) / 100)) ?? pick(1) ?? {};
  }
  /** A few easy reps of a lift at a share of its working weight. Null when nothing owned is light enough. */
  light(e: Exercise, from: Lift, pct: number, reps: number, max: number): Segment | null {
    const c = chooseWeight(e, this.handy(e), this.r.level, pct, from); if (!c || inLb(c.weight, c.unit) >= inLb(from.v, from.u) * 0.9) return null;
    const tempo = repSeconds(e), side = this.two(e) ? 2 : 1; let n = Math.min(reps, Math.floor((max - 4 * side) / (tempo * side))); if (e.sides === 'alternating') n = Math.floor(n / 2) * 2; if (n < 4) return null;
    const seat = e.seat?.find((s) => this.r.seats.includes(s));
    return { kind: 'warm', sec: Math.ceil(n * side * tempo) + 4 * side, ex: e.id, block: 0, zone: 'easy', goal: 'required', reps: n * side, repSec: tempo, split: side === 2, ...c, atMax: undefined, ...(seat ? { seat } : {}), ...this.side(e) };
  }
  block(name: string, detail: string, kind: Block['kind'] = 'main') { this.blocks.push({ name, detail, kind }); return this.blocks.length - 1; }

  /** The tempo a move follows in this workout, if any. */
  tempo?: Tempo;
  pace(e: Exercise): Tempo | undefined { const t = this.r.tune; return (this.r.focus === 'tempo' || t?.slow) && canTempo(e) ? this.tempo ?? t?.tempo ?? NORMAL : undefined; }
  /** Work on the clock. Reps are a goal, not a limit. */
  timed(e: Exercise, sec: number, zone: Zone, extra: Partial<Segment> = {}): Segment {
    const base: Segment = { kind: 'work', sec, ex: e.id, block: this.blocks.length - 1, zone, split: this.two(e), ...this.weight(e, e.pattern === 'arms' || e.pattern === 'press' ? 0.8 : 0.7), ...extra };
    if (e.hold) return { ...base, goal: 'hold', ...(e.top ? { note: `Hold up to ${e.top} s, then try again` } : {}) };
    const slow = base.kind === 'work' && zone !== 'easy' ? this.pace(e) : undefined;
    if (slow) { const t = repTime(slow), n = Math.max(1, Math.floor((this.two(e) ? sec / 2 : sec) / t)); return { ...base, ...this.weight(e, 0.7 * lighten(slow)), ...extra, goal: 'optional', reps: this.two(e) ? n * 2 : n, repSec: t, tempo: slow }; }
    // Loaded lifts are animated at strength tempo, so timed work runs them a little quicker.
    const speed = (e.tags.includes('str') && weighted(e) ? 1.3 : 1) * { easy: 0.8, base: 0.9, push: 1, max: 1.08, lift: 1 }[zone] * { 1: 0.8, 2: 0.92, 3: 1.05 }[this.r.level];
    // Nobody counts very fast feet, so those run on the clock alone.
    if (repSeconds(e) < 0.3 || RIDES.has(e.rig) || e.rig === 'speed') return { ...base, goal: 'time' };
    let reps = Math.max(2, Math.min(e.top ? e.top * (this.two(e) ? 2 : 1) : 999, Math.floor((sec * speed) / repSeconds(e))));
    if (e.sides === 'alternating' || this.two(e)) reps = Math.max(2, Math.floor(reps / 2) * 2);
    return { ...base, goal: 'optional', reps, repSec: sec / reps };
  }
  /** A counted set. The segment lasts as long as the reps need, plus a few seconds to settle. */
  counted(e: Exercise, reps: number, zone: Zone, extra: Partial<Segment> = {}, sec?: number): Segment {
    if (e.hold) return { ...this.timed(e, sec ?? (e.top ? e.top * (this.two(e) ? 2 : 1) + 5 : 35), zone, extra), ...(e.top && !sec ? { note: undefined } : {}) };
    const slow = this.pace(e), tempo = slow ? repTime(slow) : repSeconds(e), mine = this.r.goals?.[e.id]?.r, quick = tempo < 1.3 && !mine; let n = mine ?? (quick ? Math.round((reps * 1.8) / 2) * 2 : reps); if (!mine && !this.r.tune?.reps) n = Math.max(4, n + (this.r.extra?.[e.id] ?? 0));
    if (e.top && !mine) n = Math.min(n, e.top);
    // Time under tension decides how many slow reps make a set, unless the user chose the reps.
    if (slow && !mine && !this.r.tune?.reps) { const u = this.r.tune?.under ?? 0; n = u ? Math.max(1, Math.round(u / tempo)) : Math.max(this.r.focus === 'tempo' ? Math.min(20, Math.ceil(40 / tempo)) : 2, Math.min(n, Math.floor(60 / tempo))); }
    if (sec) n = Math.max(1, Math.min(n, Math.floor((sec - (this.two(e) ? 8 : 4)) / tempo / (this.two(e) ? 2 : 1))));
    const count = e.sides === 'both' || (e.sides === 'each' && !this.two(e)) ? n : this.two(e) ? n * 2 : mine ? n : Math.max(slow ? 2 : 8, Math.round(n / 2) * 2);
    const need = Math.ceil(count * tempo) + (this.two(e) ? 8 : 4);
    return { kind: 'work', sec: sec ?? need, ex: e.id, block: this.blocks.length - 1, zone, goal: 'required', reps: count, repSec: tempo, split: this.two(e), ...this.weight(e, slow ? lighten(slow) : 1), ...(slow ? { tempo: slow } : {}), ...extra };
  }
  rest(sec: number, extra: Partial<Segment> = {}): Segment { return { kind: 'rest', sec: Math.round(sec), block: this.blocks.length - 1, ...extra }; }
  push(...s: Segment[]) { this.segs.push(...s); }
}
/** Dumbbell moves that are still good exercises with empty hands. */
const FREE = new Set(['sumo-squat', 'db-reverse-lunge', 'split-squat', 'bulgarian', 'step-up', 'sl-rdl', 'renegade-row', 'russian-twist', 'suitcase-march', 'hip-thrust', 'calf-raise', 'sl-calf-raise', 'sumo-calf-raise', 'seated-calf', 'reverse-hyper', 'hack-squat', 'hack-narrow', 'hack-calf']);
const bodyweightOk = (e: Exercise) => FREE.has(e.id) && e.id !== 'renegade-row' && e.id !== 'suitcase-march';

const BARE = { weight: undefined, unit: undefined, tool: undefined, atMax: undefined, plates: undefined };
const WARM_FLOW = ['march', 'arm-circle', 'squat', 'step-jack', 'torso-twist', 'good-morning', 'reverse-lunge', 'inchworm', 'boxer', 'worlds-greatest', 'standing-crunch', 'glute-bridge', 'leg-swing', 'cat-cow'];
const COOL = ['hamstring-stretch', 'quad-stretch', 'childs-pose', 'chest-opener', 'figure-four', 'down-dog', 'shoulder-stretch', 'cobra', 'hip-flexor', 'butterfly', 'calf-stretch', 'seated-twist'];

const gentle = (e: Exercise) => e.level === 1 && !e.impact && !e.db && !e.bb && !e.station && (!e.rig || e.rig === 'wall') && !e.skill;
/** Warm-up moves, and stretches for the end. A body with needs of its own gets the ones made for it too. */
function flowOf(b: Builder) { const l = WARM_FLOW.filter((i) => b.has(i)); return plain(b.r.able ?? ABLE) ? l : [...l, ...b.all.filter((e) => e.own && !e.hold && gentle(e) && b.can(e) && !l.includes(e.id) && (e.pattern === 'mobility' || e.pattern === 'cardio' || e.tags.includes('warm'))).map((e) => e.id)]; }
function coolOf(b: Builder) { const l = COOL.filter((i) => b.has(i)); return plain(b.r.able ?? ABLE) ? l : [...l, ...b.all.filter((e) => e.own && e.hold && e.pattern === 'mobility' && gentle(e) && b.can(e) && !l.includes(e.id)).map((e) => e.id)]; }
function sample(ids: string[], n: number, b: Builder) {
  const pool = ids.filter((i) => !(b.r.lowImpact && BY_ID[i].impact) && kind(BY_ID[i], b.r.sore)), out: string[] = [];
  while (out.length < n) { if (!pool.length) return out.length || !n || !ids.length ? out : [[...ids].sort((x, y) => ache(BY_ID[x], b.r.sore) - ache(BY_ID[y], b.r.sore))[0]]; const i = Math.floor(b.rand() * pool.length); out.push(pool.splice(i, 1)[0]); }
  return out;
}
function split(total: number, n: number) { const a = Math.floor(total / n); return Array.from({ length: n }, (_, i) => a + (i < total - a * n ? 1 : 0)); }

/** Largest block of stations and rounds that fits the budget. */
function fit(budget: number, st: [number, number], rd: [number, number], work: number, rest: number, change: number) {
  let best = { s: 0, r: 0, t: 0 };
  for (let r = rd[0]; r <= rd[1]; r++) for (let s = st[0]; s <= st[1]; s++) { const t = s * r * (work + rest) - rest + change; if (t <= budget && t > best.t) best = { s, r, t }; }
  return best;
}

const WARM_LOAD = ['wt-march', 'wt-twist', 'wt-raise', 'wt-reach', 'wt-step', 'db-good-morning', 'wt-knee-curl', 'wt-lunge', 'wt-row-open', 'calf-raise', 'wt-punch', 'wt-bridge'];
const COOL_LOAD = ['wt-hinge-hold', 'wt-squat-hold', 'wt-calf-hold', 'wt-side-hold', 'wt-hip-hold', 'wt-fold-hold', 'wt-chest-hold', 'wt-lat-hold'];
const EASY = new Set([...WARM_LOAD, ...COOL_LOAD]);
const several = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** A light weight for an easy move or a stretch, or null when nothing owned is light enough. */
function lightly(b: Builder, e: Exercise): Partial<Segment> | null {
  const { level } = b.r, to = e.load! * (0.5 + (b.r.tune ?? AUTO).light / 100) * { 1: 0.8, 2: 1, 3: 1.2 }[level], c = chooseWeight(e, b.handy(e), level, 1, { v: to, u: 'lb' });
  return c && inLb(c.weight, c.unit) <= Math.max(e.load! * 1.6, to * 1.35) ? { ...c, atMax: undefined } : null;
}
/** Below the minimum for main moves, or there is no minimum. */
const under = (r: Request, c: Partial<Segment>) => !r.tune?.least || inLb(c.weight!, c.unit!) < inLb(r.tune.least.v, r.tune.least.u) - 1e-6;
/** Keeps the weights below the minimum, unless the user's equipment has none for any of these. */
const prefer = <T,>(r: Request, m: Map<T, Partial<Segment>>) => { const l = [...m].filter(([, c]) => under(r, c)); return l.length ? new Map(l) : m; };
/** The lightest weight owned, for a move that must have one. */
const least = (b: Builder, e: Exercise): Partial<Segment> | null => { const c = lightest(e, b.r.sets); return c && { ...c, atMax: undefined }; };
const heft = (e: Exercise, c: Partial<Segment>) => inLb(c.weight!, c.unit!) / e.load!;
/** Lifts that can stand in when the user has only a barbell or machines. */
const STAND_IN = ['bb-rdl', 'bb-row', 'bb-good-morning', 'bb-squat', 'bb-curl', 'gym-row', 'gym-pulldown', 'gym-press', 'gym-extension', 'gym-curl', 'cable-row', 'cable-press', 'cable-curl', 'cable-fly'];
/** Easy moves and the weight for each, so that none goes without. Good fits come first, then moves whose lightest weight is a little much, then light sets of lifts. */
function weighed(b: Builder, ids: string[], used: string[], want = 4): Map<string, Partial<Segment>> {
  const out = new Map<string, Partial<Segment>>(), l = ids.map((i) => BY_ID[i]);
  for (const e of l) { const c = b.can(e) && lightly(b, e); if (c) out.set(e.id, c); }
  const rest = (from: Exercise[]) => from.filter((e) => !out.has(e.id) && e.load && b.can(e, true)).map((e) => [e, least(b, e)!] as const).filter(([, c]) => c).sort((x, y) => heft(...x) - heft(...y));
  if (out.size < want) for (const [e, c] of rest(l)) if (out.size < want && (heft(e, c) <= 2.5 || !out.size)) out.set(e.id, c);
  if (!out.size) for (const [e, c] of rest([...new Set([...used, ...STAND_IN])].filter((i) => BY_ID[i]).map((i) => BY_ID[i]).filter((e) => e.level < 3 && !e.impact && !e.tags.includes('pow')))) if (out.size < want) out.set(e.id, c);
  return prefer(b.r, out);
}
/** Warm-ups and cool-downs for some work. They add their segments to `segs`. */
export function ends(b: Builder, work: Segment[], segs: Segment[], w: number) {
  const r = b.r, tn = r.tune ?? AUTO, FLOW = flowOf(b), CALM = coolOf(b);
  /** Lifts from this workout, or a few basics when it has none, done lighter. */
  function lighter(n: number, max: number, reps: number) {
    const own = [...new Map(work.filter((s) => s.weight !== undefined && s.kind === 'work').map((s) => [s.ex!, { v: s.weight!, u: s.unit ?? 'lb' as const }])).entries()], out: Segment[] = [];
    if (!own.length) for (const id of ['goblet-squat', 'rdl', 'one-arm-row', 'shoulder-press', 'bb-rdl', 'bb-row']) { const c = b.can(BY_ID[id]) && chooseWeight(BY_ID[id], b.handy(BY_ID[id]), r.level, 1, r.saved?.[id]); if (c) own.push([id, { v: c.weight, u: c.unit }]); }
    for (const pass of [under, () => true]) { let room = max; for (const [id, v] of own) { if (out.length >= n) break; const s = (tn.least ? lb : b).light(BY_ID[id], v, tn.light / 100, reps, room); if (s && pass(r, s) && !BY_ID[id].tags.includes('pow')) { out.push(s); room -= s.sec; } } if (out.length) break; }
    return out;
  }
  // A machine or barbell day still has the light weights on the shelf.
  const more = (r.hand ?? []).filter((s) => !r.sets.some((x) => x.id === s.id) && KINDS[s.kind].tool !== 'bb' && KINDS[s.kind].tool !== 'stack'), lb = more.length || tn.least ? new Builder({ ...r, sets: [...r.sets, ...more], below: true }) : b;
  /** Easy moves with a light weight in hand. The list gives the weight for 50%, and nothing much heavier will do. A move from the main work is left out, or it could be heavier here than there. */
  function loaded(ids: string[]) {
    const out = new Map<string, Partial<Segment>>();
    for (const id of ids) { const e = BY_ID[id]; if (!lb.can(e) || work.some((s) => s.ex === id && s.weight !== undefined)) continue; const c = lightly(lb, e); if (c) out.set(id, c); }
    return prefer(r, out);
  }
  const used = work.filter((s) => s.weight !== undefined).map((s) => s.ex!), hold = (ids: string[], on: boolean) => { const l = on || tn.always ? loaded(ids) : new Map<string, Partial<Segment>>(); return tn.always && l.size < 4 ? weighed(lb, ids, used) : l; };
  function warmUp(all: number) {
    const held = hold(WARM_LOAD, tn.warmLoad), lifts = tn.warmLoad || tn.always ? lighter(4, Math.min(all * (held.size > 1 ? 0.45 : 0.6), all - 30), tn.lightReps) : [], warm = all - lifts.reduce((a, s) => a + s.sec, 0);
    let wn = Math.max(warm < 60 ? 1 : 2, Math.min(9, Math.round(warm / 38))); if (held.size > 1 || (tn.always && held.size)) wn = Math.min(wn, held.size);
    const got = sample([...held.keys()], Math.min(wn, held.size), b), flow = got.length ? WARM_LOAD : FLOW, mv = [...got.sort((x, y) => flow.indexOf(x) - flow.indexOf(y)), ...(got.length < wn ? sample(FLOW, wn - got.length, b).sort((x, y) => FLOW.indexOf(x) - FLOW.indexOf(y)) : [])];
    const every = mv.length + lifts.length; b.blocks[w].detail = `${mv.length} easy ${mv.length > 1 ? 'moves' : 'move'}${got.length === mv.length ? ' with light weights' : ''}${lifts.length ? `, then ${several(lifts.length, 'light set')}` : ''}`;
    split(warm, mv.length).forEach((sec, i) => segs.push({ ...b.timed(BY_ID[mv[i]], sec, 'easy'), ...BARE, ...held.get(mv[i]), kind: 'warm', block: w, station: i + 1, stations: every }));
    lifts.forEach((s, i) => segs.push({ ...s, block: w, station: mv.length + i + 1, stations: every }));
  }
  function coolDown(all: number) {
    const held = hold(COOL_LOAD, tn.coolLoad), lifts = tn.coolLoad || tn.always ? lighter(all >= 150 ? 2 : 1, Math.min(all * 0.5, all - 30), tn.lightReps).map((s) => ({ ...s, kind: 'cool' as const })) : [], cool = all - lifts.reduce((a, s) => a + s.sec, 0);
    const hit = new Set(work.flatMap((s) => (s.ex ? BY_ID[s.ex].muscles : []))), near = (l: string[]) => sample(l, l.length, b).sort((x, y) => Number(BY_ID[y].muscles.some((m) => hit.has(m))) - Number(BY_ID[x].muscles.some((m) => hit.has(m))));
    const order = [...near([...held.keys()]), ...near(CALM)];
    let cn = Math.max(1, Math.min(6, order.length, Math.round(cool / 45))); if (held.size > 1 || (tn.always && held.size)) cn = Math.min(cn, held.size); // Fewer, longer stretches, so that each has its weight.
    const c = b.block('Cool-down', `${lifts.length ? `${several(lifts.length, 'light set')}, then ` : ''}${order.slice(0, cn).every((i) => BY_ID[i].hold) ? several(cn, 'stretch', 'stretches') : several(cn, 'easy move')}${held.size >= cn ? ' with light weights' : ''}`, 'cool'), every = cn + lifts.length;
    lifts.forEach((s, i) => segs.push({ ...s, block: c, station: i + 1, stations: every }));
    split(cool, cn).forEach((sec, i) => segs.push({ ...b.timed(BY_ID[order[i]], sec, 'easy'), ...BARE, ...held.get(order[i]), kind: 'cool', block: c, station: lifts.length + i + 1, stations: every }));
  }
  return { warmUp, coolDown };
}

export function generate(r: Request): Workout {
  const b = new Builder(r), total = r.minutes * 60;
  const list = FORMATS[r.focus], some = list.filter((f) => f.id !== 'skills'), format = list.find((f) => f.id === r.format) ?? some[Math.floor(b.rand() * some.length)];
  const aim = AIMED.includes(r.focus) ? r.parts ?? [] : [], mob = r.focus === 'mobility' || r.focus === 'recovery', tn = r.tune ?? AUTO, hasWarm = !mob && tn.warm, hasCool = !mob && tn.cool;
  const warmLen = !hasWarm ? 0 : Math.round(Math.max(75, Math.min(300, total * 0.12)) / 15) * 15, coolLen = !hasCool ? 0 : Math.round(Math.max(45, Math.min(240, total * 0.08)) / 15) * 15;
  const READY = tn.ready, CHANGE = 45, main: () => void = () => run(b, format.id, total - READY - warmLen - coolLen, CHANGE);

  // The main work is built first so the warm-up and cool-down can absorb the leftover seconds.
  const w = b.block('Warm-up', '', 'warm'); main();
  const work = b.segs; b.segs = [];
  while (work.length && work[work.length - 1].kind === 'rest') work.pop();
  let spare = total - READY - work.reduce((a, s) => a + s.sec, 0);
  const segs: Segment[] = [{ kind: 'ready', sec: READY, block: hasWarm ? w : 1, ex: undefined }];
  const { warmUp, coolDown } = ends(b, work, segs, w);
  if (!mob && !(hasWarm && hasCool)) {
    // One end is switched off, so leftover seconds go into the rests, or into the work when there are none.
    const warm = hasWarm ? Math.min(spare, warmLen + 60) : 0, cool = hasCool ? Math.min(spare - warm, coolLen + 60) : 0, rests = work.filter((s) => s.kind === 'rest'), to = rests.length ? rests : work;
    split(spare - warm - cool, to.length).forEach((x, i) => { const s = to[i]; s.sec += x; if (s.goal === 'optional' && !s.tempo) s.repSec = s.sec / s.reps!; });
    if (warm) warmUp(warm); segs.push(...work); if (cool) coolDown(cool);
    if (!hasWarm) { b.blocks.shift(); segs.forEach((s) => s.block--); }
  } else if (!mob) {
    const cool = Math.max(45, Math.min(coolLen + Math.max(0, spare - warmLen - coolLen) * 0.4, 330) | 0), warm = spare - cool;
    warmUp(warm); segs.push(...work); coolDown(cool);
  } else {
    b.blocks.shift(); work.forEach((s) => s.block--); segs[0].block = 0;
    // Stretch the last holds to land exactly on time.
    const each = split(spare, work.length); work.forEach((s, i) => { s.sec += each[i]; if (s.reps) s.repSec = s.sec / s.reps; });
    segs.push(...work);
  }
  spare = total - segs.reduce((a, s) => a + s.sec, 0);
  segs[segs.length - 1].sec += spare;

  const area = aim.length ? 'full' : r.focus === 'strength' || r.focus === 'lean' || r.focus === 'tempo' ? r.area : 'full';
  return soften({
    id: `${r.focus}-${r.seed}`, title: `${aim.length ? `${aim.length > 3 ? 'Mixed' : partNames(aim)}: ` : ''}${titleFor(r, area, b.rand)}`, focus: r.focus, area, format: format.name, why: format.why, minutes: r.minutes,
    blocks: b.blocks, segments: segs, seed: r.seed,
  }, capOf(r.able ?? ABLE), r.ease);
}

const WORDS: Record<Focus, [string[], string[]]> = {
  hiit: [['Red Line', 'Flash Point', 'Full Tilt', 'Quick Fuse', 'Overdrive', 'Fast Lane', 'Spark'], ['Circuit', 'Rounds', 'Sprint', 'Intervals']],
  strength: [['Iron', 'Heavy', 'Solid', 'Bedrock', 'Power', 'Anchor', 'Forge'], ['Builder', 'Sets', 'Session', 'Hour']],
  cardio: [['Tempo', 'Runway', 'Second Wind', 'Open Road', 'Pulse', 'Headwind'], ['Climb', 'Drive', 'Run', 'Push']],
  lean: [['Slow Burn', 'Lean', 'Afterglow', 'Furnace', 'Kindling', 'Heat'], ['Circuit', 'Engine', 'Mix', 'Session']],
  abs: [['Centre', 'Core', 'Brace', 'Midline', 'Cinch'], ['Work', 'Circuit', 'Rounds', 'Lab']],
  tempo: [['Slow Hand', 'Deliberate', 'Under Load', 'Long Count', 'Steady', 'Patient'], ['Sets', 'Session', 'Count', 'Work']],
  mobility: [['Loose', 'Reset', 'Unwind', 'Long', 'Easy'], ['Flow', 'Stretch', 'Session']],
  recovery: [['Gentle', 'Soft', 'Slow Morning', 'Recharge', 'Light'], ['Recovery', 'Reset', 'Session', 'Day']],
};
function titleFor(r: Request, area: Area, rand: () => number) {
  const [a, c] = WORDS[r.focus], pick = (l: string[]) => l[Math.floor(rand() * l.length)];
  const second = pick(c.filter((x) => x !== 'Hour' || r.minutes === 60));
  const t = `${pick(a)} ${second}`;
  return area === 'full' ? t : `${AREAS[area]}: ${t}`;
}

function run(b: Builder, format: string, budget: number, CHANGE: number) {
  const r = b.r, f = r.focus, restMul = ({ 1: 1.25, 2: 1, 3: 0.85 }[r.level]) * (r.phase?.rest ?? 1) * (r.minutes <= 15 ? 0.7 : 1);
  const tn = r.tune ?? AUTO;
  const start = () => b.segs.reduce((a, s) => a + s.sec, 0), left = () => budget - start();
  const order: Pattern[] = f === 'hiit' ? ['squat', 'cardio', 'push', 'core', 'lunge', 'cardio', 'full', 'pull', 'hinge', 'press'] : ORDER[r.area];
  const even = (n: number, m = 5) => Math.round(n / m) * m;

  /** Stations done for several rounds, back to back. */
  const circuit = (name: string, ex: Exercise[], rounds: number, work: number, rest: number, zone: Zone | ((i: number, rd: number) => Zone), laps = true) => {
    b.block(name, `${ex.length} ${ex.length > 1 ? 'stations' : 'station'}, ${rounds} ${rounds > 1 ? 'rounds' : 'round'}, ${work} s on, ${rest} s off`);
    const seq: [Exercise, number, number][] = [];
    if (laps) for (let q = 0; q < rounds; q++) ex.forEach((e, i) => seq.push([e, i, q])); else ex.forEach((e, i) => { for (let q = 0; q < rounds; q++) seq.push([e, i, q]); });
    seq.forEach(([e, i, q], k) => {
      const x = { round: q + 1, rounds, station: i + 1, stations: ex.length };
      b.push(b.timed(e, work, typeof zone === 'function' ? zone(i, q) : zone, x)); if (k < seq.length - 1) b.push(b.rest(rest, x));
    });
    b.push(b.rest(CHANGE));
  };
  /** Fill what is left with one short block so sessions end strong and on time. */
  const finisher = (tag: Tag[], pats: Pattern[], name = 'Finisher', zone: Zone = 'max') => {
    const l = left(); if (l < 80) return;
    let best = { s: 0, r: 0, t: 0, w: 0, o: 0 };
    for (const [w, o] of tn.work || tn.rest ? [[tn.work || 40, tn.rest || 15]] : [[30, 15], [35, 15], [40, 20], [30, 20], [25, 15], [40, 15], [45, 15]]) { const f = fit(l, [2, 6], [1, 5], w, o, 0); if (f.t > best.t + 8) best = { ...f, w, o }; }
    if (best.s) circuit(name, b.many(best.s, pats, tag), best.r, best.w, best.o, zone);
  };
  const intervals = (tags: Tag[], pats: Pattern[], zone: Zone, loaded = 1.5) => {
    let i = 1;
    if (format === 'tabata') {
      while (left() >= 235 + CHANGE) { const o = left() >= 235 * 1 + CHANGE ? 8 : 0; if (!o) break; const two = b.many(2, pats.slice((i * 2) % 3), tags, { loaded: 0.5 }); b.block(`Tabata ${i}`, '8 rounds, 20 s on, 10 s off');
        for (let q = 0; q < 8; q++) { const x = { round: q + 1, rounds: 8, station: (q % 2) + 1, stations: 2 }; b.push(b.timed(two[q % 2], 20, zone === 'lift' ? 'push' : 'max', x)); if (q < 7) b.push(b.rest(10, x)); }
        b.push(b.rest(CHANGE + 15)); i++; }
    } else if (format === 'pyramid') {
      const steps = [20, 30, 40, 50, 40, 30, 20], rest = even(15 * restMul), t = steps.reduce((a, c) => a + c, 0) + rest * 6 + CHANGE;
      while (left() >= t) { const e = b.many(7, pats, tags, { loaded }); b.block(`Pyramid ${i}`, `20 up to 50 s and back, ${rest} s off`);
        steps.forEach((s, k) => { const x = { station: k + 1, stations: 7 }; b.push(b.timed(e[k], s, s <= 30 ? 'max' : zone, x)); if (k < 6) b.push(b.rest(rest, x)); }); b.push(b.rest(CHANGE)); i++; }
    } else if (format === 'emom') {
      while (left() >= 240 + CHANGE) {
        const n = left() >= 480 + CHANGE + 200 || left() < 360 ? 4 : 3, rounds = Math.max(1, Math.min(3, Math.floor((left() - CHANGE) / (n * 60)))), e = b.many(n, pats, tags, { loaded });
        b.block(`Every minute ${i}`, `${n} exercises, ${rounds} ${rounds > 1 ? 'rounds' : 'round'}, new set each minute`);
        for (let q = 0; q < rounds; q++) e.forEach((x, k) => { const at = { round: q + 1, rounds, station: k + 1, stations: n }; const reps = Math.max(6, Math.round((r.level === 1 ? 28 : r.level === 2 ? 34 : 40) / (repSeconds(x) * (b.two(x) ? 2 : 1))));
          b.push(repSeconds(x) < 1 || x.hold ? b.timed(x, r.level === 1 ? 30 : 40, 'push', at) : b.counted(x, Math.min(reps, 20), 'push', at, 60)); if (b.segs[b.segs.length - 1].sec < 60) b.push(b.rest(60 - b.segs[b.segs.length - 1].sec, at)); });
        b.push(b.rest(CHANGE)); i++;
      }
    } else {
      const pods = format === 'pods' || format === 'trisets', opts: [number, number][] = pods ? [[40, 15], [35, 15], [30, 15]] : r.level === 1 ? [[30, 25], [35, 25], [40, 20]] : r.level === 2 ? [[45, 15], [40, 20], [35, 15]] : [[45, 15], [50, 15], [45, 10]];
      while (left() > 200) {
        const [w0, r0] = opts[Math.floor(b.rand() * opts.length)], wk = tn.work || w0, rs = tn.rest || Math.max(10, even(pods ? r0 * restMul : r0)), l = left();
        const per = l > 1500 ? l / 3 : l > 720 ? l / 2 : l, mine = tn.sets ? fit(pods ? Math.min(l, 1200) : l, pods ? [3, 3] : [3, 9], [tn.sets, tn.sets], wk, rs, CHANGE) : null, o = mine?.s ? mine : pods ? fit(Math.min(l, 660), [3, 3], [2, 4], wk, rs, CHANGE) : fit(per + 20 > l ? l : per + 20, [4, 9], [1, 3], wk, rs, CHANGE);
        if (!o.s) break;
        circuit(pods ? `Pod ${i}` : `Circuit ${i}`, b.many(o.s, rotate(pats, i * 3), tags, { loaded }), o.r, wk, rs, zone); i++;
      }
    }
  };

  const aim = AIMED.includes(f) ? r.parts ?? [] : [];
  if (aim.length) {
    const many = b.many.bind(b);
    // Lean sessions keep their cardio slots. Everything else goes to the chosen body parts.
    b.many = (n, pats, tags, o) => Array.from({ length: n }, (_, i) => (f === 'lean' && pats[i % pats.length] === 'cardio' ? many(1, ['cardio'], ['cardio'])[0] : b.aimed(aim, f === 'hiit' ? ['hiit'] : f === 'lean' ? ['str', 'hiit'] : [...(Array.isArray(tags) ? tags : [tags]), 'str'], o?.loaded)));
  }
  if (f === 'hiit') { intervals(['hiit', 'pow'], order, 'push'); finisher(['cardio', 'pow'], ['cardio']); }
  else if (f === 'abs') {
    // Rotate bracing, flexion and rotation.
    const groups: ((e: Exercise) => boolean)[] = [(e) => !!e.hold || ['dead-bug', 'bird-dog', 'shoulder-tap', 'slow-climber', 'suitcase-march'].includes(e.id), (e) => e.muscles[0] === 'abs' && !e.hold, (e) => e.muscles.includes('obliques'), (e) => e.muscles[0] === 'lowerback' || e.pattern === 'hinge'];
    let g = Math.floor(b.rand() * 3);
    b.many = (n) => Array.from({ length: n }, () => { const fits = (q: (e: Exercise) => boolean) => b.all.some((e) => e.tags.includes('core') && e.pattern !== 'mobility' && q(e) && b.suits(e)), next = groups[g++ % groups.length], q = !b.geared || fits(next) ? next : () => true; return b.pick((e) => e.tags.includes('core') && e.pattern !== 'mobility' && q(e), { loaded: 1.5 }); });
    intervals(['core'], ['core'], 'push'); finisher(['core'], ['core']);
  } else if (f === 'cardio') cardio();
  else if (f === 'recovery') recover();
  else if (f === 'mobility') {
    const near = (l: string[]) => { const h = l.filter((id) => hits([...BY_ID[id].muscles, ...BY_ID[id].also], aim)); return aim.length && h.length > 1 ? h : l; };
    const flow = near(b.all.filter((e) => e.tags.includes('mob') && !e.hold && b.can(e)).map((e) => e.id)), hold = near([...coolOf(b), 'dead-hang'].filter((id) => b.can(BY_ID[id])));
    if (!flow.length) flow.push(...(sample(flowOf(b), 1, b).length ? sample(flowOf(b), 1, b) : [b.all[0].id])); if (!hold.length) hold.push(...(sample(coolOf(b), 1, b).length ? sample(coolOf(b), 1, b) : flow.slice(0, 1)));
    const n1 = Math.max(2, Math.round((budget * 0.4) / 55)), n2 = Math.max(2, Math.round((budget * 0.6) / 60));
    const mv = Array.from({ length: Math.ceil(n1 / flow.length) }, () => sample(flow, flow.length, b)).flat().slice(0, n1), st = Array.from({ length: Math.ceil(n2 / hold.length) }, () => sample(hold, hold.length, b)).flat().slice(0, n2);
    b.block('Move', `${n1} slow moves`); mv.forEach((id, i) => b.push({ ...b.timed(BY_ID[id], 45, 'easy', { station: i + 1, stations: n1 }), kind: 'cool' }));
    b.block('Hold', `${n2} stretches`); st.forEach((id, i) => b.push({ ...b.timed(BY_ID[id], 45, 'easy', { station: i + 1, stations: n2 }), kind: 'cool' }));
  } else if (f === 'lean') {
    const lifts = order.filter((p) => p !== 'core' && p !== 'full'), mix: Pattern[] = lifts.flatMap((p, i) => (i % 2 ? [p, 'core'] : [p, 'cardio']) as Pattern[]);
    if (format === 'density') { sets(2, 30, [10, 12], true); finisher(['cardio'], ['cardio']); }
    else {
      const many = b.many.bind(b);
      // Lift, then move: cardio slots draw from cardio, the rest from loaded strength work.
      b.many = (n, pats, tags, o) => pats.length === 1 ? many(n, pats, tags, o) : Array.from({ length: n }, (_, i) => many(1, [pats[i % pats.length]], pats[i % pats.length] === 'cardio' ? 'cardio' : pats[i % pats.length] === 'core' ? 'core' : ['str', 'hiit'], { loaded: 4 })[0]);
      intervals(['hiit'], mix, 'push', 4); finisher(['cardio'], ['cardio']);
    }
  } else if (f === 'tempo') {
    const own = tn.slow ? tn.tempo : undefined; b.tempo = format === 'lower' ? tempoOf('slow') : own;
    if (format === 'circuit') intervals(['str', 'hiit'], ORDER[r.area], 'lift', 6);
    else sets(format === 'pairs' ? 2 : 1, 60, [10, 12], false, format === 'ladder' ? [tempoOf('slow'), tempoOf('pause'), own ?? NORMAL, tempoOf('strong')] : undefined);
    b.tempo = own; finisher(['core'], ['core'], 'Core finish', 'push');
  } else {
    const wk = r.phase?.reps ?? 0, rp: [number, number] = r.level === 1 ? [10, 12] : r.level === 2 ? [8, 12] : [6, 10];
    const reps: [number, number] = [Math.max(5, rp[0] + wk), Math.max(6, rp[1] + wk)];
    if (format === 'skills') { practice(); return; }
    if (format === 'emom') intervals(['str'], ORDER[r.area], 'lift', 6);
    else sets(format === 'straight' ? 1 : format === 'trisets' ? 3 : 2, format === 'straight' ? 75 : format === 'trisets' ? 75 : 60, reps, false);
    finisher(['core'], ['core'], aim.length ? 'Finisher' : 'Core finish', 'push');
  }

  /** Easy movement, a little gentle strength, then stretches. Every zone is easy. */
  function recover() {
    const fits = b.all.filter((e) => gentle(e) && b.can(e)), own = (e: Exercise) => !!e.own, near = (l: Exercise[]) => { const h = l.filter((e) => aim.length && hits([...e.muscles, ...e.also], aim)); return h.length > 2 ? h : l; };
    const move = near(fits.filter((e) => !e.hold && (e.pattern === 'mobility' || (e.pattern === 'cardio' && (own(e) || e.id === 'march' || e.id === 'step-jack'))))), work = near(fits.filter((e) => !e.hold && own(e) && e.pattern !== 'mobility' && e.pattern !== 'cardio')), hold = near(fits.filter((e) => e.hold && e.pattern === 'mobility'));
    const share = { easy: [0.4, 0.3, 0.3], joints: [0.4, 0.2, 0.4], breathe: [0.25, 0.1, 0.65] }[format] ?? [0.4, 0.3, 0.3], lists: [string, string, Exercise[], number][] = [['Move', 'slow, easy move', move, 60], ['Gentle strength', 'easy move', work, 45], ['Stretch and breathe', 'long stretch', hold, 60]];
    lists.forEach(([name, what, l, sec], k) => {
      const pool = l.length ? l : fits.length ? fits : b.all, n = Math.max(1, Math.round((budget * share[k]) / (sec + (k ? 10 : 5)))), seq: Exercise[] = []; let bag: Exercise[] = [];
      while (seq.length < n) { if (!bag.length) bag = [...pool]; const at = Math.floor(b.rand() * bag.length); seq.push(bag.splice(at, 1)[0]); }
      b.block(name, several(n, what, k === 2 ? 'long stretches' : undefined)); seq.forEach((e, i) => { if (left() < sec && b.segs.length > 2) return; b.push({ ...b.timed(e, Math.min(sec, Math.max(20, left())), 'easy', { station: i + 1, stations: n }), ...BARE, kind: k === 1 ? 'work' : 'cool' }); });
    });
  }
  /** Tries at hard moves, each with a full rest, in an order that spares tired muscles. */
  function practice() {
    const steps = new Set(['scap-pull', 'dead-hang', 'dip-support', 'pull-up', 'chin-up', 'dip', 'pike-pushup', 'archer-pushup', 'diamond-pushup', 'pistol-squat', 'hollow-hold', 'hanging-knee-raise', 'hanging-leg-raise', 'l-sit', 'decline-pushup', 'plank', 'lean-pushup', 'incline-pushup', 'pushup', 'cossack-squat', 'split-squat']), groups: Pattern[][] = [['pull'], ['push', 'press'], ['core'], ['squat', 'hinge', 'lunge']], rs = tn.setRest || even((r.minutes < 20 ? 60 : 90) * restMul); let g = 0;
    while (left() > 150 && g < 25) {
      const p = groups[g % 4], ok = (e: Exercise) => (!!e.skill || steps.has(e.id)) && !e.seat?.includes('decline') && b.suits(e), tries = [(e: Exercise) => !!e.skill && ok(e) && p.includes(e.pattern), (e: Exercise) => ok(e) && p.includes(e.pattern), (e: Exercise) => e.tags.includes('str') && !e.own && !weighted(e) && !e.rig && p.includes(e.pattern) && b.suits(e), ok, (e: Exercise) => e.tags.includes('str') && !weighted(e) && b.suits(e)];
      // Mostly skills, with a stepping stone now and then. A move comes back only when nothing new is left.
      if (r.level > 1 && g % 4 === 3) tries.shift(); const fresh = tries.find((t) => b.all.some((e) => t(e) && !b.used.has(e.id))), set = fresh ? (e: Exercise) => fresh(e) && !b.used.has(e.id) : tries.find((t) => b.all.some(t)) ?? (() => true);
      const e = b.pick(set); b.block('', ''); const s = b.counted(e, r.level === 1 ? 6 : 8, 'lift'), n = Math.max(1, Math.min(tn.sets || 4, Math.floor((left() - CHANGE + rs) / (s.sec + rs)))); b.blocks[b.blocks.length - 1] = { kind: 'main', name: `Skill ${++g}`, detail: `${several(n, 'set')}, ${rs} s rest` };
      for (let q = 0; q < n; q++) { const x = { round: q + 1, rounds: n, station: 1, stations: 1 }; b.push({ ...s, ...x }); b.push(b.rest(q < n - 1 ? rs : Math.max(rs, CHANGE), x)); }
    }
  }
  /** Counted sets, alone or grouped into supersets and tri-sets. */
  function sets(size: 1 | 2 | 3, rest: number, reps: [number, number], quick: boolean, ladder?: Tempo[]) {
    const rs = tn.setRest || even(rest * restMul), ord = ORDER[r.area].filter((p) => p !== 'core' && !((r.focus === 'strength' || r.focus === 'tempo') && p === 'full' && size > 1)); let g = 0;
    while (left() > 170) {
      const lead = ord[g % ord.length], pats: Pattern[] = [lead];
      while (pats.length < size) { const opt = (pairs[pats[0]] ?? ['core']).filter((p) => !pats.includes(p) || p === 'arms').filter((p) => p === 'core' || AREA_PATTERNS[r.area].includes(p)); pats.push(opt[Math.floor(b.rand() * Math.min(2, opt.length))] ?? 'core'); }
      const ex = pats.map((p) => b.many(1, [p], p === 'core' ? ['core'] : ['str'], { loaded: 6 })[0]);
      // Main lifts early in the session get lower reps, later ones get higher reps.
      const n = tn.reps || Math.round(reps[0] + (reps[1] - reps[0]) * Math.min(1, g / 3));
      b.block('', ''); const make = () => ex.map((e) => b.counted(e, e.pattern === 'core' ? 12 : n, quick ? 'push' : 'lift')), at = ladder?.map((t) => { b.tempo = t; return make(); }), one = at?.[0] ?? make(), lap = one.reduce((a, s) => a + s.sec, 0) + 8 * (size - 1);
      const max = tn.sets || (r.level === 1 ? 3 : 4); let rounds = Math.min(max, Math.floor((left() - CHANGE + rs) / (lap + rs)));
      if (rounds < 2) { b.blocks.pop(); ex.forEach((e) => b.used.set(e.id, (b.used.get(e.id) ?? 1) - 1)); if (size > 1 && (tn.slow || f === 'tempo')) sets((size - 1) as 1 | 2, rest, reps, quick); break; }
      // Leave room for another group instead of stacking a fourth set on this one.
      if (rounds === 4 && !tn.sets && left() - (4 * (lap + rs)) < 2 * lap + rs + CHANGE && left() - 3 * (lap + rs) >= 2 * lap + rs + CHANGE) rounds = 3;
      const L = String.fromCharCode(65 + g); b.blocks[b.blocks.length - 1] = { kind: 'main', name: size === 1 ? `Lift ${g + 1}` : `${size === 2 ? 'Superset' : 'Tri-set'} ${L}`, detail: `${rounds} sets, ${rs} s rest${ladder ? ', a new tempo each set' : ''}` };
      for (let q = 0; q < rounds; q++) { (at?.[q % at.length] ?? one).forEach((s, k) => { const x = { round: q + 1, rounds, station: k + 1, stations: size }; b.push({ ...s, ...x }); if (k < size - 1) b.push(b.rest(8, x)); }); b.push(b.rest(q < rounds - 1 ? rs : Math.max(rs, CHANGE), { round: q + 1, rounds })); }
      if (++g > 25) break;
    }
  }
  function cardio() {
    const mv = (n: number) => b.many(n, ['cardio'], ['cardio']), hard = () => b.pick((e) => e.pattern === 'cardio' && (r.lowImpact || e.impact || (RIDES.has(e.rig) && e.tags.includes('hiit')))), easy = () => b.pick((e) => e.tags.includes('cardio') && !e.impact && !e.db && !(RIDES.has(e.rig) && e.tags.includes('pow')));
    let i = 1;
    if (format === 'zones') while (left() >= 285) {
      const long = left() >= 465 && b.rand() < 0.6, plan: [Zone, number][] = long ? [['base', 60], ['push', 60], ['base', 45], ['push', 60], ['base', 45], ['push', 45], ['max', 30]] : [['base', 60], ['push', 45], ['base', 45], ['push', 45], ['max', 30]];
      const e = [easy(), ...mv(plan.length - 2), hard()]; b.block(`Zone block ${i++}`, 'Base, push, all out'); plan.forEach(([z, s], k) => b.push(b.timed(z === 'base' ? (k ? easy() : e[0]) : e[k], s, z, { station: k + 1, stations: plan.length }))); b.push(b.rest(60));
    } else if (format === 'fourbyfour') while (left() >= 240) {
      b.block(`Effort ${i++}`, '4 min hard, then easy'); mv(4).forEach((e, k) => b.push(b.timed(e, 60, 'push', { station: k + 1, stations: 4 })));
      const l = left(); if (l >= 420) { for (let k = 0; k < 3; k++) b.push(b.timed(easy(), 60, 'easy', { note: 'Active recovery' })); } else break;
    } else if (format === 'tentwenty') while (left() >= 300 + 60) {
      const e = [easy(), ...mv(1), hard()]; b.block(`Wave ${i++}`, '5 rounds of 30, 20 and 10 s'); for (let q = 0; q < 5; q++) ([['easy', 30], ['base', 20], ['max', 10]] as [Zone, number][]).forEach(([z, s], k) => b.push(b.timed(e[k], s, z, { round: q + 1, rounds: 5, station: k + 1, stations: 3 }))); b.push(b.rest(60));
    } else while (left() >= 240) { const n = Math.min(6, Math.floor((left() - 30) / 60)); if (n < 3) break; b.block(`Flow ${i++}`, `${n} moves, 1 min each`); mv(n).forEach((e, k) => b.push(b.timed(e, 60, k % 3 === 2 ? 'push' : 'base', { station: k + 1, stations: n }))); b.push(b.rest(30)); }
    finisher(['cardio'], ['cardio']);
  }
}
const rotate = <T,>(a: T[], n: number) => a.map((_, i) => a[(i + n) % a.length]);

/** Settles the equipment question before the moves already in the workout are ruled out. */
const settled = (r: Request): Request => (r.onlyGear === true ? { ...r, onlyGear: new Builder(r).geared && 'must' } : r);
/** During a workout: another move for the same muscles, for the set at `i` and the later sets of that move. `seen` are moves already turned down, and `like` is the one that the workout had at first. */
export const swapNow = (w: Workout, i: number, r: Request, salt: number, seen: string[] = [], like?: string): Workout => { const id = w.segments[i]?.ex; return id ? swapExercise(w, id, { ...settled(r), avoid: [...(r.avoid ?? []), ...seen] }, salt, i, like) : w; };
/** Versions of the move `id` that this person can do now, the closest first. */
export const versionsFor = (id: string, r: Request, way?: Way) => { const e = BY_ID[id], b = new Builder({ ...r, level: 3, avoid: [] }), root = rootOf(e), order: Way[] = ['easier', 'other', 'harder'], at = e.way ? order.indexOf(e.way) : 1; if (!way) return [root, ...familyOf(e)].filter((v) => v.id !== id && b.can(v)); const l = familyOf(e).filter((v) => v.id !== id && v.way === way && !!v.hold === !!root.hold && b.can(v)); return at !== 1 && order[at] !== way && b.can(root) ? [root, ...l] : l; };
/** An easier or harder version of the move at `i`, from that set on. `n` counts the taps. */
export const shiftNow = (w: Workout, i: number, r: Request, way: Way, n = 0): Workout => { const id = w.segments[i]?.ex; if (!id) return w; if (w.segments[i].kind !== 'work') r = { ...r, below: true }; const s = w.segments[i], keep = !!r.tune?.always && s.kind !== 'work' && s.weight !== undefined, l = versionsFor(id, keep && r.hand ? { ...r, sets: [...new Set([...r.sets, ...r.hand])] } : r, way).filter((v) => !keep || weighted(v)); return l.length ? swapExercise(w, id, r, 1, i, id, l[n % l.length]) : w; };
/** Swap one exercise everywhere it appears for a similar one, or only from the segment at `from`. */
export function swapExercise(w: Workout, id: string, r: Request, salt: number, from = 0, like = id, to?: Exercise): Workout {
  const mine = w.segments.filter((s, k) => k >= from && s.ex === id), ending = mine.length > 0 && mine.every((s) => s.kind === 'warm' || s.kind === 'cool'), strict = !!r.tune?.always && r.focus !== 'mobility' && r.focus !== 'recovery' && mine.some((s) => s.kind !== 'work' && s.weight !== undefined);
  if (r.hand && ((w.segments[from]?.kind !== 'work' && EASY.has(plainId(id))) || strict)) r = { ...r, sets: [...r.sets, ...r.hand.filter((s) => !r.sets.includes(s))] };
  if (r.onlyGear && !w.segments.some((s, k) => k >= from && s.ex === id && s.kind === 'work')) r = { ...r, onlyGear: false }; r = settled(r);
  const old = BY_ID[like], b = new Builder({ ...r, seed: (r.seed + salt * 7919) >>> 0, avoid: [...(r.avoid ?? []), ...new Set(w.segments.flatMap((s) => (s.ex ? [s.ex, plainId(s.ex)] : [])))], ...(to ? { avoid: [] } : {}), below: ending });
  /** For light sets and for main ones. They differ only when main moves have a minimum. */ const at = (below: boolean) => (!r.tune?.least || below === ending ? b : new Builder({ ...b.r, below })), lb = at(true), mb = at(false);
  b.block('', ''); const was = w.segments.find((s) => s.ex === id && s.tempo)?.tempo; if (was) b.tempo = was;
  const seg = w.segments.find((s) => s.ex === id)!;
  const near = (e: Exercise) => e.sides === 'each' === (old.sides === 'each') && !!e.hold === !!old.hold && e.tags.some((t) => old.tags.includes(t));
  const has = (f: (e: Exercise) => boolean) => b.all.some((e) => !b.r.avoid!.includes(e.id) && f(e) && kind(e, r.sore) && seatOk(e, r) && rigOk(e, r) && (!e.impact || !r.lowImpact) && e.level <= r.level && (!weighted(e) || b.loadable(e)) && (!b.geared || b.uses(e)));
  const aim = AIMED.includes(r.focus) ? r.parts ?? [] : [], on = (e: Exercise) => e.pattern !== 'mobility' && hits(e.muscles, aim);
  const first = (e: Exercise) => e.muscles[0] === old.muscles[0] && e.pattern !== 'mobility' === (old.pattern !== 'mobility');
  const share = (e: Exercise) => (e.pattern !== 'mobility') === (old.pattern !== 'mobility') && e.muscles.some((m) => old.muscles.includes(m));
  // During a workout only moves that train the same muscles will do.
  const tests = from ? [(e: Exercise) => first(e) && e.pattern === old.pattern && near(e), (e: Exercise) => first(e) && near(e), (e: Exercise) => share(e) && near(e), first, share] : [...(aim.length && hits(old.muscles, aim) ? [(e: Exercise) => on(e) && near(e), on] : []), (e: Exercise) => e.pattern === old.pattern && near(e), (e: Exercise) => e.pattern === old.pattern, (e: Exercise) => e.muscles.some((m) => old.muscles.includes(m)), (e: Exercise) => e.tags.some((t) => old.tags.includes(t))];
  // A weighted stretch or warm-up move changes places with another weighted one.
  if (!to && EASY.has(id) && w.segments.some((s, k) => k >= from && s.ex === id && s.kind !== 'work' && s.weight !== undefined)) { const l = (COOL_LOAD.includes(id) ? COOL_LOAD : WARM_LOAD).map((x) => BY_ID[x]).filter((x) => x.id !== id && !b.r.avoid!.includes(x.id) && lb.can(x) && lightly(lb, x)).sort((x, y) => Number(share(y)) - Number(share(x))); if (l.length) to = l[0]; }
  // With weights in every warm-up and cool-down move, only a move with a weight can take the place of one.
  if (strict && ending && !to) { const l = [...weighed(lb, mine[0].kind === 'cool' ? COOL_LOAD : WARM_LOAD, []).keys()].map((x) => BY_ID[x]).filter((x) => x.id !== id); if (!l.length) return w; to = l.find(share) ?? l[0]; }
  if (strict && ending && !weighted(to!)) return w;
  // Light sets move to lifts that can go below the minimum, when there are any.
  const low = (e: Exercise) => { const c = weighted(e) && lightest(e, b.r.sets); return !c || under(r, c); }, lower = tests.map((t) => (e: Exercise) => t(e) && low(e));
  const test = to ? undefined : (ending && r.tune?.least ? lower.find(has) : undefined) ?? tests.find(has); if (!to && !test) return w;
  const e = to ?? b.pick(test!);
  if (e.id === id) return w;
  void seg;
  return soften({ ...w, segments: w.segments.map((s, at) => {
    if (s.ex !== id || at < from) return s;
    const keep = { kind: s.kind, block: s.block, round: s.round, rounds: s.rounds, station: s.station, stations: s.stations, note: s.note };
    if (s.kind !== 'work') {
      const next = ((): Segment => {
      const easy = s.weight !== undefined && EASY.has(plainId(e.id)) && !!e.load && (lightly(lb, e) ?? (strict && least(lb, e))); if (easy) return { ...b.timed(e, s.sec, 'easy'), ...BARE, ...easy, ...keep };
      const c = s.weight === undefined ? null : chooseWeight(e, mb.handy(e), r.level, 1, r.saved?.[e.id]), l = c && lb.light(e, { v: c.weight, u: c.unit }, (r.tune ?? AUTO).light / 100, s.reps ?? 10, s.sec);
      if (!l && strict && s.weight !== undefined) { const c = e.load ? least(lb, e) : null; return c ? { ...b.timed(e, s.sec, 'easy'), ...BARE, ...c, ...keep } : s; }
      return l ? { ...l, ...keep, sec: s.sec } : { ...b.timed(e, s.sec, 'easy'), ...BARE, ...keep };
      })();
      // A light set stays as it was when the new move has no weight below the minimum.
      return s.weight !== undefined && under(r, s) && next.weight !== undefined && !under(r, next) ? s : next;
    }
    if (s.goal !== 'required' || e.hold) return { ...b.timed(e, s.sec, s.zone ?? 'push'), ...keep };
    // Keep the clock the same and fit the reps to it.
    const c = b.counted(e, 10, s.zone ?? 'lift', {}, s.sec), t = c.repSec ?? repSeconds(e), room = s.sec - (b.two(e) ? 8 : 4), was = s.reps ?? 10;
    let n = Math.min(Math.floor(room / t), t < 1.3 ? 40 : s.split && !b.two(e) ? Math.round(was / 2) + 4 : Math.max(was, 8)); if (e.sides === 'alternating' || b.two(e)) n = Math.floor(n / 2) * 2;
    return { ...c, ...keep, ...(c.tempo ? {} : { reps: Math.max(4, n), repSec: t }) };
  }) }, capOf(r.able ?? ABLE), undefined);
}
