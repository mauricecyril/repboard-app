// What the user's body can do right now: pregnancy, sitting, limb loss, a side that is weak or does not move. It decides which moves suit them,
// which side does the work, and how the coach moves. The reasons for each rule are in docs/adaptive.md.
import type { Foot, Frame, Hand } from '../coach/pose.ts';
import { HITS, RIDES, type Exercise } from '../data/exercises.ts';

export const LIMBS = { al: 'Left arm', ar: 'Right arm', ll: 'Left leg', lr: 'Right leg' } as const;
export type LimbKey = keyof typeof LIMBS;
/** 0 full use, 1 weaker, 2 does not move, 3 injured and kept still, 4 missing below the elbow or knee, 5 missing above it. */
export type State = 0 | 1 | 2 | 3 | 4 | 5;
export const stateName = (k: LimbKey, s: State) => ['Full use', 'Weaker', 'Does not move', 'Injured, keep it still', `Missing below the ${k[0] === 'a' ? 'elbow' : 'knee'}`, `Missing above the ${k[0] === 'a' ? 'elbow' : 'knee'}`][s];
/** 1 to 3 are the trimesters, 4 is the time after birth. */
export type Preg = 0 | 1 | 2 | 3 | 4;
export const PREG = ['Not pregnant', 'First trimester', 'Second trimester', 'Third trimester', 'Gave birth recently'] as const;
export interface Able extends Record<LimbKey, State> { preg: Preg; /** Trains in a wheelchair. */ chair: boolean; /** Needs support to sit upright. */ trunk: boolean; /** Can get down to the floor and up again. */ floor: boolean; /** Loses balance easily. */ balance: boolean; /** Trains with a prosthetic arm or leg on. */ armOn: boolean; legOn: boolean }
export const ABLE: Able = { preg: 0, chair: false, trunk: false, floor: true, balance: false, al: 0, ar: 0, ll: 0, lr: 0, armOn: false, legOn: false };
const KEYS = ['al', 'ar', 'll', 'lr'] as const;
/** True when nothing is set, so workouts and the coach stay as they were. */
export const plain = (a: Able) => !a.preg && !a.chair && !a.trunk && !a.balance && a.floor && KEYS.every((k) => !a[k]);
/** Eleven digits that travel with the coach's look, so the TV shows the same body. Empty when nothing is set. */
export const packAble = (a: Able) => (plain(a) ? '' : [a.preg, +a.chair, +a.trunk, +a.floor, +a.balance, ...KEYS.map((k) => a[k]), +a.armOn, +a.legOn].join(''));
export function unpackAble(t: unknown): Able {
  const m = typeof t === 'string' && /^([0-4])([01])([01])([01])([01])([0-5])([0-5])([0-5])([0-5])([01])([01])$/.exec(t); if (!m) return ABLE; const n = m.slice(1).map(Number);
  return { preg: n[0] as Preg, chair: !!n[1], trunk: !!n[2], floor: !!n[3], balance: !!n[4], al: n[5] as State, ar: n[6] as State, ll: n[7] as State, lr: n[8] as State, armOn: !!n[9], legOn: !!n[10] };
}
/** Reads settings from storage or a backup. */
export function readAble(v: unknown): Able { const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, s = (k: LimbKey) => (Number.isInteger(o[k]) && (o[k] as number) >= 0 && (o[k] as number) <= 5 ? (o[k] as State) : 0), b = (k: keyof Able) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : (ABLE[k] as boolean)); return { preg: Number.isInteger(o.preg) && (o.preg as number) >= 0 && (o.preg as number) <= 4 ? (o.preg as Preg) : 0, chair: b('chair'), trunk: b('trunk'), floor: b('floor'), balance: b('balance'), al: s('al'), ar: s('ar'), ll: s('ll'), lr: s('lr'), armOn: b('armOn'), legOn: b('legOn') }; }

