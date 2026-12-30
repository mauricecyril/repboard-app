import { useEffect, useState } from 'preact/hooks';
import { AUTO, type Area, type Focus, type Goal, type Part, type Request, type Tune } from './engine/generate.ts';
import { ABLE, plain, readAble, type Able } from './engine/able.ts';
import { easeOf, readIll, WELL, type Ill } from './engine/ease.ts';
import { DEFAULT_GEAR, hasBar, hasRack, inUse, KINDS, isRide, newSet, seatsOf, withModel, type Bench, type Gear, type GearSet, type Kit, type Level, type Lift } from './engine/weights.ts';
import type { Beep, Buzzer, Cue } from './engine/audio.ts';
import { allClips } from './engine/clips.ts';
import { RECAP, type RecapOptions } from './engine/recap.ts';
import { NO_HYPE, type ClipRef, type Hype } from './engine/hype.ts';
import { LOCAL, merge as joinCopies, print, stamp, type Copy, type Stamps } from './engine/merge.ts';
import type { Sore } from './engine/joints.ts';
import { PACE, readTempo, type Pace } from './engine/tempo.ts';
import type { Look } from './tv/protocol.ts';
import { CAST, type Cast } from './coach/figure.ts';
import type { Booked } from './engine/journal.ts';
import { readCustoms, type Custom } from './engine/custom.ts';
import type { Plan } from './engine/plan.ts';
import type { Body, Entry, Remind } from './engine/log.ts';
import { PRO, readPro, readScreen, SCREEN, type Pro, type Screen } from './engine/pro.ts';
import { setCuts } from './engine/zones.ts';
import { EAT, readAte, readEat, readFoods, type Ate, type Eat, type Food } from './engine/food.ts';
import { readSizes, type Len, type Size } from './engine/sizes.ts';
import { readSheet, SHEET, type SheetOptions } from './engine/sheet.ts';
import { MUSIC, readMusic, type Music } from './engine/music.ts';
import { ALERTS, readAlerts, type Ping } from './engine/remind.ts';
import { tidy } from './engine/tidy.ts';
import { readTips, TIPS, type Tips } from './engine/tips.ts';
import type { SavedProfile } from './engine/export.ts';

export interface Settings extends Cast { /** The safety notes have been read. */ care: boolean; gear: Gear; level: Level; lowImpact: boolean; /** Leave out moves on the floor. */ noFloor: boolean; /** Only moves that use equipment. */ onlyGear: boolean; sound: boolean; voice: boolean; volume: number; castId: string; tune: Tune; look: Look; buzzer: Buzzer; /** Countdown sound. */ beep: Beep; /** The user's own sound for a moment, by clip id. */ cues: Partial<Record<Cue, string>>; hype: Hype; /** Scales suggested starting weights. */ start: number; count: number;
  /** Log planned reps and weights, or have the user type them. */ logAs: 'assume' | 'ask'; remind: Remind; bodyUnit: 'lb' | 'kg'; /** For tape measurements. Follows the weight unit until chosen. */ lenUnit?: Len; health: Health; /** Joints to go easy on. */ sore: Sore; /** Pregnancy, disability, limb loss and injury. */ able: Able; /** Easier workouts while ill. */ ill: Ill; /** Advanced calisthenics in strength and abs workouts. */ skills: boolean; /** Calorie and macro tracking. */ eat: Eat; /** Work out the next weight or reps after each workout. */ grow: boolean; /** The bar or circle that shows the pace of each rep. */ pace: Pace; alerts: Alerts; /** What the page after a workout shows. */ recap: RecapOptions; /** How often workouts use easier, harder or different versions of a move. */ vary: 0 | 1 | 2; /** Form and technique tips. */ tips: Tips; /** Music during workouts. */ music: Music; /** What goes on a printed plan or workout. */ sheet: SheetOptions; /** Fine settings. */ pro: Pro; /** Drawing and copies on this device. */ screen: Screen }
