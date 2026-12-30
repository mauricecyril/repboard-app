import type { Exercise, Seat, Station } from '../data/exercises.ts';

export type Unit = 'lb' | 'kg';
export type Level = 1 | 2 | 3;
/** What the coach holds: a block dumbbell, a round or hex dumbbell, a kettlebell and so on. */
export type Tool = 'pb' | 'db' | 'kb' | 'stack' | 'rings' | 'bb' | 'plates' | 'stand';
/** These ids are in people's saved settings and backups, so they stay as they are. 'powerblock' and 'pbkettle' are the adjustable block dumbbells and kettlebells. */
export type SetKind = 'powerblock' | 'adjustable' | 'dumbbells' | 'pbkettle' | 'adjkettle' | 'kettlebells' | 'machine' | 'club' | 'barbell';
/** One thing on the user's rack. They can own any number of them. */
export type By = 'steps' | 'list' | 'plates';
export interface GearSet {
  id: string; kind: SetKind; model: string; unit: Unit; min: number; max: number; step: number;
  /** Weights taken out by hand, for example a setting the user does not have. */
  removed: number[];
  /** While a workout is made: use nothing lighter than `from`, or only what is lighter than `under`. Both in pounds, never saved. */
  from?: number; under?: number;
  /** For adjustable weights the user sets up: even steps from `min` to `max`, the exact settings in `list`, or a handle of `min` with the plates in `list`. Steps when left out. */
  by?: By;
  /** What the user calls it. */
  name?: string;
  /** Fixed weights the user owns. For a barbell or plate-loaded dumbbells, one entry for each pair of plates, and `min` is the bar. */
  list: number[];
  /** Two of each, so moves that need one in each hand are possible. */
  pair: boolean; on: boolean;
  /** What a machine can do. */
  stations?: Station[];
}
export const STATIONS: Record<Station, string> = { press: 'Chest press arms', fly: 'Chest fly pads', lat: 'High pulley and lat bar', low: 'Low pulley', leg: 'Leg roller', cable: 'Adjustable cables', smith: 'Smith machine', sled: 'Leg press', over: 'Shoulder press', row: 'Seated row', ham: 'Seated leg curl', hip: 'Hip abductor and adductor', calf: 'Calf raise', glute: 'Glute kickback', abs: 'Ab crunch', dip: 'Seated dip' };
/** What a home gym can have. The rest are machines of their own. */
export const HOME: Station[] = ['press', 'fly', 'lat', 'low', 'leg'];
export const isStack = (s: GearSet) => s.kind === 'machine' || s.kind === 'club';
/** How a bench can be set. */
export type Bench = 'none' | 'flat' | 'incline' | 'decline' | 'both' | 'fixed';
export const BENCHES: Record<Exclude<Bench, 'none'>, { name: string; blurb: string; seats: Seat[] }> = {
  flat: { name: 'Flat only', blurb: 'Does not adjust', seats: ['bench'] },
  incline: { name: 'Flat and incline', blurb: 'The back tilts up', seats: ['bench', 'incline'] },
  decline: { name: 'Flat and decline', blurb: 'The head end tilts down', seats: ['bench', 'decline'] },
  both: { name: 'Flat, incline and decline', blurb: 'Tilts both ways', seats: ['bench', 'incline', 'decline'] },
  fixed: { name: 'Incline only', blurb: 'Does not go flat', seats: ['incline'] },
};
export const seatsOf = (g: Gear): Seat[] => [...(g.bench === 'none' ? [] : BENCHES[g.bench].seats), ...(g.chair ? ['chair' as const] : []), ...(g.stool ? ['stool' as const] : [])];
export interface Gear { sets: GearSet[]; bench: Bench; chair: boolean; stool: boolean; bar: boolean; dips: boolean; rings: boolean; straps: boolean; bike: boolean; rope: boolean; wheel: boolean; ball: boolean; mix: boolean;
  /** A flat-sided half ball. */ dome: boolean; rack: Rack; /** The rack has a pull-up bar. */ rackBar: boolean;
  /** Pivot for one end of a barbell, belt squat, hack squat, reverse hyper, and a back extension bench. */ land: boolean; belt: boolean; hack: boolean; hyper: boolean; ghd: boolean; /** Cardio machines. */ rower: boolean; tread: boolean; ellip: boolean; stairs: boolean; airbike: boolean;
  /** Things to hit: a hanging heavy bag, one that stands on the floor, a jab bag, a double-end bag and a speed bag. `kicks` adds kicks and knees. */ bag: boolean; stand: boolean; jab: boolean; dend: boolean; speed: boolean; kicks: boolean; /** Long resistance bands, a door anchor for them, and short loops. */ band: boolean; anchor: boolean; loop: boolean; step: boolean }
