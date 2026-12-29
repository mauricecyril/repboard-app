// What the page after a workout says: muscles trained, numbers, comparisons, observations and a line of encouragement.
import { BY_ID, nameOf, type Muscle } from '../data/exercises.ts';
import { best, lifted, period, setText, within, type Entry, type ExLog, type SetLog } from './log.ts';
import { inLb } from './weights.ts';

export interface RecapOptions { /** The turning body. */ body: boolean; spin: boolean; stats: boolean; compare: boolean; /** Compare with the last workout of this type, or with the average of up to eight. */ vs: 'last' | 'usual'; notes: boolean; cheer: boolean }
export const RECAP: RecapOptions = { body: true, spin: true, stats: true, compare: true, vs: 'last', notes: true, cheer: true };
export const ALL: Muscle[] = ['chest', 'shoulders', 'biceps', 'triceps', 'back', 'lowerback', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'calves'];
/** Sets for each muscle, most first. The first two muscles of a move count in full and the helping ones half. */
export function trained(log: ExLog[] = []): [Muscle, number][] {
  const m = new Map<Muscle, number>(), put = (k: Muscle, n: number) => m.set(k, (m.get(k) ?? 0) + n);
  for (const x of log) { const e = BY_ID[x.id]; if (!e || !x.sets.length) continue; e.muscles.forEach((k, i) => put(k, (i < 2 ? 1 : 0.5) * x.sets.length)); e.also.forEach((k) => put(k, 0.5 * x.sets.length)); }
  return [...m].sort((a, b) => b[1] - a[1] || ALL.indexOf(a[0]) - ALL.indexOf(b[0]));
}
/** How brightly each muscle shows, 0 to 1, against the hardest-worked one. */
export const glow = (l: [Muscle, number][]): Partial<Record<Muscle, number>> => Object.fromEntries(l.map(([m, n]) => [m, 0.3 + 0.7 * (n / l[0][1])]));

