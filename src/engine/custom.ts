// Workouts the user builds: their own blocks, moves, sets, reps, tempos, weights and rests.
import { ABLE, capOf } from './able.ts';
import { soften } from './ease.ts';
import { BY_ID, type Exercise } from '../data/exercises.ts';
import { AUTO, Builder, ends, FOCUS, repSeconds, type Focus, type Request, type Segment, type Tune, type Workout } from './generate.ts';
import { canTempo, lighten, readTempo, total, type Tempo } from './tempo.ts';
import { chooseWeight, inLb, type Lift, type Unit } from './weights.ts';

/** What happens in a move's last set. */
export const LAST = {
  none: { name: 'Same as the rest', why: '' }, most: { name: 'As many as you can', why: 'The last set goes on while your form stays good.' },
  drop: { name: 'Drop set', why: 'After the last set, lower the weight about 20% and go again, twice, with almost no rest.' }, pause: { name: 'Rest-pause', why: 'After the last set, take 15 seconds, do about half the reps, and repeat once.' },
} as const;
export type Last = keyof typeof LAST;
export interface CustomMove {
  ex: string;
  /** Reps for each round. The last number repeats. For one-sided moves they are reps on each side. */ reps?: number[];
  /** Seconds instead of reps, for holds and timed work. */ sec?: number;
  tempo?: Tempo; /** The user's own weight. Without it the app picks one. */ v?: number; u?: Unit;
  /** Percent the weight changes each round. */ step?: number; last?: Last;
}
/** `between` is the rest after each move, `rest` after each round and `after` before the next block, in seconds. `every` starts a move on the clock instead. */
export interface CustomBlock { name: string; rounds: number; between: number; rest: number; after: number; every?: number; moves: CustomMove[] }
export interface Custom { id: string; name: string; focus: Focus; /** Minutes. */ warm: number; cool: number; blocks: CustomBlock[]; at: number }
export const TOP = { blocks: 20, moves: 12, rounds: 20, reps: 100, sec: 1800, rest: 900 };

const clamp = (v: unknown, lo: number, hi: number, or: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== null && v !== '' ? Math.max(lo, Math.min(hi, n)) : or; };
const has = (id: unknown): id is string => typeof id === 'string' && Object.prototype.hasOwnProperty.call(BY_ID, id);
/** Rebuilds saved workouts field by field, since they can come from a backup or another device. */
export function readCustoms(v: unknown): Custom[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((c: Partial<Custom>) => (!c || typeof c.id !== 'string' || !Array.isArray(c.blocks) ? [] : [{
    id: c.id.slice(0, 40), name: String(c.name ?? '').slice(0, 60) || 'My workout', focus: Object.prototype.hasOwnProperty.call(FOCUS, c.focus ?? '') ? c.focus! : 'strength', warm: clamp(c.warm, 0, 30, 5), cool: clamp(c.cool, 0, 30, 3), at: Number(c.at) || 0,
    blocks: c.blocks.slice(0, TOP.blocks).map((b) => ({ name: String(b?.name ?? '').slice(0, 40), rounds: clamp(b?.rounds, 1, TOP.rounds, 3), between: clamp(b?.between, 0, TOP.rest, 0), rest: clamp(b?.rest, 0, TOP.rest, 60), after: clamp(b?.after, 0, TOP.rest, 60), ...(b?.every ? { every: clamp(b.every, 20, 600, 60) } : {}),
      moves: (Array.isArray(b?.moves) ? b.moves : []).filter((m) => has(m?.ex)).slice(0, TOP.moves).map((m) => ({ ex: m.ex, ...(m.sec ? { sec: clamp(m.sec, 5, TOP.sec, 30) } : { reps: (Array.isArray(m.reps) && m.reps.length ? m.reps : [10]).slice(0, TOP.rounds).map((r) => clamp(r, 1, TOP.reps, 10)) }), ...(m.tempo ? { tempo: readTempo(m.tempo) } : {}), ...(Number(m.v) > 0 && Number(m.v) <= 1500 ? { v: Number(m.v), u: m.u === 'kg' ? 'kg' as const : 'lb' as const } : {}), ...(m.step ? { step: clamp(m.step, -50, 50, 0) } : {}), ...(m.last && m.last !== 'none' && m.last in LAST ? { last: m.last } : {}) })),
    })) }]));
}
export const moves = (c: Custom) => c.blocks.reduce((a, b) => a + b.moves.length, 0);
/** Moves the user's equipment does not cover. They stay in the workout, without a suggested weight. */
export function missing(c: Custom, r: Omit<Request, 'focus' | 'area' | 'minutes' | 'seed' | 'format'>) { const b = new Builder({ ...r, level: 3, lowImpact: false, sore: {}, focus: 'strength', area: 'full', minutes: 30, seed: 1, format: '', any: true }); return [...new Set(c.blocks.flatMap((x) => x.moves.map((m) => m.ex)))].filter((id) => !b.can(BY_ID[id])); }