export type Rack = 'none' | 'power' | 'half' | 'stands';
export const RACKS: Record<Exclude<Rack, 'none'>, { name: string; blurb: string }> = {
  power: { name: 'Power rack', blurb: 'Four posts with safety bars' }, half: { name: 'Half rack', blurb: 'Two posts with safety arms' }, stands: { name: 'Squat stands', blurb: 'Two posts, no pull-up bar' },
};
export const hasRack = (g: Gear) => g.rack !== 'none';
export const hasBar = (g: Gear) => g.bar || ((g.rack === 'power' || g.rack === 'half') && g.rackBar);
export interface Lift { v: number; u: Unit }
export type Kit = 'all' | 'db' | 'kb' | 'bb' | 'gym' | 'bw' | 'bike' | 'rope' | Ride;
/** Cardio on one thing. */
export type Ride = 'bike' | 'rope' | 'rower' | 'tread' | 'ellip' | 'stairs' | 'airbike' | 'box';
export const RIDE: Record<Ride, string> = { bike: 'Cardio on the bike', rope: 'Cardio with the rope', rower: 'Cardio on the rower', tread: 'Cardio on the treadmill', ellip: 'Cardio on the elliptical', stairs: 'Cardio on the stair climber', airbike: 'Cardio on the air bike', box: 'Boxing' };
export const isRide = (k?: string): k is Ride => !!k && k in RIDE;
export const hasRide = (g: Gear, k: Ride) => (k === 'box' ? g.bag || g.stand || g.jab || g.dend || g.speed : g[k]);

const range = (a: number, b: number, s: number) => { const o: number[] = []; for (let v = a; v <= b + 1e-6 && o.length < 200; v += s) o.push(Math.round(v * 100) / 100); return o; };
const tens = (from: number, to: number) => { const o: number[] = []; for (let v = from; v <= to; v += 10) o.push(v, v + 5, v + 7.5); return o; };
const ELITE = [5, 7.5, 10, ...tens(10, 80).slice(1), 90];
const C125 = [...range(12.5, 102.5, 7.5), 110, 120, 125];

const PINS = [...range(2.5, 10, 2.5), ...range(15, 200, 5)], STACK = range(10, 300, 10), SLED = [...range(10, 100, 10), ...range(120, 800, 20)], SMITH = [15, 20, ...range(25, 405, 5)], CLUB = [...range(5, 50, 5), ...range(60, 300, 10), ...range(320, 800, 20)];

export interface Model { id: string; kind: SetKind; name: string; group: string; weights: number[]; caps?: number[]; pair?: boolean; stations?: Station[] }
/**
 * Pounds in each hand. Current and commercial block models come from the maker's site (powerblock.com), retired ones from
 * retailer listings, Bowflex and NÜOBELL from published reviews and Rogue (all checked December 2026).
 * Listings for the Sport 9.0 and U-90 stop at 50 lb, so their expansion steps follow the EXP pattern.
 */
