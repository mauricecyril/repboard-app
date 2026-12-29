import { BY_ID, type Muscle } from '../data/exercises.ts';
import { generate, type Area, type Focus, type Phase, type Request, type Workout } from './generate.ts';

export type Goal = 'strength' | 'lean' | 'fitness' | 'core' | 'balanced';
export const GOALS: Record<Goal, { name: string; blurb: string }> = {
  balanced: { name: 'All-round', blurb: 'Lifting, cardio and core every week' },
  strength: { name: 'Get stronger', blurb: 'More lifting days, heavier each week' },
  lean: { name: 'Lean out', blurb: 'Keep muscle while you train hard' },
  fitness: { name: 'Better cardio', blurb: 'Raise VO2 max with intervals' },
  core: { name: 'Stronger core', blurb: 'Core focus with full-body support' },
};
type Slot = { focus: Focus; area: Area };
const S = (focus: Focus, area: Area = 'full'): Slot => ({ focus, area });
/** Session order by goal and days per week. Every split trains each major muscle group at least twice from three lifting days up. */
const SPLITS: Record<Goal, Record<number, Slot[]>> = {
  balanced: {
    2: [S('strength'), S('lean')], 3: [S('strength'), S('hiit'), S('strength')], 4: [S('strength', 'upper'), S('cardio'), S('strength', 'lower'), S('lean')],
    5: [S('strength', 'upper'), S('hiit'), S('strength', 'lower'), S('abs'), S('strength')], 6: [S('strength', 'upper'), S('cardio'), S('strength', 'lower'), S('hiit'), S('strength'), S('mobility')],
  },
  strength: {
    2: [S('strength'), S('strength')], 3: [S('strength'), S('strength'), S('strength')], 4: [S('strength', 'upper'), S('strength', 'lower'), S('strength', 'upper'), S('strength', 'lower')],
    5: [S('strength', 'upper'), S('strength', 'lower'), S('cardio'), S('strength', 'upper'), S('strength', 'lower')], 6: [S('strength', 'push'), S('strength', 'pull'), S('strength', 'lower'), S('strength', 'push'), S('strength', 'pull'), S('strength', 'lower')],
  },
  lean: {
    2: [S('lean'), S('strength')], 3: [S('strength'), S('lean'), S('strength')], 4: [S('strength', 'upper'), S('hiit'), S('strength', 'lower'), S('lean')],
    5: [S('strength', 'upper'), S('lean'), S('strength', 'lower'), S('hiit'), S('lean')], 6: [S('strength', 'upper'), S('hiit'), S('strength', 'lower'), S('lean'), S('strength'), S('mobility')],
  },
  fitness: {
    2: [S('cardio'), S('lean')], 3: [S('cardio'), S('strength'), S('hiit')], 4: [S('cardio'), S('strength'), S('hiit'), S('strength')],
    5: [S('cardio'), S('strength'), S('hiit'), S('strength'), S('cardio')], 6: [S('cardio'), S('strength'), S('hiit'), S('mobility'), S('strength'), S('cardio')],
  },
  core: {
    2: [S('abs'), S('strength')], 3: [S('abs'), S('strength'), S('lean')], 4: [S('abs'), S('strength'), S('abs'), S('lean')],
    5: [S('abs'), S('strength', 'upper'), S('hiit'), S('strength', 'lower'), S('abs')], 6: [S('abs'), S('strength', 'upper'), S('cardio'), S('strength', 'lower'), S('abs'), S('mobility')],
  },
};
/** Reps fall and loads climb for three weeks, then an easier week. */
export const PHASES: Phase[] = [
  { name: 'Build', reps: 2, rest: 1, load: 0.95 }, { name: 'Load', reps: 0, rest: 1, load: 1.03 },
  { name: 'Peak', reps: -2, rest: 1.1, load: 1.12 }, { name: 'Ease off', reps: 0, rest: 1.25, load: 0.8 },
];
/** Longer plans change emphasis every four weeks: more reps, then a balance, then heavier sets with fewer. */
const BLOCKS = [{ name: 'Base', reps: 1, load: 0.96 }, { name: 'Balance', reps: 0, load: 1 }, { name: 'Strength', reps: -1, load: 1.04 }];
export const UNITS = ['week', 'month', 'year'] as const;
export type Length = { n: number; unit: (typeof UNITS)[number] };
/** The longest plan is five years. */
export const LONGEST: Record<Length['unit'], number> = { week: 260, month: 60, year: 5 };
export interface Plan { goal: Goal; days: number[]; minutes: number; seed: number; start: string; /** Four weeks when missing. */ len?: Length; done: Record<string, string>; /** Days the user chose to skip. */ skip?: string[]; /** Why, by day. */ why?: Record<string, string>; /** The day a newer plan took over. */ ended?: string }
/** The first day after the plan. */
export function planEnd(p: Plan): string {
  const s = fromIso(p.start), { n, unit } = p.len ?? { n: 4, unit: 'week' }; if (unit === 'week') return isoDay(new Date(s.getFullYear(), s.getMonth(), s.getDate() + n * 7));
  // A plan that starts on the 31st ends with the month when the last month is shorter.
  const m = s.getMonth() + (unit === 'month' ? n : n * 12), last = new Date(s.getFullYear(), m + 1, 0).getDate(); return isoDay(new Date(s.getFullYear(), m, Math.min(s.getDate(), last)));
}
export interface PlanDay { key: string; week: number; date: string; slot: Slot; phase: Phase; seed: number }

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export function monday(d: Date) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

