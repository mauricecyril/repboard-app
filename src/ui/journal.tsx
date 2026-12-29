import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Muscle } from '../data/exercises.ts';
import { AREAS, FOCUS, type Workout } from '../engine/generate.ts';
import { journal, monthGrid, refBooked, refOf, shiftMonth, REASONS, tally, timeOn, type Mark, type Reason, type Status } from '../engine/journal.ts';
import { liftsOf, planned, type Entry } from '../engine/log.ts';
import { fromIso, GOALS, isoDay, LONGEST, planDays, planEnd, planWorkout, UNITS, weeklySets, type Goal, type Length, type Plan } from '../engine/plan.ts';
import { get, request, set, useStore } from '../store.ts';
import { Lineup, newSeed, PLATE } from './build.tsx';
import { isTv, plural } from './env.ts';
import { PlanToCalendar, ToCalendar } from './calendar.tsx';
import { printThis } from './print.tsx';
import { Icon } from './icons.tsx';
import { FoodDay } from './food.tsx';
import { setIll } from './able.tsx';
import { capOf } from '../engine/able.ts';
import { soften } from '../engine/ease.ts';
import { BY_ID } from '../data/exercises.ts';
import { chooseWeight } from '../engine/weights.ts';
import { Bars, MUSCLES } from './pages.tsx';
import { LogRow } from './track.tsx';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const nice = (iso: string) => fromIso(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }), short = (iso: string) => fromIso(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: iso.slice(0, 4) === isoDay(new Date()).slice(0, 4) ? undefined : 'numeric' });
const SIGN: Record<Status, string> = { open: '', done: 'check', moved: 'moved', skipped: 'close', extra: 'plus' };
const len = (l: Length = { n: 4, unit: 'week' }) => plural(l.n, l.unit);

/** Marks a workout as done without timing it, on the day it belongs to. */
export function logDone(w: Workout, date: string, ref?: string) {
  const s = get(), all = new Set(w.segments.map((_, i) => i)), lifts = liftsOf(w.segments.filter((x) => x.kind === 'work'));
  const at = date === isoDay(new Date()) ? new Date().toISOString() : timeOn(date, s.history), e: Entry = { at, title: w.title, focus: w.focus, minutes: w.minutes, ex: [...new Set(w.segments.filter((x) => x.kind === 'work' && x.ex).map((x) => x.ex!))], lifts, log: planned(w, all), added: true, ...(s.settings.ill.now !== 'well' && date === isoDay(new Date()) ? { ill: s.settings.ill.now } : {}), ...(ref ? { ref } : {}) };
  set({ history: [e, ...s.history].sort((a, b) => (a.at < b.at ? 1 : -1)), ...settle(ref, at) });
}
/** Ticks off the planned day that a reference points to. */
export function settle(ref: string | undefined, at: string) {
  const s = get(); if (!ref) return {};
  if (ref.startsWith('b:')) return { booked: s.booked.map((b) => (`b:${b.id}` === ref ? { ...b, done: at, skip: undefined } : b)) };
  const i = ref.indexOf(':'), seed = Number(ref.slice(0, i)), key = ref.slice(i + 1), tick = (p: Plan) => (p.seed === seed ? { ...p, done: { ...p.done, [key]: at }, skip: p.skip?.filter((k) => k !== key) } : p);
  return { plan: s.plan && tick(s.plan), plans: s.plans.map(tick) };
}
export function book(w: Workout, date: string) { const s = get(); set({ booked: [...s.booked, { id: Math.random().toString(36).slice(2, 10), date, w }].slice(-300) }); }