/* ---------- What a move asks for ---------- */
export type Posture = 'sit' | 'back' | 'front' | 'side' | 'kneel' | 'hands' | 'hang' | 'held' | 'stand' | 'ride' | 'floor';
/** 0 idle, 1 moves freely, 2 holds a weight or a band, 3 carries body weight. */
type Ask = 0 | 1 | 2 | 3;
export interface Traits { at: Posture; al: Ask; ar: Ask; ll: Ask; lr: Ask; /** Stands on one leg, or steps. */ one: boolean; /** Both hands share one thing. */ joined: boolean; /** The trunk leans or folds while sitting. */ lean: boolean; /** Hips bend deeply or the body turns or curls hard. */ curl: boolean }
const far = (l: readonly (readonly number[])[]) => Math.max(...l.flatMap((a) => l.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))));
/** Where the shape of a move alone gives the wrong answer. */
const say = (ids: string, t: Partial<Traits>) => ids.split(' ').map((i) => [i, t] as [string, Partial<Traits>]);
const KNOWN = new Map([
  ...say('incline-pushup bench-dip dome-pushup dome-plank dome-climber ball-plank ball-stir sus-press step-dip', { at: 'hands', al: 3, ar: 3, ll: 3, lr: 3, one: false }), ...say('wall-sit ball-squat sit-stand sit-stand-push', { at: 'held' }),
  ...say('reverse-hyper reverse-hyper-hold reverse-hyper-single ghd-extension ghd-hold glute-ham-raise', { at: 'front', one: false }), ...say('ghd-situp', { at: 'back' }), ...say('childs-pose', { at: 'kneel', al: 1, ar: 1, ll: 3, lr: 3 }),
  ...say('rack-row', { al: 3, ar: 3 }), ...say('butterfly seated-tuck seated-twist', { at: 'floor', al: 1, ar: 1, ll: 1, lr: 1 }), ...say('russian-twist z-press gym-row', { at: 'floor' }), ...say('gym-extension', { al: 0, ar: 0 }), ...say('seat-raise', { al: 3, ar: 3 }), ...say('lean-hand', { al: 3 }), ...say('clam', { ll: 1 }), ...say('side-plank-dip', { al: 3, ar: 3, ll: 3, lr: 3 }), ...say('side-plank knee-side-plank', { al: 0, ar: 3 }),
]);
const cache = new Map<string, Traits>();
export function traits(e: Exercise): Traits {
  const hit = cache.get(e.id); if (hit) return hit;
  const F = e.frames, py = F.map((f) => f.p[1]), pitch = F.map((f) => f.r[0]), lo = Math.min(...py), hi = Math.max(...py), roll = Math.max(...F.map((f) => Math.abs(f.r[2]))), down = Math.min(...pitch), up = Math.max(...pitch);
  const low = (h: Hand) => h[0] === 'w' && h[2] < 0.3, floorHands = F.some((f) => low(f.hl) || low(f.hr)), knees = F.every((f) => (f.fl[3] ?? 0) > 120 || (f.fr[3] ?? 0) > 120);
  const seated = e.rig === 'gym' || e.rig === 'mach', at: Posture = e.rig === 'bike' || e.rig === 'rower' || e.rig === 'airbike' ? 'ride' : e.station === 'sled' ? 'sit' : e.rig === 'bar' || e.rig === 'rings' || e.rig === 'dips' ? 'hang' : roll > 50 ? 'side' : down < -45 && lo < 0.75 ? 'back' : (e.seat || seated) && lo > 0.4 && hi < 0.75 && !floorHands && (!e.back || e.rig === 'mach') && up < 60 && Math.abs(e.benchAt?.z ?? 0) < 0.1 && (!seated || hi < 0.7) ? 'sit'
    : up > 60 && lo < 0.36 && !floorHands ? 'front' : floorHands && lo < 0.95 && (up > 40 || lo < 0.55) ? 'hands' : knees && hi < 0.62 ? 'kneel' : (e.back && !!e.seat) || e.rig === 'wall' ? 'held' : 'stand';
  const bears = at === 'hands' || at === 'hang' || (e.rig === 'straps' && !e.on) || (at === 'side' && e.tags.includes('core') && e.hold) || F.some((f) => f.flat || f.wall), hold = !!e.db || !!e.bb || (!!e.station && (!e.on || (e.rig === 'cable' && !e.back) || e.station === 'row') && !['leg', 'sled', 'ham', 'hip', 'calf', 'glute'].includes(e.station) && !(e.rig === 'smith' && e.on)) || e.rig === 'rower' || (HITS.has(e.rig) && e.on !== 'feet') || (e.rig === 'band' && !['knees', 'ankles', 'low'].includes(e.band!)) || e.rig === 'rope' || e.rig === 'land' || e.rig === 'wheel';
  const arm = (k: 'hl' | 'hr'): Ask => { const h = F.map((f) => f[k]), one = e.db === 'one' || e.on === 'L' || e.on === 'R', mine = !one || (e.on === 'R' ? k === 'hr' : k === 'hl'); return bears ? 3 : hold && mine ? 2 : h.some((x) => x[0] !== h[0][0]) || far(h.map((x) => x.slice(1) as number[])) > 0.12 ? 1 : 0; };
  const feet = F.map((f) => [f.fl, f.fr]), onFeet = at === 'stand' || at === 'held' || at === 'hands' || at === 'kneel', leg = (i: 0 | 1): Ask => { const l = feet.map((f) => f[i] as Foot); return onFeet || (at === 'sit' && hi - lo > 0.2) || at === 'ride' ? 3 : at === 'back' && hi - lo > 0.1 ? 3 : far(l.map((x) => x.slice(0, 3) as number[])) > 0.05 || (at === 'sit' && F.some((f, q) => q && Math.abs((f[i ? 'fr' : 'fl'][3] ?? 0) - (F[0][i ? 'fr' : 'fl'][3] ?? 0)) > 15)) || (e.rig === 'band' && ['knees', 'ankles', 'foot'].includes(e.band!)) ? 1 : 0; };
  const lift = (i: 0 | 1) => F.some((f) => (i ? f.fr : f.fl)[1] > Math.min(...F.map((g) => Math.min(g.fl[1], g.fr[1]))) + 0.12), one = (at === 'stand' || at === 'held') && (lift(0) !== lift(1) || e.sides === 'alternating' && (lift(0) || far(feet.map((f) => (f[0] as Foot).slice(0, 3) as number[])) > 0.12) || e.pattern === 'lunge');
  const joined = e.db === 'goblet' || e.db === 'swing' || !!e.bb || (e.rig === 'smith' && e.on !== 'feet') || (e.rig === 'cable' && (e.on === 'hands' || (!e.on && e.at![0] === 0))) || e.rig === 'gym' && !e.on && e.station !== 'press' || e.rig === 'land' || e.rig === 'wheel' || e.band === 'hands' || (e.band === 'side' && !e.on) || (e.own?.length === 1 && e.own[0] === 'weak' && arm('hl') === 1 && arm('hr') === 1 && e.id !== 'lap-slide');
  const t: Traits = { at, al: arm('hl'), ar: arm('hr'), ll: leg(0), lr: leg(1), one, joined, lean: at === 'sit' && F.some((f) => f.r[0] > 20 || f.r[0] < -11 || Math.abs(f.s[2]) > 20 || f.s[0] > 25), curl: F.some((f) => f.s[0] > 22 || Math.abs(f.s[1]) > 36) };
  // Coming down to land on one leg is judged by the leg that stays on the floor.
  if (one && at !== 'stand' && lift(0) && !lift(1) && e.sides === 'each') t.ll = 1; if (one && lift(1) && !lift(0) && e.sides === 'each') t.lr = 1;
  /* A version stands or lies as its move does, unless changing that is the point. */ if (!/~(seated|kneel|half-kneel|one-leg|split)$/.test(e.id)) Object.assign(t, KNOWN.get(e.of ?? e.id)); cache.set(e.id, t); return t;
}

