// Everything the user records can leave in open formats: CSV for spreadsheets, iCalendar for calendars and JSON for a full copy.
import { fromCm, spotName, type Size } from './sizes.ts';
import { BY_ID, nameOf } from '../data/exercises.ts';
import { FOCUS } from './generate.ts';
import { MEALS, type Ate } from './food.ts';
import { column, present, value, type Metric } from './metrics.ts';
import { REASONS, type Mark } from './journal.ts';
import { EFFORT, type Body, type Entry } from './log.ts';
import { fromIso, isoDay } from './plan.ts';

const cell = (v: unknown) => { const s = v === undefined || v === null ? '' : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** RFC 4180, with a mark at the start so spreadsheets read accents correctly. */
export const csv = (rows: unknown[][]) => `\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
const clock = (iso: string) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const when = (iso: string) => isoDay(new Date(iso));

/** One row for each set. A workout without sets still gets a row. */
export function setsCsv(h: Entry[]) {
  const rows: unknown[][] = [['date', 'time', 'workout', 'type', 'minutes', 'exercise', 'set', 'reps', 'seconds', 'weight', 'unit', 'each_hand', 'each_side', 'entered_by_user']];
  for (const e of [...h].reverse()) {
    const a = [when(e.at), clock(e.at), e.title, FOCUS[e.focus]?.name ?? e.focus, e.minutes], l = (e.log ?? []).flatMap((x) => x.sets.map((s, i) => [...a, BY_ID[x.id] ? nameOf(x.id, x.tool) : x.id, i + 1, s.r, s.s, s.v, s.v ? s.u ?? 'lb' : '', BY_ID[x.id]?.db === 'two' && s.v ? 'yes' : 'no', BY_ID[x.id]?.sides === 'each' ? 'yes' : 'no', e.mine ? 'yes' : 'no']));
    rows.push(...(l.length ? l : [[...a, '', '', '', '', '', '', '', '', '']]));
  }
  return csv(rows);
}
const SAY = { open: 'planned', done: 'done', moved: 'done on another day', skipped: 'skipped', extra: 'extra' };
/** One row for each planned, done, skipped or extra workout. */
export function journalCsv(j: Map<string, Mark[]>) {
  const rows: unknown[][] = [['date', 'status', 'type', 'workout', 'minutes', 'done_on', 'effort', 'average_heart_rate', 'highest_heart_rate', 'zone1_seconds', 'zone2_seconds', 'zone3_seconds', 'zone4_seconds', 'zone5_seconds', 'notes', 'skip_reason']];
  for (const d of [...j.keys()].sort()) for (const m of j.get(d)!) { const e = m.status === 'moved' ? undefined : m.entry; rows.push([d, SAY[m.status], FOCUS[m.focus]?.name ?? m.focus, m.title ?? '', m.minutes, m.on ?? '', e?.effort !== undefined ? EFFORT[e.effort] : '', e?.heart?.avg, e?.heart?.max, ...(e?.heart?.z ?? ['', '', '', '', '']), e?.notes ?? '', m.status === 'skipped' && m.why ? REASONS[m.why] : '']); }
  return csv(rows);
}
const UNIT: Record<string, string> = { '%': '_percent', kg: '_kg', cm: '_cm', kcal: '_kcal', bpm: '_bpm', ohm: '_ohm' };
/** One row for each weigh-in, and a column for each measurement that any of them holds. */
/** Tape measurements, one row for each spot and day. */
export const sizesCsv = (l: Size[]) => csv([['date', 'spot', 'cm', 'in'], ...[...l].reverse().flatMap((x) => Object.entries(x.c).map(([k, v]) => [x.d, spotName(k), v, fromCm(v, 'in')]))]);
export function bodyCsv(b: Body[]) {
  const more = present(b).filter((k) => !k.own), name = (k: Metric) => (k.g === 'other' ? `other ${k.id} ${k.name}${k.u ? ` (${k.u})` : ''}` : column(k).toLowerCase() + (UNIT[k.u] ?? ''));
  return csv([['date', 'time', 'weight_kg', 'weight_lb', 'body_fat_percent', 'water_percent', 'muscle_percent', 'lean_kg', 'bone_kg', 'visceral_fat', 'impedance_ohm', ...more.map(name), 'source'], ...[...b].reverse().map((x) => [when(x.at), clock(x.at), x.kg, Math.round(x.kg * 22.0462) / 10, x.fat, x.water, x.muscle, x.lean, x.bone, x.visc, x.ohm, ...more.map((k) => value(x, k.id)), x.src])]);
}

/** One row for each food. */
export const foodCsv = (l: Ate[]) => csv([['date', 'meal', 'food', 'grams', 'calories_kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'source'], ...[...l].reverse().map((x) => [x.d, MEALS[x.m], x.n, x.g, x.k, x.p, x.c, x.f, x.b, x.src === 'connect' ? 'Health Connect' : x.src === 'file' ? 'file' : 'Repboard'])]);
const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
/** iCalendar lines may hold 75 bytes, so longer ones continue on the next line after a space. */
const fold = (l: string) => { const out: string[] = []; let cur = '', n = 0; for (const c of l) { const k = new TextEncoder().encode(c).length; if (n + k > 74) { out.push(cur); cur = ' '; n = 1; } cur += c; n += k; } return [...out, cur].join('\r\n'); };
/** Gives each workout still to come a start in minutes after midnight, and an alarm some minutes before. */
export interface Timed { start(date: string): number; alarm?: number }
const local = (date: string, min: number) => { const d = fromIso(date); d.setMinutes(min); return `${isoDay(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`; };
/** One workout as an event for Google Calendar's own page. */
export const googleEvent = (title: string, text: string, date: string, start: number, minutes: number) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${local(date, start)}/${local(date, start + minutes)}`, details: text })}`;
/** One workout as a calendar file. */
export const icsOne = (id: string, title: string, text: string, date: string, start: number, minutes: number, alarm?: number, now = new Date()) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Repboard//Workouts//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${id}@repboard.app`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${local(date, start)}`, `DTEND:${local(date, start + minutes)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(text)}`, ...ring(alarm, title), 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
const ring = (min: number | undefined, title: string) => (min === undefined ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:-PT${min}M`, 'END:VALARM']);
/** All-day events for workouts still to come, and for the ones done when `past` is on. */
export function ics(j: Map<string, Mark[]>, past = true, now = new Date(), when?: Timed) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Repboard//Workouts//EN', 'CALSCALE:GREGORIAN'], d8 = (s: string) => s.replace(/-/g, '');
  for (const d of [...j.keys()].sort()) j.get(d)!.forEach((m, i) => {
    if (m.status === 'moved' || m.status === 'skipped' || (m.status !== 'open' && !past)) return; const to = fromIso(d); to.setDate(to.getDate() + 1);
    out.push('BEGIN:VEVENT', `UID:${m.entry ? d8(m.entry.at) : m.plan ? `${m.plan.seed}-${m.day!.key}` : m.booked?.id ?? `${d}-${i}`}@repboard.app`, `DTSTAMP:${stamp}`, ...(when && m.status === 'open' ? [`DTSTART:${local(d, when.start(d))}`, `DTEND:${local(d, when.start(d) + m.minutes)}`] : [`DTSTART;VALUE=DATE:${d8(d)}`, `DTEND;VALUE=DATE:${d8(isoDay(to))}`]), `SUMMARY:${esc(`${m.status === 'open' ? '' : 'Done: '}${m.title ?? FOCUS[m.focus].name}, ${m.minutes} min`)}`, ...(m.entry?.notes ? [`DESCRIPTION:${esc(m.entry.notes)}`] : []), 'TRANSP:TRANSPARENT', ...(when && m.status === 'open' ? ring(when.alarm, m.title ?? FOCUS[m.focus].name) : []), 'END:VEVENT');
  });
  return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export const FORMAT = 'repboard-backup', VERSION = 2;
