// Gentler workouts: while ill or getting over an illness, and for bodies that should not go all out. The plan and its days stay as they are.
import { BY_ID } from '../data/exercises.ts';
import type { Workout, Zone } from './generate.ts';

/** Percentages of the usual effort (reps, pace and zones) and of the usual weight. */
export interface Ease { effort: number; weight: number }
export interface Ill { now: 'well' | 'ill' | 'back'; ill: Ease; back: Ease; /** The first day of this illness. */ since?: string }
export const WELL: Ill = { now: 'well', ill: { effort: 50, weight: 40 }, back: { effort: 70, weight: 70 } };
export const ILLS = { well: 'Feeling well', ill: 'I’m ill', back: 'Recovering' } as const;
const pct = (v: unknown, or: number) => (typeof v === 'number' && v >= 20 && v <= 100 ? Math.round(v / 5) * 5 : or);
export function readIll(v: unknown): Ill { const o = (v && typeof v === 'object' ? v : {}) as Partial<Ill>, two = (k: 'ill' | 'back') => ({ effort: pct(o[k]?.effort, WELL[k].effort), weight: pct(o[k]?.weight, WELL[k].weight) }); return { now: o.now === 'ill' || o.now === 'back' ? o.now : 'well', ill: two('ill'), back: two('back'), ...(typeof o.since === 'string' && /^\d{4}-\d\d-\d\d$/.test(o.since) && o.now !== 'well' ? { since: o.since } : {}) }; }
export const easeOf = (i: Ill): Ease | undefined => (i.now === 'well' ? undefined : i[i.now]);
/** Days since the illness began, counting the first. */
export const illDays = (i: Ill, today: string) => (i.now === 'well' || !i.since ? 0 : Math.max(1, Math.round((Date.parse(today) - Date.parse(i.since)) / 864e5) + 1));

const STEPS: Zone[] = ['easy', 'base', 'push', 'max'];
/** The hardest zone allowed at a share of the usual effort. */
export const capAt = (effort: number): Zone => (effort <= 50 ? 'easy' : effort <= 75 ? 'base' : effort < 100 ? 'push' : 'max');
/** Lowers zones and reps, and leaves every time as it was. */
export function soften(w: Workout, cap: Zone | undefined, e?: Ease): Workout {
  const top = [cap, e && capAt(e.effort)].filter((z): z is Zone => !!z).sort((a, b) => STEPS.indexOf(a) - STEPS.indexOf(b))[0]; if (!top) return w; const k = (e?.effort ?? 100) / 100;
  return { ...w, segments: w.segments.map((s) => {
    if (s.kind !== 'work' || !s.ex) return s; const x = { ...s }, z = s.zone ?? 'push';
    if (z === 'lift' ? !!e : STEPS.indexOf(z) > STEPS.indexOf(top)) x.zone = top;
    if (k < 1 && s.reps && (s.goal === 'required' || s.goal === 'optional')) { const step = BY_ID[s.ex].sides === 'both' && !s.split ? 1 : 2; x.reps = Math.max(2, Math.round((s.reps * k) / step) * step); if (s.goal === 'optional' && !s.tempo) x.repSec = s.sec / x.reps; }
    return x;
  }) };
}