/** Pick a day for the workout on the Build page. */
export function DaySheet({ w, day, close, added }: { w: Workout; day?: string; close(): void; added(date: string): void }) {
  const today = isoDay(new Date()), [d, setD] = useState(day ?? isoDay(new Date(Date.now() + 864e5))), past = d < today;
  return <div class="veil" role="dialog" aria-modal="true" aria-label="Choose a day" onClick={(e) => e.target === e.currentTarget && close()}><div class="dialog"><button class="ib x" onClick={close} aria-label="Close"><Icon n="close" /></button><h2>Choose a day</h2><p>{w.title}, {w.minutes} minutes.</p>
    <label class="field own" for="on-day">Day<input id="on-day" type="date" value={d} min="2000-01-01" max="2100-12-31" onInput={(e) => { if (/^\d{4}-\d\d-\d\d$/.test(e.currentTarget.value)) setD(e.currentTarget.value); }} /></label>
    <p class="note">{past ? 'This day has passed, so the workout is added to your journal as done. You can correct the sets there.' : d === today ? 'Plan it for today, or add it as already done.' : 'It waits in your journal until that day.'}</p>
    <div class="row">{!past && <button class="btn solid" data-first onClick={() => { book(w, d); added(d); }}>Plan it</button>}{d <= today && <button class={`btn ${past ? 'solid' : ''}`} onClick={() => { logDone(w, d); added(d); }}>Add as done</button>}</div></div></div>;
}

export function PlanForm({ done }: { done(): void }) {
  const p = useStore().plan, [goal, setGoal] = useState<Goal>(p?.goal ?? 'balanced'), [days, setDays] = useState<number[]>(p?.days ?? [0, 2, 4]), [mins, setMins] = useState(p?.minutes ?? 30), [l, setL] = useState<Length>(p?.len ?? { n: 4, unit: 'week' }), today = isoDay(new Date());
  const bad = days.length < 2 || days.length > 6, draft: Plan = { goal, days, minutes: mins, seed: 0, start: today, len: l, done: {} }, n = bad ? 0 : planDays(draft).length;
  const make = () => { const s = get(); set({ plan: { ...draft, seed: newSeed() }, plans: s.plan ? [...s.plans, { ...s.plan, ended: today }].slice(-40) : s.plans }); done(); };
  const quick: Length[] = [{ n: 4, unit: 'week' }, { n: 8, unit: 'week' }, { n: 3, unit: 'month' }, { n: 6, unit: 'month' }, { n: 1, unit: 'year' }, { n: 2, unit: 'year' }], put = (x: Length) => setL({ unit: x.unit, n: Math.max(1, Math.min(LONGEST[x.unit], Math.round(x.n) || 1)) });
  return <main class="page narrow"><h1>Build your plan</h1><p class="lead">Pick a goal, how long to train for and the days you can make. Weights climb for three weeks, then an easier week lets you recover.</p>
    <h2>Goal</h2><div class="goals" role="radiogroup" aria-label="Goal">{(Object.keys(GOALS) as Goal[]).map((g) => <button key={g} role="radio" aria-checked={goal === g} class={goal === g ? 'on' : ''} onClick={() => setGoal(g)}><b>{GOALS[g].name}</b><span>{GOALS[g].blurb}</span></button>)}</div>
    <h2>How long is the plan?</h2><div class="chips">{quick.map((q) => <button key={len(q)} class={`chip ${l.n === q.n && l.unit === q.unit ? 'on' : ''}`} aria-pressed={l.n === q.n && l.unit === q.unit} onClick={() => setL(q)}>{len(q)}</button>)}</div>
    <div class="fields"><label class="field" for="plan-len">Or your own<input id="plan-len" type="number" inputMode="numeric" min="1" max={LONGEST[l.unit]} value={l.n} onChange={(e) => { put({ ...l, n: parseFloat(e.currentTarget.value) }); e.currentTarget.value = String(Math.max(1, Math.min(LONGEST[l.unit], Math.round(parseFloat(e.currentTarget.value)) || 1))); }} /></label><div class="chips">{UNITS.map((u) => <button key={u} class={`chip ${l.unit === u ? 'on' : ''}`} aria-pressed={l.unit === u} onClick={() => put({ ...l, unit: u })}>{u[0].toUpperCase() + u.slice(1)}s</button>)}</div></div>
    <h2>Training days</h2><div class="week">{DAYS.map((d, i) => <button key={d} aria-pressed={days.includes(i)} class={days.includes(i) ? 'on' : ''} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}>{d}</button>)}</div>
    {bad && <p class="warn">Choose between two and six days.</p>}
    <h2>Minutes per session</h2><div class="chips">{[15, 20, 30, 45, 60].map((m) => <button key={m} class={`chip ${mins === m ? 'on' : ''}`} aria-pressed={mins === m} onClick={() => setMins(m)}>{m}</button>)}</div><label class="field own" for="plan-min">Or your own<input id="plan-min" type="number" inputMode="numeric" min="5" max="180" value={mins} onChange={(e) => { const v = Math.max(5, Math.min(180, Math.round(parseFloat(e.currentTarget.value)) || mins)); setMins(v); e.currentTarget.value = String(v); }} /></label>
    {!bad && <p class="note">{plural(n, 'workout')}, from today to {short(isoDay(new Date(+fromIso(planEnd(draft)) - 432e5)))}.</p>}
    <div class="row pad"><button class="btn solid" disabled={bad} onClick={make}>Create my plan</button><button class="btn" onClick={done}>{p ? 'Keep my current plan' : 'Not now'}</button></div>{p && <p class="note">Your journal keeps everything from the old plan.</p>}</main>;
}

