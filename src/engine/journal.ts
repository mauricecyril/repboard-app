// Lines the plan up with what really happened: done, moved, skipped and extra days.
import type { Focus, Workout } from './generate.ts';
import type { Entry } from './log.ts';
import { fromIso, isoDay, planDays, planEnd, type Plan, type PlanDay } from './plan.ts';

/** A workout the user put on a day by hand. */
export interface Booked { id: string; date: string; w: Workout; done?: string; skip?: boolean; /** Why it was skipped. */ why?: Reason }
/** Reasons for a skipped day. The first ones are about the body, so coaching does not ask for more on those days. */
export const REASONS = { ill: 'Ill', hurt: 'Injured or in pain', tired: 'Tired or slept badly', rest: 'Needed a rest', busy: 'No time', travel: 'Travelling', people: 'Family or friends', gear: 'No equipment or space', mood: 'Not in the mood', other: 'Something else' } as const;
export type Reason = keyof typeof REASONS;
export const isReason = (v: unknown): v is Reason => typeof v === 'string' && Object.prototype.hasOwnProperty.call(REASONS, v);
export type Status = 'open' | 'done' | 'moved' | 'skipped' | 'extra';
export interface Mark { date: string; status: Status; focus: Focus; title?: string; minutes: number; /** When a planned day was done on another day. */ on?: string; day?: PlanDay; plan?: Plan; booked?: Booked; entry?: Entry; /** The user chose to skip it. */ chosen?: boolean; why?: Reason }
export interface Trained { plan: Plan | null; plans: Plan[]; booked: Booked[]; history: Entry[] }
export const refOf = (p: Plan, d: PlanDay) => `${p.seed}:${d.key}`;
export const refBooked = (b: Booked) => `b:${b.id}`;

export function journal(s: Trained, today = isoDay(new Date())): Map<string, Mark[]> {
  const out = new Map<string, Mark[]>(), add = (m: Mark) => out.set(m.date, [...(out.get(m.date) ?? []), m]);
  const byRef = new Map(s.history.filter((e) => e.ref).map((e) => [e.ref!, e])), used = new Set<string>(), dayOf = (e: Entry) => isoDay(new Date(e.at));
  const place = (date: string, ref: string, was: string | undefined, skip: boolean, m: Pick<Mark, 'focus' | 'title' | 'minutes' | 'day' | 'plan' | 'booked'>, why?: Reason) => {
    // Workouts saved before the journal existed carry no reference, only nearly the same time.
    const e = byRef.get(ref) ?? (was ? s.history.find((x) => !x.ref && Math.abs(+new Date(x.at) - +new Date(was)) < 5000) : undefined);
    if (e) { used.add(e.at); const on = dayOf(e); if (on !== date) add({ ...m, date, status: 'moved', on, entry: e }); add({ ...m, date: on, status: 'done', title: e.title, minutes: e.minutes, entry: e }); }
    else add({ ...m, date, status: skip || date < today ? 'skipped' : 'open', chosen: skip || undefined, ...(isReason(why) ? { why } : {}) });
  };
  const all = [...s.plans, ...(s.plan ? [s.plan] : [])];
  for (const p of all) for (const d of planDays(p)) if (!p.ended || d.date < p.ended || p.done[d.key]) place(d.date, refOf(p, d), p.done[d.key], !!p.skip?.includes(d.key), { focus: d.slot.focus, minutes: p.minutes, day: d, plan: p }, p.why?.[d.key] as Reason | undefined);
  for (const b of s.booked) place(b.date, refBooked(b), b.done, !!b.skip, { focus: b.w.focus, title: b.w.title, minutes: b.w.minutes, booked: b }, b.why);
  const during = (iso: string) => all.some((p) => iso >= p.start && iso < (p.ended && p.ended < planEnd(p) ? p.ended : planEnd(p)));
  // Anything else is extra while a plan is running, and simply done when there was no plan.
  for (const e of s.history) if (!used.has(e.at)) { const date = dayOf(e); add({ date, status: during(date) ? 'extra' : 'done', focus: e.focus, title: e.title, minutes: e.minutes, entry: e }); }
  return out;
}
export interface Tally { done: number; skipped: number; extra: number; open: number }
/** `from` and `to` are ISO days, with `to` left out of the count. */
export function tally(j: Map<string, Mark[]>, from: string, to: string): Tally {
  const t: Tally = { done: 0, skipped: 0, extra: 0, open: 0 };
  for (const [d, l] of j) if (d >= from && d < to) for (const m of l) if (m.status !== 'moved') t[m.status]++;
  return t;
}
/** How often each reason was given for a skipped day, most often first. */
export function reasons(j: Map<string, Mark[]>, from: string, to: string): [Reason, number][] { const n = new Map<Reason, number>(); for (const [d, l] of j) if (d >= from && d < to) for (const m of l) if (m.status === 'skipped' && m.why) n.set(m.why, (n.get(m.why) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1]); }
/** Six rows at most, Monday first. Days outside the month are null. */
export function monthGrid(month: string): (string | null)[] {
  const a = fromIso(`${month}-01`), n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), lead = (a.getDay() + 6) % 7;
  return Array.from({ length: Math.ceil((lead + n) / 7) * 7 }, (_, i) => (i < lead || i >= lead + n ? null : `${month}-${String(i - lead + 1).padStart(2, '0')}`));
}
export const shiftMonth = (month: string, by: number) => { const a = fromIso(`${month}-01`); return isoDay(new Date(a.getFullYear(), a.getMonth() + by, 1)).slice(0, 7); };
/** A time on a past day that no other workout uses, because the time names the record. */
export function timeOn(date: string, h: Entry[]) { const d = fromIso(date); d.setHours(12); while (h.some((e) => e.at === d.toISOString())) d.setMinutes(d.getMinutes() + 1); return d.toISOString(); }