export const MODELS: Model[] = [
  { id: 'sport24', kind: 'powerblock', name: 'Sport 24', group: 'Home', weights: range(3, 24, 3) },
  { id: 'pro32', kind: 'powerblock', name: 'Pro 32', group: 'Home', weights: range(4, 32, 4) },
  { id: 'pro50', kind: 'powerblock', name: 'Pro 50', group: 'Home', weights: range(5, 50, 2.5) },
  { id: 'elite90', kind: 'powerblock', name: 'Elite USA 90', group: 'Home', weights: ELITE, caps: [50, 70, 90] },
  { id: 'pro100', kind: 'powerblock', name: 'Pro 100 EXP', group: 'Home', weights: [5, 10, ...tens(10, 90).slice(1), 100], caps: [40, 60, 80, 100] },
  { id: 'com32', kind: 'powerblock', name: 'Commercial Pro 32', group: 'Commercial', weights: range(4, 32, 4) },
  { id: 'com50', kind: 'powerblock', name: 'Commercial Pro 50', group: 'Commercial', weights: range(10, 50, 5) },
  { id: 'com100', kind: 'powerblock', name: 'Commercial Pro 100', group: 'Commercial', weights: range(5, 100, 5) },
  { id: 'com125', kind: 'powerblock', name: 'Commercial Pro 125', group: 'Commercial', weights: C125 },
  { id: 'com175', kind: 'powerblock', name: 'Commercial Pro 175', group: 'Commercial', weights: [...C125, ...range(137.5, 175, 7.5)] },
  { id: 'eliteexp', kind: 'powerblock', name: 'Elite EXP', group: 'Older models', weights: ELITE, caps: [50, 70, 90] },
  { id: 'proexp', kind: 'powerblock', name: 'Pro EXP', group: 'Older models', weights: ELITE, caps: [50, 70, 90] },
  { id: 'sportexp', kind: 'powerblock', name: 'Sport EXP', group: 'Older models', weights: ELITE, caps: [50, 70, 90] },
  { id: 'sport50', kind: 'powerblock', name: 'Sport 5.0', group: 'Older models', weights: range(5, 65, 5), caps: [50, 65] },
  { id: 'sport90', kind: 'powerblock', name: 'Sport 9.0', group: 'Older models', weights: ELITE, caps: [50, 70, 90] },
  { id: 'u90', kind: 'powerblock', name: 'U-90', group: 'Older models', weights: ELITE, caps: [50, 90] },
  { id: 'custom', kind: 'powerblock', name: 'Another model', group: 'Older models', weights: [] },
  { id: 'pbk20', kind: 'pbkettle', name: 'Sport 10-20', group: '', weights: [10, 15, 20] },
  { id: 'pbk35', kind: 'pbkettle', name: 'Pro 18-35', group: '', weights: [18, 22, 26, 35] },
  { id: 'pbk62', kind: 'pbkettle', name: 'Pro 35-62', group: '', weights: [35, 44, 53, 62] },
  { id: 'custom', kind: 'adjustable', name: 'Set up my own', group: '', weights: [] },
  { id: 'bf552', kind: 'adjustable', name: 'Bowflex 552', group: '', weights: [...range(5, 25, 2.5), 30, 35, 40, 45, 50, 52.5] },
  { id: 'bf1090', kind: 'adjustable', name: 'Bowflex 1090', group: '', weights: range(10, 90, 5) },
  { id: 'nuo80', kind: 'adjustable', name: 'NÜOBELL 80', group: '', weights: range(5, 80, 5) },
  { id: 'custom', kind: 'adjkettle', name: 'Set up my own', group: '', weights: [] },
  { id: 'custom', kind: 'machine', name: 'Any home gym', group: '', weights: [] },
  ...([['mwm990', 'MWM-990', 150], ['mwm988', 'MWM-988', 150], ['mwm989', 'MWM-989', 150], ['mwm4965', 'MWM-4965', 150], ['mwm8178', 'MWM-8178', 150], ['mwm8147', 'MWM-8147', 150], ['mkm81010', 'Club MKM-81010', 200], ['mkm81030', 'MKM-81030', 100]] as const).map(([id, n, max]): Model => ({ id, kind: 'machine', name: `Marcy ${n}`, group: '', weights: range(10, max, 10) })),
  // Stacks differ from gym to gym, so these are common ranges that the user can trim or replace.
  { id: 'full', kind: 'club', name: 'Every machine below', group: 'All at once', weights: CLUB, stations: Object.keys(STATIONS) as Station[] },
  ...([['trainer', 'Functional trainer', 'Cables', PINS, 'cable'], ['cables', 'Cable station with bars', 'Cables', PINS, 'cable lat low'], ['lat', 'Lat pulldown', 'Upper body', STACK, 'lat'], ['row', 'Seated row', 'Upper body', STACK, 'row'], ['press', 'Chest press', 'Upper body', STACK, 'press'], ['over', 'Shoulder press', 'Upper body', STACK, 'over'], ['fly', 'Pec deck', 'Upper body', STACK, 'fly'], ['dip', 'Seated dip', 'Upper body', STACK, 'dip'], ['abs', 'Ab crunch', 'Upper body', STACK, 'abs'],
    ['sled', 'Leg press', 'Legs', SLED, 'sled'], ['leg', 'Leg extension', 'Legs', STACK, 'leg'], ['ham', 'Seated leg curl', 'Legs', STACK, 'ham'], ['hip', 'Hip abductor and adductor', 'Legs', STACK, 'hip'], ['calf', 'Calf raise', 'Legs', STACK, 'calf'], ['glute', 'Glute kickback', 'Legs', STACK, 'glute'], ['smith', 'Smith machine', 'Bar on rails', SMITH, 'smith']] as const).map(([id, name, group, weights, st]): Model => ({ id, kind: 'club', name, group, weights: [...weights], stations: st.split(' ') as Station[] })),
  { id: 'custom', kind: 'club', name: 'Set my own range', group: 'Something else', weights: [] },
  { id: 'bf840', kind: 'adjkettle', name: 'Bowflex 840', group: '', weights: [8, 12, 20, 25, 35, 40] },
];
export const KINDS: Record<SetKind, { name: string; blurb: string; tool: Tool }> = {
  powerblock: { name: 'Adjustable Block Dumbbells', blurb: 'Every home, commercial and older model', tool: 'pb' },
  adjustable: { name: 'Adjustable dumbbells', blurb: 'Any kind. Set your own steps, weights or plates', tool: 'db' },
  pbkettle: { name: 'Adjustable Block Kettlebell', blurb: '10 to 62 lb', tool: 'kb' },
  dumbbells: { name: 'Fixed dumbbells', blurb: 'Free weights, one size each', tool: 'db' },
  kettlebells: { name: 'Fixed kettlebells', blurb: 'One size each', tool: 'kb' },
  barbell: { name: 'Barbell and plates', blurb: 'Any bar with your own plates', tool: 'bb' },
  machine: { name: 'Home gym machine', blurb: 'Marcy, cable towers and weight-stack gyms', tool: 'stack' },
  club: { name: 'Commercial gym machine', blurb: 'Cables, leg press, Smith machine and 13 more', tool: 'stack' },
  adjkettle: { name: 'Adjustable kettlebell', blurb: 'Any kind. Set your own steps or weights', tool: 'kb' },
};
export const modelOf = (s: GearSet) => MODELS.find((m) => m.kind === s.kind && m.id === s.model);
export const isFixed = (s: GearSet) => s.kind === 'dumbbells' || s.kind === 'kettlebells';
export const isBarbell = (s: GearSet) => s.kind === 'barbell';
/** How the user described their own adjustable weights, or nothing for a known model and other kinds. */
export const byOf = (s: GearSet): By | undefined => (isCustom(s) && !isStack(s) ? s.by ?? 'steps' : undefined);
export const isPlated = (s: GearSet) => byOf(s) === 'plates';
export const isCustom = (s: GearSet) => !isFixed(s) && !isBarbell(s) && !modelOf(s)?.weights.length;
/** Picking a model fills in its range. */
export function withModel(s: GearSet, id: string): GearSet {
  const m = MODELS.find((x) => x.kind === s.kind && x.id === id), w = m?.weights ?? [];
  return { ...s, model: id, removed: [], ...(w.length ? { unit: 'lb' as const, min: w[0], max: w[w.length - 1] } : {}), ...(m?.stations ? { stations: [...m.stations] } : {}) };
}
export function newSet(kind: SetKind): GearSet {
  if (kind === 'barbell') return { id: Math.random().toString(36).slice(2, 9), kind, model: 'custom', unit: 'lb', min: 45, max: 0, step: 0, removed: [], list: [45, 35, 25, 10, 10, 5, 2.5], pair: true, on: true };
  const kb = KINDS[kind].tool === 'kb', gym = kind === 'machine' || kind === 'club', s: GearSet = { id: Math.random().toString(36).slice(2, 9), kind, model: 'custom', unit: 'lb', min: kb || gym ? 10 : 5, max: gym ? 150 : kb ? 40 : 50, step: gym ? 10 : 5, removed: [], list: kb ? [18, 26, 35] : [5, 10, 15, 20, 25], pair: !kb, on: true, ...(gym ? { stations: [...HOME] } : {}) };
  return withModel(s, kind === 'powerblock' ? 'pro50' : kind === 'pbkettle' ? 'pbk35' : kind === 'club' ? 'full' : 'custom');
}
export const DEFAULT_GEAR: Gear = { sets: [{ ...newSet('powerblock'), id: 'first' }], bench: 'none', chair: false, stool: false, bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, mix: true, dome: false, band: false, anchor: false, loop: false, step: false, rack: 'none', rackBar: true, land: false, belt: false, hack: false, hyper: false, ghd: false, rower: false, tread: false, ellip: false, stairs: false, airbike: false, bag: false, stand: false, jab: false, dend: false, speed: false, kicks: false };

