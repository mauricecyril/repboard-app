// Workouts from other apps' files, and Repboard's in formats that they read. Everything is matched by column names, so apps that are not known by name work too.
import { BY_ID, EXERCISES, nameOf } from '../data/exercises.ts';
import { summary, type HeartLog } from '../pulse.ts';
import { csv } from './export.ts';
import { burned, dayOf } from './food.ts';
import { cells, EFFORT, type Entry, type ExLog, type SetLog } from './log.ts';
import type { Unit } from './weights.ts';

const TOOL = /\b(barbell|dumbbells?|db|bb|kettlebells?|kb|cable|machine|smith|band|bodyweight|assisted|weighted|lever)\b/g;
const flat = (s: string) => s.toLowerCase().replace(/[()\-–_/,.’']/g, ' ').replace(/\bpullups?\b/g, 'pull up').replace(/\bpushups?\b|\bpress ups?\b/g, 'push up').replace(/\bchinups?\b/g, 'chin up').replace(/\bsitups?\b/g, 'sit up').replace(/\bstepups?\b/g, 'step up').replace(/\bohp\b/g, 'overhead press').replace(/\brdl\b/g, 'romanian deadlift').replace(/s\b/g, '').replace(/\s+/g, ' ').trim();
/** Names that other apps use for a move here. */
const SAME: Record<string, string> = { 'bench press barbell': 'bb-bench', 'bench press': 'bb-bench', 'bench press dumbbell': 'bench-press', 'squat barbell': 'bb-squat', 'back squat': 'bb-squat', squat: 'bb-squat', 'deadlift barbell': 'bb-deadlift', deadlift: 'bb-deadlift', 'romanian deadlift barbell': 'bb-rdl', 'overhead press barbell': 'bb-press', 'overhead press': 'bb-press', 'military press': 'bb-press', 'shoulder press dumbbell': 'shoulder-press', 'bent over row barbell': 'bb-row', 'barbell row': 'bb-row', 'bent over row dumbbell': 'row', 'bicep curl dumbbell': 'curl', 'bicep curl barbell': 'bb-curl', 'bicep curl': 'curl', 'lat pulldown': 'gym-pulldown', 'lat pulldown cable': 'gym-pulldown', 'leg extension machine': 'gym-extension', 'leg extension': 'gym-extension', 'leg curl': 'gym-leg-curl', 'lying leg curl machine': 'gym-leg-curl', 'push up': 'pushup', 'pull up': 'pull-up', 'chin up': 'chin-up', plank: 'plank', 'hip thrust barbell': 'bb-hip-thrust', 'incline bench press dumbbell': 'incline-press', 'incline bench press barbell': 'bb-incline', 'lateral raise dumbbell': 'lateral-raise', 'lateral raise': 'lateral-raise', 'triceps pushdown': 'band-pushdown', 'chest dip': 'dip', dip: 'dip' };
let index: Map<string, string> | undefined;
/** The move here that matches a name from elsewhere, or nothing. */
export function matchMove(name: string): string | undefined {
  if (BY_ID[name]) return name; const f = flat(name); if (!index) { index = new Map(); for (const e of EXERCISES) for (const n of [e.name, nameOf(e.id, 'kb'), nameOf(e.id, 'bb'), nameOf(e.id, 'db')]) { const k = flat(n); if (!index.has(k)) index.set(k, e.id); } }
  const same = SAME[f] ?? index.get(f); if (same && BY_ID[same]) return same;
  const tool = (f.match(TOOL) ?? [])[0], bare = f.replace(TOOL, '').replace(/\s+/g, ' ').trim(), front = tool ? `${tool} ${bare}` : bare; return [index.get(front), SAME[`${bare} ${tool}`], index.get(bare)].find((x) => x && BY_ID[x]);
}
const guessFocus = (s: string): Entry['focus'] => (/hiit|interval|tabata|crossfit/i.test(s) ? 'hiit' : /yoga|stretch|mobility|flexib|pilates/i.test(s) ? 'mobility' : /run|walk|cycl|bik|swim|row|hik|cardio|ski|skat|ellip|treadmill|jog/i.test(s) ? 'cardio' : /\babs?\b|core/i.test(s) ? 'abs' : 'strength');
/** "1h 5m", "01:05:00", "65 min", "3900s" or plain seconds, in minutes. */
export function minutesOf(s = ''): number | undefined {
  const t = s.trim(); let m = t.match(/^(\d+):(\d\d)(?::(\d\d))?/); if (m) return m[3] !== undefined ? +m[1] * 60 + +m[2] + +m[3] / 60 : +m[1] + +m[2] / 60;
  m = t.match(/^(?:(\d+)\s*h(?:ours?|rs?)?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:in(?:utes?)?)?)?\s*(?:(\d+)\s*s(?:ec)?)?$/i); if (m && (m[1] || m[2] || m[3])) return +(m[1] ?? 0) * 60 + +(m[2] ?? 0) + +(m[3] ?? 0) / 60; return /^\d+(\.\d+)?$/.test(t) ? +t / 60 : undefined;
}
const stampOf = (s: string, time: string | undefined, mdy: boolean) => { const d = dayOf(s, mdy); if (!d) return; const iso = s.trim().match(/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d.*(Z|[+-]\d\d:?\d\d)$/); if (iso) return new Date(s.trim().replace(' ', 'T')); if (/^\d{10,13}$/.test(s.trim())) return new Date(+s.trim() * (s.trim().length < 12 ? 1000 : 1)); const t = `${s.trim().slice(8)} ${time ?? ''}`.match(/(\d\d?):(\d\d)\s*(am|pm)?/i); let h = t ? +t[1] : 12; if (t?.[3]) h = (h % 12) + (/pm/i.test(t[3]) ? 12 : 0); return new Date(`${d}T${String(h).padStart(2, '0')}:${t ? t[2] : '00'}:00`); };

/** A strength log from Strong, Hevy, FitNotes, Flexify, wger or any app with an exercise column and reps, weight or time. */
export function readSetsCsv(text: string, unit: Unit): { list: Entry[]; unknown: string[] } {
  const { rows, sep } = cells(text.replace(/^\uFEFF/, '')), h = (rows[0] ?? []).map((x) => x.trim().toLowerCase().replace(/_/g, ' ')), col = (...t: RegExp[]) => { for (const r of t) { const i = h.findIndex((x) => r.test(x)); if (i >= 0) return i; } return -1; };
  const d = col(/^start.?time/, /^(date|day|datum|created)/, /date/, /timestamp/), clock = col(/^time$/), ex = col(/^exercise( name| title)?$/, /exercise/, /^name$/), reps = col(/^reps?$/, /repetition/, /reps/), w = col(/^weight\b/, /weight/), u = col(/^(weight )?unit$/), secs = col(/^(seconds|time|duration seconds|hold)/, /seconds/), dur = col(/^(workout )?duration$/, /^minutes$/), end = col(/^end.?time/), title = col(/^(workout( name)?|title|routine|session)$/, /workout name/), note = col(/^workout notes$/), kind = col(/^set (type|order)$/); if (d < 0 || ex < 0 || (reps < 0 && w < 0 && secs < 0)) return { list: [], unknown: [] };
  const n = (s = '') => { const v = parseFloat(sep === ';' ? s.replace(',', '.') : s.replace(/,/g, '')); return Number.isFinite(v) ? v : 0; }, mdy = !rows.slice(1).some((r) => +(r[d]?.match(/^(\d\d?)\//)?.[1] ?? 0) > 12), days = new Map<string, { at: Date; rows: string[][] }>(), unknown = new Set<string>();
  for (const r of rows.slice(1)) { const at = stampOf(r[d] ?? '', clock >= 0 && /:/.test(r[clock] ?? '') ? r[clock] : undefined, mdy); if (!at || Number.isNaN(+at) || !r[ex]?.trim()) continue; const k = `${title >= 0 ? `${r[d]} ${r[title]}` : at.toDateString()}`; const x = days.get(k); if (x) { x.rows.push(r); if (at < x.at) x.at = at; } else days.set(k, { at, rows: [r] }); }
  const list = [...days.values()].map(({ at, rows: l }): Entry => {
    const log: ExLog[] = []; for (const r of l) { if (kind >= 0 && /rest|note/i.test(r[kind])) continue; const id = matchMove(r[ex].trim()); if (!id) { unknown.add(r[ex].trim()); continue; } const un: Unit = u >= 0 && r[u]?.trim() ? (/lb|pound/i.test(r[u]) ? 'lb' : 'kg') : /lb/.test(h[w] ?? '') ? 'lb' : /kg/.test(h[w] ?? '') ? 'kg' : unit, v = w >= 0 ? n(r[w]) : 0, q = reps >= 0 ? n(r[reps]) : 0, s = secs >= 0 && secs !== clock ? n(r[secs]) : 0, set: SetLog = { ...(q > 0 && q <= 1000 ? { r: Math.round(q) } : {}), ...(s > 0 && s < 36000 && !q ? { s: Math.round(s) } : {}), ...(v > 0 && v < 1500 ? { v, u: un } : {}) }; if (!set.r && !set.s) continue; const had = log.find((x) => x.id === id); if (had) had.sets.push(set); else log.push({ id, sets: [set] }); }
    const stop = end >= 0 ? stampOf(l[0][end] ?? '', undefined, mdy) : undefined, long = dur >= 0 ? (h[dur] === 'minutes' ? n(l[0][dur]) : minutesOf(l[0][dur])) : stop ? (+stop - +at) / 6e4 : undefined, minutes = Math.round(Math.min(600, Math.max(1, long && long > 0 ? long : l.length * 2.5))), name = (title >= 0 && l[0][title]?.trim()) || 'Imported workout', other = [...new Set(l.map((r) => r[ex].trim()).filter((x) => !matchMove(x)))];
    return { at: new Date(+at + minutes * 6e4).toISOString(), title: name.slice(0, 120), focus: title >= 0 ? guessFocus(name) : 'strength', minutes, ex: log.map((x) => x.id), lifts: {}, log, mine: true, added: true, ...((note >= 0 && l[0][note]?.trim()) || other.length ? { notes: [note >= 0 ? l[0][note]?.trim() : '', other.length ? `Also: ${other.join(', ')}` : ''].filter(Boolean).join('\n').slice(0, 2000) } : {}) };
  });
  return { list: list.sort((a, b) => (a.at < b.at ? 1 : -1)), unknown: [...unknown] };
}

const tag = (x: string, t: string) => x.match(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>([^<]*)<`))?.[1]?.trim(), un = (s = '') => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'').replace(/&amp;/g, '&');
const miles = (m: number, unit: Unit) => (unit === 'lb' ? `${(m / 1609.344).toFixed(2)} mi` : `${(m / 1000).toFixed(2)} km`);
const cut = (x: string, t: string) => x.match(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>[\\s\\S]*?</(?:\\w+:)?${t}>`, 'g')) ?? [];
/** Runs, rides and walks as GPX or TCX, the formats that OpenTracks, FitoTrack, Gadgetbridge, Garmin and Strava write. `max` is the user's highest heart rate. */
export function readTrack(text: string, unit: Unit, max = 190): Entry[] {
  const tcx = /<(?:\w+:)?TrainingCenterDatabase/.test(text), parts = tcx ? cut(text, 'Activity') : cut(text, 'trk');
  return parts.flatMap((a): Entry[] => {
    const pts = cut(a, tcx ? 'Trackpoint' : 'trkpt').map((p) => ({ t: Date.parse(tag(p, tcx ? 'Time' : 'time') ?? ''), bpm: +(tcx ? cut(p, 'HeartRateBpm')[0]?.match(/<(?:\w+:)?Value>(\d+)/)?.[1] ?? 0 : tag(p, 'hr') ?? 0), lat: +(p.match(/lat="([-\d.]+)"/)?.[1] ?? NaN), lon: +(p.match(/lon="([-\d.]+)"/)?.[1] ?? NaN) })).filter((p) => p.t > 0), laps = tcx ? cut(a, 'Lap') : [];
    const start = pts[0]?.t ?? Date.parse(laps[0]?.match(/StartTime="([^"]+)"/)?.[1] ?? tag(a, 'Id') ?? ''), lap = laps.reduce((s, l) => s + (+(tag(l, 'TotalTimeSeconds') ?? 0) || 0), 0), sec = lap || (pts.length > 1 ? (pts[pts.length - 1].t - pts[0].t) / 1000 : 0); if (!Number.isFinite(start) || sec < 30) return [];
    let m = laps.reduce((s, l) => s + (+(l.replace(/<Track>[\s\S]*<\/Track>/g, '').match(/<(?:\w+:)?DistanceMeters>([\d.]+)/)?.[1] ?? 0) || 0), 0); if (!m) for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], r = Math.PI / 180, x = (q.lon - p.lon) * r * Math.cos(((p.lat + q.lat) / 2) * r), y = (q.lat - p.lat) * r; const dist = Math.hypot(x, y) * 6371000; if (dist < 5000) m += dist; }
    const sport = un(a.match(/Sport="([^"]+)"/)?.[1] ?? tag(a, 'type') ?? ''), name = un(tcx ? tag(a, 'Name') : tag(a, 'name')) || (sport && !/^other$/i.test(sport) ? sport : 'Imported activity'), heart: HeartLog | undefined = summary(pts.filter((p) => p.bpm).map((p) => [(p.t - start) / 1000, p.bpm] as [number, number]), max, 'connect'), g = guessFocus(`${sport} ${name}`);
    return [{ at: new Date(start + sec * 1000).toISOString(), title: name.slice(0, 120), focus: g === 'strength' && m > 200 ? 'cardio' : g, minutes: Math.max(1, Math.round(sec / 60)), ex: [], lifts: {}, added: true, ...(m > 50 ? { notes: miles(m, unit) } : {}), ...(heart ? { heart } : {}) }];
  });
}
/** Adds workouts that are not there yet. One that ends within two minutes of another, or overlaps one for half its time, counts as the same: a watch often records the workout that Repboard led. */
export function addHistory(old: Entry[], add: Entry[]) {
  const out = [...old].sort((a, b) => (a.at < b.at ? 1 : -1)), ends = new Map<number, Entry[]>(); const put = (e: Entry) => { const k = Math.floor(Date.parse(e.at) / 864e5); ends.set(k, [...(ends.get(k) ?? []), e]); }; out.forEach(put); let n = 0;
  for (const e of add) { const t = Date.parse(e.at), k = Math.floor(t / 864e5); if (!Number.isFinite(t) || t > Date.now() + 864e5) continue; if ([k - 1, k, k + 1].flatMap((x) => ends.get(x) ?? []).some((o) => { const q = Date.parse(o.at); return Math.abs(q - t) < 12e4 || Math.min(q, t) - Math.max(q - o.minutes * 6e4, t - e.minutes * 6e4) > Math.min(o.minutes, e.minutes) * 3e4; })) continue; out.push(e); put(e); n++; }
  return { list: out.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 2000), n };
}