/** Turns a built workout into one the player, the TV and the journal understand. */
export function buildCustom(c: Custom, req: Omit<Request, 'focus' | 'area' | 'minutes' | 'seed' | 'format'>): Workout {
  const tune: Tune = { ...(req.tune ?? AUTO), sets: 0, reps: 0, slow: false }, r: Request = { ...req, tune, focus: c.focus, area: 'full', minutes: 30, seed: hash(c.id), format: '' }, b = new Builder(r), work: Segment[] = [], list = c.blocks.filter((x) => x.moves.length), w = b.block('Warm-up', '', 'warm');
  const weigh = (e: Exercise, m: CustomMove, k: number, t?: Tempo, share = 1): Partial<Segment> => {
    const by = Math.max(0.1, 1 + ((m.step ?? 0) / 100) * k) * share * ((r.ease?.weight ?? 100) / 100), seat = e.seat?.find((s) => r.seats.includes(s)) ?? e.seat?.[0], at = seat ? { seat } : {};
    if (!e.load) return { ...b.weight(e, 1), ...at };
    const own: Lift | undefined = m.v ? { v: m.v, u: m.u ?? 'lb' } : undefined;
    // The first set keeps the typed weight as it is. Later ones move to the closest weight the user owns.
    const pick = own ? chooseWeight(e, r.sets, r.level, by, own) : null;
    if (own) { const near = pick && Math.abs(inLb(pick.weight, pick.unit) / (inLb(own.v, own.u) * by) - 1) < (by === 1 ? 0.001 : r.ease ? 0.6 : 0.15); return near ? { ...pick, atMax: undefined, ...at } : { weight: Math.round(own.v * by * 2) / 2, unit: own.u, tool: pick?.tool ?? (e.bb ? 'bb' : e.plates ? 'plates' : e.station ? 'stack' : e.kb === 'only' ? 'kb' : 'db'), ...at }; }
    const saved = r.saved?.[e.id], ch = chooseWeight(e, b.r.sets, r.level, by * (t ? lighten(t) : 1) * (saved ? 1 : r.start ?? 1), saved) ?? chooseWeight(e, b.r.sets, r.level, saved ? 1 : r.start ?? 1, saved);
    return { ...(ch ? { ...ch, atMax: undefined } : e.db || e.bb ? { tool: e.bb ? 'bb' as const : e.kb === 'only' ? 'kb' as const : 'db' as const } : {}), ...at };
  };
  for (const [bi, x] of list.entries()) {
    const block = b.block(x.name || (x.moves.length === 1 ? `Lift ${bi + 1}` : `Block ${String.fromCharCode(65 + (bi % 26))}`), x.every ? `${x.rounds} ${x.rounds > 1 ? 'rounds' : 'round'}, a new set every ${x.every} s` : `${x.rounds} ${x.rounds > 1 ? (x.moves.length > 1 ? 'rounds' : 'sets') : x.moves.length > 1 ? 'round' : 'set'}${x.rounds > 1 && x.rest ? `, ${x.rest} s rest` : ''}`);
    const rest = (sec: number, at: Partial<Segment>) => { if (sec > 0) work.push({ kind: 'rest', sec, block, ...at }); };
    for (let q = 0; q < x.rounds; q++) for (const [k, m] of x.moves.entries()) {
      const e = BY_ID[m.ex], end = q === x.rounds - 1, at = { round: q + 1, rounds: x.rounds, station: k + 1, stations: x.moves.length }, lastMove = k === x.moves.length - 1, side = b.two(e) ? 2 : 1, only = b.side(e), t = m.tempo && canTempo(e) ? m.tempo : undefined, one = t ? total(t) : repSeconds(e);
      const add = (reps: number, share = 1, extra: Partial<Segment> = {}) => {
        const n = e.sides === 'alternating' ? Math.max(2, Math.round(reps / 2) * 2) : Math.max(1, reps) * side, need = Math.ceil(n * one) + 4 * side;
        const sec = x.every ? Math.max(x.every, need) : extra.most ? Math.ceil(need * 1.5) : need;
        work.push({ kind: 'work', sec, ex: e.id, block, zone: 'lift', goal: 'required', reps: n, repSec: one, split: side === 2, ...weigh(e, m, q, t, share), ...(t ? { tempo: t } : {}), ...only, ...at, ...extra });
      };
      if (e.hold || m.sec) work.push({ ...b.timed(e, m.sec ?? 30, e.pattern === 'cardio' ? 'push' : 'lift'), ...(e.hold ? {} : t ? timedTempo(t, m.sec!, side) : {}), ...weigh(e, m, q, t), ...(t ? { tempo: t } : {}), block, ...at });
      else {
        const reps = m.reps?.[Math.min(q, m.reps.length - 1)] ?? 10, last = end ? m.last ?? 'none' : 'none';
        add(reps, 1, last === 'most' && !x.every ? { most: true } : {});
        if (last === 'drop' && !x.every) for (const share of [0.8, 0.64]) { rest(8, { ...at, note: 'Drop the weight' }); add(reps, share, { note: 'Drop set' }); }
        if (last === 'pause' && !x.every) for (let i = 0; i < 2; i++) { rest(15, { ...at, note: 'Short pause' }); add(Math.max(1, Math.ceil(reps / 2)), 1, { note: 'Rest-pause' }); }
      }
      if (!(end && lastMove)) { const s = x.every ? (m.sec ? x.every - m.sec : 0) : lastMove ? x.rest : x.between; rest(s, at); }
    }
    if (bi < list.length - 1) rest(x.after, { round: x.rounds, rounds: x.rounds });
  }
  const segs: Segment[] = [{ kind: 'ready', sec: tune.ready, block: c.warm ? w : 1 }], part = ends(b, work, segs, w);
  if (c.warm) part.warmUp(c.warm * 60); segs.push(...work); if (c.cool) part.coolDown(c.cool * 60);
  if (!c.warm) { b.blocks.shift(); segs.forEach((s) => s.block--); }
  if (!b.blocks.length) b.block('Empty', '');
  return soften({ id: `custom-${c.id}-${c.at}`, title: c.name, focus: c.focus, area: 'full', format: 'Custom', why: 'Built by you, set by set.', minutes: Math.max(1, Math.round(segs.reduce((a, s) => a + s.sec, 0) / 60)), blocks: b.blocks, segments: segs, seed: hash(c.id) }, capOf(r.able ?? ABLE), r.ease);
}
const timedTempo = (t: Tempo, sec: number, side: number): Partial<Segment> => ({ goal: 'optional', reps: Math.max(1, Math.floor(sec / side / total(t))) * side, repSec: total(t) });
const hash = (s: string) => { let h = 5381; for (const c of s) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h; };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const newMove = (ex: string): CustomMove => { const e = BY_ID[ex]; return e.hold || e.pattern === 'cardio' || repSeconds(e) < 0.6 ? { ex, sec: 30 } : { ex, reps: [e.pattern === 'core' ? 12 : 10] }; };
export const newBlock = (): CustomBlock => ({ name: '', rounds: 3, between: 0, rest: 60, after: 60, moves: [] });