/** `at` is a time of day, such as 18:00. `late` asks again when the day is nearly over. */
export interface Alerts { on: boolean; at: string; late: boolean; week: boolean; month: boolean; /** Other workout times, by weekday from 0 for Monday. */ days: Record<string, string>; /** Minutes before the workout. */ before: number; /** Measure and weigh in: never, weekly or monthly. */ body: 'off' | 'week' | 'month'; /** The user's own reminders. */ own: Ping[] }
/** `scale` is an openScale app and user, as "package#id". */
export interface Health { scale: string; read: boolean; write: boolean; /** Read heart rate for finished workouts. */ heart: boolean; /** Read meals, and workouts from other apps. */ meals?: boolean; others?: boolean; /** Send weigh-ins and meals from here. */ weigh?: boolean; feed?: boolean; age?: number; /** For the usual muscle and fat in each arm and leg. Centimeters. */ height?: number; sex?: 'm' | 'f' }
export interface Draft { focus: Focus; minutes: number; area: Area; format: string; seed: number; kit: Kit; parts: Part[] }
export interface State { settings: Settings; draft: Draft; plan: Plan | null; /** Finished or replaced plans, kept for the journal. */ plans: Plan[]; booked: Booked[]; /** Workouts the user built. */ customs: Custom[]; history: Entry[]; saved: Record<string, Lift>; streak: Record<string, number>; /** Reps added to counted sets, by exercise. */ extra: Record<string, number>; goals: Record<string, Goal>; weightsSet: boolean; body: Body[]; /** What was eaten, newest day first. */ food: Ate[]; /** Foods the user made or looked up. */ foods: Food[]; /** Tape measurements, newest day first. */ sizes: Size[] }
/** `ids` name the same person on every device. `named` is when the name was last changed. */
export interface Profile { id: string; name: string; ids?: string[]; named?: number }

