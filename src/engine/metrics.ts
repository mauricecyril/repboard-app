// Every number a scale app can record, and what an eight-electrode scale says about each arm, leg and the trunk.
// The names match openScale's identities, so its data, CSV files and exports all line up.
import type { Body } from './log.ts';

export type Unit2 = '%' | 'kg' | 'cm' | 'kcal' | 'bpm' | 'ohm' | '';
export const GROUPS = { main: 'Whole body', water: 'Water and cells', energy: 'Energy and age', imp: 'Impedance', seg: 'Arms, legs and trunk', tape: 'Tape and calipers', other: 'Other values' } as const;
export type Group = keyof typeof GROUPS;
export interface Metric { /** Short name in storage. */ id: string; /** openScale's identity. */ key: string; name: string; u: Unit2; g: Group; /** Its own field on a weigh-in, from before the others were added. */ own?: 'kg' | 'fat' | 'water' | 'muscle' | 'lean' | 'bone' | 'visc' | 'ohm' }
export const PLACES = { trunk: 'Trunk', la: 'Left arm', ra: 'Right arm', ll: 'Left leg', rl: 'Right leg' } as const;
export type Place = keyof typeof PLACES;
const PATH: Record<Place, string> = { trunk: 'trunk', la: 'left_arm', ra: 'right_arm', ll: 'left_leg', rl: 'right_leg' }, places = Object.keys(PLACES) as Place[];
const m = (id: string, key: string, name: string, u: Unit2, g: Group, own?: Metric['own']): Metric => ({ id, key, name, u, g, own });
export const METRICS: Metric[] = [
  m('kg', 'builtin.weight', 'Weight', 'kg', 'main', 'kg'), m('fat', 'builtin.body_fat', 'Body fat', '%', 'main', 'fat'), m('muscle', 'builtin.muscle', 'Muscle', '%', 'main', 'muscle'), m('tmus', 'ble.total_muscle', 'Total muscle', '%', 'main'), m('lean', 'builtin.lbm', 'Lean body mass', 'kg', 'main', 'lean'), m('bone', 'builtin.bone', 'Bone', 'kg', 'main', 'bone'), m('prot', 'builtin.protein', 'Protein', '%', 'main'), m('visc', 'builtin.visceral_fat', 'Visceral fat', '', 'main', 'visc'), m('subf', 'ble.subcutaneous_fat', 'Subcutaneous fat', '%', 'main'),
  m('bmi', 'builtin.bmi', 'BMI', '', 'main'), m('smi', 'ble.skeletal_muscle_index', 'Skeletal muscle index', '', 'main'), m('score', 'ble.body_score', 'Body score', '', 'main'), m('std', 'ble.standard_weight', 'Standard weight', 'kg', 'main'),
  m('water', 'builtin.water', 'Water', '%', 'water', 'water'), m('ecw', 'ble.ecw', 'Water outside cells', '%', 'water'), m('icw', 'ble.icw', 'Water inside cells', '%', 'water'), m('bcm', 'ble.bcm', 'Body cell mass', 'kg', 'water'), m('hyd', 'ble.hydration_shift', 'Hydration shift', '%', 'water'),
  m('bmr', 'builtin.bmr', 'Resting energy', 'kcal', 'energy'), m('sbmr', 'ble.bmr', 'Resting energy, from the scale', 'kcal', 'energy'), m('tdee', 'builtin.tdee', 'Energy used a day', 'kcal', 'energy'), m('kcal', 'builtin.calories', 'Calories eaten', 'kcal', 'energy'), m('mage', 'ble.metabolic_age', 'Metabolic age', '', 'energy'), m('hr', 'builtin.heart_rate', 'Heart rate', 'bpm', 'energy'),
  m('ohm', 'builtin.impedance', 'Impedance', 'ohm', 'imp', 'ohm'), m('olow', 'builtin.impedance_low', 'Impedance, low frequency', 'ohm', 'imp'),
  ...([20, 100] as const).flatMap((f) => places.map((p) => m(`${p}${f}`, `ble.segmental.impedance.${PATH[p]}_${f}k`, `${PLACES[p]}, ${f} kHz`, 'ohm', 'imp'))),
  ...places.map((p) => m(`f_${p}`, `ble.segmental.fat.${p === 'trunk' ? 'torso' : PATH[p]}`, `${PLACES[p]} fat`, '%', 'seg')), ...places.map((p) => m(`m_${p}`, `ble.segmental.muscle.${p === 'trunk' ? 'torso' : PATH[p]}`, `${PLACES[p]} muscle`, '%', 'seg')),
  ...([['waist', 'Waist'], ['hips', 'Hips'], ['chest', 'Chest'], ['thigh', 'Thigh'], ['biceps', 'Biceps'], ['neck', 'Neck']] as const).map(([k, n]) => m(k, `builtin.${k}`, n, 'cm', 'tape')), m('whr', 'builtin.whr', 'Waist to hip', '', 'tape'), m('whtr', 'builtin.whtr', 'Waist to height', '', 'tape'),
  ...[1, 2, 3].map((n) => m(`cal${n}`, `builtin.caliper_${n}`, `Skinfold ${n}`, 'cm', 'tape')), m('cal', 'builtin.caliper', 'Body fat from skinfolds', '%', 'tape'),
];
const BY_KEY = new Map(METRICS.map((x) => [x.key, x])), BY_SHORT = new Map(METRICS.map((x) => [x.id, x]));
/** The column name in an openScale CSV. The scale's own resting energy shares a name with openScale's, so it comes second. */
export const column = (x: Metric) => (x.id === 'sbmr' ? 'BMR_2' : x.key.slice(x.key.indexOf('.') + 1).replace(/\./g, '_').toUpperCase());
const BY_COLUMN = new Map(METRICS.map((x) => [column(x), x]));
export const metricFor = (head: string) => BY_COLUMN.get(head.replace(/\s*\([^()]*\)$/, '').trim().toUpperCase().replace(/[ .]+/g, '_').replace(/_(PERCENT|KG|LB|OHM|CM|KCAL|BPM)$/, ''));