/* ---- For other apps ---- */
const two = (n: number) => String(n).padStart(2, '0'), local = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
/** The layout of the Strong app, which Hevy, FitNotes helpers and many open source loggers read. Weights are all in one unit. */
export function strongCsv(h: Entry[], unit: Unit) {
  const rows: unknown[][] = [['Date', 'Workout Name', 'Duration', 'Exercise Name', 'Set Order', 'Weight', 'Reps', 'Distance', 'Seconds', 'Notes', 'Workout Notes', 'RPE']], to = (v = 0, u: Unit = 'lb') => (u === unit ? v : Math.round((unit === 'kg' ? v / 2.20462 : v * 2.20462) * 100) / 100);
  for (const e of [...h].reverse()) for (const x of e.log ?? []) x.sets.forEach((s, i) => rows.push([local(new Date(+new Date(e.at) - e.minutes * 6e4)), e.title, `${Math.floor(e.minutes / 60)}:${two(e.minutes % 60)}:00`, BY_ID[x.id] ? nameOf(x.id, x.tool) : x.id, i + 1, to(s.v, s.u), s.r ?? 0, 0, s.s ?? 0, '', e.notes ?? '', '']));
  return csv(rows).replace(/^\uFEFF/, '');
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
/** Garmin's Training Center format, which most sport apps can open: time, heart rate and estimated calories. */
export const tcx = (h: Entry[], kg?: number, seated = false) => `<?xml version="1.0" encoding="UTF-8"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">\n<Activities>\n${[...h].reverse().map((e) => { const a = new Date(+new Date(e.at) - e.minutes * 6e4).toISOString(), hr = e.heart; return `<Activity Sport="Other"><Id>${a}</Id><Lap StartTime="${a}"><TotalTimeSeconds>${e.minutes * 60}</TotalTimeSeconds><DistanceMeters>0</DistanceMeters><Calories>${burned(e, kg, seated)?.all ?? 0}</Calories>${hr ? `<AverageHeartRateBpm><Value>${hr.avg}</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>${hr.max}</Value></MaximumHeartRateBpm>` : ''}<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod></Lap><Notes>${esc([e.title, e.effort !== undefined ? EFFORT[e.effort] : '', e.notes].filter(Boolean).join('\n'))}</Notes></Activity>`; }).join('\n')}\n</Activities>\n</TrainingCenterDatabase>\n`;