const WHO = 'repboard.profiles', FIRST = 'main';
/** Each profile has its own record. The first one keeps the name used before profiles existed. */
const keyOf = (id: string) => (id === FIRST ? 'repboard.v1' : `repboard.p.${id}`);
const fresh = (): State => ({
  settings: { care: false, gear: { ...DEFAULT_GEAR }, level: 2, lowImpact: false, noFloor: false, onlyGear: false, sound: true, voice: true, volume: 0.8, castId: '', ...CAST, tune: { ...AUTO }, look: 'classic', buzzer: 'arena', beep: 'beep', cues: {}, hype: { ...NO_HYPE }, start: 1, count: 3, logAs: 'assume', remind: { week: true, month: true }, bodyUnit: 'lb', health: { scale: '', read: false, write: false, heart: false }, sore: {}, able: { ...ABLE }, ill: { ...WELL }, skills: false, eat: { ...EAT }, grow: true, pace: { ...PACE }, alerts: { ...ALERTS }, recap: { ...RECAP }, vary: 1, tips: { ...TIPS }, sheet: { ...SHEET }, music: { ...MUSIC }, pro: { ...PRO }, screen: { ...SCREEN } },
  draft: { focus: 'hiit', minutes: 30, area: 'full', format: 'auto', seed: Math.floor(Math.random() * 1e9), kit: 'all', parts: [] }, plan: null, plans: [], booked: [], customs: [], history: [], saved: {}, streak: {}, extra: {}, goals: {}, weightsSet: false, body: [], food: [], foods: [], sizes: [],
});
/** Fills in what older records and backups lack. */
function merge(raw: Record<string, any>): State { const f = fresh(), s = tidy(raw, f); return { ...f, ...Object.fromEntries(Object.keys(f).filter((k) => s[k] !== undefined).map((k) => [k, s[k]])), settings: { ...f.settings, ...s.settings, looks: { ...CAST.looks, ...s.settings?.looks }, tune: { ...AUTO, ...s.settings?.tune, tempo: readTempo(s.settings?.tune?.tempo) }, pace: { ...PACE, ...s.settings?.pace }, recap: { ...RECAP, ...s.settings?.recap }, tips: readTips(s.settings?.tips), sheet: readSheet(s.settings?.sheet), music: readMusic(s.settings?.music), pro: readPro(s.settings?.pro), screen: readScreen(s.settings?.screen), remind: { ...f.settings.remind, ...s.settings?.remind }, cues: { ...s.settings?.cues }, hype: { ...NO_HYPE, ...s.settings?.hype }, health: { ...f.settings.health, ...s.settings?.health }, sore: { ...s.settings?.sore }, able: readAble(s.settings?.able), ill: readIll(s.settings?.ill), eat: readEat(s.settings?.eat), alerts: readAlerts(s.settings?.alerts, ALERTS), gear: s.settings?.gear ? { ...DEFAULT_GEAR, ...s.settings.gear, bench: typeof s.settings.gear.bench === 'string' ? s.settings.gear.bench : s.settings.gear.bench ? 'flat' : 'none' } : fromFirst(s.settings) }, customs: readCustoms(s.customs), food: readAte(s.food), foods: readFoods(s.foods), sizes: readSizes(s.sizes), saved: lifts(s.saved, s.settings?.weights), draft: { ...f.draft, ...s.draft } }; }
function load(id: string): State {
  try { const s = JSON.parse(localStorage.getItem(keyOf(id)) ?? 'null'); return s && typeof s === 'object' ? merge(s) : fresh(); } catch { return fresh(); }
}
/** The first version kept one kind of weight and plain numbers. */
function fromFirst(o?: { bench?: boolean; weights?: { type: string; model: string; unit: 'lb' | 'kg'; min: number; max: number; step: number; removed: number[]; fixed: number[] } }): Gear {
  const w = o?.weights, g = { ...DEFAULT_GEAR, bench: (o?.bench ? 'flat' : 'none') as Bench }; if (!w) return g; if (w.type === 'none') return { ...g, sets: [] };
  const s = newSet(w.type === 'fixed' ? 'dumbbells' : w.type === 'adjustable' ? 'adjustable' : 'powerblock');
  return { ...g, sets: [{ ...(s.kind === 'powerblock' ? withModel(s, w.model) : s), ...(w.type !== 'powerblock' || w.model === 'custom' ? { unit: w.unit, min: w.min, step: w.step } : {}), max: w.max, removed: w.removed ?? [], list: w.fixed ?? s.list }] };
}
const lifts = (o: Record<string, Lift | number> = {}, w?: { type: string; model: string; unit: 'lb' | 'kg' }) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { v, u: w?.type === 'powerblock' && w.model !== 'custom' ? 'lb' as const : w?.unit ?? 'lb' as const } : v]));
let who = ((): { active: string; list: Profile[] } => {
  try { const w = JSON.parse(localStorage.getItem(WHO) ?? 'null'); if (Array.isArray(w?.list) && w.list.length) { const list = (w.list as Profile[]).filter((p) => p && typeof p.id === 'string').map((p) => ({ id: p.id, name: String(p.name), ...(Array.isArray(p.ids) ? { ids: p.ids.filter((x) => typeof x === 'string') } : {}), ...(p.named ? { named: Number(p.named) } : {}) })); if (list.length) return { list, active: list.some((p) => p.id === w.active) ? w.active : list[0].id }; } } catch { /* start with one */ }
  return { active: FIRST, list: [{ id: FIRST, name: 'My profile' }] };
})();
let state = load(who.active); setCuts(state.settings.pro.zones); const subs = new Set<() => void>();
export const get = () => state;
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const stampsOf = (id: string): Stamps => { try { const s = JSON.parse(localStorage.getItem(`repboard.s.${id}`) ?? '{}'); return s && typeof s === 'object' ? s : {}; } catch { return {}; } };
let stamps = stampsOf(who.active);
export function set(patch: Partial<State>) { const old = state; state = { ...state, ...patch }; setCuts(state.settings.pro.zones); save(keyOf(who.active), state); const t = stamp(old, state, stamps); if (t !== stamps) { stamps = t; save(`repboard.s.${who.active}`, stamps); } subs.forEach((f) => f()); saves.forEach((f) => f()); }
/** Runs after anything is saved, on any profile. */
const saves = new Set<() => void>(); export const onSave = (f: () => void) => { saves.add(f); return () => { saves.delete(f); }; };
/** Another profile's record, without switching to it. */
export const peek = (id: string): State | null => (id === who.active ? state : who.list.some((p) => p.id === id) ? load(id) : null);
export const profiles = () => who;
function people(w: typeof who) { if (w.active !== who.active) stamps = stampsOf(w.active); who = w; save(WHO, who); subs.forEach((f) => f()); saves.forEach((f) => f()); }
export function switchProfile(id: string) { if (id === who.active || !who.list.some((p) => p.id === id)) return; save(keyOf(who.active), state); state = load(id); setCuts(state.settings.pro.zones); people({ ...who, active: id }); }
/** A copy starts with this profile's equipment, options and lifting weights. Neither kind brings the workout history along. */
export function addProfile(name: string, copy: boolean) {
  const id = Math.random().toString(36).slice(2, 10), now = state, was = who.active; save(keyOf(was), now);
  state = copy ? { ...fresh(), settings: { ...now.settings, sore: {}, able: { ...ABLE }, ill: { ...WELL }, eat: { ...EAT }, alerts: fresh().settings.alerts, health: { scale: '', read: false, write: false, heart: false } }, draft: now.draft, saved: now.saved, extra: now.extra, goals: now.goals, weightsSet: now.weightsSet } : fresh();
  save(keyOf(id), state); people({ active: id, list: [...who.list, { id, name: name.trim().slice(0, 30) || `Profile ${who.list.length + 1}` }] });
}
/** Every profile, ready for a backup. */
export const everyone = (ids?: string[]): SavedProfile[] => idAll().filter((p) => !ids || ids.includes(p.id)).map((p) => { const c = copyOf(p.id); return { name: p.name, ids: p.ids ?? [], named: p.named ?? 0, active: p.id === who.active, data: c.state as unknown as Record<string, unknown>, stamps: c.stamps }; });
const okStamps = (v: unknown): Stamps => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([, t]) => typeof t === 'number' && t > 0 && t < Date.now() + 864e5));
/** Settings that belong to this device stay as they are here. */
const keepLocal = (s: State, from: State): State => ({ ...s, settings: { ...s.settings, ...Object.fromEntries(Object.entries(from.settings).filter(([k]) => LOCAL.has(k))) } });
/** Which profile here is the same person: the same on another device, or else the only one with that name. */
export function matchOf(p: SavedProfile): string | undefined { const same = who.list.find((x) => x.ids?.some((i) => p.ids.includes(i))); if (same) return same.id; const named = who.list.filter((x) => x.name === p.name); return named.length === 1 && !named[0].ids?.some((i) => p.ids.includes(i)) ? named[0].id : undefined; }
/** `join` adds what is missing to the same people here, `add` makes new profiles, and `replace` leaves only what the backup holds. */
export function restore(list: SavedProfile[], how: 'join' | 'add' | 'replace') {
  if (!list.length) return; save(keyOf(who.active), state); const was0 = who.active, here = who.list.map((p) => p.id), next: Profile[] = how === 'replace' ? [] : [...who.list], fresh: Record<string, State> = {}; let to = '';
  for (const p of list) {
    const was = how === 'join' ? matchOf(p) : undefined;
    if (was) { if (p.ids.length) next.splice(next.findIndex((x) => x.id === was), 1, { ...next.find((x) => x.id === was)!, ids: [...new Set([...(next.find((x) => x.id === was)!.ids ?? []), ...p.ids])].sort().slice(0, 20) }); takeCopy(was, { state: p.data, stamps: okStamps(p.stamps) }); if (p.active) to = was; continue; }
    const id = Math.random().toString(36).slice(2, 10); save(keyOf(id), (fresh[id] = keepLocal(merge(p.data), state))); save(`repboard.s.${id}`, okStamps(p.stamps)); if (p.active || !to) to = id;
    // A second copy of someone must not sync with the first.
    next.push({ id, name: p.name.trim().slice(0, 30) || 'Restored', ...(how !== 'add' && p.ids.length ? { ids: p.ids } : {}), ...(p.named ? { named: p.named } : {}) });
  }
  if (how === 'replace') for (const id of here) try { localStorage.removeItem(keyOf(id)); localStorage.removeItem(`repboard.s.${id}`); } catch { /* private mode */ }
  const active = how === 'join' && !to ? who.active : to || next[0].id; who = { list: next, active }; stamps = stampsOf(active); state = fresh[active] ?? (active === was0 ? state : load(active)); setCuts(state.settings.pro.zones); save(WHO, who); subs.forEach((f) => f()); saves.forEach((f) => f());
}
/** Options, lifting weights and built workouts from a settings file, on the profile in use. The history stays. */
export function useSettings(data: Record<string, unknown>) { const s = merge(data), had = new Set(s.customs.map((c) => c.id)); set({ settings: keepLocal(s, state).settings, saved: { ...state.saved, ...s.saved }, goals: { ...state.goals, ...s.goals }, extra: { ...state.extra, ...s.extra }, customs: [...state.customs.filter((c) => !had.has(c.id)), ...s.customs].slice(-200), weightsSet: state.weightsSet || s.weightsSet }); }
export const renameProfile = (id: string, name: string) => { if (name.trim()) people({ ...who, list: who.list.map((p) => (p.id === id ? { ...p, name: name.trim().slice(0, 30), named: Date.now() } : p)) }); };
export function removeProfile(id: string) {
  if (who.list.length < 2) return; const list = who.list.filter((p) => p.id !== id);
  if (id === who.active) state = load(list[0].id); try { localStorage.removeItem(keyOf(id)); localStorage.removeItem(`repboard.s.${id}`); } catch { /* private mode */ }
  people({ list, active: id === who.active ? list[0].id : who.active });
}
export const editEntry = (at: string, p: Partial<Entry>) => set({ history: state.history.map((e) => (e.at === at ? { ...e, ...p } : e)) });
export function removeEntry(at: string) {
  const e = state.history.find((x) => x.at === at), un = (p: Plan) => ({ ...p, done: Object.fromEntries(Object.entries(p.done).filter(([k, v]) => v !== at && `${p.seed}:${k}` !== e?.ref)) });
  set({ history: state.history.filter((x) => x.at !== at), plan: state.plan && un(state.plan), plans: state.plans.map(un), booked: state.booked.map((b) => (b.done === at ? { ...b, done: undefined } : b)) });
}
/** Adds a built workout, or saves changes to it. */
export const keepCustom = (c: Custom) => set({ customs: state.customs.some((x) => x.id === c.id) ? state.customs.map((x) => (x.id === c.id ? c : x)) : [...state.customs, c].slice(-200) });
export const setSettings = (p: Partial<Settings>) => set({ settings: { ...state.settings, ...p } });
export const setGear = (p: Partial<Gear>) => set({ weightsSet: true, settings: { ...state.settings, gear: { ...state.settings.gear, ...p } } });
export const editSet = (id: string, p: Partial<GearSet>) => setGear({ sets: state.settings.gear.sets.map((s) => (s.id === id ? { ...s, ...p } : s)) });
/** The user's coaching recordings, without the sound itself. */
export const clipRefs = (): ClipRef[] => allClips().filter((c) => c.use === 'coach').map(({ id, sec, when }) => ({ id, sec, when }));
export const setDraft = (p: Partial<Draft>) => set({ draft: { ...state.draft, ...p } });
export function useStore() { const [, bump] = useState(0); useEffect(() => { const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return state; }

export function request(kit: Kit = 'all'): Omit<Request, 'focus' | 'area' | 'minutes' | 'seed' | 'format'> {
  const s = state.settings, g = s.gear, a = s.able, own = seatsOf(g);
  // A wheelchair is a seat of its own. Many safer moves use a chair, which nearly every home has.
  const seats = a.chair ? ['wheel' as const, ...own] : plain(a) || own.includes('chair') ? own : [...own, 'chair' as const];
  return { level: s.level, lowImpact: s.lowImpact, noFloor: s.noFloor, onlyGear: s.onlyGear && kit !== 'bw', tune: s.tune, sets: inUse(g.sets, isRide(kit) ? 'all' : kit), hand: inUse(g.sets, 'all').filter((x) => !['bb', 'stack'].includes(KINDS[x.kind].tool)), seats, able: a, skills: s.skills, vary: s.vary, ease: easeOf(s.ill), bar: hasBar(g), dips: g.dips, rings: g.rings, straps: g.straps, bike: g.bike, rope: g.rope, wheel: g.wheel, ball: g.ball, dome: g.dome, rack: hasRack(g), land: g.land, belt: g.belt, hack: g.hack, hyper: g.hyper, ghd: g.ghd, band: g.band, anchor: g.anchor, loop: g.loop, step: g.step, rower: g.rower, tread: g.tread, ellip: g.ellip, stairs: g.stairs, airbike: g.airbike, bag: g.bag, stand: g.stand, jab: g.jab, dend: g.dend, speed: g.speed, kicks: g.kicks, goals: state.goals, extra: state.extra, sore: s.sore, avoid: s.pro.skip, start: s.start, cardioOn: isRide(kit) ? kit : undefined, /* Picking one kind of weight means lifting it. */ mix: kit === 'bw' || (g.mix && !['db', 'kb', 'bb', 'gym'].includes(kit)), saved: state.saved, recent: state.history.slice(0, 5).map((h) => h.ex) };
}

/* ---- Sync ---- */
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('');
/** Gives every profile a name that is the same on all devices. */
export function idAll() { if (who.list.some((p) => !p.ids?.length)) people({ ...who, list: who.list.map((p) => (p.ids?.length ? p : { ...p, ids: [newId()] })) }); return who.list; }
export const adopt = (id: string, ids: string[]) => people({ ...who, list: who.list.map((p) => (p.id === id ? { ...p, ids: [...new Set([...(p.ids ?? []), ...ids])].sort().slice(0, 20) } : p)) });
export const copyOf = (id: string): Copy => (id === who.active ? { state, stamps } : { state: load(id), stamps: stampsOf(id) });
export const printOf = (id: string) => print(copyOf(id));
/** Joins a copy from another device into a profile here. True when something here changed. */
export function takeCopy(id: string, from: { state: object; stamps: unknown }) {
  const mine = copyOf(id), t = Object.fromEntries(Object.entries((from.stamps ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v === 'number' && v > 0 && v < Date.now() + 864e5)) as Stamps, next = joinCopies(mine, { state: merge(from.state as Record<string, unknown>), stamps: t }, fresh());
  if (print(next) === print(mine)) return false; const s = merge(next.state as unknown as Record<string, unknown>); save(keyOf(id), s); save(`repboard.s.${id}`, next.stamps); if (id === who.active) { state = s; stamps = next.stamps; } subs.forEach((f) => f()); saves.forEach((f) => f()); return true;
}
/** A person who is on another device and not on this one yet. */
export function joinProfile(name: string, ids: string[], named = 0) { const id = Math.random().toString(36).slice(2, 10); save(keyOf(id), fresh()); people({ ...who, list: [...who.list, { id, name: name.slice(0, 30) || 'Profile', ids, named }] }); return id; }
export const nameFrom = (id: string, name: string, named: number) => { const p = who.list.find((x) => x.id === id); if (p && name && name !== p.name && (named > (p.named ?? 0) || (p.name === 'My profile' && !p.named))) people({ ...who, list: who.list.map((x) => (x.id === id ? { ...x, name: name.slice(0, 30), named } : x)) }); };