/** Days are 0 (Monday) to 6 (Sunday). Every fourth week is easier, however long the plan runs. */
export function planDays(p: Plan): PlanDay[] {
  const days = [...p.days].sort((a, b) => a - b), slots = SPLITS[p.goal][Math.max(2, Math.min(6, days.length))], start = fromIso(p.start), mon = monday(start), end = planEnd(p), out: PlanDay[] = [];
  const long = end > isoDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 31));
  for (let week = 0; days.length && week < 270; week++) for (const day of days) {
    const date = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + week * 7 + day), iso = isoDay(date);
    if (date < start) continue; if (iso >= end) return out;
    const n = out.length, w = Math.floor(n / days.length), ph = PHASES[w % 4], b = BLOCKS[Math.floor(w / 4) % 3];
    out.push({ key: `${w}-${n % days.length}`, week: w, date: iso, slot: slots[n % days.length % slots.length], phase: long ? { name: `${b.name}: ${ph.name.toLowerCase()}`, reps: ph.reps + b.reps, rest: ph.rest, load: ph.load * b.load } : ph, seed: (p.seed + n * 104729) >>> 0 });
  }
  return out;
}
export function planWorkout(p: Plan, d: PlanDay, base: Omit<Request, 'focus' | 'area' | 'minutes' | 'seed' | 'format' | 'phase'>): Workout {
  return generate({ ...base, ...d.slot, minutes: p.minutes, seed: d.seed, format: 'auto', phase: d.phase });
}
/** Working sets per muscle: a full set for the target muscle, half for helpers. Interval days count half, because the loads are lighter. */
export function weeklySets(ws: Workout[]) {
  const sets: Partial<Record<Muscle, number>> = {}; let hard = 0;
  for (const w of ws) for (const s of w.segments) {
    const k = w.focus === 'hiit' ? 0.5 : w.focus === 'cardio' || w.focus === 'mobility' || w.focus === 'recovery' ? 0 : 1;
    if (s.kind !== 'work' || !s.ex) continue;
    const e = BY_ID[s.ex];
    if (e.tags.includes('cardio') || w.focus === 'hiit' || w.focus === 'cardio') hard += s.sec / 60;
    if (e.tags.includes('str') || e.tags.includes('core')) { e.muscles.forEach((m, i) => { sets[m] = (sets[m] ?? 0) + (i < 2 ? 1 : 0.5) * k; }); e.also.forEach((m) => { sets[m] = (sets[m] ?? 0) + 0.5 * k; }); }
  }
  return { sets, hard: Math.round(hard) };
}
