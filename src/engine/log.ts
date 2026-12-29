// What the user actually did: sets, notes and body weight, and how a period compares with the one before.
import { metricFor, tidyExtras, type Odd } from './metrics.ts';
import { BY_ID, nameOf } from '../data/exercises.ts';
import type { Focus, Segment, Workout } from './generate.ts';
import type { HeartLog } from '../pulse.ts';
import { monday } from './plan.ts';
import { inLb, type Lift, type Tool, type Unit } from './weights.ts';

/** One set. `r` is reps, on each side for one-sided moves. `s` is seconds, for holds. */
export interface SetLog { r?: number; s?: number; v?: number; u?: Unit }
/** `want` is the planned reps or seconds in each set. */
export interface ExLog { id: string; tool?: Tool; sets: SetLog[]; want?: number }
export const EFFORT = ['Easy', 'About right', 'Hard', 'All out'] as const;
export interface Entry {
  at: string; title: string; focus: Focus; minutes: number; ex: string[]; lifts: Record<string, Lift>;
  log?: ExLog[]; /** The user typed the numbers. Otherwise they are the planned ones. */ mine?: boolean;
  notes?: string; effort?: number; heart?: HeartLog;
  /** The planned day this workout was for. */ ref?: string; /** Ended before the last interval. */ early?: boolean; /** Added afterwards, not timed by the app. */ added?: boolean; /** Done at a lower effort while ill or recovering. */ ill?: 'ill' | 'back';
}
/** A weigh-in. Smart scales send a weak current through the body, measure `ohm`, and work the other numbers out from it. */
export interface Body { at: string; kg: number; /** Percent of body weight. */ fat?: number; water?: number; muscle?: number; /** Kilograms. */ lean?: number; bone?: number; /** A rating, usually 1 to 59. */ visc?: number; ohm?: number; /** Every other known measurement, by its short name in metrics.ts. */ x?: Record<string, number>; /** Values with no known name, such as the user's own types in openScale. */ odd?: Odd[]; src: string }
/** Sane ranges for everything besides the weight. */
export const PARTS_OF = { fat: [1, 80], water: [10, 90], muscle: [5, 90], lean: [15, 300], bone: [0.3, 12], visc: [0.5, 60], ohm: [50, 3000] } as const;
export type PartOf = keyof typeof PARTS_OF;
const extras = (b: Body): Partial<Body> => ({ ...Object.fromEntries((Object.keys(PARTS_OF) as PartOf[]).flatMap((k) => { const v = Number(b[k]), [lo, hi] = PARTS_OF[k]; return b[k] !== undefined && v > lo && v < hi ? [[k, Math.round(v * 10) / 10]] : []; })), ...tidyExtras(b) });

