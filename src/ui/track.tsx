import { useMemo, useState } from 'preact/hooks';
import { journal, tally } from '../engine/journal.ts';
import { isoDay } from '../engine/plan.ts';
import { BY_ID, nameOf } from '../data/exercises.ts';
import { FOCUS, type Workout } from '../engine/generate.ts';
import { suits } from '../engine/able.ts';
import { EFFORT, fromKg, gains, lifted, mainSets, period, setText, sum, toKg, within, type Body, type Entry, type ExLog, type SetLog, type Span } from '../engine/log.ts';
import { lighten } from '../engine/tempo.ts';
import { chooseWeight, inLb, inUse, toolFor, type Lift } from '../engine/weights.ts';
import { advise, type Next } from '../engine/progress.ts';
import { rangeOf, summarize, headline, type Kind } from '../engine/summary.ts';
import { askAlerts, canAlert, needsOpen, useAlerts } from '../alerts.ts';
import { figureFor } from '../coach/figure.ts';
import { askConnect, askHeart, askMore, askScale, canHealth, check, importFile, keep, pull, pullMeals, sendWeight, share, useHealth } from '../health.ts';
import { editEntry, removeEntry, set, setSettings, useStore } from '../store.ts';
import { SizeCard } from './sizes.tsx';
import { Plate, Switch } from './build.tsx';
import { HeartSettings, HeartSummary } from './heart.tsx';
import { Recap, RecapOptionsList } from './recap.tsx';
import { Coach } from './coach.tsx';
import { toward } from './targets.tsx';
import { plural } from './env.ts';
import { Icon } from './icons.tsx';
import type { Result } from './player.tsx';
import { useEffect } from 'preact/hooks';

const big = (n: number) => Math.round(n).toLocaleString(), day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const LOGS: ['assume' | 'ask', string, string][] = [['assume', 'As planned', 'Logs the reps and weights shown'], ['ask', 'I’ll enter them', 'Type what you really did']];

/** Reps and weight for every set, ready to correct. */
function SetEditor({ log, change }: { log: ExLog[]; change(l: ExLog[]): void }) {
  const put = (i: number, k: number, p: Partial<SetLog> | null) => change(log.map((x, a) => (a !== i ? x : { ...x, sets: p === null ? x.sets.filter((_, b) => b !== k) : x.sets.map((s, b) => (b === k ? { ...s, ...p } : s)) })).filter((x) => x.sets.length));
  const box = (i: number, k: number, f: 'r' | 's' | 'v', v: number, label: string, unit: string) => <label class="cell"><input type="number" inputMode="decimal" min="0" max="999" step={f === 'v' ? 0.5 : 1} value={v} aria-label={label} onFocus={(e) => e.currentTarget.select()} onChange={(e) => { const n = parseFloat(e.currentTarget.value); if (n >= 0 && n < 1000) put(i, k, { [f]: n }); else e.currentTarget.value = String(v); }} /><span>{unit}</span></label>;
  return <ul class="sheetlog">{log.map((x, i) => <li key={x.id}><b>{nameOf(x.id, x.tool)}</b>{x.sets.map((s, k) => { const at = `${BY_ID[x.id].name}, set ${k + 1}`; return <div class="setrow" key={k}><em>Set {k + 1}</em>{s.r !== undefined ? box(i, k, 'r', s.r, `${at}, reps`, BY_ID[x.id].sides === 'each' ? 'reps a side' : 'reps') : box(i, k, 's', s.s ?? 0, `${at}, seconds`, 'seconds')}{(s.v !== undefined) && box(i, k, 'v', s.v, `${at}, weight`, s.u ?? 'lb')}<button class="ib" aria-label={`Remove ${at}`} onClick={() => put(i, k, null)}><Icon n="close" s={18} /></button></div>; })}
    <button class="link" onClick={() => change(log.map((y, a) => (a === i ? { ...y, sets: [...y.sets, { ...y.sets[y.sets.length - 1] }] } : y)))}>Add a set</button></li>)}</ul>;
}