export type Num = 'minutes' | 'sets' | 'reps' | 'lb' | 'beat';
export function numbers(e: Entry): Partial<Record<Num, number>> {
  const l = e.log ?? [], reps = l.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.r ?? 0) * (BY_ID[x.id]?.sides === 'each' ? 2 : 1), 0), 0), lb = Math.round(lifted(l));
  return { minutes: e.minutes, sets: l.reduce((a, x) => a + x.sets.length, 0), ...(reps ? { reps } : {}), ...(lb ? { lb } : {}), ...(e.heart ? { beat: Math.round(e.heart.avg) } : {}) };
}
export interface Compared { n: number; at: string; rows: { k: Num; now: number; was: number }[] }
export function compare(e: Entry, h: Entry[], vs: RecapOptions['vs']): Compared | null {
  const same = h.filter((x) => x.at < e.at && x.focus === e.focus && !!x.log).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, vs === 'last' ? 1 : 8); if (!same.length) return null;
  const now = numbers(e), old = same.map(numbers);
  return { n: same.length, at: same[0].at, rows: (Object.keys(now) as Num[]).flatMap((k) => { const l = old.flatMap((o) => (o[k] === undefined ? [] : [o[k]!])); return l.length ? [{ k, now: now[k]!, was: Math.round(l.reduce((a, b) => a + b, 0) / l.length) }] : []; }) };
}
const beats = (a: SetLog, b: SetLog) => { const x = inLb(a.v ?? 0, a.u ?? 'lb'), y = inLb(b.v ?? 0, b.u ?? 'lb'); return x > y + 0.05 || (x > y - 0.05 && ((a.r ?? 0) > (b.r ?? 0) || (a.r === undefined && b.r === undefined && (a.s ?? 0) > (b.s ?? 0)))); };
/** Moves done better than ever before. A first time does not count. */
export function records(e: Entry, h: Entry[]) {
  const old = h.filter((x) => x.at < e.at);
  return (e.log ?? []).flatMap((x) => { if (!x.sets.length || !BY_ID[x.id] || BY_ID[x.id].pattern === 'mobility' || BY_ID[x.id].pattern === 'cardio') return []; const was = old.flatMap((o) => (o.log ?? []).filter((y) => y.id === x.id).flatMap((y) => y.sets)); if (!was.length) return []; const a = best(x.sets), b = best(was); return beats(a, b) ? [{ id: x.id, name: nameOf(x.id, x.tool), now: a, was: b }] : []; });
}
/** Weeks in a row with at least one workout, counting this one. */
export function weeksRunning(e: Entry, h: Entry[]) { let n = 0; const all = [...h.filter((x) => x.at !== e.at && x.at < e.at), e]; while (n < 520 && within(all, period('week', n, new Date(e.at))).length) n++; return n; }
const join = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`), cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const SAY: Record<Muscle, string> = { quads: 'quads', hamstrings: 'hamstrings', glutes: 'glutes', calves: 'calves', chest: 'chest', shoulders: 'shoulders', triceps: 'triceps', biceps: 'biceps', back: 'back', lowerback: 'lower back', abs: 'abs', obliques: 'obliques' };
const MILE = [5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000];
/** Up to five things worth knowing, the most personal first. */
export function observations(e: Entry, h: Entry[]): string[] {
  const out: string[] = [], old = h.filter((x) => x.at < e.at), all = [...old, e], pb = records(e, h), t = trained(e.log), end = +new Date(e.at);
  for (const r of pb.slice(0, 2)) out.push(`New best in ${r.name.toLowerCase()}: ${setText(r.now)}, up from ${setText(r.was)}.`); if (pb.length > 2) out.push(`${pb.length - 2} more personal ${pb.length === 3 ? 'best' : 'bests'} on top of that.`);
  if (MILE.includes(all.length)) out.push(`That was workout number ${all.length}.`);
  const wk = within(all, period('week', 0, new Date(e.at))), mins = wk.reduce((a, x) => a + x.minutes, 0), run = weeksRunning(e, h); if (wk.length > 1) out.push(`${wk.length} workouts and ${mins} minutes so far this week.`); if (run > 2) out.push(`You have trained ${run} weeks in a row.`);
  if (t.length) { const top = t.filter(([, n]) => n >= t[0][1] * 0.8).slice(0, 3).map(([m]) => SAY[m]); out.push(`${cap(join(top))} did the most work.`); }
  const seen = new Set(all.filter((x) => end - +new Date(x.at) < 7 * 864e5).flatMap((x) => trained(x.log).filter(([, n]) => n >= 1).map(([m]) => m))), rest = (['back', 'chest', 'shoulders', 'quads', 'hamstrings', 'glutes', 'abs'] as Muscle[]).filter((m) => !seen.has(m));
  if (old.length && rest.length && rest.length < 5) out.push(`No direct sets for ${join(rest.slice(0, 3).map((m) => SAY[m]))} in the last seven days. That is a good pick for next time.`);
  const z = e.heart?.z, s = z?.reduce((a, b) => a + b, 0) ?? 0; if (z && s > 60) { const hard = z[3] + z[4]; if (hard > 60) out.push(`Your heart spent ${Math.round(hard / 60)} minutes in the two hardest zones.`); }
  return out.slice(0, 5);
}
const pick = (l: string[], at: string) => l[Math.floor(+new Date(at) / 1000) % l.length];
/** One line of encouragement that fits what happened. */
export function cheer(e: Entry, h: Entry[]): string {
  const old = h.filter((x) => x.at < e.at), gap = old.length ? (+new Date(e.at) - Math.max(...old.map((x) => +new Date(x.at)))) / 864e5 : 0, pb = records(e, h).length;
  if (!old.length) return 'Your first workout is done. Starting is the hard part, and you did it.';
  if (e.early) return pick(['Part of a workout still counts. You showed up.', 'Stopping early is fine. What you did is in the bank.'], e.at);
  if (pb) return pick(['You are stronger than you were. The log proves it.', 'That is progress you can measure. Enjoy it.', 'New ground. Well earned.'], e.at);
  if (gap >= 10) return pick(['Good to have you back. Strength returns faster than it came.', 'The break is over, and today was the restart.'], e.at);
  if (weeksRunning(e, h) >= 4) return pick(['Week after week, this is what works.', 'Steady training beats perfect training. You have the steady part.'], e.at);
  return pick(['Strong work. Your next session starts from a better place.', 'Done and logged. Rest well, you earned it.', 'Every set you finished counts.', 'You said you would, and you did.', 'Good session. Drink some water and be proud of it.', 'One more in the bank. That is how it adds up.'], e.at);
}