const round = (v: number) => Math.round(v * 100) / 100;
/** Plate sizes for a new bar, one pair of each unless repeated. */
export const PLATES = { lb: [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25], kg: [25, 20, 15, 10, 5, 2.5, 1.25, 0.5] } as const;
/** Every total the plates can make, with the fewest plates for each. `one` loads a single end, as on a pivot. */
const known = new WeakMap<number[], [Map<number, number[]>?, Map<number, number[]>?]>();
function combos(s: GearSet, one: boolean) {
  let hit = known.get(s.list); if (!hit) known.set(s.list, (hit = [])); return (hit[one ? 1 : 0] ??= combine(s, one));
}
function combine(s: GearSet, one: boolean) {
  const best = new Map<number, number[]>([[0, []]]), pool = (one ? s.list.flatMap((p) => [p, p]) : s.list).slice(0, 24).sort((a, b) => b - a);
  for (const p of pool) for (const [t, l] of [...best]) { const n = round(t + p), was = best.get(n); if (n <= 600 && (!was || was.length > l.length + 1)) best.set(n, [...l, p]); }
  return best;
}
/** Weights this set can give an exercise: the bar with plates, plates alone, or the set as it is. */
export function loads(ex: Pick<Exercise, 'plates' | 'rig'>, s: GearSet): number[] {
  if (!isBarbell(s) || !ex.plates) return ownedWeights(s);
  const one = ex.rig === 'land'; return [...combos(s, one).keys()].filter((v) => v > 0).map((v) => round(one ? v : v * 2)).sort((a, b) => a - b);
}
/** How to load the bar: "45 + 10 each side". */
export function plateText(ex: Pick<Exercise, 'plates' | 'rig'>, s: GearSet, v: number) {
  const one = ex.rig === 'land', side = round(one ? v : (v - (ex.plates ? 0 : s.min)) / 2); if (side <= 0) return isBarbell(s) ? 'Empty bar' : 'Empty handle';
  const l = combos(s, one).get(side); return l ? `${l.join(' + ')} ${s.unit}${one ? ' on the free end' : ' each side'}` : undefined;
}