/** A value the app has no name for, such as one the user made in openScale. */
export interface Odd { id: string; n: string; u: string; v: number }
export type Extras = Pick<Body, 'x' | 'odd'>;
const top: Record<Unit2, number> = { '%': 100, kg: 400, cm: 400, kcal: 20000, bpm: 250, ohm: 20000, '': 100000 };
const round = (v: number) => Math.round(v * 100) / 100;
const fits = (x: Metric, v: number) => Number.isFinite(v) && v <= top[x.u] && (x.id === 'hyd' ? v >= -100 : v > 0);
/** Keeps only sane numbers, since these can come from a file or another device. */
export function tidyExtras(b: Partial<Extras>): Extras {
  const x: Record<string, number> = {}; if (b.x && typeof b.x === 'object') for (const k of METRICS) { const v = Number(b.x[k.id]); if (!k.own && Object.prototype.hasOwnProperty.call(b.x, k.id) && fits(k, v)) x[k.id] = round(v); }
  const odd = (Array.isArray(b.odd) ? b.odd : []).filter((o) => o && typeof o.id === 'string' && /^[\w.-]{1,80}$/.test(o.id) && Number.isFinite(Number(o.v)) && Math.abs(Number(o.v)) < 1e7).slice(0, 40).map((o) => ({ id: o.id, n: String(o.n ?? o.id).slice(0, 60), u: String(o.u ?? '').slice(0, 12), v: round(Number(o.v)) }));
  return { ...(Object.keys(x).length ? { x } : {}), ...(odd.length ? { odd } : {}) };
}
/** What openScale's provider sends for one weigh-in, besides the fields Android already read. */
export function fromScale(l: unknown, kg: number): Extras {
  const x: Record<string, number> = {}, odd: Odd[] = [];
  for (const r of Array.isArray(l) ? (l as Record<string, unknown>[]) : []) {
    const key = String(r?.identity ?? ''), v = Number(r?.value), k = BY_KEY.get(key), unit = String(r?.unit ?? ''); if (!key || !Number.isFinite(v) || r?.value === null || k?.own) continue;
    if (k) x[k.id] = k.u === '%' && unit === 'kg' ? (v / kg) * 100 : v; else odd.push({ id: key, n: String(r.name ?? key), u: unit === 'Ohm' ? 'ohm' : unit === '/min' ? 'bpm' : unit, v });
  }
  return tidyExtras({ x, odd });
}
export const value = (b: Body, id: string): number | undefined => { const k = BY_SHORT.get(id); return k ? (k.own ? b[k.own] : b.x?.[id]) : b.odd?.find((o) => o.id === id)?.v; };
/** Everything these weigh-ins hold, in a fixed order, then the user's own values. */
export function present(l: Body[]): Metric[] {
  const own = new Map<string, Metric>(); for (const b of l) for (const o of b.odd ?? []) if (!own.has(o.id)) own.set(o.id, { id: o.id, key: o.id, name: o.n, u: o.u as Unit2, g: 'other' });
  return [...METRICS.filter((k) => l.some((b) => value(b, k.id) !== undefined)), ...own.values()];
}