/** Opens a generated workout for editing. */
export function fromWorkout(w: Workout): Custom {
  const mins = (k: string) => Math.round(w.segments.filter((s) => w.blocks[s.block].kind === k).reduce((a, s) => a + s.sec, 0) / 60);
  const blocks = w.blocks.flatMap((b, i): CustomBlock[] => {
    if (b.kind !== 'main') return []; const l = w.segments.filter((s) => s.block === i && s.kind !== 'ready'), work = l.filter((s) => s.ex); if (!work.length) return [];
    const by = new Map<string, Segment[]>(); for (const s of work) { const k = `${s.station ?? 0}|${s.ex}`; by.set(k, [...(by.get(k) ?? []), s]); }
    const rounds = Math.max(...[...by.values()].map((x) => x.length)), first = (f: (s: Segment, n: number) => boolean) => l.find((s, n) => s.kind === 'rest' && n < l.length - 1 && f(s, n))?.sec ?? 0, laps = rounds > 1 && by.size > 1 && work[0].ex === work[1]?.ex ? false : true, tail = l[l.length - 1].kind === 'rest' ? l[l.length - 1].sec : 0;
    const every = b.name.startsWith('Every minute') ? 60 : undefined, base = { between: every ? 0 : laps ? first((s) => s.station !== s.stations) : 0, rest: every ? 0 : first((s) => s.station === s.stations || s.station === undefined || !laps), after: tail || 0, ...(every ? { every } : {}) };
    const list = [...by.values()].map((x): CustomMove => { const s = x[0], e = BY_ID[s.ex!], half = s.split ? 2 : 1, same = x.every((y) => y.reps === s.reps); return { ex: e.id, ...(s.goal === 'required' ? { reps: same ? [s.reps! / half] : x.map((y) => y.reps! / half) } : { sec: s.sec }), ...(s.tempo ? { tempo: s.tempo } : {}) }; });
    // A block without shared rounds, such as one effort after another, keeps every move once.
    return list.length > TOP.moves ? [{ name: b.name, rounds, ...base, moves: list.slice(0, TOP.moves) }, { name: `${b.name}, part 2`.slice(0, 40), rounds, ...base, moves: list.slice(TOP.moves, TOP.moves * 2) }] : [{ name: b.name, rounds, ...base, moves: list }];
  });
  return { id: newId(), name: w.title.slice(0, 60), focus: w.focus, warm: mins('warm'), cool: mins('cool'), blocks: blocks.slice(0, TOP.blocks), at: Date.now() };
}

