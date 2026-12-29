// When to nudge the user, worked out from the journal. The shell around the page shows the notifications.
import type { Alerts } from '../store.ts';
import { AREAS, FOCUS } from './generate.ts';
import { journal, type Trained } from './journal.ts';
import { fromIso, isoDay, monday } from './plan.ts';

export interface Nudge { at: number; title: string; text: string }
const LATE = 20 * 60 + 30, DAYS = 28, MOST = 60;
const clock = (day: Date, min: number) => +new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(min / 60), min % 60);
export const minutesOf = (s: string) => { const m = /^(\d\d?):(\d\d)$/.exec(s); return m ? Math.min(1439, +m[1] * 60 + +m[2]) : 1080; };

export const ALERTS: Alerts = { on: false, at: '18:00', late: true, week: true, month: true, days: {}, before: 0, body: 'off', own: [] };
/** A reminder the user wrote. `days` go from 0 for Monday. */
export interface Ping { id: string; text: string; at: string; days: number[] }
const time = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v), wday = (d: Date) => (d.getDay() + 6) % 7;
export function readAlerts(v: unknown, base: Alerts): Alerts {
  const x = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, b = (k: 'on' | 'late' | 'week' | 'month') => (typeof x[k] === 'boolean' ? (x[k] as boolean) : base[k]);
  return { on: b('on'), late: b('late'), week: b('week'), month: b('month'), at: time(x.at) ? x.at : base.at, before: [0, 10, 15, 30, 60, 120].includes(x.before as number) ? (x.before as number) : 0, body: x.body === 'week' || x.body === 'month' ? x.body : 'off',
    days: Object.fromEntries(Object.entries(x.days && typeof x.days === 'object' ? x.days : {}).filter(([k, t]) => /^[0-6]$/.test(k) && time(t))) as Record<string, string>,
    own: (Array.isArray(x.own) ? x.own : []).filter((p) => p && typeof p.id === 'string' && typeof p.text === 'string' && p.text.trim() && time(p.at) && Array.isArray(p.days)).slice(0, 20).map((p) => ({ id: p.id.slice(0, 20), text: p.text.slice(0, 80), at: p.at, days: [...new Set((p.days as unknown[]).filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) < 7))].sort() })) };
}
/** When a workout on this day starts, in minutes. */
export const startOf = (a: Alerts, date: string) => minutesOf(a.days[String(wday(fromIso(date)))] ?? a.at);

export function nudges(s: Trained, a: Alerts, who = '', now = new Date()): Nudge[] {
  const today = isoDay(now), out: Nudge[] = [], j = journal(s, today), name = who ? `${who}: ` : '', last = isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + DAYS));
  if (a.on) for (const [date, l] of j) {
    if (date < today || date > last) continue; const open = l.filter((m) => m.status === 'open'); if (!open.length) continue;
    const m = open[0], day = fromIso(date), what = m.title ?? `${FOCUS[m.focus].name}${m.day && m.day.slot.area !== 'full' ? `, ${AREAS[m.day.slot.area].toLowerCase()}` : ''}`, more = open.length > 1 ? ` and ${open.length - 1} more` : '';
    const start = startOf(a, date), at = Math.max(0, start - a.before), soon = a.before ? ` at ${new Date(clock(day, start)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : '';
    out.push({ at: clock(day, at), title: `${name}Workout today${soon}`, text: `${what}, ${m.minutes} minutes${more}. Tap to start.` });
    if (a.late && start <= LATE - 60) out.push({ at: clock(day, LATE), title: `${name}Still time today`, text: `${what} is waiting. Even a short version counts.` });
  }
  const trained = s.history.some((e) => +new Date(e.at) > +now - 35 * 864e5);
  if (a.on && a.week && trained) for (let k = 1; k <= 4; k++) { const d = monday(now); d.setDate(d.getDate() + 7 * k); out.push({ at: clock(d, 540), title: `${name}Your week is ready`, text: 'See your numbers, trends and what to try next.' }); }
  if (a.on && a.month && trained) { const d = new Date(now.getFullYear(), now.getMonth() + 1, 1); out.push({ at: clock(d, 545), title: `${name}Your month is ready`, text: 'See your numbers, trends and what to try next.' }); }
  if (a.body === 'month') { for (let k = 0; k <= 1; k++) out.push({ at: clock(new Date(now.getFullYear(), now.getMonth() + k, 1), 480), title: `${name}Time to measure`, text: 'Weigh in and take your measurements before breakfast.' }); }
  else if (a.body === 'week') for (let k = 0; k <= 4; k++) { const d = monday(now); d.setDate(d.getDate() + 7 * k); out.push({ at: clock(d, 480), title: `${name}Time to measure`, text: 'Weigh in and take your measurements before breakfast.' }); }
  for (let k = 0; k < 14; k++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k); for (const p of a.own) if (p.days.includes(wday(d))) out.push({ at: clock(d, minutesOf(p.at)), title: `${name}${p.text}`, text: 'Your reminder from Repboard.' }); }
  return out.filter((n) => n.at > +now).sort((x, y) => x.at - y.at).slice(0, MOST);
}