/** After a workout: log it, rate the lifts so the next session starts from the right weight, and write notes. */
export function Finish({ w, result, at, close }: { w: Workout; result: Result; at: string; close(): void }) {
  const st = useStore(), mode = st.settings.logAs, entry = st.history.find((e) => e.at === at), [log, setLog] = useState<ExLog[]>(entry?.log ?? []), [notes, setNotes] = useState(entry?.notes ?? ''), [effort, setEffort] = useState(entry?.effort);
  const [r, setR] = useState<Record<string, number>>({}), [keepIt, setKeep] = useState<Record<string, boolean>>({}), grow = st.settings.grow && !entry?.ill, sets = inUse(st.settings.gear.sets);
  // Only counted sets say something about strength. Timed ones depend on pace.
  const did = new Set(result.did), every = entry?.ill ? [] : log.flatMap((x) => { const m = x.sets.length ? mainSets(w, did, x) : null; if (!m) return [];
    const s = m.seg, e = BY_ID[x.id], shown: Lift | undefined = s.weight === undefined ? undefined : { v: s.weight, u: s.unit ?? 'lb' }, old = st.saved[x.id];
    // Slow reps use a lighter weight, and a built workout can ask for a heavier one than before.
    const base = !shown ? undefined : old && !(w.format === 'Custom' && inLb(shown.v, shown.u) > inLb(old.v, old.u)) ? old : s.tempo ? (() => { const c = chooseWeight(e, sets, st.settings.level, 1 / lighten(s.tempo), shown); return c ? { v: c.weight, u: c.unit } : shown; })() : old && shown;
    return [{ id: x.id, tool: s.tool, shown, next: advise(e, { shown, want: m.want, sets: m.sets, base, extra: st.extra[x.id] ?? 0, streak: st.streak[x.id] ?? 0, rate: r[x.id], effort, goal: st.goals[x.id], gear: sets, rules: st.settings.pro }) }]; }), rows = every.filter((x) => x.shown || (grow && x.next.kind !== 'same'));
  const done = () => {
    const saved = { ...st.saved }, streak = { ...st.streak }, extra = { ...st.extra };
    for (const { id, next, shown } of every) { const go = !keepIt[id] && (grow || !!r[id]); if (go) { if (next.lift) saved[id] = next.lift; if (next.extra) extra[id] = next.extra; else delete extra[id]; streak[id] = next.streak; } else if (shown) { saved[id] = saved[id] ?? shown; streak[id] = 0; } }
    const p: Partial<Entry> = { ...(mode === 'ask' ? { log, mine: true } : {}), notes: notes.trim() || undefined, effort }; set({ saved, streak, extra }); editEntry(at, p); if (entry) share({ ...entry, ...p }); close();
  };
  const shownEntry = useMemo(() => entry && { ...entry, log }, [entry, log]);
  return <main class="finish"><section class="hero p-green"><Coach ex={BY_ID[suits(BY_ID['star-jump'], st.settings.able) ? 'star-jump' : suits(BY_ID['march'], st.settings.able) ? 'march' : 'seat-breathe']} seat={st.settings.able.chair ? 'wheel' : undefined} figure={figureFor(st.settings, w.id)} /><div class="pitch"><p>{result.early ? 'Workout saved' : 'Workout complete'}</p><h1>{w.title}</h1><dl class="stats"><div><dd>{result.minutes}</dd><dt>minutes</dt></div><div><dd>{result.working}</dd><dt>minutes working</dt></div><div><dd>{result.intervals}</dd><dt>intervals finished</dt></div></dl></div></section>
    <section class="page narrow">{shownEntry && <Recap e={shownEntry} seed={w.id} />}<details class="you"><summary>Choose what this page shows</summary><RecapOptionsList /></details><h2>How should this be logged?</h2><div class="goals two2" role="radiogroup" aria-label="Logging">{LOGS.map(([k, n, t]) => <button key={k} role="radio" aria-checked={mode === k} class={mode === k ? 'on' : ''} onClick={() => setSettings({ logAs: k })}><b>{n}</b><span>{t}</span></button>)}</div>
      {mode === 'ask' && (log.length ? <SetEditor log={log} change={setLog} /> : <p class="note">No sets were finished this time.</p>)}
      {rows.length > 0 && <><h2>{grow ? 'What to do next time' : 'How did the weights feel?'}</h2><p class="note">{grow ? 'Say how each lift felt and the suggestion follows.' : 'Your next session adjusts when a weight was too light or too heavy.'}</p><ul class="rate">{rows.map(({ id, tool, shown, next }) => <li key={id}><span><b>{nameOf(id, tool)}</b>{shown && <small>{shown.v} {shown.u} today</small>}</span>{shown && <div class="seg" role="radiogroup" aria-label={BY_ID[id].name}>{([[1, 'Too light'], [0, 'Right'], [-1, 'Too heavy']] as [number, string][]).map(([n, t]) => <button key={n} role="radio" aria-checked={(r[id] ?? 0) === n} class={(r[id] ?? 0) === n ? 'on' : ''} onClick={() => setR({ ...r, [id]: n })}>{t}</button>)}</div>}{(grow || !!r[id]) && <NextUp n={next} off={!!keepIt[id]} flip={() => setKeep({ ...keepIt, [id]: !keepIt[id] })} now={st.extra[id] ?? 0} />}</li>)}</ul></>}
      {entry?.heart && <><h2>Heart rate</h2><HeartSummary h={entry.heart} /></>}
      <h2>Notes</h2><Notes notes={notes} effort={effort} setNotes={setNotes} setEffort={setEffort} />
      <button class="btn solid wide" data-first onClick={done}>Save workout</button></section></main>;
}
/** The suggestion for next time, which the user can turn down. */
function NextUp({ n, off, flip, now }: { n: Next; off: boolean; flip(): void; now: number }) {
  const d = n.extra - now, what = n.kind === 'same' ? `Stay${n.lift ? ` at ${n.lift.v} ${n.lift.u}` : ' here'}` : n.kind === 'up' ? `Go up to ${n.lift!.v} ${n.lift!.u}` : n.kind === 'down' && n.lift && !d ? `Go down to ${n.lift.v} ${n.lift.u}` : `${Math.abs(d)} ${d < 0 ? 'fewer' : 'more'} reps in each set`;
  return <div class={`next n-${n.kind} ${off ? 'off' : ''}`}><p><b>{off ? 'Keep it as it is' : what}</b> <span>{off ? '' : n.why}</span></p>{n.kind !== 'same' && <button class="link" onClick={flip}>{off ? 'Use the suggestion' : 'No thanks'}</button>}</div>;
}
function Notes(p: { notes: string; effort?: number; setNotes(s: string): void; setEffort(n?: number): void }) {
  return <><div class="chips" role="group" aria-label="How hard was it?">{EFFORT.map((n, i) => <button key={n} class={`chip ${p.effort === i ? 'on' : ''}`} aria-pressed={p.effort === i} onClick={() => p.setEffort(p.effort === i ? undefined : i)}>{n}</button>)}</div>
    <label class="field notes" for="notes">Anything to remember?<textarea id="notes" rows={4} maxLength={2000} placeholder="Sleep, energy, aches, what to change next time" value={p.notes} onInput={(e) => p.setNotes(e.currentTarget.value)} /></label></>;
}

