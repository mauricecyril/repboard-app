// Body composition over time, and whether it moves together with training.
import { BY_ID } from '../data/exercises.ts';
import { lifted, type Body, type Entry } from './log.ts';
import { pathOhm } from './metrics.ts';

const DAY = 864e5, SPAN = 14, HOURS = 12 * 36e5, NEED = 6;
/** Fat-free mass: what the scale says, or the weight without the fat. */
export const leanKg = (b: Body) => b.lean ?? (b.fat !== undefined ? b.kg * (1 - b.fat / 100) : undefined);
export const fatKg = (b: Body) => (b.fat !== undefined ? (b.kg * b.fat) / 100 : undefined);
export const muscleKg = (b: Body) => (b.muscle !== undefined ? (b.kg * b.muscle) / 100 : undefined);
export const MEASURES = {
  fat: { name: 'Body fat', get: fatKg, mass: true }, lean: { name: 'Lean mass', get: leanKg, mass: true }, muscle: { name: 'Muscle', get: muscleKg, mass: true }, ohm: { name: 'Impedance', get: (b: Body) => b.ohm, mass: false }, kg: { name: 'Body weight', get: (b: Body): number | undefined => b.kg, mass: true },
} as const;
export type Measure = keyof typeof MEASURES;
const mid = (l: number[]) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const sweat = (e: Entry) => e.focus === 'cardio' || e.focus === 'hiit' || e.focus === 'lean';
/** What a workout adds up to. Lifting counts weighted and hard bodyweight sets. */
export const TRAINING = {
  sets: { name: 'lifting sets', get: (e: Entry) => (e.log ?? []).reduce((a, x) => a + (BY_ID[x.id]?.tags.includes('str') ? x.sets.length : 0), 0) },
  cardio: { name: 'cardio minutes', get: (e: Entry) => (sweat(e) ? e.minutes : 0) },
  minutes: { name: 'training minutes', get: (e: Entry) => e.minutes },
  lb: { name: 'pounds lifted', get: (e: Entry) => lifted(e.log) },
} as const;
export type Training = keyof typeof TRAINING;

/** One value per week, the middle of that week's readings, because water shifts a single reading a lot. */
export function weekly(body: Body[], m: Measure) {
  const by = new Map<number, number[]>(); for (const b of body) { const v = MEASURES[m].get(b); if (v === undefined) continue; const k = Math.floor((+new Date(b.at) + 3 * DAY) / (7 * DAY)); by.set(k, [...(by.get(k) ?? []), v]); }
  return [...by].sort((a, b) => a[0] - b[0]).map(([k, l]) => ({ t: (k * 7 - 3) * DAY + 3.5 * DAY, v: mid(l) }));
}
export interface Step { from: number; to: number; change: number; train: number }
/** Two-week steps that do not overlap: how much a measure changed, and the training done meanwhile. */
export function steps(body: Body[], h: Entry[], m: Measure, tr: Training): Step[] {
  const w = weekly(body, m), out: Step[] = []; let i = 0;
  for (let k = 1; k < w.length; k++) {
    const d = (w[k].t - w[i].t) / DAY; if (d < SPAN) continue;
    // A long gap says little about the training in it.
    if (d <= 28) { const train = h.filter((e) => { const t = +new Date(e.at); return t >= w[i].t && t < w[k].t; }).reduce((a, e) => a + TRAINING[tr].get(e), 0) / (d / 7); out.push({ from: w[i].t, to: w[k].t, change: (w[k].v - w[i].v) / (d / 7), train }); }
    i = k;
  }
  return out;
}
export function pearson(x: number[], y: number[]) {
  const n = x.length, a = x.reduce((p, c) => p + c, 0) / n, b = y.reduce((p, c) => p + c, 0) / n; let p = 0, q = 0, r = 0;
  for (let i = 0; i < n; i++) { p += (x[i] - a) * (y[i] - b); q += (x[i] - a) ** 2; r += (y[i] - b) ** 2; }
  return q && r ? p / Math.sqrt(q * r) : 0;
}
/** How often shuffled data lines up at least this well. It is the same each time for the same numbers. */
export function chance(x: number[], y: number[], times = 4000) {
  const r = Math.abs(pearson(x, y)), z = [...y]; let s = 1, hit = 0;
  for (let k = 0; k < times; k++) { for (let i = z.length - 1; i > 0; i--) { s = (Math.imul(s, 48271) >>> 0) % 2147483647 || 1; const j = s % (i + 1); [z[i], z[j]] = [z[j], z[i]]; } if (Math.abs(pearson(x, z)) >= r - 1e-9) hit++; }
  return (hit + 1) / (times + 1);
}
export interface Link { m: Measure; tr: Training; r: number; n: number; state: 'soon' | 'none' | 'maybe' | 'clear'; /** Average weekly change in the half with more training, and in the half with less. */ more: number; less: number }
/** A short fixed list keeps chance findings rare. */
export const PAIRS: [Measure, Training][] = [['fat', 'minutes'], ['fat', 'cardio'], ['lean', 'sets'], ['muscle', 'sets'], ['ohm', 'sets']];
export function links(all: Body[], h: Entry[]): Link[] {
  const body = pathOhm(all);
  return PAIRS.flatMap(([m, tr]): Link[] => {
    if (!body.some((b) => MEASURES[m].get(b) !== undefined)) return [];
    const s = steps(body, h, m, tr), n = s.length, x = s.map((p) => p.train), y = s.map((p) => p.change), order = [...s].sort((a, b) => b.train - a.train), half = Math.floor(n / 2), avg = (l: Step[]) => (l.length ? l.reduce((a, p) => a + p.change, 0) / l.length : 0);
    const base = { m, tr, n, more: avg(order.slice(0, half)), less: avg(order.slice(n - half)) };
    if (n < NEED || new Set(x).size < 3) return [{ ...base, r: 0, state: 'soon' as const }];
    // Five pairs are checked, so each has to clear a stricter bar than the usual 5%.
    const r = pearson(x, y), p = chance(x, y); return [{ ...base, r, state: p < 0.01 ? 'clear' as const : p < 0.1 && Math.abs(r) >= 0.4 ? 'maybe' as const : 'none' as const }];
  });
}
/** How many two-week steps are still missing before a link can be judged. */
export const missing = (l: Link) => Math.max(0, NEED - l.n);
/** Sweat, warm skin and a full bottle of water all move impedance, so readings soon after training are off. */
export function afterTraining(all: Body[], h: Entry[]) {
  const body = pathOhm(all);
  const ends = h.map((e) => +new Date(e.at)), near: number[] = [], rest: number[] = [], w = new Map(weekly(body, 'ohm').map((p) => [Math.round(p.t / DAY), p.v]));
  for (const b of body) { if (b.ohm === undefined) continue; const t = +new Date(b.at), base = [...w].reduce((a, c) => (Math.abs(c[0] - t / DAY) < Math.abs(a[0] - t / DAY) ? c : a))[1]; (ends.some((e) => t >= e && t - e < HOURS) ? near : rest).push(b.ohm - base); }
  if (near.length < 5 || rest.length < 5) return null; const m = (l: number[]) => l.reduce((a, c) => a + c, 0) / l.length; return { ohm: Math.round(m(near) - m(rest)), n: near.length };
}
