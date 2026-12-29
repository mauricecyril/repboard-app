// A week, a month or any stretch of days in numbers, and what to do about them.
import { BY_ID, nameOf, type Muscle } from '../data/exercises.ts';
import { fatKg, leanKg, weekly } from './body.ts';
import { FOCUS, type Area, type Focus, type Part } from './generate.ts';
import { total, type Ate, type Macros } from './food.ts';
import { journal, reasons, tally, type Reason, type Tally, type Trained } from './journal.ts';
import { best, sum, type Body, type Entry, type SetLog, type Sum } from './log.ts';
import { fromIso, isoDay, monday } from './plan.ts';
import { inLb } from './weights.ts';

/** `to` is the first day after the range. */
export interface Range { from: string; to: string }
export type Kind = 'week' | 'month' | 'own';
const add = (iso: string, n: number) => { const d = fromIso(iso); return isoDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
export const daysIn = (r: Range) => Math.round((+fromIso(r.to) - +fromIso(r.from)) / 864e5);
/** `back` 0 is the current week or month, 1 the one before. */
export function rangeOf(kind: 'week' | 'month', back: number, now = new Date()): Range {
  if (kind === 'month') return { from: isoDay(new Date(now.getFullYear(), now.getMonth() - back, 1)), to: isoDay(new Date(now.getFullYear(), now.getMonth() - back + 1, 1)) };
  const from = add(isoDay(monday(now)), -7 * back); return { from, to: add(from, 7) };
}
/** The stretch to compare with: the previous month for a month, otherwise the same number of days just before. While a range is still running, only as many days as have passed. */
export function before(r: Range, kind: Kind, today = isoDay(new Date())): Range {
  let from: string; if (kind === 'month') { const d = fromIso(r.from); from = isoDay(new Date(d.getFullYear(), d.getMonth() - 1, 1)); } else from = add(r.from, -daysIn(r));
  if (today >= r.from && today < r.to) { const to = add(from, daysIn({ from: r.from, to: add(today, 1) })); return { from, to: to < r.from ? to : r.from }; }
  return { from, to: r.from };
}
const inside = (h: Entry[], r: Range) => { const a = +fromIso(r.from), b = +fromIso(r.to); return h.filter((e) => { const t = +new Date(e.at); return t >= a && t < b; }); };

export interface Bar { label: string; from: string; to: string; minutes: Partial<Record<Focus, number>>; lb: number; sets: number }
export interface Rise { id: string; name: string; /** Estimated heaviest single, in pounds, for each workout. */ pts: { t: number; v: number }[]; first: number; last: number; set: SetLog }
export interface Tip { title: string; text: string; /** Sets up a workout that acts on it. */ go?: { focus: Focus; area?: Area; parts?: Part[]; minutes?: number }; good?: boolean }
export interface Summary { range: Range; prev: Range; running: boolean; weeks: number; now: Sum; was: Sum; bars: Bar[]; focus: [Focus, number][]; muscles: [Muscle, number][]; rises: Rise[]; bests: { id: string; name: string; set: SetLog }[]; heart: number[]; days: number; tally: Tally; /** Why planned days were skipped. */ why: [Reason, number][]; /** Workouts done while ill or recovering. */ ill: number; /** Averages over the days with food logged. */ food?: { days: number; avg: Macros; goal?: Macros; bars: { k: number }[] }; effort?: number; active: number; body: { t: number; v: number }[]; change: { kg?: number; fat?: number; lean?: number }; tips: Tip[] }

/** Epley's formula. Past 12 reps it says little, so those sets stay out. */
export const oneRep = (s: SetLog) => (s.v && s.r && s.r <= 12 ? inLb(s.v, s.u ?? 'lb') * (s.r === 1 ? 1 : 1 + s.r / 30) : 0);
const HARD: Focus[] = ['hiit', 'cardio', 'lean'];
/** Vigorous minutes count twice, the way the World Health Organization adds them up. */
const activity = (h: Entry[]) => h.reduce((a, e) => a + (e.focus === 'mobility' || e.focus === 'recovery' ? 0 : HARD.includes(e.focus) ? 2 : 1) * e.minutes, 0);
const lifting = (e: Entry) => e.focus === 'strength' || (e.log ?? []).filter((x) => BY_ID[x.id]?.tags.includes('str') && BY_ID[x.id].pattern !== 'core').reduce((a, x) => a + x.sets.length, 0) >= 6;

function setsBy(h: Entry[], weeks: number) {
  const m = new Map<Muscle, number>(), put = (k: Muscle, n: number) => m.set(k, (m.get(k) ?? 0) + n);
  for (const e of h) for (const x of e.log ?? []) { const ex = BY_ID[x.id]; if (!ex || !(ex.tags.includes('str') || ex.tags.includes('core'))) continue; ex.muscles.forEach((k, i) => put(k, (i < 2 ? 1 : 0.5) * x.sets.length)); ex.also.forEach((k) => put(k, 0.5 * x.sets.length)); }
  return new Map([...m].map(([k, v]) => [k, v / weeks]));
}
function bars(h: Entry[], r: Range): Bar[] {
  const n = daysIn(r), out: Bar[] = [], day = (iso: string, o: Intl.DateTimeFormatOptions) => fromIso(iso).toLocaleDateString(undefined, o); let a = r.from;
  while (a < r.to && out.length < 400) {
    let b: string; if (n <= 14) b = add(a, 1); else if (n <= 140) b = add(isoDay(monday(fromIso(a))), 7); else { const d = fromIso(a); b = isoDay(new Date(d.getFullYear(), d.getMonth() + 1, 1)); }
    if (b > r.to) b = r.to; const l = inside(h, { from: a, to: b }), s = sum(l), minutes: Bar['minutes'] = {}; for (const e of l) minutes[e.focus] = (minutes[e.focus] ?? 0) + e.minutes;
    out.push({ label: n <= 7 ? day(a, { weekday: 'short' }) : n <= 140 ? day(a, { month: 'short', day: 'numeric' }) : day(a, { month: 'short' }), from: a, to: b, minutes, lb: s.lb, sets: s.sets }); a = b;
  }
  return out;
}
const lifts = (h: Entry[]) => { const m = new Map<string, { t: number; sets: SetLog[] }[]>(); for (const e of [...h].sort((a, b) => (a.at < b.at ? -1 : 1))) for (const x of e.log ?? []) if (BY_ID[x.id]) m.set(x.id, [...(m.get(x.id) ?? []), { t: +new Date(e.at), sets: x.sets }]); return m; };
const better = (a: SetLog, b: SetLog) => { const x = oneRep(a), y = oneRep(b); return x || y ? x > y * 1.005 : (a.r ?? 0) > (b.r ?? 0) || (a.s ?? 0) > (b.s ?? 0); };

function foodOf(l: Ate[], r: Range, bars: Bar[], goal?: Macros): Summary['food'] {
  const by = new Map<string, Ate[]>(); for (const x of l) if (x.d >= r.from && x.d < r.to) by.set(x.d, [...(by.get(x.d) ?? []), x]); if (!by.size) return; const sums = [...by].map(([d, x]) => ({ d, ...total(x) }));
  const avg = (s: typeof sums): Macros => { const t = total(s), f = (n: number) => Math.round(n / Math.max(1, s.length)); return { k: f(t.k), p: f(t.p), c: f(t.c), f: f(t.f), b: f(t.b ?? 0) }; };
  return { days: by.size, avg: avg(sums), goal, bars: bars.map((b) => ({ k: avg(sums.filter((s) => s.d >= b.from && s.d < b.to)).k })) };
}
export function summarize(st: Trained & { body: Body[]; food?: Ate[]; goal?: Macros }, range: Range, kind: Kind, today = isoDay(new Date())): Summary {
  const prev = before(range, kind, today), running = today >= range.from && today < range.to, h = inside(st.history, range), p = inside(st.history, prev), passed = Math.max(1, daysIn({ from: range.from, to: running ? add(today, 1) : range.to })), weeks = passed / 7;
  const all = lifts(h), old = lifts(st.history.filter((e) => +new Date(e.at) < +fromIso(range.from)));
  const rises = [...all].flatMap(([id, l]): Rise[] => { const pts = l.map((x) => ({ t: x.t, v: Math.max(...x.sets.map(oneRep), 0) })).filter((x) => x.v > 0); return pts.length >= 2 ? [{ id, name: nameOf(id), pts, first: pts[0].v, last: pts[pts.length - 1].v, set: best(l.flatMap((x) => x.sets)) }] : []; }).sort((a, b) => Number(Math.abs(b.last / b.first - 1) > 0.02) - Number(Math.abs(a.last / a.first - 1) > 0.02) || b.pts.length - a.pts.length || b.last - a.last).slice(0, 6);
  const bests = [...all].flatMap(([id, l]) => { const was = old.get(id); if (!was || BY_ID[id].pattern === 'mobility') return []; const a = best(l.flatMap((x) => x.sets)), b = best(was.flatMap((x) => x.sets)); return better(a, b) ? [{ id, name: nameOf(id), set: a }] : []; }).slice(0, 8);
  const mix = new Map<Focus, number>(); for (const e of h) mix.set(e.focus, (mix.get(e.focus) ?? 0) + e.minutes);
  const heart = h.reduce((a, e) => a.map((v, i) => v + (e.heart?.z[i] ?? 0)), [0, 0, 0, 0, 0]), rated = h.filter((e) => e.effort !== undefined), body = st.body.filter((b) => { const d = isoDay(new Date(b.at)); return d >= range.from && d < range.to; }).reverse();
  const diff = (get: (b: Body) => number | undefined) => { const w = weeks <= 2 ? body.flatMap((b) => { const v = get(b); return v === undefined ? [] : [v]; }) : null; if (w) return w.length > 1 ? w[w.length - 1] - w[0] : undefined; return undefined; };
  const long = (m: 'kg' | 'fat' | 'lean') => { const w = weekly(body, m); return w.length > 1 ? w[w.length - 1].v - w[0].v : undefined; };
  const s: Summary = {
    range, prev, running, weeks, now: sum(h), was: sum(p), bars: bars(h, range), focus: [...mix].sort((a, b) => b[1] - a[1]), muscles: [...setsBy(h, weeks)].map(([k, v]): [Muscle, number] => [k, Math.round(v * 10) / 10]).sort((a, b) => b[1] - a[1]), rises, bests, heart,
    days: new Set(h.map((e) => isoDay(new Date(e.at)))).size, tally: tally(journal(st, today), range.from, range.to), why: reasons(journal(st, today), range.from, range.to), ill: h.filter((e) => e.ill).length, effort: rated.length ? rated.reduce((a, e) => a + e.effort!, 0) / rated.length : undefined, active: Math.round(activity(h) / weeks),
    body: body.map((b) => ({ t: +new Date(b.at), v: b.kg })), food: foodOf(st.food ?? [], range, bars(h, range), st.goal), change: { kg: diff((b) => b.kg) ?? long('kg'), fat: diff(fatKg) ?? long('fat'), lean: diff(leanKg) ?? long('lean') }, tips: [],
  };
  s.tips = advice(s, st, h, p, passed); return s;
}

const MAIN: [Muscle, string, Part][] = [['chest', 'chest', 'chest'], ['back', 'back', 'back'], ['shoulders', 'shoulders', 'shoulders'], ['quads', 'quads', 'legs'], ['hamstrings', 'hamstrings', 'legs'], ['glutes', 'glutes', 'glutes'], ['abs', 'abs', 'abs']];
const and = (l: string[]) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`), WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Suggestions, most useful first. Targets come from the WHO activity guideline and the research listed in Settings. */
function advice(s: Summary, st: Trained & { body: Body[] }, h: Entry[], p: Entry[], passed: number): Tip[] {
  const out: Tip[] = [], n = h.length, wk = s.weeks, early = passed < 5; if (!n) return [{ title: 'Start with something short', text: 'Nothing was logged in this stretch. Fifteen minutes is enough to get going again.', go: { focus: 'lean', minutes: 15 } }];
  if (s.bests.length) out.push({ good: true, title: s.bests.length > 1 ? `${s.bests.length} personal bests` : 'A personal best', text: `${and(s.bests.slice(0, 3).map((b) => b.name))}${s.bests.length > 3 ? ' and more' : ''} went further than ever before.` });
  const load = s.was.sets ? s.now.sets / s.was.sets : 1, tired = s.effort !== undefined && s.effort >= 2.4;
  if (!early && tired) out.push({ title: 'Plan an easier week', text: `You rated most workouts hard or all out${load > 1.3 ? `, and did ${Math.round((load - 1) * 100)}% more sets than before` : ''}. Lift about 20% lighter for a week, then build again.`, go: { focus: 'recovery', minutes: 20 } });
  else if (!early && passed <= 35 && load > 1.5 && s.now.sets > 20 && p.length > 1) out.push({ title: 'Hold steady for a week', text: `Your sets went up ${Math.round((load - 1) * 100)}%. Give your joints time to catch up before adding more.` });
  const f = s.food; if (f && f.goal && f.days >= 3 && f.goal.p && f.avg.p < f.goal.p * 0.8) out.push({ title: 'Add some protein', text: `You averaged ${f.avg.p} g a day, and your target is ${Math.round(f.goal.p)} g. A palm of meat, fish or tofu, or a bowl of yogurt, is about 20 g.` });
  if (f && f.goal && f.days >= 5 && f.avg.k < f.goal.k * 0.75) out.push({ title: 'Eat a little more', text: `Logged food averaged ${f.avg.k.toLocaleString()} kcal, well under your target of ${f.goal.k.toLocaleString()}. Check that every meal is logged. Eating far too little costs muscle and energy.` });
  const why = new Map(s.why), sick = (why.get('ill') ?? 0) + s.ill, sore = why.get('hurt') ?? 0, worn = (why.get('tired') ?? 0) + (why.get('rest') ?? 0), short = why.get('busy') ?? 0, away = (why.get('travel') ?? 0) + (why.get('gear') ?? 0), cause = [...why.values()].reduce((a, n) => a + n, 0) - (why.get('mood') ?? 0) - (why.get('other') ?? 0);
  if (sick) out.push({ title: 'Come back step by step', text: `Illness changed ${sick} ${sick === 1 ? 'day' : 'days'} here, so a dip in minutes and weights is expected. Use Recovering until two workouts in a row feel normal.`, go: { focus: 'recovery', minutes: 15 } });
  if (sore) out.push({ title: 'Train around the sore spot', text: `Pain or an injury cost you ${sore} ${sore === 1 ? 'day' : 'days'}. Mark the spot under Sore spots in Settings and workouts go around it. See a physiotherapist if it lasts.` });
  if (worn >= 2) out.push({ title: 'Look after your sleep', text: `You were too tired ${worn} times. Swap one hard day for a recovery session, and aim for the same bedtime.`, go: { focus: 'recovery', minutes: 20 } });
  if (short >= 2) out.push({ title: 'Keep a short version ready', text: `Time ran out ${short} times. Ten or fifteen minutes on a busy day still counts.`, go: { focus: 'lean', minutes: 15 } });
  if (away >= 2) out.push({ title: 'Pack a workout', text: `Travel or missing equipment stopped you ${away} times. Bodyweight workouts need only floor space.`, go: { focus: 'hiit', minutes: 20 } });
  if (!early && s.tally.skipped - cause >= 2 && s.tally.skipped >= 2 && s.tally.skipped >= (s.tally.done + s.tally.skipped) / 3 && s.tally.extra < s.tally.skipped) {
    const j = journal(st), miss = [0, 0, 0, 0, 0, 0, 0]; for (const [d, l] of j) if (d >= s.range.from && d < s.range.to && l.some((m) => m.status === 'skipped')) miss[(fromIso(d).getDay() + 6) % 7]++; const top = Math.max(...miss), day = miss.indexOf(top);
    out.push({ title: 'Make the plan fit your week', text: `You skipped ${s.tally.skipped} of ${s.tally.done + s.tally.skipped} planned days${top >= 2 ? `, most often on a ${WEEKDAYS[day]}` : ''}. Fewer days that you keep beat more days that you miss.` });
  }
  const strong = h.filter(lifting).length / wk; if (!early && strong < 1.7) out.push({ title: strong < 0.5 ? 'Add strength work' : 'Lift one more day', text: 'Two days a week of work for all major muscles is the World Health Organization’s guideline for adults.', go: { focus: 'strength', area: 'full' } });
  if (!early && s.active < 150) out.push({ title: 'Move a little more', text: `You are at ${s.active} active minutes a week, and hard minutes count twice. The guideline starts at 150.`, go: { focus: 'cardio', minutes: 20 } });
  const got = new Map(s.muscles), sets = (m: Muscle) => got.get(m) ?? 0, low = strong >= 1 ? MAIN.filter(([m]) => sets(m) < 5).sort((a, b) => sets(a[0]) - sets(b[0])).slice(0, 2) : [];
  if (!early && low.length) out.push({ title: `More for your ${and(low.map((x) => x[1]))}`, text: `${low.map(([m, k]) => `${k[0].toUpperCase()}${k.slice(1)} got ${sets(m)} sets a week`).join('. ')}. Growth is steadier with ten or more.`, go: { focus: 'strength', parts: [...new Set(low.map((x) => x[2]))] } });
  const push = sets('chest') + sets('shoulders'), pull = sets('back'); if (!early && push >= 8 && push > pull * 2.2) out.push({ title: 'Pull more', text: 'You push much more than you pull. Rows and pull-downs keep your shoulders balanced.', go: { focus: 'strength', area: 'pull' } });
  const stuck = s.rises.filter((r) => r.pts.length >= 4 && r.pts[r.pts.length - 1].t - r.pts[0].t > 20 * 864e5 && r.last <= r.first * 1.01); if (stuck.length) out.push({ title: `Shake up your ${stuck[0].name.toLowerCase()}`, text: `It has not moved in ${stuck[0].pts.length} workouts. Try a different rep range for three weeks, or swap in a close cousin of the move.` });
  const beats = s.heart.reduce((a, b) => a + b, 0), top = (s.heart[3] + s.heart[4]) / beats; if (beats > 3600 && top > 0.5) out.push({ title: 'Keep easy days easy', text: `${Math.round(top * 100)}% of your measured time was in the top two heart rate zones. Most training plans keep that nearer a fifth.`, go: { focus: 'cardio', minutes: 30 } });
  else if (beats > 7200 && top < 0.05) out.push({ title: 'Add some hard intervals', text: 'Nearly all your measured time was easy. One interval session a week raises fitness faster.', go: { focus: 'hiit', minutes: 20 } });
  const kg = s.body.length > 3 && wk >= 2 && s.change.kg !== undefined ? (s.change.kg / s.body[0].v) * 100 / wk : 0; if (kg < -1) out.push({ title: 'Slow the weight change', text: `You are losing about ${Math.abs(Math.round(kg * 10) / 10)}% of your weight a week. Under 1% helps keep muscle, along with lifting and enough protein.` });
  if (!early && wk >= 2 && !mobility(h)) out.push({ title: 'Loosen up', text: 'There was no mobility work in this stretch. Ten minutes on a rest day is plenty.', go: { focus: 'mobility', minutes: 10 } });
  if (!early && !sick && s.effort !== undefined && s.effort < 0.6 && n >= 3) out.push({ title: 'You have more in you', text: 'Most workouts felt easy. Move up a level in Settings or lift the next weight up.' });
  if (!out.some((t) => !t.good)) out.push({ good: true, title: early && s.running ? 'Good start' : 'Keep doing this', text: early && s.running ? 'Suggestions get better once a few more days are in.' : `${n} ${n === 1 ? 'workout' : 'workouts'}, a good spread of muscles and enough active minutes. Nothing to change.` });
  return out.slice(0, 6);
}
const mobility = (h: Entry[]) => h.some((e) => e.focus === 'mobility' || e.focus === 'recovery');
/** A line to open with. */
export function headline(s: Summary) {
  const n = s.now.workouts, d = s.now.minutes - s.was.minutes; if (!n) return 'No workouts here yet';
  const main = s.focus[0]; return `${n} ${n === 1 ? 'workout' : 'workouts'}, ${s.now.minutes.toLocaleString()} minutes${s.was.minutes && Math.abs(d) >= 5 ? `, ${Math.abs(d).toLocaleString()} ${d > 0 ? 'more' : 'fewer'} than before` : main && s.focus.length > 1 ? `, mostly ${FOCUS[main[0]].name.toLowerCase().replace('hiit', 'HIIT')}` : ''}`;
}