/** The sets finished in a workout, taken at their planned reps and weight. `done` holds the segment numbers. */
export function planned(w: Workout, done: ReadonlySet<number>): ExLog[] {
  const out = new Map<string, ExLog>();
  w.segments.forEach((s, i) => {
    if (s.kind !== 'work' || !s.ex || !done.has(i)) return;
    const l = out.get(s.ex) ?? { id: s.ex, tool: s.tool, sets: [] }, set: SetLog = s.reps ? { r: s.split ? Math.ceil(s.reps / 2) : s.reps } : { s: s.split ? Math.round(s.sec / 2) : s.sec };
    if (s.weight !== undefined) { set.v = s.weight; set.u = s.unit ?? 'lb'; }
    l.want ??= set.r ?? set.s; l.sets.push(set); out.set(s.ex, l);
  });
  return [...out.values()];
}
/** The sets that say how strong someone is in a move: the heaviest full sets, without drop sets or lighter rounds. */
export function mainSets(w: Workout, did: ReadonlySet<number>, x: ExLog) {
  const all = w.segments.filter((s, i) => s.kind === 'work' && s.ex === x.id && did.has(i)), full = all.filter((s) => s.goal === 'required' && !s.note), lb = (s: Segment) => (s.weight === undefined ? 0 : inLb(s.weight, s.unit ?? 'lb')); if (!full.length) return null;
  const top = full.reduce((a, s) => (lb(s) > lb(a) + 0.05 ? s : a)), like = (s: Segment) => full.includes(s) && s.reps === top.reps && Math.abs(lb(s) - lb(top)) < 0.05 && !!s.tempo === !!top.tempo;
  // Sets that the user added or removed no longer line up with the plan, so then every set counts.
  const mixed = all.length === x.sets.length && !all.every(like); return { seg: top, want: top.split ? Math.ceil(top.reps! / 2) : top.reps!, sets: mixed ? x.sets.filter((_, i) => like(all[i])) : x.sets };
}
/** The heaviest weight planned for each move. */
export function liftsOf(l: Segment[]) { const out: Record<string, Lift> = {}; for (const s of l) if (s.ex && s.weight !== undefined) { const v: Lift = { v: s.weight, u: s.unit ?? 'lb' }, old = out[s.ex]; if (!old || inLb(v.v, v.u) > inLb(old.v, old.u)) out[s.ex] = v; } return out; }
const hands = (id: string) => (BY_ID[id]?.db === 'two' ? 2 : 1), sides = (id: string) => (BY_ID[id]?.sides === 'each' ? 2 : 1);
/** Total pounds moved. */
export const lifted = (l: ExLog[] = []) => l.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.v && s.r ? inLb(s.v, s.u ?? 'lb') * s.r * hands(e.id) * sides(e.id) : 0), 0), 0);
/** Heaviest set wins, then most reps, then longest hold. */
export const best = (sets: SetLog[]) => sets.reduce((a, b) => { const x = inLb(a.v ?? 0, a.u ?? 'lb'), y = inLb(b.v ?? 0, b.u ?? 'lb'); return Math.abs(x - y) > 0.05 ? (y > x ? b : a) : (b.r ?? 0) - (a.r ?? 0) || (b.s ?? 0) - (a.s ?? 0) > 0 ? ((b.r ?? 0) >= (a.r ?? 0) ? b : a) : a; });
export const setText = (s: SetLog) => `${s.r !== undefined ? `${s.r} ${s.r === 1 ? 'rep' : 'reps'}` : `${s.s ?? 0} s`}${s.v ? ` at ${s.v} ${s.u ?? 'lb'}` : ''}`;

export type Span = 'week' | 'month';
/** Calendar periods: Monday to Sunday, or a whole month. `back` 0 is the current one, 1 the last one. */
export function period(span: Span, back: number, now = new Date()): [number, number] {
  if (span === 'month') return [+new Date(now.getFullYear(), now.getMonth() - back, 1), +new Date(now.getFullYear(), now.getMonth() - back + 1, 1)];
  const a = monday(now); a.setDate(a.getDate() - back * 7); const b = new Date(a); b.setDate(b.getDate() + 7); return [+a, +b];
}
export const within = (h: Entry[], [a, b]: [number, number]) => h.filter((e) => +new Date(e.at) >= a && +new Date(e.at) < b);
export interface Sum { workouts: number; minutes: number; sets: number; lb: number }
export const sum = (h: Entry[]): Sum => ({ workouts: h.length, minutes: h.reduce((a, e) => a + e.minutes, 0), sets: h.reduce((a, e) => a + (e.log ?? []).reduce((b, x) => b + x.sets.length, 0), 0), lb: h.reduce((a, e) => a + lifted(e.log), 0) });
export interface Remind { week: boolean; month: boolean }
const NAMES: Record<Span, string> = { week: 'Last week', month: 'Last month' };
/** "Last week: 10 reps at 30 lb. Last month: ..." for one exercise, or nothing if it was not trained then. */
export function pastText(h: Entry[], id: string, on: Remind, now = new Date()) {
  return (['week', 'month'] as Span[]).filter((s) => on[s]).map((s) => { const sets = within(h, period(s, 1, now)).flatMap((e) => (e.log ?? []).filter((x) => x.id === id).flatMap((x) => x.sets)); return sets.length ? `${NAMES[s]}: ${setText(best(sets))}` : ''; }).filter(Boolean).join('. ');
}
/** Best sets of the exercises trained in both periods, or only in this one. */
export function gains(h: Entry[], span: Span, now = new Date()) {
  const by = (back: number) => { const m = new Map<string, SetLog[]>(); for (const e of within(h, period(span, back, now))) for (const x of e.log ?? []) if (BY_ID[x.id] && BY_ID[x.id].pattern !== 'mobility') m.set(x.id, [...(m.get(x.id) ?? []), ...x.sets]); return m; };
  const a = by(0), b = by(1);
  return [...a].filter(([id]) => b.has(id)).map(([id, s]) => ({ id, name: nameOf(id), now: best(s), was: best(b.get(id)!) }));
}

