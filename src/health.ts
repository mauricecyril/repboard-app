// Weigh-ins from openScale and Health Connect, and workouts sent to Health Connect. Only the Android app can reach either.
import { useEffect, useState } from 'preact/hooks';
import { addHistory, readSetsCsv, readTrack } from './engine/bring.ts';
import { addAte, burned, MEALS, readAte, readFoodCsv, type Ate, type Meal } from './engine/food.ts';
import { isoDay } from './engine/plan.ts';
import { mergeBody, readCsv, type Body, type Entry } from './engine/log.ts';
import { fromScale } from './engine/metrics.ts';
import { BY_ID } from './data/exercises.ts';
import { editEntry, get, profiles, set } from './store.ts';
import { extra, native } from './tv/link.ts';
import { getPeople, maxOf, summary } from './pulse.ts';

export interface HealthState {
  /** openScale: not installed, needs permission, too old to share weigh-ins, or its users. */
  scale: 'none' | 'ask' | 'old' | 'ok'; users: { id: string; name: string }[];
  connect: 'none' | 'update' | 'ok'; canRead: boolean; canWrite: boolean; canHeart: boolean; canBurn: boolean; canMeals: boolean; canOthers: boolean; canWeigh: boolean; canFeed: boolean; note: string;
}
let now: HealthState = { scale: 'none', users: [], connect: 'none', canRead: false, canWrite: false, canHeart: false, canBurn: false, canMeals: false, canOthers: false, canWeigh: false, canFeed: false, note: '' }; const subs = new Set<() => void>();
const put = (p: Partial<HealthState>) => { now = { ...now, ...p }; subs.forEach((f) => f()); };
export function useHealth() { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return now; }
export const canHealth = !!native?.healthCheck && !native.isTv();
export const check = () => native?.healthCheck?.();
export const askScale = () => native?.scaleAsk?.();
export const askHeart = () => native?.heartAsk?.();
export const askConnect = (read: boolean, write: boolean) => native?.connectAsk?.(read, write);
/** Fetch new weigh-ins from everything this profile has turned on. */
export function pull() { const h = get().settings.health; if (canHealth && (h.scale || h.read)) native!.bodyPull!(h.scale, h.read); if (h.others) native?.healthPull?.(false, true); pullMeals(); pullHeart(); }
export type More = 'meals' | 'others' | 'weigh' | 'feed';
export const askMore = (k: More) => native?.healthAsk?.(k);
/** Meals that a food app such as MyFitnessPal shares. `ask` opens the permission page when it is still needed. */
export function pullMeals(ask = false) { const s = get().settings; if (!canHealth || !s.eat.on || !s.health.meals) return; if (ask && !now.canMeals) askMore('meals'); else native?.healthPull?.(true, false); }
/** Sends foods logged here, and takes back removed ones. */
export function feed(l: Ate[], drop: string[] = []) { const own = l.filter((x) => !x.src); if (canHealth && get().settings.health.feed && (own.length || drop.length)) native?.healthSend?.(JSON.stringify({ food: own, drop })); }
/** Sends weigh-ins that did not come from Health Connect. */
export function sendWeight(l: Body[]) { const w = l.filter((b) => b.src !== 'connect').map((b) => ({ t: +new Date(b.at), kg: b.kg, ...(b.fat ? { fat: b.fat } : {}) })); if (canHealth && get().settings.health.weigh && w.length) native?.healthSend?.(JSON.stringify({ weigh: w })); }
/** Health Connect's numbers for kinds of exercise, by the type here that comes closest. */
const KINDS: Record<number, [Entry['focus'], string]> = { 8: ['cardio', 'Cycling'], 9: ['cardio', 'Indoor cycling'], 10: ['hiit', 'Boot camp'], 11: ['cardio', 'Boxing'], 13: ['strength', 'Calisthenics'], 25: ['cardio', 'Elliptical'], 36: ['hiit', 'HIIT'], 37: ['cardio', 'Hiking'], 48: ['mobility', 'Pilates'], 53: ['cardio', 'Rowing'], 54: ['cardio', 'Rowing machine'], 56: ['cardio', 'Running'], 57: ['cardio', 'Treadmill run'], 68: ['cardio', 'Stair climbing'], 69: ['cardio', 'Stair machine'], 70: ['strength', 'Strength training'], 71: ['mobility', 'Stretching'], 73: ['cardio', 'Open water swim'], 74: ['cardio', 'Pool swim'], 79: ['cardio', 'Walking'], 81: ['strength', 'Weightlifting'], 82: ['cardio', 'Wheelchair'], 83: ['mobility', 'Yoga'] };
/** Watches that cannot share live, such as Fitbit Sense 2, leave their heart rate in Health Connect once they sync. */
export function pullHeart(now = Date.now()) {
  if (!canHealth || !get().settings.health.heart) return;
  const l = get().history.filter((e) => !e.heart && now - +new Date(e.at) < 7 * 864e5).slice(0, 20).map((e) => ({ id: e.at, start: +new Date(e.at) - e.minutes * 60000, end: +new Date(e.at) }));
  if (l.length) native!.heartPull!(JSON.stringify(l));
}
export function keep(add: Body[]) { const old = get().body, next = mergeBody(old, add); if (JSON.stringify(next) !== JSON.stringify(old)) { set({ body: next }); const had = new Set(old.map((b) => b.at)); sendWeight(next.filter((b) => !had.has(b.at) && Date.now() - +new Date(b.at) < 30 * 864e5)); } return next.length - old.length; }