const SPANS: [Span, string, string][] = [['week', 'This week', 'Last week'], ['month', 'This month', 'Last month']];
/** A reminder of the last calendar week and month, shown before the user picks today's workout. */
export function LookBack({ all }: { all?(): void }) {
  const st = useStore(), on = SPANS.filter(([k]) => st.settings.remind[k]).map(([k, , name]) => ({ k, name, list: within(st.history, period(k, 1)) })).filter((x) => x.list.length);
  if (!on.length) return null;
  return <section class="back" aria-label="What you did before">{on.map(({ k, name, list }) => { const s = sum(list); return <div key={k}><h2>{name}</h2><p><b>{plural(s.workouts, 'workout')}</b>, {s.minutes} min{s.lb > 0 ? `, ${big(s.lb)} lb lifted` : ''}</p><ul>{list.slice(0, 3).map((e) => <li key={e.at}><span>{e.title}</span><time>{day(e.at)}</time></li>)}{list.length > 3 && <li><span>and {list.length - 3} more</span></li>}</ul></div>; })}{all && <button class="link" onClick={all}>See all progress</button>}</section>;
}

function Versus({ span }: { span: Span }) {
  const st = useStore(), [, a, b] = SPANS.find((x) => x[0] === span)!, now = sum(within(st.history, period(span, 0))), was = sum(within(st.history, period(span, 1))), g = gains(st.history, span).slice(0, 8), j = useMemo(() => journal(st), [st.plan, st.plans, st.booked, st.history]), kept = [0, 1].map((k) => { const [x, y] = period(span, k); return tally(j, isoDay(new Date(x)), isoDay(new Date(y))); });
  const row = (n: string, x: number, y: number) => <tr key={n}><th scope="row">{n}</th><td>{big(x)}</td><td>{big(y)}</td></tr>;
  return <><table class="versus"><thead><tr><td /><th scope="col">{a}</th><th scope="col">{b}</th></tr></thead><tbody>{row('Workouts', now.workouts, was.workouts)}{row('Minutes', now.minutes, was.minutes)}{row('Sets', now.sets, was.sets)}{row('Pounds lifted', now.lb, was.lb)}{row('Planned days skipped', kept[0].skipped, kept[1].skipped)}{row('Extra workouts', kept[0].extra, kept[1].extra)}</tbody></table>
    {g.length > 0 && <table class="versus bests"><thead><tr><th scope="col">Best set</th><th scope="col">{a}</th><th scope="col">{b}</th></tr></thead><tbody>{g.map((x) => <tr key={x.id}><th scope="row">{x.name}</th><td>{setText(x.now)}</td><td>{setText(x.was)}</td></tr>)}</tbody></table>}</>;
}
export function LogRow({ e, tag, remove }: { e: Entry; tag?: string; remove?: boolean }) {
  const [recap, setRecap] = useState(false), [open, setOpen] = useState(false), [sure, setSure] = useState(false), [edit, setEdit] = useState(false), [log, setLog] = useState(e.log ?? []), [notes, setNotes] = useState(e.notes ?? ''), [effort, setEffort] = useState(e.effort), lb = lifted(e.log);
  const save = () => { const p = { notes: notes.trim() || undefined, effort, ...(JSON.stringify(log) !== JSON.stringify(e.log ?? []) ? { log, mine: true } : {}) }; editEntry(e.at, p); share({ ...e, ...p }); setEdit(false); };
  return <li class="entry"><button class="open" aria-expanded={open} onClick={() => setOpen(!open)}><Plate focus={e.focus} /><span><b>{e.title}</b><small>{tag ? `${tag}. ` : ''}{FOCUS[e.focus].name}, {e.minutes} min{e.early ? ', ended early' : ''}{e.effort !== undefined ? `, ${EFFORT[e.effort].toLowerCase()}` : ''}{lb > 0 ? `, ${big(lb)} lb lifted` : ''}</small></span><time>{day(e.at)}</time></button>
    {open && <div class="more">{edit ? <><SetEditor log={log} change={setLog} /><Notes notes={notes} effort={effort} setNotes={setNotes} setEffort={setEffort} /><div class="row"><button class="btn solid" onClick={save}>Save</button><button class="btn" onClick={() => { setLog(e.log ?? []); setNotes(e.notes ?? ''); setEffort(e.effort); setEdit(false); }}>Cancel</button></div></>
      : <>{e.notes && <p class="said">{e.notes}</p>}{e.heart && <HeartSummary h={e.heart} />}{e.log?.length ? <><ul class="did">{e.log.filter((x) => BY_ID[x.id]).map((x) => <li key={x.id}><b>{nameOf(x.id, x.tool)}</b><span>{pack(x.sets)}</span></li>)}</ul><p class="note">{e.mine ? 'Entered by you.' : e.added ? 'Added afterwards, with the planned sets.' : 'Logged as planned.'}</p></> : <p class="note">This workout was saved before sets were logged.</p>}{recap && <Recap e={e} seed={e.at} />}<div class="row"><button class="btn" aria-expanded={recap} onClick={() => setRecap(!recap)}>{recap ? 'Hide summary' : 'Show summary'}</button><button class="btn" onClick={() => setEdit(true)}>Edit log and notes</button>{remove && (sure ? <button class="btn solid" onClick={() => removeEntry(e.at)}>Delete for good</button> : <button class="btn" onClick={() => setSure(true)}>Delete</button>)}</div></>}</div>}</li>;
}
/** "3 sets: 10 reps at 30 lb", or each set when they differ. */
const pack = (s: SetLog[]) => { const t = s.map(setText); return new Set(t).size === 1 ? `${plural(s.length, 'set')}: ${t[0]}` : t.join(', '); };