export const fromKg = (kg: number, u: Unit) => Math.round((u === 'lb' ? kg * 2.20462 : kg) * 10) / 10;
export const toKg = (v: number, u: Unit) => (u === 'lb' ? v / 2.20462 : v);
/** Newest first, one per minute, sane values only. When two apps share the same weigh-in, each fills in what the other lacks. */
export function mergeBody(old: Body[], add: Body[]) {
  const m = new Map<string, Body>();
  for (const b of [...old, ...add]) {
    const t = +new Date(b.at), k = `${Math.floor(t / 6e4)}`, had = m.get(k); if (!(b.kg >= 20 && b.kg <= 400) || !Number.isFinite(t)) continue;
    const next = extras(b), odd = [...(next.odd ?? []), ...(had?.odd ?? []).filter((o) => !next.odd?.some((n) => n.id === o.id))].slice(0, 40).sort((p, q) => (p.id < q.id ? -1 : 1));
    m.set(k, { at: new Date(t).toISOString(), kg: Math.round(b.kg * 1000) / 1000, src: had?.src === 'openscale' ? had.src : b.src, ...extras({ ...had, ...next, x: { ...had?.x, ...next.x }, odd } as Body) });
  }
  return [...m.values()].sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, 3000);
}

export function cells(text: string) {
  const rows: string[][] = [[]]; let cur = '', q = false; const first = text.split('\n')[0], sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += c; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === sep) { rows[rows.length - 1].push(cur); cur = ''; } else if (c === '\n') { rows[rows.length - 1].push(cur.replace(/\r$/, '')); cur = ''; rows.push([]); } else cur += c; }
  rows[rows.length - 1].push(cur.replace(/\r$/, '')); return { rows: rows.filter((r) => r.some((x) => x.trim())), sep };
}
/** Reads weigh-ins from a CSV file, such as an openScale export. The header names the columns, and `unit` is used when it names no unit. */
export function readCsv(text: string, unit: Unit): Body[] {
  const { rows, sep } = cells(text.replace(/^\uFEFF/, '')), raw = (rows[0] ?? []).map((h) => h.trim()), head = raw.map((h) => h.toLowerCase().replace(/_/g, ' ')), col = (...t: RegExp[]) => { for (const r of t) { const i = head.findIndex((h) => r.test(h)); if (i >= 0) return i; } return -1; };
  const d = col(/^date.?time/, /^date/, /timestamp/, /^time$/, /date/), t = col(/^time/), w = col(/^(builtin\.)?weight\b/, /\bweight\b/, /^mass/), f = col(/^(builtin\.)?(body.?)?fat\b/, /body.?fat/, /fat.*%/), more = { water: col(/^(body.?)?water/), muscle: col(/^muscle/), lean: col(/^(lbm|lean)/), bone: col(/^bone/), visc: col(/^visceral/), ohm: col(/^impedance(?!.low)/, /^resistance/) };
  if (d < 0 || w < 0) return [];
  const n = (s = '') => parseFloat(sep === ';' ? s.replace(',', '.') : s.replace(/,/g, '')), bmi = head.indexOf('bmi');
  // openScale names no unit, but its BMI gives it away: read the wrong way, the person would be a giant or tiny.
  const guess = (): Unit | undefined => { const r = bmi < 0 ? undefined : rows.slice(1).find((x) => n(x[w]) > 0 && n(x[bmi]) > 0); if (!r) return; const tall = Math.sqrt(n(r[w]) / n(r[bmi])); return tall > 1.2 && tall < 2.1 ? 'kg' : tall / 1.4848 > 1.2 && tall / 1.4848 < 2.1 ? 'lb' : undefined; };
  const u: Unit = /\blbs?\b|pound/.test(head[w]) ? 'lb' : /\bkg\b|kilo/.test(head[w]) ? 'kg' : guess() ?? unit;
  // Water and muscle can be a share of body weight or a mass, and the header says which.
  const share = (r: string[], kg: number) => Object.fromEntries((Object.keys(more) as (keyof typeof more)[]).flatMap((k) => { const i = more[k]; if (i < 0 || !r[i]?.trim()) return []; let v = n(r[i]); const lb = /\blbs?\b/.test(head[i]); if (k === 'water' || k === 'muscle') { if (lb || /\bkg\b/.test(head[i])) v = ((lb ? v / 2.20462 : v) / kg) * 100; } else if ((k === 'lean' || k === 'bone') && (lb || (u === 'lb' && !/\bkg\b/.test(head[i])))) v /= 2.20462; return [[k, v]]; }));
  // Every other column with a name that openScale uses. Its own exports can also hold types that the user made.
  const own = raw[0] === 'DATE' && raw[1] === 'TIME', known = raw.map((h) => metricFor(h)), rest = (r: string[]) => {
    const x: Record<string, number> = {}, odd: Odd[] = [];
    raw.forEach((h, i) => { const k = known[i], v = n(r[i]); if (!r[i]?.trim() || !Number.isFinite(v) || k?.own) return; if (k) { x[k.id] = k.u === 'kg' && (/\blbs?\b/.test(head[i]) || (u === 'lb' && !/\bkg\b/.test(head[i]))) ? v / 2.20462 : v; return; }
      const o = h.match(/^other ([\w.-]+) (.*?)(?: \(([^()]*)\))?$/i); if (o) odd.push({ id: o[1], n: o[2], u: o[3] ?? '', v }); else if (own && i > 1 && i !== w && i !== f && !Object.values(more).includes(i) && /^[\d.,+-]+$/.test(r[i].trim()) && !/^(COMMENT|PHOTO|USER|DATE|TIME)/.test(h)) odd.push({ id: `user.${h.toLowerCase().replace(/[^\w.-]/g, '_')}`, n: h.charAt(0) + h.slice(1).toLowerCase().replace(/_/g, ' '), u: '', v }); });
    return { x, odd };
  };
  return mergeBody([], rows.slice(1).flatMap((r) => { let s = r[d]?.trim() ?? ''; if (/^\d{10,13}$/.test(s)) s = new Date(+s * (s.length < 12 ? 1000 : 1)).toISOString(); else { if (t >= 0 && t !== d && r[t]) s += ` ${r[t].trim()}`; s = s.replace(/^(\d{4}-\d\d-\d\d)$/, '$1T12:00').replace(/^(\d\d?)\.(\d\d?)\.(\d{4})/, '$3-$2-$1'); } const at = new Date(s), kg = toKg(n(r[w]), u); return isNaN(+at) || !(kg > 0) ? [] : [{ at: at.toISOString(), kg, fat: f >= 0 ? n(r[f]) : undefined, ...share(r, kg), ...rest(r), src: 'file' }]; }));
}