/** Every weight a set allows before individual removals. */
export function allWeights(s: GearSet): number[] {
  if (isBarbell(s) || isPlated(s)) return s.min > 0 ? [...combos(s, false).keys()].map((v) => round(s.min + v * 2)).sort((a, b) => a - b) : [];
  if (isFixed(s) || byOf(s) === 'list') return [...new Set(s.list)].filter((v) => v > 0).sort((a, b) => a - b);
  if (!isCustom(s)) return modelOf(s)!.weights.filter((v) => v <= s.max + 1e-6);
  if (!(s.step > 0) || !(s.min > 0) || s.max < s.min) return [];
  const r = range(s.min, s.max, s.step);
  return r[r.length - 1] < s.max - 1e-6 && r.length < 200 ? [...r, s.max] : r;
}
export const ownedWeights = (s: GearSet) => allWeights(s).filter((v) => !s.removed.includes(v));
const group = (t: Tool): Kit => (t === 'kb' ? 'kb' : t === 'bb' ? 'bb' : t === 'stack' ? 'gym' : 'db');
export const inUse = (sets: GearSet[], kit: Kit = 'all') => (kit === 'bw' ? [] : sets.filter((s) => s.on && ownedWeights(s).length && (kit === 'all' || group(KINDS[s.kind].tool) === kit)));
export const setName = (s: GearSet) => { const m = modelOf(s); return s.name && isCustom(s) ? s.name : s.kind === 'powerblock' ? (isCustom(s) ? KINDS.powerblock.name : `${KINDS.powerblock.name}, ${m!.name}`) : s.kind === 'club' ? (s.model === 'full' ? 'Commercial gym machines' : isCustom(s) ? KINDS.club.name : m!.name) : s.kind === 'pbkettle' ? [KINDS.pbkettle.name, m?.name].filter(Boolean).join(', ') : m && !isCustom(s) ? m.name + (s.kind === 'adjkettle' ? ' kettlebell' : '') : KINDS[s.kind].name; };