/** How close each target is. */
function Targets({ open }: { open(id: string): void }) {
  const st = useStore(), l = Object.entries(st.goals).filter(([id]) => BY_ID[id]);
  return <><h2>Your targets</h2>{l.length ? <ul class="targetlist">{l.map(([id, g]) => { const t = toward(BY_ID[id], g, st.history, st.saved[id]); return <li key={id}><button onClick={() => open(id)}><span><b>{nameOf(id, toolFor(BY_ID[id], inUse(st.settings.gear.sets)))}</b><small>{t.part >= 1 ? `Reached. ${t.have}` : t.have}</small></span><i role="progressbar" aria-label={`${BY_ID[id].name} target`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(t.part * 100)} class={t.part >= 1 ? 'hit' : ''}><u style={{ width: `${t.part * 100}%` }} /></i></button></li>; })}</ul> : <p class="note">Open any move under Moves to set a target weight or reps.</p>}</>;
}
/** The way in to the summaries, with last week's in one line. */
function Summaries({ open }: { open(k: Kind): void }) {
  const st = useStore(), s = useMemo(() => summarize(st, rangeOf('week', 1), 'week'), [st.history, st.plan]);
  return <section class="sumcard"><h2>Summaries</h2><p>{s.now.workouts ? `Last week: ${headline(s)}.` : 'Statistics, trends, charts and what to work on next.'}</p><div class="row"><button class="btn solid" onClick={() => open('week')}>Week</button><button class="btn" onClick={() => open('month')}>Month</button><button class="btn" onClick={() => open('own')}>Your own dates</button></div></section>;
}
export function Progress({ open, summary, body, sizes }: { open(id: string): void; summary(k: Kind): void; body(): void; sizes(): void }) {
  const st = useStore(), h = st.history, [span, setSpan] = useState<Span>('week'), [n, setN] = useState(12), now = new Date(), wk = (iso: string) => Math.round((period('week', 0, now)[0] - period('week', 0, new Date(iso))[0]) / 6048e5);
  const mins = Array.from({ length: 8 }, (_, i) => h.filter((e) => wk(e.at) === 7 - i).reduce((a, e) => a + e.minutes, 0)), max = Math.max(60, ...mins);
  if (!h.length) return <main class="page narrow"><h1>Your progress starts with one workout</h1><p class="lead">Finish a session and it shows up here with every set. Next week and next month, Repboard reminds you what you did.</p><Weight body={body} /><SizeCard open={sizes} /></main>;
  return <main class="page"><h1>{mins[7]} minutes this week</h1><div class="cols" aria-label="Minutes per week for eight weeks">{mins.map((v, i) => <div key={i}><b>{v || ''}</b><i style={{ height: `${(v / max) * 100}%` }} /><span>{i === 7 ? 'Now' : `${7 - i}w`}</span></div>)}</div>
    <Summaries open={summary} />
    <div class="two"><section><h2>Compared with before</h2><div class="chips"><button class={`chip ${span === 'week' ? 'on' : ''}`} aria-pressed={span === 'week'} onClick={() => setSpan('week')}>Week</button><button class={`chip ${span === 'month' ? 'on' : ''}`} aria-pressed={span === 'month'} onClick={() => setSpan('month')}>Month</button></div><Versus span={span} />
      <h2>Workouts</h2><ul class="log">{h.slice(0, n).map((e) => <LogRow key={e.at} e={e} />)}</ul>{h.length > n && <button class="btn" onClick={() => setN(n + 20)}>Show more</button>}</section>
      <aside><Weight body={body} /><SizeCard open={sizes} /><Targets open={open} /><h2>Your working weights</h2>{Object.keys(st.saved).length ? <ul class="log">{Object.entries(st.saved).map(([id, v]) => BY_ID[id] && <li key={id}><button class="openmove" onClick={() => open(id)}><b>{nameOf(id, toolFor(BY_ID[id], inUse(st.settings.gear.sets)))}</b><time>{v.v} {v.u}</time></button></li>)}</ul> : <p class="note">Rate your lifts after a workout, or set a starting weight, and they appear here.</p>}</aside></div></main>;
}

