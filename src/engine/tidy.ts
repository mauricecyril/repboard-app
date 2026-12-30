// Makes a record from a file, another device or an older version safe to use. Good values stay, and broken ones give way to the usual ones.
import { BEEPS, BUZZERS } from './audio.ts';
import { isReason } from './journal.ts';
import { FOCUS } from './generate.ts';
import { GLOWS, STYLES } from '../coach/figure.ts';

type Any = Record<string, any>;
const isObj = (v: unknown): v is Any => !!v && typeof v === 'object' && !Array.isArray(v), key = (o: object, v: unknown) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(o, v);
/** Choices from a fixed list. */
const PICKS: Record<string, (v: unknown) => boolean> = {
  lenUnit: (v) => v === 'in' || v === 'cm',
  vary: (v) => v === 0 || v === 1 || v === 2, level: (v) => v === 1 || v === 2 || v === 3, look: (v) => ['classic', 'safe', 'night'].includes(v as string), buzzer: (v) => key(BUZZERS, v), beep: (v) => key(BEEPS, v), coach: (v) => ['m', 'f', 'random'].includes(v as string), style: (v) => key(STYLES, v), glow: (v) => key(GLOWS, v),
  logAs: (v) => v === 'assume' || v === 'ask', bodyUnit: (v) => v === 'lb' || v === 'kg', volume: (v) => (v as number) >= 0 && (v as number) <= 1, start: (v) => (v as number) >= 0.1 && (v as number) <= 5, count: (v) => (v as number) >= 0 && (v as number) <= 10,
};
/** Drops every value whose type differs from the example. Keys that the example lacks stay, so nothing from a newer version is lost. */
function like(v: Any, eg: Any, deep = 2): Any {
  const out: Any = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === '__proto__') continue; const e = eg[k];
    if (e === undefined || e === null) { out[k] = x; continue; }
    if (Array.isArray(e) ? !Array.isArray(x) : isObj(e) ? !isObj(x) : typeof x !== typeof e || (typeof x === 'number' && !Number.isFinite(x))) continue;
    out[k] = isObj(e) && deep > 0 ? like(x, e, deep - 1) : x;
  }
  return out;
}
const day = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v)), list = (v: unknown, ok: (x: Any) => unknown) => (Array.isArray(v) ? v.filter((x) => isObj(x) && ok(x)) : []);
const nums = (o: unknown, ok: (x: any) => boolean) => (isObj(o) ? Object.fromEntries(Object.entries(o).filter(([k, x]) => k !== '__proto__' && ok(x))) : {});
/** `eg` is an untouched profile. */
export function tidy(s: Any, eg: Any): Any {
  // The first version kept bench as a switch and lifts as plain numbers, which the store turns into today's form.
  const { gear, ...rest } = isObj(s.settings) ? s.settings : {} as Any, settings = like(rest, eg.settings); for (const [k, ok] of Object.entries(PICKS)) if (settings[k] !== undefined && !ok(settings[k])) delete settings[k];
  if (isObj(gear)) settings.gear = { ...gear, ...(Array.isArray(gear.sets) ? { sets: gear.sets.filter((x) => isObj(x) && typeof x.id === 'string' && typeof x.kind === 'string') } : { sets: undefined }) }; if (settings.gear && !settings.gear.sets) delete settings.gear.sets;
  if (isObj(settings.tune)) for (const k of ['sets', 'reps', 'setRest', 'work', 'rest', 'ready', 'under'] as const) if (settings.tune[k] < 0 || settings.tune[k] > 600) delete settings.tune[k];
  if (isObj(settings.tune) && settings.tune.least !== undefined) { const l = settings.tune.least; if (!isObj(l) || !(l.v > 0 && l.v <= 500) || (l.u !== 'lb' && l.u !== 'kg')) delete settings.tune.least; }
  const plan = (p: unknown) => isObj(p) && typeof p.goal === 'string' && Array.isArray(p.days) && typeof p.seed === 'number' && day(p.start) && isObj(p.done), draft = isObj(s.draft) ? like(s.draft, eg.draft) : undefined;
  if (draft && !key(FOCUS, draft.focus)) delete draft.focus; if (draft && !(draft.minutes >= 5 && draft.minutes <= 240)) delete draft.minutes;
  return { ...s, settings, draft, plan: plan(s.plan) ? s.plan : null, plans: list(s.plans, plan), booked: list(s.booked, (b) => (b.why === undefined || isReason(b.why)) && typeof b.id === 'string' && day(b.date) && isObj(b.w) && Array.isArray(b.w.segments) && Array.isArray(b.w.blocks) && key(FOCUS, b.w.focus)),
    history: list(s.history, (h) => day(h.at) && key(FOCUS, h.focus) && Number.isFinite(h.minutes)).map((h) => ({ ...h, title: String(h.title ?? 'Workout').slice(0, 120), ex: Array.isArray(h.ex) ? h.ex.filter((x: unknown) => typeof x === 'string') : [], lifts: nums(h.lifts, (l) => typeof l === 'number' || (isObj(l) && Number.isFinite(l.v))), ...(h.log !== undefined ? { log: list(h.log, (l) => typeof l.id === 'string' && Array.isArray(l.sets)).map((l) => ({ ...l, sets: l.sets.filter(isObj) })) } : {}), ...(h.heart !== undefined && !(isObj(h.heart) && Array.isArray(h.heart.z) && h.heart.z.length === 5) ? { heart: undefined } : {}) })),
    body: list(s.body, (b) => day(b.at) && b.kg > 1 && b.kg < 700).map((b) => ({ ...b, src: String(b.src ?? '') })), saved: nums(s.saved, (l) => typeof l === 'number' || (isObj(l) && Number.isFinite(l.v) && (l.u === 'lb' || l.u === 'kg'))), streak: nums(s.streak, Number.isFinite), extra: nums(s.extra, Number.isFinite), goals: nums(s.goals, isObj), weightsSet: s.weightsSet === true };
}