export interface SavedProfile { name: string; /** The same person has the same ids on every device. */ ids: string[]; named: number; /** Was in use when the backup was made. */ active: boolean; data: Record<string, unknown>; /** When each item last changed, so that joining two copies keeps the newer one. */ stamps: Record<string, number> }
export interface Backup { version: number; app: string; made: string; /** `settings` leaves the history and body measurements out. */ kind: 'full' | 'settings'; profiles: SavedProfile[]; sounds?: unknown }
/** `sounds` are the user's own recordings as WAV files in base64. The format is described in docs/backup-format.md. */
export const backup = (profiles: SavedProfile[], sounds: object[] = [], kind: Backup['kind'] = 'full', app = '') => JSON.stringify({ format: FORMAT, version: VERSION, app, exported: new Date().toISOString(), kind, profiles: kind === 'full' ? profiles : profiles.map((p) => ({ ...p, ids: [], stamps: {}, data: optionsOf(p.data) })), ...(sounds.length ? { sounds } : {}) }, null, 2);
/** Options, lifting weights, targets and built workouts, without anything that was recorded. */
const optionsOf = (d: Record<string, unknown>) => Object.fromEntries(['settings', 'draft', 'saved', 'extra', 'goals', 'customs', 'weightsSet'].filter((k) => d[k] !== undefined).map((k) => [k, k === 'settings' ? { ...(d[k] as object), health: undefined, sore: undefined, able: undefined, ill: undefined, eat: undefined } : d[k]]));
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Reads a backup from any version and any device, or gives null when the file is something else. */
export function readBackup(text: string): Backup | null {
  try {
    const b = JSON.parse(text.replace(/^\uFEFF/, '')); if (!isObj(b) || b.format !== FORMAT) return null;
    const one = (p: unknown): SavedProfile[] => (isObj(p) && isObj(p.data) && isObj(p.data.settings) ? [{ name: String(p.name ?? 'Restored').slice(0, 30), ids: Array.isArray(p.ids) ? p.ids.filter((x: unknown) => typeof x === 'string' && x.length < 40).slice(0, 20) : [], named: Number(p.named) || 0, active: p.active === true, data: p.data, stamps: isObj(p.stamps) ? p.stamps : {} }] : []);
    // Version 1 held a single profile.
    const profiles = Array.isArray(b.profiles) ? b.profiles.slice(0, 60).flatMap(one) : one({ name: b.profile ?? 'Restored', data: b.data, active: true });
    return profiles.length ? { version: Number(b.version) || 1, app: String(b.app ?? '').slice(0, 20), made: String(b.exported ?? '').slice(0, 40), kind: b.kind === 'settings' ? 'settings' : 'full', profiles, sounds: b.sounds } : null;
  } catch { return null; }
}