/** Body weight: the latest number, a line over time, and a way to add one by hand. */
function Weight({ body }: { body(): void }) {
  const st = useStore(), u = st.settings.bodyUnit, b = st.body, [v, setV] = useState(''), [all, setAll] = useState(false), shown = b.slice(0, 90).reverse(), old = b.find((x) => +new Date(b[0].at) - +new Date(x.at) >= 27 * 864e5), diff = old ? Math.round((fromKg(b[0].kg, u) - fromKg(old.kg, u)) * 10) / 10 : 0;
  const add = (e: Event) => { e.preventDefault(); const n = parseFloat(v); const kg = toKg(n, u); if (kg >= 20 && kg <= 400) { keep([{ at: new Date().toISOString(), kg, src: 'you' }]); setV(''); } };
  return <section class="weight"><h2>Body weight</h2>{b.length > 0 && <p class="now"><b>{fromKg(b[0].kg, u)}</b> {u}{b[0].fat ? `, ${b[0].fat}% body fat` : ''}<small>{day(b[0].at)}{old ? `. ${diff === 0 ? 'No change' : `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} ${u}`} since ${day(old.at)}` : ''}</small></p>}
    {shown.length > 1 && <Line pts={shown} u={u} />}
    {b.some((x) => x.fat || x.ohm || x.x || x.odd) && <button class="btn" onClick={body}>See body composition</button>}
    <form class="fields" onSubmit={add}><label class="field" for="bw">Add today’s weight ({u})<input id="bw" type="number" inputMode="decimal" min="1" step="0.1" value={v} onInput={(e) => setV(e.currentTarget.value)} /></label><button class="btn">Add</button></form>
    {b.length > 0 && <details open={all} onToggle={(e) => setAll((e.currentTarget as HTMLDetailsElement).open)}><summary>All weigh-ins</summary>{all && <ul class="log">{b.slice(0, 60).map((x) => <li key={x.at}><span><b>{fromKg(x.kg, u)} {u}</b><small>{from(x)}</small></span><time>{day(x.at)}</time><button class="ib" aria-label={`Remove ${day(x.at)}`} onClick={() => set({ body: b.filter((y) => y !== x) })}><Icon n="close" s={18} /></button></li>)}</ul>}</details>}
    <p class="note">{b.length ? '' : 'Type it in, or connect a scale in Settings.'}</p></section>;
}
const from = (x: Body) => ({ you: 'Typed in', file: 'From a file', openscale: 'From openScale', connect: 'From Health Connect' })[x.src] ?? x.src;
function Line({ pts, u }: { pts: Body[]; u: 'lb' | 'kg' }) {
  const [hit, setHit] = useState<number | null>(null), W = 320, H = 150, t = pts.map((p) => +new Date(p.at)), y = pts.map((p) => fromKg(p.kg, u)), lo = Math.floor(Math.min(...y) - 1), hi = Math.ceil(Math.max(...y) + 1), X = (i: number) => 34 + ((t[i] - t[0]) / Math.max(1, t[t.length - 1] - t[0])) * (W - 44), Y = (v: number) => 12 + (1 - (v - lo) / (hi - lo)) * (H - 36), k = hit ?? pts.length - 1;
  const near = (e: PointerEvent) => { const r = (e.currentTarget as SVGElement).getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W; let b = 0; pts.forEach((_, i) => { if (Math.abs(X(i) - x) < Math.abs(X(b) - x)) b = i; }); setHit(b); };
  return <svg class="line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Body weight from ${day(pts[0].at)} to ${day(pts[pts.length - 1].at)}, ${y[0]} to ${y[y.length - 1]} ${u}`} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setHit(null)}>
    {[lo, hi].map((v) => <g key={v}><line x1="34" x2={W - 10} y1={Y(v)} y2={Y(v)} class="grid" /><text x="28" y={Y(v) + 4} text-anchor="end">{v}</text></g>)}<text x="34" y={H - 4}>{day(pts[0].at)}</text><text x={W - 10} y={H - 4} text-anchor="end">{day(pts[pts.length - 1].at)}</text>
    {hit !== null && <line x1={X(k)} x2={X(k)} y1="12" y2={H - 24} class="grid" />}<path d={`M${pts.map((_, i) => `${X(i).toFixed(1)} ${Y(y[i]).toFixed(1)}`).join('L')}`} /><circle cx={X(k)} cy={Y(y[k])} r="4.5" />{hit !== null && <text class="tip" x={Math.min(W - 60, Math.max(70, X(k)))} y={Math.max(11, Y(y[k]) - 10)} text-anchor="middle">{y[k]} {u}, {day(pts[k].at)}</text>}</svg>;
}

