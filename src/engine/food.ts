// Calories and macros: foods, what was eaten, daily targets, and an estimate of what a workout burned.
import type { Able } from './able.ts';
import { cells, type Entry } from './log.ts';
import { isoDay } from './plan.ts';
import type { Focus } from './generate.ts';

/** Energy in kilocalories, the rest in grams. */
export interface Macros { k: number; p: number; c: number; f: number; /** Fiber. */ b?: number }
/** Amounts for 100 g, and one usual serving of `g` grams. */
export interface Food extends Macros { id: string; n: string; s?: string; g?: number }
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'] as const;
export type Meal = 0 | 1 | 2 | 3;
/** Something eaten: the amounts are for the whole portion of `g` grams. `src` is empty when typed here. */
export interface Ate extends Macros { id: string; d: string; m: Meal; n: string; g?: number; src?: 'connect' | 'file' }
export const AIMS = { lose: 'Lose fat', keep: 'Stay the same', gain: 'Gain muscle' } as const;
export type Aim = keyof typeof AIMS;
/** How active a normal day is, workouts not counted when they are added on top. */
export const MOVES = { sit: ['Mostly sitting', 1.2], light: ['On my feet a little', 1.375], some: ['On my feet a lot', 1.55], hard: ['Physical work', 1.725] } as const;
export type Moves = keyof typeof MOVES;
export interface Eat { on: boolean; aim: Aim; moves: Moves; /** Add each workout's calories to that day's target. */ plus: boolean; /** Targets the user typed. */ own?: Macros; /** Look up products in Open Food Facts. */ online: boolean }
export const EAT: Eat = { on: false, aim: 'keep', moves: 'light', plus: true, online: false };

const num = (v: unknown, hi: number, by = 10) => { const n = typeof v === 'number' ? v : NaN; return n >= 0 && n <= hi ? Math.round(n * by) / by : undefined; };
const macros = (o: Record<string, unknown>, hi = 20000, by = 10): Macros | undefined => { const k = num(o.k, hi, by); if (k === undefined) return; const b = num(o.b, 2000, by); return { k: by > 10 ? k : Math.round(k), p: num(o.p, 3000, by) ?? 0, c: num(o.c, 3000, by) ?? 0, f: num(o.f, 3000, by) ?? 0, ...(b ? { b } : {}) }; };
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
const objects = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []);
export const readAte = (v: unknown): Ate[] => objects(v).flatMap((o) => { const m = macros(o); return m && typeof o.id === 'string' && isDay(o.d) ? [{ id: o.id.slice(0, 80), d: o.d, m: ([0, 1, 2, 3].includes(o.m as number) ? o.m : 3) as Meal, n: String(o.n ?? '').slice(0, 120) || 'Food', ...m, ...(num(o.g, 20000) ? { g: num(o.g, 20000) } : {}), ...(o.src === 'connect' || o.src === 'file' ? { src: o.src } : {}) }] : []; });
export const readFoods = (v: unknown): Food[] => objects(v).flatMap((o) => { const m = macros(o, 5000, 1000); return m && typeof o.id === 'string' && o.n ? [{ id: o.id.slice(0, 80), n: String(o.n).slice(0, 120), ...m, ...(typeof o.s === 'string' && o.s ? { s: o.s.slice(0, 60) } : {}), ...(num(o.g, 20000) ? { g: num(o.g, 20000) } : {}) }] : []; });
export function readEat(v: unknown): Eat { const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, own = o.own && typeof o.own === 'object' ? macros(o.own as Record<string, unknown>) : undefined; return { on: o.on === true, aim: o.aim === 'lose' || o.aim === 'gain' ? o.aim : 'keep', moves: Object.keys(MOVES).includes(o.moves as string) ? (o.moves as Moves) : EAT.moves, plus: o.plus !== false, online: o.online === true, ...(own ? { own } : {}) }; }