const said = (id: string) => BY_ID[id]?.name ?? id;
/** Sends one finished workout. The id keeps a second send from making a copy. */
export function share(e: Entry) {
  if (!canHealth || !get().settings.health.write) return;
  const end = +new Date(e.at), list = (e.log ?? []).map((x) => `${said(x.id)}: ${x.sets.length} ${x.sets.length === 1 ? 'set' : 'sets'}`).join('\n');
  const burn = burned(e, get().body[0]?.kg, get().settings.able.chair);
  native!.connectWrite!(JSON.stringify({ ...(burn ? { kcal: burn.all, extra: burn.extra } : {}), id: `repboard-${end}`, start: end - e.minutes * 60000, end, title: e.title, focus: e.focus, notes: [e.notes, list].filter(Boolean).join('\n\n').slice(0, 2000) }));
}
/** Brings in a file from any app: a strength log, runs and rides, a food diary or weigh-ins. Resolves to what to tell the user. */
export async function bringIn(name: string, text: string): Promise<string> {
  const s = get().settings, n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`, workouts = (l: Entry[], more = '') => { const r = addHistory(get().history, l); if (r.n) set({ history: r.list }); return (r.n ? `Added ${n(r.n, 'workout')}.` : 'You already have every workout in that file.') + more; };
  if (/^\s*(\uFEFF)?\s*</.test(text)) { const l = readTrack(text, s.bodyUnit, maxOf(getPeople().find((p) => p.me === profiles().active) ?? s.health)); return l.length ? workouts(l) : 'No activity with times was found in that file. Repboard reads GPX and TCX.'; }
  if (/^\s*(\uFEFF)?\s*[{[]/.test(text)) return /"repboard-backup"/.test(text) ? 'That is a Repboard backup. Use Restore a backup instead.' : 'Repboard cannot read this app’s own backup. Export a CSV, GPX or TCX file from it instead.';
  const sets = readSetsCsv(text, s.bodyUnit); if (sets.list.length) return workouts(sets.list, sets.unknown.length ? ` ${n(sets.unknown.length, 'move')} with no match here ${sets.unknown.length === 1 ? 'is' : 'are'} kept in the notes: ${sets.unknown.slice(0, 5).join(', ')}${sets.unknown.length > 5 ? ' and more' : ''}.` : '');
  const eaten = /protein|carb|meal|food/i.test(text.slice(0, 2000).split('\n')[0]), body = eaten ? [] : readCsv(text, s.bodyUnit); if (body.length) { const k = keep(body); return k > 0 ? `Added ${n(k, 'weigh-in')}.` : 'You already have every weigh-in in that file.'; }
  const food = readFoodCsv(text); if (food.length) { const was = get().food.length; set({ food: addAte(get().food, food), settings: { ...s, eat: { ...s.eat, on: true } } }); const k = get().food.length - was; return k > 0 ? `Added ${n(k, 'food entry', 'food entries')}.` : 'You already have every food in that file.'; }
  return `Nothing was found in ${name}. A CSV needs a date column, and columns for exercises and reps, for weight, or for calories.`;
}
export async function importFile(f: File) { const note = f.size > 3e7 ? 'That file is too large.' : await bringIn(f.name, await f.text()).catch(() => 'That file could not be read.'); put({ note }); return note; }
/** Events from the Android shell. */
extra.add((type, d) => {
  if (type === 'heart' && Array.isArray(d)) { const max = maxOf(getPeople().find((p) => p.me === profiles().active) ?? get().settings.health); for (const x of d as { id: string; s: [number, number][] }[]) { const h = Array.isArray(x?.s) && summary(x.s, max, 'connect'); if (h && get().history.some((e) => e.at === x.id && !e.heart)) editEntry(x.id, { heart: h }); } }
  else if (type === 'meals' && Array.isArray(d)) {
    // Health Connect holds the last 30 days, so what is gone there goes here too.
    const l = readAte((d as Record<string, unknown>[]).map((x) => ({ ...x, n: x.n || MEALS[x.m as Meal], src: 'connect' }))), from = isoDay(new Date(Date.now() - 29 * 864e5)), next = addAte(get().food.filter((x) => x.src !== 'connect' || x.d < from), l); if (JSON.stringify(next) !== JSON.stringify(get().food)) set({ food: next });
  } else if (type === 'others' && Array.isArray(d)) {
    const l = (d as { start: number; end: number; type: number; title: string }[]).filter((x) => x.end - x.start >= 6e4 && x.end - x.start < 864e5).map((x): Entry => { const [focus, name] = KINDS[x.type] ?? ['cardio', 'Workout']; return { at: new Date(x.end).toISOString(), title: String(x.title || name).slice(0, 120), focus, minutes: Math.round((x.end - x.start) / 6e4), ex: [], lifts: {}, added: true }; }), r = addHistory(get().history, l); if (r.n) { set({ history: r.list }); put({ note: `Added ${r.n} ${r.n === 1 ? 'workout' : 'workouts'} from other apps.` }); }
  } else if (type === 'health') {
    const was = now, h = get().settings.health, had = (k: 'canMeals' | 'canOthers' | 'canWeigh' | 'canFeed') => was.connect === 'ok' && !was[k] && now[k], day = isoDay(new Date(Date.now() - 29 * 864e5)); put(d as Partial<HealthState>);
    // Right after the user allows something, start with the last 30 days.
    if (had('canMeals')) pullMeals(); if (had('canOthers') && h.others) native?.healthPull?.(false, true); if (had('canWeigh')) sendWeight(get().body.filter((b) => b.at >= day)); if (had('canFeed')) feed(get().food.filter((x) => x.d >= day));
  }
  else if (type === 'body' && Array.isArray(d)) { const n = keep((d as Body[]).filter((b) => b && typeof b.kg === 'number' && typeof b.at === 'string').map((b) => ({ at: b.at, kg: b.kg, fat: b.fat, water: b.water, muscle: b.muscle, lean: b.lean, bone: b.bone, visc: b.visc, ohm: b.ohm, ...fromScale((b as { all?: unknown }).all, b.kg), src: String(b.src) }))); put({ note: n > 0 ? `Added ${n} new ${n === 1 ? 'weigh-in' : 'weigh-ins'}.` : 'Weigh-ins are up to date.' }); }
});