type Pick = (ids: string[]) => string;
const B = (name: string, rounds: number, rest: number, l: CustomMove[], o: Partial<CustomBlock> = {}): CustomBlock => ({ name, rounds, rest, between: 0, after: 90, moves: l, ...o });
const t = (down: number, hold: number, up: number, top = 0): Tempo => ({ down, hold, up, top });
/** Starting points. `one` takes the first move the user has the equipment for. */
export const TEMPLATES: { id: string; name: string; why: string; focus: Focus; make(one: Pick): CustomBlock[] }[] = [
  { id: 'five', name: '5 by 5', focus: 'strength', why: 'Five heavy sets of five on three big lifts, with long rests.', make: (p) => [B('Squat', 5, 150, [{ ex: p(['bb-squat', 'goblet-squat', 'front-squat', 'squat']), reps: [5] }]), B('Press', 5, 150, [{ ex: p(['bb-bench', 'bench-press', 'floor-press', 'pushup']), reps: [5] }]), B('Row', 5, 120, [{ ex: p(['bb-row', 'row', 'sus-row', 'prone-pulldown']), reps: [5] }])] },
  { id: 'ten', name: '10 by 10', focus: 'strength', why: 'Ten sets of ten on one pair of lifts at an easy weight. Very hard by the end.', make: (p) => [B('Main pair', 10, 60, [{ ex: p(['bench-press', 'floor-press', 'pushup']), reps: [10], tempo: t(3, 0, 1) }, { ex: p(['row', 'bb-row', 'sus-row', 'prone-pulldown']), reps: [10], tempo: t(3, 0, 1) }], { between: 30 })] },
  { id: 'pyramid', name: 'Weight pyramid', focus: 'strength', why: 'Reps fall from 12 to 6 while the weight climbs about 10% each set.', make: (p) => [B('Legs', 4, 90, [{ ex: p(['bb-squat', 'goblet-squat', 'front-squat', 'split-squat']), reps: [12, 10, 8, 6], step: 10 }]), B('Shoulders', 4, 90, [{ ex: p(['bb-press', 'shoulder-press', 'pike-pushup']), reps: [12, 10, 8, 6], step: 10 }]), B('Back', 4, 90, [{ ex: p(['one-arm-row', 'row', 'bb-row', 'sus-row', 'superman']), reps: [12, 10, 8, 6], step: 10 }])] },
  { id: 'drop', name: 'Drop-set finish', focus: 'strength', why: 'Three normal sets, then two quick drops in weight on the last one.', make: (p) => [B('Chest', 3, 75, [{ ex: p(['bench-press', 'floor-press', 'pushup']), reps: [10], last: 'drop' }]), B('Shoulders', 3, 60, [{ ex: p(['lateral-raise', 'pike-pushup']), reps: [12], last: 'drop' }]), B('Arms', 3, 60, [{ ex: p(['curl', 'bb-curl', 'prone-pulldown']), reps: [10], last: 'drop' }, { ex: p(['triceps-ext', 'floor-dip']), reps: [10], last: 'pause' }])] },
  { id: 'slow', name: 'Slow lowering', focus: 'tempo', why: 'Five seconds down, one second up, and a long pause to finish.', make: (p) => [B('Legs', 3, 75, [{ ex: p(['goblet-squat', 'bb-squat', 'squat']), reps: [8], tempo: t(5, 0, 1) }]), B('Push and pull', 3, 60, [{ ex: p(['floor-press', 'bb-bench', 'pushup']), reps: [8], tempo: t(5, 0, 1) }, { ex: p(['row', 'bb-row', 'sus-row', 'prone-pulldown']), reps: [8], tempo: t(4, 0, 1, 1) }], { between: 15 }), B('Hold the bottom', 2, 60, [{ ex: p(['split-squat']), reps: [6], tempo: t(3, 3, 1) }])] },
  { id: 'emom', name: 'Every minute', focus: 'hiit', why: 'A new set at the top of each minute. Finish early and rest longer.', make: (p) => [B('Every minute', 5, 0, [{ ex: p(['swing', 'rdl', 'glute-bridge']), reps: [12] }, { ex: 'pushup', reps: [10] }, { ex: p(['goblet-squat', 'squat']), reps: [12] }, { ex: 'plank', sec: 40 }], { every: 60 })] },
];
export function fromTemplate(id: string, r: Omit<Request, 'focus' | 'area' | 'minutes' | 'seed' | 'format'>): Custom {
  const x = TEMPLATES.find((y) => y.id === id)!, b = new Builder({ ...r, level: 3, focus: 'strength', area: 'full', minutes: 30, seed: 1, format: '' });
  return { id: newId(), name: x.name, focus: x.focus, warm: 5, cool: 3, at: Date.now(), blocks: x.make((ids) => ids.find((i) => b.can(BY_ID[i])) ?? ids[ids.length - 1]) };
}
