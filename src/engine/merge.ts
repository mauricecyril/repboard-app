// Joins two copies of a profile so that both devices end up the same, whichever way round it runs.
// Every item remembers when it last changed. The newer change wins, and a deleted item keeps its time so it stays deleted.
import type { State } from '../store.ts';

/** When each item last changed, by a name such as "history.2026-12-01T18:00:00.000Z". */
export type Stamps = Record<string, number>;
/** Lists whose items carry their own name. */
const LISTS = { history: 'at', body: 'at', booked: 'id', plans: 'seed', customs: 'id', food: 'id', foods: 'id', sizes: 'd' } as const, MAPS = ['saved', 'streak', 'extra', 'goals', 'settings'] as const, SINGLE = ['plan', 'weightsSet'] as const;
/** Things about one device, not about the person. */
export const LOCAL = new Set(['health', 'castId', 'volume', 'screen']);
type Any = Record<string, unknown>;
const text = (v: unknown) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? '';
const CAP: Partial<Record<string, number>> = { history: 2000, body: 3000, booked: 300, plans: 40, customs: 200, food: 8000, foods: 500, sizes: 2000 };

/** Every item of a profile by name, without the parts that belong to one device. */
export function items(s: State): Map<string, unknown> {
  const m = new Map<string, unknown>(), set = (k: string, v: unknown) => { if (!k.includes('__proto__')) m.set(k, v); };
  for (const [k, id] of Object.entries(LISTS)) for (const x of (s[k as keyof typeof LISTS] ?? []) as unknown as Any[]) set(`${k}.${x[id]}`, x);
  for (const k of MAPS) for (const [i, v] of Object.entries(s[k])) if (v !== undefined && !(k === 'settings' && LOCAL.has(i))) set(`${k}.${i}`, v);
  for (const k of SINGLE) if (s[k]) m.set(k, s[k]);
  return m;
}
/** Marks what changed between two versions of a profile. */
export function stamp(old: State, now: State, t: Stamps, at = Date.now()): Stamps {
  if (old === now) return t; let out = t; const parts = (['history', 'body', 'booked', 'plans', 'customs', 'food', 'foods', 'sizes', ...MAPS, ...SINGLE] as (keyof State)[]).filter((k) => old[k] !== now[k]); if (!parts.length) return t;
  const pick = (s: State) => items(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, parts.includes(k as keyof State) ? v : Array.isArray(v) ? [] : k === 'plan' || k === 'weightsSet' ? null : {}])) as unknown as State), a = pick(old), b = pick(now);
  const put = (k: string) => { if (out === t) out = { ...t }; out[k] = Math.max(at, (t[k] ?? 0) + 1); };
  for (const [k, v] of b) if (a.get(k) !== v && (!a.has(k) || text(a.get(k)) !== text(v))) put(k);
  for (const k of a.keys()) if (!b.has(k)) { const list = k.split('.')[0] as keyof typeof LISTS, cap = CAP[list]; if (!cap || (now[list] as unknown[]).length < cap) put(k); }
  return out;
}
export interface Copy { state: State; stamps: Stamps }
/** `base` is an untouched profile. An item that still has its starting value gives way to one that someone chose. */
export function merge(a: Copy, b: Copy, base: State): Copy {
  const x = items(a.state), y = items(b.state), z = items(base), stamps: Stamps = { ...a.stamps }; for (const [k, t] of Object.entries(b.stamps)) stamps[k] = Math.max(stamps[k] ?? 0, t);
  const age = (k: string, m: Map<string, unknown>, t: Stamps) => t[k] ?? (!m.has(k) || (z.has(k) && text(m.get(k)) === text(z.get(k))) ? -1 : 0), won = new Map<string, unknown>();
  for (const k of new Set([...x.keys(), ...y.keys()])) {
    const p = age(k, x, a.stamps), q = age(k, y, b.stamps), mine = p !== q ? p > q : text(x.get(k)) >= text(y.get(k)), m = mine ? x : y; if (m.has(k)) won.set(k, m.get(k));
  }
  // Two different plans: the one that lost moves to the past plans, so nothing the user made disappears.
  const p = x.get('plan') as Any | undefined, q = y.get('plan') as Any | undefined, w = won.get('plan') as Any | undefined; if (p && q && w && p.seed !== q.seed) { const lost = w.seed === p.seed ? q : p, k = `plans.${lost.seed}`; if (!won.has(k) && !stamps[k]) won.set(k, { ...lost, ended: String(w.start) > String(lost.start) ? w.start : lost.start }); }
  const s: Any = { ...a.state }; for (const k of Object.keys(LISTS)) s[k] = []; for (const k of MAPS) s[k] = k === 'settings' ? Object.fromEntries(Object.entries(a.state.settings).filter(([i]) => LOCAL.has(i))) : {}; for (const k of SINGLE) s[k] = base[k];
  for (const [k, v] of won) { const i = k.indexOf('.'), part = i < 0 ? k : k.slice(0, i); if (i < 0) s[part] = v; else if (part in LISTS) (s[part] as unknown[]).push(v); else (s[part] as Any)[k.slice(i + 1)] = v; }
  const by = (k: string, d: 1 | -1) => (p: Any, q: Any) => (String(p[k]) < String(q[k]) ? -d : String(p[k]) > String(q[k]) ? d : 0);
  (s.history as Any[]).sort(by('at', -1)); (s.body as Any[]).sort(by('at', -1)); (s.booked as Any[]).sort((p, q) => by('date', 1)(p, q) || by('id', 1)(p, q)); (s.customs as Any[]).sort((p, q) => by('name', 1)(p, q) || by('id', 1)(p, q)); (s.plans as Any[]).sort((p, q) => by('start', 1)(p, q) || by('seed', 1)(p, q));
  (s.food as Any[]).sort((p, q) => by('d', -1)(p, q) || by('m', 1)(p, q) || by('id', 1)(p, q)); (s.foods as Any[]).sort(by('id', 1)); (s.sizes as Any[]).sort(by('d', -1));
  for (const [k, n] of Object.entries(CAP)) { const l = s[k] as unknown[]; if (l.length > n!) s[k] = k === 'booked' || k === 'plans' ? l.slice(-n!) : l.slice(0, n); }
  return { state: s as unknown as State, stamps };
}
/** Both sides compare this to see whether there is anything to send. */
export function print(c: Copy) { let h = 5381; const s = text([...items(c.state)].sort(([a], [b]) => (a < b ? -1 : 1))) + text(c.stamps); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return `${h.toString(36)}${s.length.toString(36)}`; }