export const total = (l: Macros[]): Macros => { const t = l.reduce<Required<Macros>>((a, x) => ({ k: a.k + x.k, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f, b: a.b + (x.b ?? 0) }), { k: 0, p: 0, c: 0, f: 0, b: 0 }), r = (n: number) => Math.round(n * 10) / 10; return { k: Math.round(t.k), p: r(t.p), c: r(t.c), f: r(t.f), b: r(t.b) }; };
/** A portion of a food. */
/** The user's own food. Numbers are typed for one portion and kept per 100 g. Without a weight, one portion counts as 100. */
export const isMine = (f: Food) => f.id[0] === 'a' || f.id[0] === 'm';
export function ownFood(id: string, n: string, m: Macros, s: string, g?: number): Food { const by = g ? 100 / g : 1, r = (v: number) => Math.round(v * by * 1000) / 1000, core = id.replace(/^m(?=a)/, ''); return { id: g ? `m${core}` : core, n, k: r(m.k), p: r(m.p), c: r(m.c), f: r(m.f), ...(m.b ? { b: r(m.b) } : {}), s: s || '1 serving', g: g ?? 100 }; }
export const portion = (f: Food, g: number): Macros => { const x = (n: number) => Math.round(n * g) / 100, r = (n: number) => Math.round(x(n) * 10) / 10; return { k: Math.round(x(f.k)), p: r(f.p), c: r(f.c), f: r(f.f), ...(f.b ? { b: r(f.b) } : {}) }; };

/* ---- Targets ---- */
export interface Person { kg?: number; cm?: number; age?: number; sex?: 'm' | 'f'; able?: Able }
export interface Target extends Macros { /** Energy used at rest, and on a normal day. */ rest: number; day: number; aim: Aim; why?: 'young' | 'preg' }
/** What is still missing before targets can be worked out. */
export const lacks = (p: Person): string[] => [!p.kg && 'weight', !p.cm && 'height', !p.age && 'age'].filter((x): x is string => !!x);
export function target(p: Person, e: Eat): Target | undefined {
  if (lacks(p).length) return undefined; const kg = p.kg!, m = p.cm! / 100, preg = p.able?.preg ?? 0;
  // Mifflin and St Jeor's equation. The middle of its two constants is used when no sex is chosen.
  const rest = 10 * kg + 6.25 * p.cm! - 5 * p.age! + (p.sex === 'm' ? 5 : p.sex === 'f' ? -161 : -78), day = rest * MOVES[e.moves][1] + (preg === 2 ? 340 : preg === 3 ? 452 : 0);
  // Growing, pregnant and breastfeeding bodies get no target below what they use.
  const why = p.age! < 18 ? 'young' as const : preg ? 'preg' as const : undefined, aim: Aim = why || (e.aim === 'lose' && kg / m ** 2 < 18.5) ? 'keep' : e.aim;
  // Losing: half a percent of body weight a week, never more than a fifth below, and never under what the body uses at rest.
  const k = aim === 'lose' ? Math.max(rest, day - Math.min((kg * 0.005 * 7700) / 7, day * 0.2)) : aim === 'gain' ? day + Math.min(300, day * 0.1) : day;
  // Protein goes by a body weight in the usual range, so it stays sensible for large bodies.
  const lean = Math.min(kg, 27 * m ** 2), P = lean * (aim === 'lose' ? 2 : 1.6), F = Math.max((k * 0.3) / 9, lean * 0.6), five = (n: number) => Math.round(n / 5) * 5;
  return { k: Math.round(k / 10) * 10, p: five(P), f: five(F), c: five(Math.max(0, (k - P * 4 - F * 9) / 4)), rest: Math.round(rest / 10) * 10, day: Math.round(day / 10) * 10, aim, ...(why ? { why } : {}) };
}