export function JournalPage({ start, open, day, setDay, add }: { start(w: Workout, ref?: string): void; open(id: string): void; day: string; setDay(d: string): void; add(d: string): void }) {
  const st = useStore(), p = st.plan, today = isoDay(new Date()), [edit, setEdit] = useState(false), j = useMemo(() => journal(st, today), [st.plan, st.plans, st.booked, st.history, today]);
  const next = useMemo(() => [...j.keys()].filter((d) => d >= today).sort().find((d) => j.get(d)!.some((m) => m.status === 'open')), [j, today]), sel = day || (j.has(today) ? today : next ?? today), [month, setMonth] = useState(sel.slice(0, 7));
  useEffect(() => setMonth(sel.slice(0, 7)), [sel]);
  if (edit) return <PlanForm done={() => { setEdit(false); setDay(''); }} />;
  const list = p ? planDays(p) : [], end = p && planEnd(p), all = p ? tally(j, p.start, end!) : null, now = tally(j, `${month}-01`, `${shiftMonth(month, 1)}-01`), marks = j.get(sel) ?? [], weeks = list.length ? list[list.length - 1].week + 1 : 0, wk = list.filter((d) => d.date <= today).pop()?.week ?? 0;
  const title = fromIso(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  return <main class="page planpage"><div class="head"><div><h1>{p ? GOALS[p.goal].name : 'Your journal'}</h1><p class="lead">{p ? `${len(p.len)}, ${plural(p.days.length, 'day')} a week, ${p.minutes} minutes. ${today >= end! ? 'This plan is finished.' : `Week ${wk + 1} of ${weeks}.`}` : 'Every workout you do or plan shows up here. A plan fills in the days for you.'}</p></div><button class={`btn ${p ? '' : 'solid'}`} onClick={() => setEdit(true)}>{p ? 'New plan' : 'Build a plan'}</button></div>
    {!isTv && <div class="row planacts">{p && today < end! && <button class="btn" onClick={() => printThis({ plan: p })}><Icon n="print" /> Print or PDF</button>}{[...j.entries()].some(([d, l]) => d >= today && l.some((m) => m.status === 'open')) && <PlanToCalendar j={j} />}</div>}
    {all && <dl class="stats tally"><div><dd>{all.done}</dd><dt>done</dt></div><div><dd>{all.skipped}</dd><dt>skipped</dt></div><div><dd>{all.extra}</dd><dt>extra</dt></div><div><dd>{all.open}</dd><dt>to go</dt></div></dl>}
    <div class="two jour"><section><div class="months"><button class="ib" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><Icon n="back" /></button><h2 aria-live="polite">{title}</h2><button class="ib flip" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}><Icon n="back" /></button></div>
      <div class="grid7 names" aria-hidden="true">{DAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div class="grid7">{monthGrid(month).map((d, i) => d ? <button key={d} class={`cell7 ${d === sel ? 'on' : ''} ${d === today ? 'today' : ''}`} aria-pressed={d === sel} aria-label={`${nice(d)}${(j.get(d) ?? []).map((m) => `, ${FOCUS[m.focus].name} ${word(m)}`).join('')}`} onClick={() => setDay(d)}><span>{+d.slice(8)}</span><i>{(j.get(d) ?? []).slice(0, 3).map((m, k) => <Chip key={k} m={m} />)}</i></button> : <span key={i} />)}</div>
      <ul class="legend">{(['open', 'done', 'skipped', 'extra', 'moved'] as Status[]).map((s) => <li key={s}><Chip m={{ status: s, focus: 'strength' }} />{{ open: 'Planned', done: 'Done', skipped: 'Skipped', extra: 'Extra', moved: 'Done another day' }[s]}</li>)}</ul>
      <p class="note">This month: {now.done} done, {now.skipped} skipped, {now.extra} extra{now.open ? `, ${now.open} to go` : ''}.</p></section>
      <section class="dayview"><h2>{sel === today ? 'Today' : nice(sel)}</h2>
        {marks.length === 0 && <p class="note">{sel < today ? 'Nothing was planned or logged.' : p && sel < end! ? 'A rest day in your plan.' : 'Nothing planned yet.'}</p>}
        {marks.map((m, i) => <Item key={`${sel}${i}`} m={m} today={today} start={start} open={open} show={setDay} />)}
        <button class="btn" onClick={() => add(sel)}><Icon n="plus" /> {sel < today ? 'Add a workout you did' : 'Add a workout'}</button>
        {sel <= today && <FoodDay key={sel} d={sel} />}
        {p && marks.some((m) => m.plan === p) && <Glance p={p} week={marks.find((m) => m.plan === p)!.day!.week} />}</section></div></main>;
}
const word = (m: Mark) => ({ open: 'planned', done: 'done', skipped: 'skipped', extra: 'extra', moved: 'done on another day' })[m.status];
const Chip = ({ m }: { m: Pick<Mark, 'status' | 'focus'> }) => <span class={`mk p-${PLATE[m.focus]} s-${m.status}`}>{SIGN[m.status] && <Icon n={m.status === 'moved' ? 'swap' : SIGN[m.status]} s={13} />}</span>;

/** A workout that was saved earlier, made as gentle as the user asks for now. */
function eased(w: Workout): Workout {
  const r = request(), e = r.ease; if (!e && !capOf(r.able!)) return w;
  const light = e ? { ...w, segments: w.segments.map((s) => { if (s.weight === undefined || !s.ex) return s; const c = chooseWeight(BY_ID[s.ex], r.sets, r.level, e.weight / 100, { v: s.weight, u: s.unit ?? 'lb' }); return c ? { ...s, ...c, atMax: undefined } : s; }) } : w;
  return soften(light, capOf(r.able!), e);
}
/** One workout on the chosen day, with what can be done about it. */
function Item({ m, today, start, open, show }: { m: Mark; today: string; start(w: Workout, ref?: string): void; open(id: string): void; show(d: string): void }) {
  const st = useStore(), w = useMemo(() => (m.booked ? eased(m.booked.w) : null) ?? (m.plan && m.day ? planWorkout(m.plan, m.day, request()) : null), [m.plan, m.day?.key, m.booked, st.settings, st.saved]);
  const [ask, setAsk] = useState(false);
  if (m.status === 'moved') return <div class="session"><div><p>Planned here</p><h3>{m.title ?? FOCUS[m.focus].name}</h3><p class="note">You did it on {nice(m.on!)}.</p></div><button class="btn" onClick={() => show(m.on!)}>See that day</button></div>;
  if (m.entry) return <ul class="log"><LogRow e={m.entry} tag={m.status === 'extra' ? 'Extra' : 'Done'} remove /></ul>;
  if (!w) return null;
  const ref = m.plan ? refOf(m.plan, m.day!) : refBooked(m.booked!);
  const skip = (v: boolean, why?: Reason) => { const s = get(), key = m.day?.key ?? '', f = (x: Plan) => (x.seed === m.plan?.seed ? { ...x, skip: v ? [...new Set([...(x.skip ?? []), key])] : x.skip?.filter((k) => k !== key), why: Object.fromEntries([...Object.entries(x.why ?? {}).filter(([k]) => k !== key), ...(v && why ? [[key, why]] : [])]) } : x); setAsk(false); if (m.booked) set({ booked: s.booked.map((b) => (b.id === m.booked!.id ? { ...b, skip: v || undefined, why: v ? why : undefined } : b)) }); else set({ plan: s.plan && f(s.plan), plans: s.plans.map(f) }); };
  return <div class="todo"><div class="session"><div><p>{m.status === 'skipped' ? `Skipped${m.why ? `: ${REASONS[m.why].toLowerCase()}` : ''}` : m.booked ? 'Added by you' : m.day!.phase.name}</p><h2>{w.title}</h2><p class="why"><b>{w.format}, {w.minutes} min{m.day && m.day.slot.area !== 'full' ? `, ${AREAS[m.day.slot.area].toLowerCase()}` : ''}.</b> {w.why}</p></div></div>
    <div class="row"><button class={`btn ${m.status === 'open' ? 'solid' : ''}`} data-first onClick={() => start(w, ref)}><Icon n="play" /> {m.date === today && m.status === 'open' ? 'Start' : 'Do it now'}</button>{m.date <= today && <button class="btn" onClick={() => logDone(w, m.date, ref)}><Icon n="check" /> Mark as done</button>}
      {m.status === 'open' ? <button class="btn" aria-expanded={ask} onClick={() => setAsk(!ask)}>Skip this day</button> : m.chosen && m.date >= today && <button class="btn" onClick={() => skip(false)}>Put it back</button>}{m.booked && <button class="btn" onClick={() => set({ booked: get().booked.filter((b) => b.id !== m.booked!.id) })}>Remove</button>}</div>
    {m.status === 'open' && m.date >= today && <div class="calrow"><ToCalendar key={ref} w={w} date={m.date} id={ref} /></div>}
    {(ask || m.status === 'skipped') && <div class="whyskip"><h3>{ask ? 'What came up?' : m.why ? 'Why it was skipped' : 'What came up? You can still add a reason.'}</h3><div class="chips" role="radiogroup" aria-label="Reason">{(Object.keys(REASONS) as Reason[]).map((k) => <button key={k} role="radio" aria-checked={m.why === k} class={`chip ${m.why === k ? 'on' : ''}`} onClick={() => skip(true, m.why === k ? undefined : k)}>{REASONS[k]}</button>)}</div>{ask && <button class="btn" onClick={() => skip(true)}>Skip without a reason</button>}
      {!ask && m.why === 'ill' && st.settings.ill.now === 'well' && m.date >= isoDay(new Date(Date.now() - 6 * 864e5)) && <p class="note">Still not well? Your next workouts can be easier until you are. <button class="link" onClick={() => setIll(st.settings, 'back')}>Make them easier</button></p>}<p class="note">Reasons show up in your summaries, and coaching takes them into account.</p></div>}
    <details open={m.status === 'open'}><summary>The lineup</summary><Lineup w={w} onOpen={open} />{!isTv && <button class="btn" onClick={() => printThis({ w, date: m.date })}><Icon n="print" /> Print or PDF</button>}</details></div>;
}
function Glance({ p, week }: { p: Plan; week: number }) {
  const st = useStore(), g = useMemo(() => weeklySets(planDays(p).filter((d) => d.week === week).map((d) => planWorkout(p, d, request()))), [p, week, st.settings, st.saved]);
  return <details class="glance"><summary>Week {week + 1} at a glance</summary><p class="note">Sets per muscle. Around 10 a week is the ACSM guide for building muscle.</p><Bars rows={(['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps', 'abs'] as Muscle[]).map((m) => [MUSCLES[m], Math.round(g.sets[m] ?? 0)])} mark={10} /><p class="note">{g.hard} minutes of hard cardio this week. The WHO guide is 75 to 150 vigorous minutes, and brisk walking counts toward the easier 150 to 300.</p></details>;
}