/* ---- Arms, legs and trunk, from ten impedances, as eight-electrode scales measure them ---- */
export interface Seg { muscle: number; fat: number; /** Percent of what is usual for the height and sex. */ mp?: number; fp?: number }
export interface Segments { at: Record<Place, Seg>; smi: number; adult: boolean }
export const RANGE = { muscle: [85, 115], fat: [80, 160] } as const;
const f32 = Math.fround;
function round1(x: number) { const v = f32(x), t = f32(f32(v - Math.trunc(v)) * 10), n = Math.trunc(f32(t - Math.trunc(t)) > 0.5 ? t + 1 : t); return f32(f32(n / 10) + Math.trunc(v)); }
/** openScale sends BMI and the standard weight, and together with the weight they give the height and sex the scale worked with. */
export function whose(b: Body): { h?: number; sex?: 'm' | 'f' } {
  const bmi = b.x?.bmi, std = b.x?.std; if (!bmi) return {}; const h = Math.round(Math.sqrt(b.kg / bmi) * 100); if (h < 90 || h > 230) return {};
  const r = std ? std / (h / 100) ** 2 : 0; return { h, sex: Math.abs(r - 22) < 0.4 ? 'm' : Math.abs(r - 21) < 0.4 ? 'f' : undefined };
}
export function segments(b: Body, who = whose(b)): Segments | null {
  const H = who.h, z = [20, 100].flatMap((f) => places.map((p) => b.x?.[`${p}${f}`] ?? 0)); if (!H || z.some((v, i) => (i % 5 ? v < 100 || v > 1500 : v < 1 || v > 100))) return null;
  const W = Math.round(b.kg * 10) / 10, Wf = f32(W), s0 = 0.826 * z[0], s5 = z[5] <= z[0] ? 0.826 * z[5] : s0 - 3;
  const fat = -0.138 * Wf + 0.164 * H + 2.657 * round1((Wf * 1e4) / (H * H)) - 0.053 * z[2] - 0.000491 * z[1] - 0.03 * s0 - 0.127 * z[4] - 0.052 * z[3] + 0.07 * z[7] + 0.019 * z[6] + 0.439 * s5 + 0.153 * z[9] + 0.07 * z[8] - 88.052;
  const pct = Math.max(3, Math.min(60, (fat / Wf) * 100)), FM = round1((pct / 100) * Wf), lean = W - FM;
  const arm = (a: number, c: number) => 0.081201 * FM - 0.005752 * a + 0.007476 * c - 0.662152, leg = (a: number, c: number) => 0.135438 * FM - 0.00801 * a + 0.008645 * c + 0.492479;
  const f = { la: arm(z[1], z[6]), ra: arm(z[2], z[7]), ll: leg(z[3], z[8]), rl: leg(z[4], z[9]), trunk: 0.068621 * s0 + 0.552545 * FM - 0.131612 * s5 + 0.322704 }, at = { la: [z[1], z[6]], ra: [z[2], z[7]], ll: [z[3], z[8]], rl: [z[4], z[9]], trunk: [s0, s5] };
  const even = (l: 'la' | 'll', r: 'ra' | 'rl', most: number) => { if (Math.abs(f[r] - f[l]) <= most) return; const [lo, hi] = f[l] < f[r] ? [l, r] : [r, l], n = (at[lo][0] + at[lo][1]) / 20213; f[lo] = f[hi] + (at[lo][0] > at[hi][0] ? -n : n); };
  even('la', 'ra', 0.3); even('ll', 'rl', 0.5);
  const am = (a: number, c: number) => 0.058707 * lean + 0.002847 * a - 0.005857 * c + 0.561911, lm = (a: number, c: number) => 0.176554 * lean - 0.007381 * a + 0.008157 * c - 0.688932;
  const mu = { la: am(z[1], z[6]), ra: am(z[2], z[7]), ll: lm(z[3], z[8]), rl: lm(z[4], z[9]), trunk: 0.005246 * s0 + 0.440922 * lean - 0.010469 * s5 - 0.275461 }, div = { la: 20113, ll: 20113, ra: 20213, rl: 20213, trunk: 20203 };
  for (const p of places) { const n = (at[p][0] + at[p][1]) / div[p], low = p === 'trunk' ? 0.7 : 0.2; if (f[p] < 0.1) f[p] = n + 0.1; if (mu[p] < low) mu[p] = n + low; }
  const M = f32(H / 100), Sw = who.sex ? f32(f32(M * M) * (who.sex === 'm' ? 22 : 21)) : 0, FF = round1((who.sex === 'm' ? 0.85 : 0.77) * Sw), BF = round1((who.sex === 'm' ? 0.15 : 0.23) * Sw);
  const ms = (p: Place) => (p === 'trunk' ? -0.16 * H + 0.485 * FF + 0.166 * W + 13.595 : p[1] === 'a' ? -0.045 * H + 0.102 * FF + 0.02 * W + 3.752 : -0.056 * H + 0.168 * FF + 0.059 * W + 4.775), fs = (p: Place) => (p === 'trunk' ? 0.006 * H + 0.389 * BF - 0.683 : p[1] === 'a' ? -0.004 * H + 0.101 * BF + 0.331 : -0.005 * H + 0.215 * BF + 0.391);
  return { adult: !!Sw, smi: round1((mu.la + mu.ra + mu.ll + mu.rl) / (H / 100) ** 2), at: Object.fromEntries(places.map((p) => [p, { muscle: mu[p], fat: f[p], ...(Sw ? { mp: (mu[p] / ms(p)) * 100, fp: (f[p] / fs(p)) * 100 } : {}) }])) as Record<Place, Seg> };
}
/** How much more muscle the bigger side has, in percent of the smaller one. */
export const lopsided = (l: number, r: number) => (l > 0 && r > 0 ? { side: l >= r ? ('left' as const) : ('right' as const), by: (Math.abs(l - r) / Math.min(l, r)) * 100 } : null);

/** One whole-body impedance per weigh-in. Scales with a handle give the right arm, trunk and leg instead, which add up to the usual hand-to-foot path. The two kinds are never mixed, or changing scales would look like a change in the body. */
export function pathOhm(l: Body[]): Body[] {
  const sum = (b: Body) => { const v = (['ra', 'trunk', 'rl'] as const).map((p) => b.x?.[`${p}20`]); return v.every((n) => n !== undefined) ? Math.round(v.reduce((a, n) => a! + n!, 0)! * 10) / 10 : undefined; };
  let newest: Body | undefined; for (const b of l) if ((b.ohm !== undefined || sum(b) !== undefined) && (!newest || b.at > newest.at)) newest = b;
  return newest && sum(newest) !== undefined ? l.map((b) => ({ ...b, ohm: sum(b) })) : l;
}