/* ---- Energy for a workout ---- */
/** METs from the 2024 Adult Compendium of Physical Activities: how many times resting energy each type uses, rests included. */
export const METS: Record<Focus, number> = { hiit: 7, strength: 5, cardio: 6, lean: 5.8, abs: 2.8, tempo: 3.5, mobility: 2.3, recovery: 2.3 };
/** Kilocalories for a whole workout, and the part above rest. An estimate that can be off by a third either way. */
export function burned(e: Pick<Entry, 'focus' | 'minutes' | 'ill' | 'effort'>, kg?: number, seated = false): { all: number; extra: number } | undefined {
  if (!kg || !(e.minutes > 0)) return; let met = METS[e.focus] ?? 3.5; if (e.effort === 0) met *= 0.85; if (e.ill) met *= 0.75; if (seated) met = Math.min(met, 2.8); met = Math.max(1.5, met);
  const h = e.minutes / 60; return { all: Math.round(met * kg * h), extra: Math.round((met - 1) * kg * h) };
}
export const burnedOn = (h: Entry[], d: string, kg?: number, seated = false) => h.filter((e) => isoDay(new Date(e.at)) === d).reduce((a, e) => a + (burned(e, kg, seated)?.extra ?? 0), 0);

/* ---- Food search ---- */
/** Reads the packed list made by scripts/build-foods.py. */
export const unpackFoods = (t: string): Food[] => t.trim().split('\n').map((l, i) => { const [n, group, k, p, c, f, b, s, g] = l.split('|'); return { id: `${group === '00' ? 'd' : 'u'}${i}`, n, k: +k, p: +p, c: +c, f: +f, ...(+b ? { b: +b } : {}), ...(s && +g ? { s, g: +g } : {}) }; });
const plainText = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), stem = (w: string) => w.replace(/ies$/, 'y').replace(/(?<=..)(oes|s)$/, (x) => (x === 'oes' ? 'o' : '')), words = (s: string) => plainText(s).split(/[^a-z0-9%]+/).filter(Boolean).map(stem);
const cache = new WeakMap<Food, string[]>(), wordsOf = (f: Food) => cache.get(f) ?? (cache.set(f, words(f.n)), cache.get(f)!);
/** Every word has to match the start of a word in the name. Early, whole and raw or plain matches come first. */
export function findFoods(list: Food[], q: string, most = 30): Food[] {
  const w = words(q); if (!w.length) return [];
  return list.flatMap((f) => { const n = wordsOf(f); let s = n.length * 0.25; for (const x of w) { const i = n.findIndex((y) => y === x), j = i < 0 ? n.findIndex((y) => y.startsWith(x)) : i; if (j < 0) return []; s += Math.min(j, 6) + (i < 0 ? 3 : 0); } if (!w.includes('dry') && /dehydrated|powder|freeze|canned|flour|imitation|\bdry\b|frozen/.test(f.n)) s += 1.5; /* "Milk, whole" before "Milk chocolate". */ if (words(f.n.split(',')[0]).join(' ') === w.join(' ')) s -= 2; /* Everyday foods, and above them the user's own. */ s -= f.id[0] === 'u' ? 0 : f.id[0] === 'd' ? 8 : 12; return [{ f, s }]; }).sort((a, b) => a.s - b.s).slice(0, most).map((x) => x.f);
}
/** One product from Open Food Facts, or nothing when it has no energy value. */
export function fromProduct(p: Record<string, any> | undefined, code: string): Food | undefined {
  const o = p?.nutriments ?? {}, v = (k: string) => { const n = Number(o[`${k}_100g`]); return o[`${k}_100g`] !== undefined && n >= 0 ? Math.round(n * 10) / 10 : undefined; }, k = v('energy-kcal') ?? (v('energy') !== undefined ? v('energy')! / 4.184 : undefined); if (k === undefined || k > 1000) return;
  const g = Number(p!.serving_quantity), brand = String(p!.brands ?? '').split(',')[0].trim(), name = String(p!.product_name ?? '').trim() || `Product ${code}`;
  return { id: `off-${code}`, n: (brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name}, ${brand}` : name).slice(0, 120), k: Math.round(k), p: v('proteins') ?? 0, c: v('carbohydrates') ?? 0, f: v('fat') ?? 0, ...(v('fiber') ? { b: v('fiber') } : {}), ...(g > 0 && g < 5000 ? { s: String(p!.serving_size || '1 serving').slice(0, 60), g } : {}) };
}

/* ---- Files ---- */
const MEAL: [RegExp, Meal][] = [[/break|morning|fr[uü]hst|desay|petit/i, 0], [/lunch|mittag|almuerzo|déj|dejeuner/i, 1], [/dinner|supper|abend|cena|d[iî]ner/i, 2]];
export const mealOf = (s = ''): Meal => MEAL.find(([r]) => r.test(s))?.[1] ?? 3;
/** Reads a day given as 2026-12-31, 31.12.2026 or a time stamp. Dates with slashes follow `mdy`. */
export function dayOf(s = '', mdy = true): string | undefined {
  const t = s.trim(); let m = t.match(/^(\d{4})[-/.](\d\d?)[-/.](\d\d?)/); const ok = (y: string, a: string, b: string) => { const x = `${y}-${a.padStart(2, '0')}-${b.padStart(2, '0')}`; return isDay(x) ? x : undefined; };
  if (m) return ok(m[1], m[2], m[3]); m = t.match(/^(\d\d?)([/.-])(\d\d?)\2(\d{4})/); if (m) return m[2] === '/' && (mdy ? +m[1] <= 12 : +m[3] > 12) ? ok(m[4], m[1], m[3]) : ok(m[4], m[3], m[1]);
  if (/^\d{10,13}$/.test(t)) return isoDay(new Date(+t * (t.length < 12 ? 1000 : 1))); const d = new Date(t); return Number.isNaN(+d) ? undefined : isoDay(d);
}
/** A food diary from any app: it needs a date and an energy column. Daily totals work as well as single foods. */
export function readFoodCsv(text: string): Ate[] {
  const { rows, sep } = cells(text.replace(/^\uFEFF/, '')), h = (rows[0] ?? []).map((x) => x.trim().toLowerCase().replace(/_/g, ' ')), col = (...t: RegExp[]) => { for (const r of t) { const i = h.findIndex((x) => r.test(x)); if (i >= 0) return i; } return -1; };
  const d = col(/^(date|day|datum|fecha|created)/, /date/), kj = (i: number) => /kj|kilojoule/.test(h[i] ?? ''), k = col(/kcal|calorie|kilocal/, /^energy/, /kj/), p = col(/^protein/, /protein/), c = col(/^(net )?carb/, /carb/), f = col(/^(total )?fat\b/, /^fats?\b/, /\bfat \(/), b = col(/fib/), name = col(/^(food|name|item|product|description|lebensmittel|alimento|aliment)/, /food|name/), meal = col(/meal|slot|category/), g = col(/^(grams|amount \(g\)|weight \(g\)|quantity \(g\))/); if (d < 0 || k < 0) return [];
  const n = (s = '') => { const v = parseFloat(sep === ';' ? s.replace(',', '.') : s.replace(/,/g, '')); return v >= 0 ? v : 0; }, slash = rows.slice(1).map((r) => r[d]?.match(/^(\d\d?)\/(\d\d?)\//)).filter(Boolean), mdy = !slash.some((m) => +m![1] > 12), seen = new Map<string, number>();
  return readAte(rows.slice(1).flatMap((r) => { const day = dayOf(r[d], mdy); if (!day || !r[k]?.trim()) return []; const x = { d: day, m: meal >= 0 ? mealOf(r[meal]) : 3, n: (name >= 0 && r[name]?.trim()) || (meal >= 0 && r[meal]?.trim()) || 'From a file', k: n(r[k]) / (kj(k) ? 4.184 : 1), p: n(r[p]), c: n(r[c]), f: n(r[f]), ...(b >= 0 ? { b: n(r[b]) } : {}), ...(g >= 0 ? { g: n(r[g]) } : {}), src: 'file' }; const id = `f-${x.d}-${x.m}-${x.n.slice(0, 40)}-${Math.round(x.k)}`, again = seen.get(id) ?? 0; seen.set(id, again + 1); return [{ ...x, id: again ? `${id}-${again}` : id }]; }));
}
/** Adds entries. The same id replaces the one before it, so a file can be read twice. */
export const addAte = (old: Ate[], add: Ate[]) => { const m = new Map(old.map((x) => [x.id, x])); for (const x of add) m.set(x.id, x); return [...m.values()].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.m - b.m)).slice(0, 8000); };