/** Settings for logging, reminders, scales and health apps. */
export function TrackSettings() {
  const st = useStore(), s = st.settings, r = s.remind, h = s.health, hs = useHealth(), put = (p: Partial<typeof h>) => setSettings({ health: { ...h, ...p } });
  useEffect(() => { if (canHealth) check(); }, []);
  return <><h2>Workout log</h2><div class="goals two2" role="radiogroup" aria-label="Logging">{LOGS.map(([k, n, t]) => <button key={k} role="radio" aria-checked={s.logAs === k} class={s.logAs === k ? 'on' : ''} onClick={() => setSettings({ logAs: k })}><b>{n}</b><span>{t}</span></button>)}</div>
    <h3>Remind me what I did</h3><Switch id="r-week" on={r.week} set={(v) => setSettings({ remind: { ...r, week: v } })} label="Last week" sub="Shown before and during each exercise" /><Switch id="r-month" on={r.month} set={(v) => setSettings({ remind: { ...r, month: v } })} label="Last month" sub="Shown before and during each exercise" />
    <h3>Next time</h3><Switch id="grow" on={s.grow} set={(v) => setSettings({ grow: v })} label="Suggest my next weight or reps" sub="After each workout, from what you did and how it felt" />
    <h2>After each workout</h2><RecapOptionsList />
    <AlertSettings />
    <HeartSettings />
    <h2>Scales and health apps</h2><h3>Body weight in</h3><div class="chips">{(['lb', 'kg'] as const).map((u) => <button key={u} class={`chip ${s.bodyUnit === u ? 'on' : ''}`} aria-pressed={s.bodyUnit === u} onClick={() => setSettings({ bodyUnit: u })}>{u === 'lb' ? 'Pounds' : 'Kilograms'}</button>)}</div>
    {canHealth ? <><h3>openScale</h3>{hs.scale === 'ok' ? <><p class="note">Pick which openScale user is you. Weigh-ins from your scale then appear in Progress.</p><div class="chips">{hs.users.map((x) => <button key={x.id} class={`chip ${h.scale === x.id ? 'on' : ''}`} aria-pressed={h.scale === x.id} onClick={() => { put({ scale: h.scale === x.id ? '' : x.id }); pull(); }}>{x.name}</button>)}</div>{!hs.users.length && <p class="note">Open openScale and create a user first.</p>}</>
        : hs.scale === 'ask' ? <button class="btn solid" onClick={askScale}>Connect openScale</button> : <p class="note">{hs.scale === 'old' ? 'Update openScale to 3.1.3 or newer, then come back.' : <>openScale is not on this phone. It is a free app that reads many Bluetooth scales. <a href="https://github.com/oliexdev/openScale" target="_blank" rel="noreferrer">Get openScale</a></>}</p>}
      <h3>Health Connect</h3>{hs.connect === 'ok' ? <><Switch id="h-read" on={h.read && hs.canRead} set={(v) => { put({ read: v }); if (v && !hs.canRead) askConnect(true, false); else pull(); }} label="Read my weight and body fat" /><Switch id="h-write" on={h.write && hs.canWrite} set={(v) => { put({ write: v }); if (v && !(hs.canWrite && hs.canBurn)) askConnect(false, true); }} label="Save my workouts there" sub="With an estimate of the calories" /><Switch id="h-heart" on={h.heart && hs.canHeart} set={(v) => { put({ heart: v }); if (v && !hs.canHeart) askHeart(); else pull(); }} label="Add heart rate to finished workouts" sub="For Fitbit Sense 2 and other watches that cannot share live" />{h.heart && <label class="field own">Your age, for zones<input type="number" inputMode="numeric" min="8" max="100" value={h.age ?? ''} onChange={(e) => { const n = Math.round(parseFloat(e.currentTarget.value)); put({ age: n >= 8 && n <= 100 ? n : undefined }); }} /></label>}{h.write && hs.canWrite && !hs.canBurn && <p class="warn">Food apps such as MyFitnessPal need the calories too. <button class="link" onClick={() => askConnect(false, true)}>Allow calories</button></p>}{h.write && !st.body.length && <p class="note">Add your weight under Progress so workouts can be sent with calories.</p>}<Switch id="h-others" on={!!h.others && hs.canOthers} set={(v) => { put({ others: v }); if (v && !hs.canOthers) askMore('others'); else pull(); }} label="Bring in workouts from other apps" sub="Runs, rides and more from Gadgetbridge, watches and other trackers" /><Switch id="h-weigh" on={!!h.weigh && hs.canWeigh} set={(v) => { put({ weigh: v }); if (v && !hs.canWeigh) askMore('weigh'); else if (v) sendWeight(st.body.filter((b) => Date.now() - +new Date(b.at) < 30 * 864e5)); }} label="Share my weigh-ins" sub="Weight and body fat, also from openScale" /><Switch id="h-meals" on={s.eat.on && !!h.meals && hs.canMeals} set={(v) => { setSettings({ health: { ...h, meals: v }, ...(v ? { eat: { ...s.eat, on: true } } : {}) }); if (v) pullMeals(true); }} label="Read my meals" sub={`From MyFitnessPal and other food apps${s.eat.on ? '' : '. Turns on food tracking'}`} />{s.eat.on && <><Switch id="h-feed" on={!!h.feed && hs.canFeed} set={(v) => { put({ feed: v }); if (v && !hs.canFeed) askMore('feed'); }} label="Share foods I log here" /></>}<p class="note">MyFitnessPal, Gadgetbridge, openScale sync, Google Health, Health Sync, Samsung Health and many scale apps share through Health Connect. Turn on Health Connect inside each of those apps too.</p></>
        : <p class="note">{hs.connect === 'update' ? 'Install or update Health Connect from the Play Store, then come back.' : 'This phone does not support Health Connect. It needs Android 9 or newer.'}</p>}
      {(h.scale || h.read || h.heart || h.others || h.meals) && <button class="btn" onClick={pull}>Sync now</button>}</> : <p class="note">openScale, Health Connect, Google Health and Health Sync connect through the Repboard Android app. Here you can bring in a file instead.</p>}
    <h3>Import a file</h3><p class="note">Use a CSV export from openScale or any scale app with date and weight columns.</p><label class="btn file" for="csv">Choose a file<input id="csv" type="file" accept=".csv,text/csv,text/plain" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) void importFile(f); e.currentTarget.value = ''; }} /></label>{hs.note && <p class="warn" role="status">{hs.note}</p>}</>;
}