const LB = 2.20462;
export const inLb = (v: number, u: Unit) => (u === 'kg' ? v * LB : v);
const LEVEL = { 1: 0.55, 2: 1, 3: 1.35 } as const;

/** Sets that can load this exercise: the right kind of weight, and two of them when both hands need one. */
export const setsFor = (ex: Exercise, sets: GearSet[]) => (ex.bb || ex.plates ? sets.filter(isBarbell) : ex.station ? sets.filter((s) => isStack(s) && s.stations?.includes(ex.station!)) : ex.db ? sets.filter((s) => !isStack(s) && !isBarbell(s) && (KINDS[s.kind].tool === 'kb' ? !!ex.kb : ex.kb !== 'only') && (ex.db !== 'two' || s.pair)) : []);

/** The same sets, for main moves from a minimum up, or for light work below it. */
export const bounded = (sets: GearSet[], min: Lift | undefined, light = false): GearSet[] => sets.map((s) => { const { from: _, under: __, ...own } = s, v = min && min.v > 0 ? inLb(min.v, min.u) - 1e-6 : 0; return v ? { ...own, ...(light ? { under: v } : { from: v }) } : s.from || s.under ? own : s; });
/** The sets and weights this exercise can use. When nothing owned is inside the bounds, the closest weight owned stands in. */
export function within(ex: Exercise, sets: GearSet[]): { s: GearSet; own: number[] }[] {
  const all = setsFor(ex, sets).map((s) => ({ s, own: loads(ex, s) })); if (!all.some(({ s }) => s.from || s.under)) return all;
  const l = all.map(({ s, own }) => ({ s, own: own.filter((v) => (!s.from || inLb(v, s.unit) >= s.from) && (!s.under || inLb(v, s.unit) < s.under)) })).filter((x) => x.own.length); if (l.length) return l;
  const light = all.some(({ s }) => s.under), one = all.flatMap(({ s, own }) => (own.length ? [{ s, own: [own[light ? 0 : own.length - 1]] }] : [])).sort((a, b) => (inLb(a.own[0], a.s.unit) - inLb(b.own[0], b.s.unit)) * (light ? 1 : -1)); return one.slice(0, 1);
}
export interface Choice { weight: number; unit: Unit; tool: Tool; atMax: boolean; /** Plates to put on. */ plates?: string }
/**
 * Chooses the owned weight closest to the target without overshooting it by much, across everything the user owns.
 * `saved` is what the user last settled on for this exercise and beats the estimate.
 * Returns null when even the lightest suitable weight is far too heavy.
 */
