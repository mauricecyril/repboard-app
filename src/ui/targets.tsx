import { BY_ID, nameOf, type Exercise } from '../data/exercises.ts';
import { bounded, chooseWeight, inLb, inUse, loads, setsFor, step, toolFor, type Lift } from '../engine/weights.ts';
import { get, set, setSettings, useStore } from '../store.ts';
import { best, type Entry } from '../engine/log.ts';
import { BulkWeights } from './bulk.tsx';
import { Icon } from './icons.tsx';
import type { Goal } from '../engine/generate.ts';

const drop = <T,>(o: Record<string, T>, id: string) => { const n = { ...o }; delete n[id]; return n; };
export const setStart = (id: string, l?: Lift) => { const s = get(); set({ saved: l ? { ...s.saved, [id]: l } : drop(s.saved, id), streak: { ...s.streak, [id]: 0 } }); };
export const setGoal = (id: string, p: Goal) => { const s = get(), g = { ...s.goals[id], ...p }; if (!g.v) { delete g.v; delete g.u; } if (!g.r) delete g.r; set({ goals: g.v || g.r ? { ...s.goals, [id]: g } : drop(s.goals, id) }); };
/** What the next workout would use. */
export function nowUsing(e: Exercise): Lift | null { const s = get(), all = inUse(s.settings.gear.sets), at = (sets: typeof all) => chooseWeight(e, sets, s.settings.level, s.saved[e.id] ? 1 : s.settings.start, s.saved[e.id]), c = at(bounded(all, s.settings.tune.least)) ?? at(all); return c && { v: c.weight, u: c.unit }; }
export const each = (e: Exercise) => (e.db === 'two' ? ' each' : e.plates ? ' of plates' : '');
/** "Target: 185 lb, 8 reps" */
export const goalLine = (g?: Goal) => (g ? `Target: ${[g.v && `${g.v} ${g.u ?? 'lb'}`, g.r && `${g.r} reps`].filter(Boolean).join(', ')}` : '');