const OFF = new Set(['gym', 'mach', 'hyper', 'ghd', 'rack', 'smith', 'bar', 'dips', 'rings']), DOWN = new Set('gym-crunch handstand wall-handstand handstand-pushup decline-pushup high-pike decline-lean'.split(' '));
/** Done lying, sitting or kneeling on the floor, or with the hands on it. Lying on a bench, a ball or a machine does not count. */
export function onFloor(e: Exercise): boolean {
  if (DOWN.has(e.of ?? e.id)) return true; if (OFF.has(e.rig ?? '')) return false; const { at } = traits(e), low = Math.min(...e.frames.map((f) => f.p[1]));
  if (at === 'back') return !e.seat && !(e.rig === 'ball' && !e.on); if (at === 'hands') return !e.seat && !(e.rig === 'straps' && !e.on);
  return at === 'front' || at === 'side' || at === 'kneel' || at === 'floor' || (at === 'stand' && low < 0.25);
}

/* ---------- Which moves suit a body ---------- */
/** What the user can do with a limb, on the scale of Ask. */
const arm = (s: State, on: boolean, light: boolean): Ask => (s === 0 ? 3 : s === 1 ? 2 : s === 2 || s === 3 ? 0 : on && s === 4 && light ? 2 : 1), leg = (s: State, on: boolean): Ask => (s < 2 || (s > 3 && on) ? 3 : s > 3 ? 1 : 0);
/** Moves on hands and knees or leaning on something that stay comfortable later in pregnancy. */
const QUADS = new Set('bird-dog cat-cow incline-pushup fire-hydrant donkey-kick'.split(' ')), STEADY = new Set('march step-jack step-touch step-tap step-basic shin-raise tread-walk ellip-easy'.split(' '));
/** Which side works when only one can, and which hands and feet take part. */
export interface Fit { side?: 'L' | 'R'; al: boolean; ar: boolean; ll: boolean; lr: boolean }
const ALL: Fit = { al: true, ar: true, ll: true, lr: true };
const groups = (a: Able) => { const g = new Set<string>(), k = KEYS.map((x) => a[x]); if (a.chair || a.trunk || a.balance || a.ll > 1 || a.lr > 1) g.add('sit'); if (a.preg && a.preg < 4) g.add('preg'); if (a.preg === 4) g.add('post'); if (k.some((s) => s > 3)) g.add('amp'); if (k.some((s) => s === 1 || s === 2)) g.add('weak'); if (k.some((s) => s && s < 4) || a.balance) g.add('rehab'); return g; };
/** Null when a move does not suit this body. `turned` asks about the second side. */
export function fit(e: Exercise, a: Able, turned = false): Fit | null {
  if (plain(a)) return ALL;
  const t = traits(e), mine = groups(a), special = e.own && !e.own.includes('all'); if (e.skill || (special && !e.own!.some((o) => mine.has(o)))) return null;
  const { at } = t, legs = [a.ll, a.lr], arms = [a.al, a.ar], badLeg = legs.some((s) => s === 2 || s === 3 || (s > 3 && !a.legOn)), feet = at === 'stand' || at === 'ride', down = at === 'back' || at === 'front' || at === 'side' || at === 'kneel' || at === 'floor' || (at === 'hands' && !e.seat && e.rig !== 'step');
  // Jumping, and lifts thrown at speed, ask too much of balance, joints or a changing body.
  if (e.impact || e.level > 2 || (e.tags.includes('pow') && (a.preg || a.balance || legs.some(Boolean) || arms.some(Boolean)))) return null;
  if (a.chair && !(at === 'sit' && e.seat?.includes('wheel')) && !(a.floor && down && !e.seat)) return null;
  if (!a.floor && down && !(at === 'back' && e.seat && !a.chair)) return null;
  if (a.trunk && !(at === 'sit' && !t.lean && e.seat?.some((s) => s === 'wheel' || s === 'chair')) && !(at === 'back' && !t.curl)) return null;
  if (badLeg && (feet || at === 'hands' || at === 'kneel' || at === 'hang')) return null;
  if ((['hack', 'belt', 'hyper', 'ghd', 'dome'].includes(e.rig ?? '') || RIDES.has(e.rig)) && arms.every((s) => s > 1)) return null;
  if (a.balance && (t.one && at !== 'held' || at === 'hang' || ['dome', 'ball', 'rope', 'wheel', 'straps', 'step', 'tread', 'stairs', 'ellip'].includes(e.rig ?? ''))) return null;
  if (legs.some(Boolean) && (e.pattern === 'lunge' && at !== 'held' || e.rig === 'dome' || e.rig === 'rope' || (e.level > 1 && (feet || at === 'held') && e.pattern !== 'press' && !special))) return null;
  if (legs.some((s) => s > 3) && e.muscles[0] === 'calves') return null;
  if (a.legOn && legs.some((s) => s === 5) && (at === 'kneel' || at === 'hands' || (t.one && at !== 'held'))) return null;
  if (a.preg) {
    const p = a.preg, own = e.own?.includes(p === 4 ? 'post' : 'preg');
    if (e.own && !e.own.includes('all') && !own) return null;
    if (at === 'hang' || ['dome', 'ball', 'rope', 'wheel', 'straps', 'ghd', 'hyper'].includes(e.rig ?? '') || HITS.has(e.rig) || (e.rig === 'smith' && p > 2) || (e.bb && (e.level > 1 || at === 'back' || p > 2)) || (p > 1 && !own && (t.lean || e.id === 'childs-pose'))) return null;
    if (p > 1 && !own && (t.curl || at === 'front' || (at === 'hands' && !QUADS.has(e.of ?? e.id)) || at === 'side' || (e.pattern === 'core' && !QUADS.has(e.of ?? e.id)) || (e.level > 1 && p !== 2))) return null;
    if ((p === 2 || p === 3) && !own && at === 'back') return null;
    if ((p === 3 || p === 4) && !own && t.one && at !== 'held' && !STEADY.has(e.of ?? e.id)) return null;
    if (p === 1 && !own && t.curl && e.level > 1) return null;
  }
  const light = e.rig === 'band' && (e.pull ?? 2) === 1, help = special && t.joined && e.own!.every((o) => o === 'weak');
  /** `flip` is the move done on the other side. */
  const test = (flip: boolean): Fit | null => {
    const ask = flip ? { al: t.ar, ar: t.al, ll: t.lr, lr: t.ll } : t, cap = { al: arm(a.al, a.armOn, light), ar: arm(a.ar, a.armOn, light), ll: leg(a.ll, a.legOn), lr: leg(a.lr, a.legOn) };
    if (t.joined) { const [x, y] = arms; if (help) { if (Math.max(x, y) > 2 || Math.min(x, y) > 1 || !(x || y)) return null; } else if (ask.al > cap.al || ask.ar > cap.ar || (e.bb && (x || y))) return null; }
    else if (at === 'held' || QUADS.has(e.of ?? e.id) || e.own?.includes('weak')) { if (cap.al === 2) cap.al = 3; if (cap.ar === 2) cap.ar = 3; }
    const use = { al: help || ask.al <= cap.al, ar: help || ask.ar <= cap.ar, ll: ask.ll <= cap.ll, lr: ask.lr <= cap.lr };
    // One arm or leg can carry on alone when the move does not need the pair.
    if (!t.joined) for (const [k, o] of [['al', 'ar'], ['ar', 'al']] as const) if (!use[k] && !(ask[k] < 3 && ((use[o] && ask[o] >= ask[k]) || (ask[k] === 1 && Math.max(ask.ll, ask.lr) >= 1 && at !== 'sit')))) return null;
    for (const [k, o] of [['ll', 'lr'], ['lr', 'll']] as const) if (!use[k] && !(ask[k] < 3 && ((use[o] && ask[o] >= ask[k] && e.sides !== 'each') || (e.sides !== 'each' && Math.max(ask.al, ask.ar) >= 1)))) return null;
    return use;
  };
  if (e.sides !== 'each') return test(false);
  const l = test(false), r = test(true); return l && r ? (turned ? r : l) : l ? { ...l, side: 'L' } : r ? { ...r, side: 'R' } : null;
}
export const suits = (e: Exercise, a: Able) => !!fit(e, a);
/** "Right arm only", when one arm or one side does the work. */
export function sideText(e: Exercise, a: Able): string | undefined {
  const f = plain(a) ? null : fit(e, a), t = f && traits(e); if (!f || !t) return; if (f.side) { const left = f.side === 'L', d = t.al - t.ar; return d ? `${d > 0 === left ? 'Left' : 'Right'} arm only` : `${left ? 'Left' : 'Right'} side only`; }
  if (!t.joined && e.sides !== 'each' && (t.al || t.ar) && f.al !== f.ar) return `${f.al ? 'Left' : 'Right'} arm only`;
}
/** The highest effort that suits this body. */
export const capOf = (a: Able) => (a.preg ? 'base' as const : plain(a) ? undefined : 'push' as const);
const MX = (h: Hand): Hand => [h[0], -h[1], h[2], h[3]];
/** The move as this body does it: limbs that do not take part rest, hang, stay in a sling or keep still. `frames` are already turned to the working side. */
export function adapt(frames: Frame[], e: Exercise, a: Able, f: Fit): Frame[] {
  if (plain(a)) return frames; const { at } = traits(e), first = frames[0];
  const rest = (s: State): Hand => (s === 3 ? ['c', -0.15, -0.22, 0.17] : at === 'sit' || at === 'floor' ? ['c', -0.02, -0.4, 0.26] : at === 'back' || at === 'side' || at === 'front' ? ['c', 0.07, -0.52, 0.03] : ['s', 0.06, -0.53, 0.03]);
  return frames.map((x) => {
    const y = { ...x }; if (!f.al || a.al === 3) { y.hl = rest(a.al); y.el = [0.5, a.al === 3 ? -1 : -0.2, -0.6]; y.al = a.al === 3 ? [0, 1, 0] : [0, 0, 1]; } if (!f.ar || a.ar === 3) { y.hr = MX(rest(a.ar)); y.er = [-0.5, a.ar === 3 ? -1 : -0.2, -0.6]; y.ar = a.ar === 3 ? [0, 1, 0] : [0, 0, 1]; }
    if (!f.ll) { y.fl = first.fl; y.kl = first.kl; } if (!f.lr) { y.fr = first.fr; y.kr = first.kr; } return y;
  });
}