export function chooseWeight(ex: Exercise, sets: GearSet[], level: Level, factor: number, saved?: Lift): Choice | null {
  if (!ex.load) return null;
  const target = (saved ? inLb(saved.v, saved.u) : ex.load * LEVEL[level]) * factor;
  let best: (Choice & { off: number }) | null = null;
  for (const { s, own } of within(ex, sets)) {
    const lb = (v: number) => inLb(v, s.unit), tool = ex.plates ? 'plates' : KINDS[s.kind].tool;
    if (!own.length || lb(own[0]) > target * 1.7) continue;
    let w = own[0]; for (const v of own) if (lb(v) <= target * (saved || isBarbell(s) ? 1.01 : 1.08)) w = v;
    // Swings feel right with a kettlebell, so it wins unless a dumbbell fits far better.
    const off = Math.abs(Math.log(lb(w) / target)) - (tool === 'kb' && ex.db === 'swing' ? 0.3 : 0);
    if (!best || off < best.off - 0.02) best = { weight: w, unit: s.unit, tool, atMax: w === own[own.length - 1] && target > lb(w) * 1.15, off, ...(isBarbell(s) || isPlated(s) ? { plates: plateText(ex, s, w) } : {}) };
  }
  if (!best) return null;
  const { off: _, ...pick } = best; return pick;
}
/** The lightest weight the user owns that this exercise can use, however heavy it is. */
export function lightest(ex: Exercise, sets: GearSet[]): Choice | null {
  const l = within(ex, sets).flatMap(({ s, own }) => { const w = own[0]; return w === undefined ? [] : [{ weight: w, unit: s.unit, tool: ex.plates ? 'plates' as const : KINDS[s.kind].tool, atMax: false, ...(isBarbell(s) || isPlated(s) ? { plates: plateText(ex, s, w) } : {}) }]; });
  return l.length ? l.reduce((a, b) => (inLb(b.weight, b.unit) < inLb(a.weight, a.unit) ? b : a)) : null;
}
/** The closest weight the user owns to the one asked for. */
export function closest(e: Exercise, sets: GearSet[], level: Level, want: Lift): Lift | null { const c = chooseWeight(e, sets, level, 1, want); return c && { v: c.weight, u: c.unit }; }
/** The next owned weight up or down that works for this exercise. */
export function step(ex: Exercise, sets: GearSet[], from: Lift, dir: 1 | -1): Lift {
  const now = inLb(from.v, from.u), all = setsFor(ex, sets).flatMap((s) => loads(ex, s).map((v) => ({ v, u: s.unit }))).sort((a, b) => inLb(a.v, a.u) - inLb(b.v, b.u));
  return (dir > 0 ? all.find((x) => inLb(x.v, x.u) > now * 1.01) : all.reverse().find((x) => inLb(x.v, x.u) < now * 0.99)) ?? from;
}
/** Which weight the coach should hold when there is no workout to say so. */
export function toolFor(ex: Exercise, sets: GearSet[], own?: Pick<Gear, 'rings' | 'straps' | 'bag' | 'stand'>): Tool | undefined {
  if (ex.rig === 'bag') return own?.stand && !own.bag ? 'stand' : undefined;
  if (ex.bb) return 'bb'; if (ex.plates) return 'plates'; if (ex.station) return 'stack'; if (ex.rig === 'straps') return own?.rings && !own.straps ? 'rings' : undefined;
  if (!ex.db) return undefined; if (ex.kb === 'only') return 'kb';
  const s = setsFor(ex, sets), hand = sets.filter((x) => !isStack(x) && !isBarbell(x));
  // With only kettlebells picked, the coach never holds a dumbbell.
  return ex.db === 'swing' && s.some((x) => KINDS[x.kind].tool === 'kb') ? 'kb' : s[0] ? KINDS[s[0].kind].tool : hand.length && hand.every((x) => KINDS[x.kind].tool === 'kb') ? 'kb' : 'db';
}
/** Every hand weight the user has that this exercise can use, for choosing which one to look at. */
export function toolsFor(ex: Exercise, sets: GearSet[]): Tool[] {
  if (!ex.db || ex.bb || ex.plates || ex.station) return []; const l = [...new Set(setsFor(ex, sets).map((s) => KINDS[s.kind].tool))]; return ex.db === 'swing' ? l.sort((a, b) => +(b === 'kb') - +(a === 'kb')) : l;
}