/** Starting weight, one owned step at a time. */
export function StartStep({ e }: { e: Exercise }) {
  const st = useStore(), sets = inUse(st.settings.gear.sets), now = nowUsing(e), mine = !!st.saved[e.id], name = nameOf(e.id, toolFor(e, sets)); if (!now) return null;
  const move = (d: 1 | -1) => setStart(e.id, step(e, sets, now, d)), up = step(e, sets, now, 1), down = step(e, sets, now, -1);
  return <div class="stepper"><button class="ib" aria-label={`Lighter ${name}`} disabled={down.v === now.v} onClick={() => move(-1)}><Icon n="minus" s={20} /></button><b>{now.v} <small>{now.u}{each(e)}</small></b><button class="ib" aria-label={`Heavier ${name}`} disabled={up.v === now.v} onClick={() => move(1)}><Icon n="plus" s={20} /></button>{mine ? <button class="link" onClick={() => setStart(e.id)}>Use suggested</button> : <small>Suggested</small>}</div>;
}
/** On a move's page: where to start and what to work toward. */
export function MoveTargets({ e }: { e: Exercise }) {
  const st = useStore(), g = st.goals[e.id], sets = setsFor(e, inUse(st.settings.gear.sets)), now = nowUsing(e), unit = now?.u ?? 'lb', most = now ? Math.max(...sets.filter((s) => s.unit === unit).flatMap((s) => loads(e, s))) : 0;
  if (e.pattern === 'mobility' || (e.hold && !now)) return null;
  const box = (k: 'v' | 'r', label: string, max: number) => <label class="field" for={`g-${k}`}>{label}<input id={`g-${k}`} type="number" inputMode="decimal" min="0" max={max} step={k === 'v' ? 0.5 : 1} placeholder="None" value={g?.[k] ?? ''} onChange={(x) => { const n = parseFloat(x.currentTarget.value), v = n > 0 ? Math.min(max, k === 'r' ? Math.round(n) : n) : undefined; setGoal(e.id, k === 'v' ? { v, u: v ? unit : undefined } : { r: v }); x.currentTarget.value = v ? String(v) : ''; }} /></label>;
  return <section class="targets"><h3>Your numbers</h3>{now && <><p class="lab">Starting weight</p><StartStep key={e.id} e={e} /></>}
    <div class="fields">{now && box('v', `Target weight (${unit})`, 1500)}{!e.hold && box('r', `Target reps${e.sides === 'each' ? ' a side' : ''}`, 50)}</div>
    <p class="note">{g?.v && now && g.v > most ? `Your heaviest is ${most} ${unit}, so you will need more weight to reach this. ` : ''}{now ? 'Counted sets use your target reps. The weight climbs as sets start to feel right, and holds once it reaches your target.' : 'Counted sets of this move use your target reps.'}</p></section>;
}
const KEY = ['bb-squat', 'bb-bench', 'bb-deadlift', 'bb-press', 'bb-row', 'bb-rdl', 'bb-hip-thrust', 'lm-squat', 'belt-squat', 'hack-squat', 'goblet-squat', 'rdl', 'bench-press', 'floor-press', 'shoulder-press', 'row', 'one-arm-row', 'split-squat', 'curl', 'swing', 'gym-press', 'gym-pulldown', 'gym-row', 'leg-press', 'cable-press', 'cable-row', 'smith-squat', 'machine-shoulder-press'];
/** In Settings: a general level and the main lifts. */
export function StartWeights() {
  const st = useStore(), s = st.settings, list = KEY.map((k) => BY_ID[k]).filter((e) => e && nowUsing(e) && (!e.rig || e.rig === 'gym' || (e.rig === 'rack' ? s.gear.rack !== 'none' : !!s.gear[e.rig as 'land']))).slice(0, 14); if (!list.length) return null;
  return <><h2>Starting weights</h2><p class="note">Used until you set or rate a lift yourself.</p><div class="goals three" role="radiogroup" aria-label="Suggested weights">{([[0.75, 'Lighter', 'Ease in or come back'], [1, 'Suggested', 'Based on your level'], [1.25, 'Heavier', 'You already lift more']] as const).map(([v, n, t]) => <button key={v} role="radio" aria-checked={s.start === v} class={s.start === v ? 'on' : ''} onClick={() => setSettings({ start: v })}><b>{n}</b><span>{t}</span></button>)}</div>
    <details class="tune"><summary><b>Set your main lifts</b><span>{plenty(list.filter((e) => st.saved[e.id]).length)}</span></summary><ul class="starts">{list.map((e) => <li key={e.id}><span>{nameOf(e.id, toolFor(e, inUse(s.gear.sets)))}</span><StartStep e={e} /></li>)}</ul><p class="note">For any other move, open it under Moves.</p></details><BulkWeights /></>;
}
const plenty = (n: number) => (n ? `${n} set by you` : 'All suggested');
/** How far along a target is, from the heaviest logged set or the current weight. */
export function toward(e: Exercise, g: Goal, h: Entry[], now?: Lift): { have: string; part: number } {
  const all = h.flatMap((x) => (x.log ?? []).filter((l) => l.id === e.id).flatMap((l) => l.sets)), b = all.length ? best(all) : undefined;
  if (g.v) { const n = Math.max(b?.v ? inLb(b.v, b.u ?? 'lb') : 0, now ? inLb(now.v, now.u) : 0), t = inLb(g.v, g.u ?? 'lb'), show = Math.round((g.u === 'kg' ? n / 2.20462 : n) * 10) / 10; return { have: `${show} of ${g.v} ${g.u ?? 'lb'}`, part: Math.min(1, n / t) }; }
  const n = Math.max(0, ...all.map((s) => s.r ?? 0)); return { have: `${n} of ${g.r} reps`, part: Math.min(1, n / g.r!) };
}