/** Notifications on planned days, and when a summary is ready. */
function AlertSettings() {
  const st = useStore(), a = st.settings.alerts, x = useAlerts(), put = (p: Partial<typeof a>) => setSettings({ alerts: { ...a, ...p } }), plans = !!st.plan || st.booked.some((b) => !b.done);
  if (!canAlert) return <><h2>Workout reminders</h2><p class="note">Reminders work in the Repboard app for Android, Windows and Linux.</p></>;
  const all = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [text, setNew] = useState(''), addOwn = () => { if (!text.trim()) return; put({ own: [...a.own, { id: Math.random().toString(36).slice(2, 10), text: text.trim().slice(0, 80), at: '12:00', days: [0, 1, 2, 3, 4, 5, 6] }].slice(0, 20) }); setNew(''); if (x.state !== 'ok') void askAlerts(); };
  return <><h2>Workout reminders</h2><Switch id="a-on" on={a.on} set={(v) => { put({ on: v }); if (v && x.state !== 'ok') void askAlerts(); }} label="Remind me on planned days" sub={plans ? 'From your plan and the workouts you booked' : 'Make a plan in Journal first'} />
    {a.on && <>{x.state !== 'ok' && <p class="warn">{x.state === 'no' ? 'Notifications are blocked. Allow them for Repboard in your device’s settings.' : 'Repboard needs permission to send notifications.'} {x.state === 'ask' && <button class="link" onClick={() => void askAlerts()}>Allow notifications</button>}</p>}
      <label class="field own" for="a-at">Workout time<input id="a-at" type="time" value={a.at} onChange={(e) => { if (/^\d\d:\d\d$/.test(e.currentTarget.value)) put({ at: e.currentTarget.value }); }} /></label>
      <h3>Remind me</h3><div class="chips" role="radiogroup" aria-label="Remind me">{([[0, 'At that time'], [15, '15 min before'], [30, '30 min before'], [60, '1 hour before'], [120, '2 hours before']] as const).map(([k, n]) => <button key={k} role="radio" aria-checked={a.before === k} class={`chip ${a.before === k ? 'on' : ''}`} onClick={() => put({ before: k })}>{n}</button>)}</div>
      <details class="tune" open={Object.keys(a.days).length > 0}><summary><b>Other times on some days</b><span>Such as mornings at the weekend</span></summary><div class="fields two">{all.map((n, i) => <label class="field" key={n}>{n}<input type="time" value={a.days[i] ?? a.at} onChange={(e) => { const v = e.currentTarget.value, days = { ...a.days }; if (v && v !== a.at) days[i] = v; else delete days[i]; put({ days }); }} /></label>)}</div></details>
      <Switch id="a-late" on={a.late} set={(v) => put({ late: v })} label="Ask again at 8:30 in the evening" sub="Only when the workout is not done yet" /><Switch id="a-week" on={a.week} set={(v) => put({ week: v })} label="Weekly summary" sub="Monday at 9 in the morning" /><Switch id="a-month" on={a.month} set={(v) => put({ month: v })} label="Monthly summary" sub="On the first, at 9:05 in the morning" />
      {x.next && x.state === 'ok' && <p class="note">Next: {new Date(x.next.at).toLocaleString(undefined, { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. {x.next.title}.</p>}{needsOpen && <p class="note">On this device, reminders appear while Repboard is open. The Android app sends them even when it is closed.</p>}</>}
    <h3>Weigh in and measure</h3><div class="chips" role="radiogroup" aria-label="Weigh in and measure">{([['off', 'No reminder'], ['week', 'Every Monday'], ['month', 'Every month']] as const).map(([k, n]) => <button key={k} role="radio" aria-checked={a.body === k} class={`chip ${a.body === k ? 'on' : ''}`} onClick={() => { put({ body: k }); if (k !== 'off' && x.state !== 'ok') void askAlerts(); }}>{n}</button>)}</div>{a.body !== 'off' && <p class="note">At 8 in the morning{a.body === 'month' ? ', on the first' : ''}.</p>}
    <h3>Your own reminders</h3>{a.own.length > 0 && <ul class="log owns">{a.own.map((p) => { const ch = (q: Partial<typeof p>) => put({ own: a.own.map((o) => (o.id === p.id ? { ...o, ...q } : o)) }); return <li key={p.id}><span><b>{p.text}</b><div class="days">{all.map((n, i) => <button key={n} aria-label={n} aria-pressed={p.days.includes(i)} class={p.days.includes(i) ? 'on' : ''} onClick={() => ch({ days: p.days.includes(i) ? p.days.filter((z) => z !== i) : [...p.days, i].sort() })}>{n[0]}</button>)}</div></span><input type="time" aria-label={`Time for ${p.text}`} value={p.at} onChange={(e) => { if (/^\d\d:\d\d$/.test(e.currentTarget.value)) ch({ at: e.currentTarget.value }); }} /><button class="ib" aria-label={`Remove ${p.text}`} onClick={() => put({ own: a.own.filter((o) => o.id !== p.id) })}><Icon n="close" s={18} /></button></li>; })}</ul>}
    <form class="fields" onSubmit={(e) => { e.preventDefault(); addOwn(); }}><label class="field wide">New reminder<input type="text" maxLength={80} value={text} placeholder="Drink water, stretch, pack your gym bag" onInput={(e) => setNew(e.currentTarget.value)} /></label><button class="btn" disabled={!text.trim() || a.own.length >= 20}>Add</button></form></>;
}
