import { goalOf } from './food.tsx';
import { REASONS } from '../engine/journal.ts';
import { useMemo, useRef, useState } from 'preact/hooks';
import { nameOf } from '../data/exercises.ts';
import { afterTraining, links, MEASURES, missing, steps, TRAINING, weekly, type Link, type Measure } from '../engine/body.ts';
import { FOCUS, type Focus } from '../engine/generate.ts';
import { EFFORT, fromKg, setText } from '../engine/log.ts';
import { pathOhm } from '../engine/metrics.ts';
import { fromIso, isoDay } from '../engine/plan.ts';
import { daysIn, headline, rangeOf, summarize, type Kind, type Range, type Tip } from '../engine/summary.ts';
import { HEART } from '../pulse.ts';
import { profiles, setDraft, useStore } from '../store.ts';
import { newSeed } from './build.tsx';
import { Columns, Dots, Trend } from './charts.tsx';
import { save } from './data.tsx';
import { plural } from './env.ts';
import { Icon } from './icons.tsx';
import { MUSCLES } from './pages.tsx';

const big = (n: number) => Math.round(n).toLocaleString(), ORDER: Focus[] = ['hiit', 'strength', 'lean', 'abs', 'cardio', 'tempo', 'mobility', 'recovery'], KINDS: [Kind, string][] = [['week', 'Week'], ['month', 'Month'], ['own', 'Your own dates']];
const day = (iso: string, year = false) => fromIso(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}) }), last = (r: Range) => { const d = fromIso(r.to); d.setDate(d.getDate() - 1); return isoDay(d); };
export const rangeName = (r: Range, k: Kind) => (k === 'month' ? fromIso(r.from).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : `${day(r.from)} to ${day(last(r), r.from.slice(0, 4) !== isoDay(new Date()).slice(0, 4))}`);
const move = (iso: string, n: number) => { const d = fromIso(iso); return isoDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };

function Tile({ v, label, now, was, unit = '', shown = true }: { v: string; label: string; now?: number; was?: number; unit?: string; shown?: boolean }) {
  const d = now !== undefined && was !== undefined && shown ? Math.round(now - was) : undefined;
  return <div class="tile"><dt>{label}</dt><dd>{v}</dd>{d !== undefined && <small>{d === 0 ? 'Same as before' : `${d > 0 ? '+' : '−'}${big(Math.abs(d))}${unit} on before`}</small>}</div>;
}
const lose: Record<Link['state'], string> = { soon: '', none: 'No link so far', maybe: 'A possible link', clear: 'A clear link' };
/** What the numbers say, without claiming that one causes the other. */
function said(l: Link, u: 'lb' | 'kg') {
  const m = MEASURES[l.m], tr = TRAINING[l.tr].name, amt = (v: number) => { const x = m.mass ? fromKg(Math.abs(v), u) : Math.round(Math.abs(v)), n = m.mass ? Math.round((u === 'lb' ? Math.abs(v) * 2.20462 : Math.abs(v)) * 100) / 100 : x; return n === 0 ? 'held steady' : `${v > 0 ? 'rose' : 'fell'} ${n} ${m.mass ? u : 'ohms'} a week`; };
  if (l.state === 'soon') return `${m.name} and ${tr}: ${missing(l) ? `about ${plural(missing(l) * 2, 'more week')} of regular weigh-ins` : 'more varied training weeks'} to go before this can be compared.`;
  if (l.state === 'none') return `${m.name} has not clearly followed your ${tr}.`;
  return `With more ${tr}, your ${m.name.toLowerCase()} ${amt(l.more)}. With fewer, it ${amt(l.less)}.`;
}
function BodyLinks() {
  const st = useStore(), u = st.settings.bodyUnit, l = useMemo(() => links(st.body, st.history), [st.body, st.history]), body = useMemo(() => pathOhm(st.body), [st.body]), wet = useMemo(() => afterTraining(st.body, st.history), [st.body, st.history]), has = (Object.keys(MEASURES) as Measure[]).filter((m) => m !== 'kg').map((m) => ({ m, pts: weekly(body, m) })).filter((x) => x.pts.length > 1);
  if (!has.length) return null;
  const tones: Record<string, string> = { fat: 'var(--c-lean)', lean: 'var(--c-strength)', muscle: 'var(--c-abs)', ohm: 'var(--c-cardio)' }, text = (m: Measure) => (v: number) => (MEASURES[m].mass ? `${fromKg(v, u)} ${u}` : `${Math.round(v)} ohms`), strong = l.filter((x) => x.state === 'clear' || x.state === 'maybe').slice(0, 2);
  return <section><h2>Body composition and training</h2><p class="note">Everything your scale has shared so far, one middle value a week.</p>
    <div class="multiples">{has.map(({ m, pts }) => <figure key={m}><figcaption><b>{MEASURES[m].name}</b><span>{text(m)(pts[pts.length - 1].v)}</span></figcaption><Trend pts={pts} label={MEASURES[m].name} text={text(m)} color={tones[m]} /></figure>)}</div>
    <h3>Does it follow your training?</h3><ul class="links">{l.map((x) => <li key={x.m + x.tr}>{x.state !== 'soon' && <b>{lose[x.state]}</b>}<span>{said(x, u)}</span></li>)}</ul>
    {has.some((x) => x.m === 'ohm') && <p class="note">Impedance usually falls as muscle and body water go up.</p>}{strong.map((x) => <figure class="spot" key={x.m + x.tr}><figcaption><b>{MEASURES[x.m].name} and {TRAINING[x.tr].name}</b><span>{x.n} stretches of two weeks</span></figcaption><Dots pts={steps(body, st.history, x.m, x.tr).map((p) => ({ x: p.train, y: p.change }))} x={TRAINING[x.tr].name} y={MEASURES[x.m].name} color={tones[x.m]} /></figure>)}
    {wet && <p class="note">{Math.abs(wet.ohm) >= 3 ? `Within 12 hours of a workout, your impedance reads about ${Math.abs(wet.ohm)} ohms ${wet.ohm > 0 ? 'higher' : 'lower'}. That is mostly water, not muscle or fat.` : 'Weighing in after a workout does not seem to shift your impedance.'}</p>}
    <p class="note">Scales estimate fat and muscle from impedance, which also shifts with water, food and sleep. Weigh in at the same time of day for the best comparison. A link shows that two things move together, not that one causes the other.</p></section>;
}

export function SummaryPage({ back, build, first = 'week' }: { back(): void; build(): void; first?: Kind }) {
  const st = useStore(), today = isoDay(new Date()), [kind, setKind] = useState<Kind>(first), [n, setN] = useState(0), [own, setOwn] = useState<Range>(() => ({ from: move(today, -89), to: move(today, 1) })), [note, setNote] = useState(''), page = useRef<HTMLElement>(null);
  const range = kind === 'own' ? own : rangeOf(kind, n), s = useMemo(() => summarize({ ...st, food: st.settings.eat.on ? st.food : [], goal: goalOf(st) }, range, kind), [st.food, st.settings, st.history, st.body, st.plan, st.plans, st.booked, range.from, range.to, kind]), u = st.settings.bodyUnit, name = rangeName(range, kind), some = s.now.workouts > 0, beats = s.heart.reduce((a, b) => a + b, 0), used = ORDER.filter((f) => s.focus.some((x) => x[0] === f)), top = Math.max(15, ...s.muscles.map((m) => m[1]));
  const go = (t: Tip) => { setDraft({ focus: t.go!.focus, area: t.go!.area ?? 'full', parts: t.go!.parts ?? [], minutes: t.go!.minutes ?? st.draft.minutes, format: 'auto', seed: newSeed() }); build(); };
  const pick = (k: Kind) => { setKind(k); setN(0); setNote(''); };
  /** The page as one file that opens in any browser and prints well. */
  const file = async () => {
    const copy = page.current!.cloneNode(true) as HTMLElement; copy.querySelectorAll('.noprint,.ctip').forEach((e) => e.remove()); copy.querySelectorAll('details').forEach((d) => { d.open = true; });
    const css = [...document.styleSheets].flatMap((x) => { try { return [...x.cssRules].filter((r) => !(r instanceof CSSFontFaceRule)).map((r) => r.cssText); } catch { return []; } }).join('\n').replace(/<\/style/gi, ''), who = profiles().list.find((p) => p.id === profiles().active)!.name, t = document.createElement('title'); t.textContent = `Repboard summary, ${name}`;
    const h = document.createElement('p'); h.className = 'note'; h.textContent = `${who === 'My profile' ? '' : `${who}. `}Made with Repboard on ${new Date().toLocaleDateString()}.`; copy.append(h);
    setNote(await save(`repboard-summary-${range.from}.html`, 'text/html', `<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">${t.outerHTML}<style>${css}</style></head><body>${copy.outerHTML}</body></html>`));
  };
  return <main class="page summary" ref={page}><button class="link noprint" onClick={back}>Back to progress</button><h1>{name}</h1><p class="lead">{headline(s)}{s.running && kind !== 'own' ? ', so far.' : '.'}</p>
    <div class="period noprint"><div class="chips" role="group" aria-label="Period">{KINDS.map(([k, t]) => <button key={k} class={`chip ${kind === k ? 'on' : ''}`} aria-pressed={kind === k} onClick={() => pick(k)}>{t}</button>)}</div>
      {kind === 'own' ? <div class="fields"><label class="field">From<input type="date" value={own.from} max={last(own)} onChange={(e) => { const v = e.currentTarget.value; if (/^\d{4}-\d\d-\d\d$/.test(v) && v < own.to) setOwn({ ...own, from: v }); }} /></label><label class="field">To<input type="date" value={last(own)} min={own.from} max={today} onChange={(e) => { const v = e.currentTarget.value; if (/^\d{4}-\d\d-\d\d$/.test(v) && v >= own.from) setOwn({ ...own, to: move(v, 1) }); }} /></label></div>
        : <div class="row"><button class="btn" onClick={() => setN(n + 1)}>{kind === 'week' ? 'Week before' : 'Month before'}</button><button class="btn" disabled={!n} onClick={() => setN(n - 1)}>{kind === 'week' ? 'Week after' : 'Month after'}</button></div>}</div>
    <section class="coachtips"><h2>What to do next</h2><ul>{s.tips.map((t) => <li key={t.title} class={t.good ? 'good' : ''}><Icon n={t.good ? 'check' : 'plus'} /><div><b>{t.title}</b><p>{t.text}</p>{t.go && <button class="btn noprint" onClick={() => go(t)}>Build this workout</button>}</div></li>)}</ul></section>
    {some && <><section><h2>The numbers</h2><dl class="tiles"><Tile label="Workouts" v={String(s.now.workouts)} now={s.now.workouts} was={s.was.workouts} /><Tile label="Minutes" v={big(s.now.minutes)} now={s.now.minutes} was={s.was.minutes} /><Tile label="Sets" v={big(s.now.sets)} now={s.now.sets} was={s.was.sets} />{(s.now.lb > 0 || s.was.lb > 0) && <Tile label="Pounds lifted" v={big(s.now.lb)} now={s.now.lb} was={s.was.lb} />}<Tile label="Days trained" v={`${s.days} of ${Math.round(s.weeks * 7)}`} />{s.tally.done + s.tally.skipped > 0 && <Tile label="Planned days done" v={`${s.tally.done} of ${s.tally.done + s.tally.skipped}`} />}{s.ill > 0 && <Tile label="While ill or recovering" v={plural(s.ill, 'workout')} />}{s.effort !== undefined && <Tile label="Usual effort" v={EFFORT[Math.round(s.effort)]} />}{s.change.kg !== undefined && <Tile label="Body weight" v={`${s.change.kg > 0 ? '+' : s.change.kg < 0 ? '−' : ''}${fromKg(Math.abs(s.change.kg), u)} ${u}`} />}</dl>
      <p class="note">Compared with {day(s.prev.from)} to {day(last(s.prev))}{s.running ? ', the same number of days' : ''}.</p></section>
    {s.food && <section><h2>Food</h2><dl class="tiles"><Tile label="Calories a day" v={big(s.food.avg.k)} /><Tile label="Protein a day" v={`${s.food.avg.p} g`} /><Tile label="Carbs a day" v={`${s.food.avg.c} g`} /><Tile label="Fat a day" v={`${s.food.avg.f} g`} /></dl><Columns label="Calories a day" unit="kcal" tone="var(--c-lean)" data={s.bars.map((b, i) => ({ label: b.label, name: daysIn(b) > 1 ? `${day(b.from)} to ${day(last(b))}` : day(b.from), parts: [{ key: 'k', name: '', v: s.food!.bars[i].k }] }))} /><p class="note">Averages over the {plural(s.food.days, 'day')} with food logged{s.food.goal ? `. Your target is ${big(s.food.goal.k)} kcal and ${Math.round(s.food.goal.p)} g protein, before workouts` : ''}.</p></section>}
    {s.why.length > 0 && <section><h2>Why days were skipped</h2><ul class="log">{s.why.map(([k, n]) => <li key={k}><span><b>{REASONS[k]}</b><small>{plural(n, 'day')}</small></span></li>)}</ul></section>}
    <section><h2>Minutes by workout type</h2>{used.length > 1 && <ul class="legend">{used.map((f) => <li key={f}><i class={`key f-${f}`} />{FOCUS[f].name}</li>)}</ul>}<Columns label="Minutes by workout type" unit="minutes" data={s.bars.map((b) => ({ label: b.label, name: daysIn(b) > 1 ? `${day(b.from)} to ${day(last(b))}` : day(b.from), parts: used.map((f) => ({ key: f, name: FOCUS[f].name, v: b.minutes[f] ?? 0 })) }))} /></section>
    {s.bars.some((b) => b.sets) && <section><h2>{s.now.lb > 0 ? 'Pounds lifted' : 'Sets done'}</h2><Columns label={s.now.lb > 0 ? 'Pounds lifted' : 'Sets done'} unit={s.now.lb > 0 ? 'lb' : 'sets'} tone="var(--c-strength)" data={s.bars.map((b) => ({ label: b.label, name: daysIn(b) > 1 ? `${day(b.from)} to ${day(last(b))}` : day(b.from), parts: [{ key: 'v', name: '', v: s.now.lb > 0 ? b.lb : b.sets }] }))} /></section>}
    {s.muscles.length > 0 && <section><h2>Sets a week for each muscle</h2><div class="musc" role="table">{s.muscles.map(([m, v]) => <div role="row" key={m}><span role="rowheader">{MUSCLES[m]}</span><div role="cell" aria-label={`${v} sets`}><i style={{ width: `${(v / top) * 100}%` }} /><u style={{ left: `${(10 / top) * 100}%` }} /></div><b aria-hidden="true">{v}</b></div>)}</div><p class="note">The dashed line marks 10 sets, where muscle growth gets steadier. Helping muscles count half.</p></section>}
    {s.rises.length > 0 && <section><h2>Strength</h2><p class="note">Estimated heaviest single lift, worked out from your sets.</p><div class="multiples">{s.rises.map((r) => { const d = Math.round(r.last - r.first); return <figure key={r.id}><figcaption><b>{r.name}</b><span>{big(r.last)} lb{d ? `, ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}` : ', steady'}</span></figcaption><Trend pts={r.pts} label={r.name} text={(v) => `${Math.round(v)} lb`} color="var(--c-strength)" height={96} /></figure>; })}</div></section>}
    {s.bests.length > 0 && <section><h2>Personal bests</h2><ul class="log">{s.bests.map((b) => <li key={b.id}><Icon n="check" /><span><b>{nameOf(b.id)}</b><small>{setText(b.set)}</small></span></li>)}</ul></section>}
    {beats > 0 && <section><h2>Heart rate zones</h2><div class="zones" role="img" aria-label={HEART.map((z, i) => `${z.name} ${Math.round((s.heart[i] / beats) * 100)}%`).join(', ')}>{HEART.map((z, i) => s.heart[i] > 0 && <i key={z.name} title={`${z.name}: ${Math.round(s.heart[i] / 60)} min`} style={{ flexGrow: s.heart[i], background: z.color }}>{s.heart[i] / beats > 0.12 ? `${Math.round((s.heart[i] / beats) * 100)}%` : ''}</i>)}</div><ul class="legend">{HEART.map((z, i) => <li key={z.name}><i class="key" style={{ background: z.color }} />{z.name}, {Math.round(s.heart[i] / 60)} min</li>)}</ul></section>}</>}
    {s.body.length > 1 && <section><h2>Body weight</h2><Trend pts={s.body} label="Body weight" text={(v) => `${fromKg(v, u)} ${u}`} color="var(--c-strength)" height={150} />{s.change.fat !== undefined && s.change.lean !== undefined && <p class="note">Fat {s.change.fat <= 0 ? 'down' : 'up'} {fromKg(Math.abs(s.change.fat), u)} {u}, lean mass {s.change.lean < 0 ? 'down' : 'up'} {fromKg(Math.abs(s.change.lean), u)} {u}, by your scale’s estimate.</p>}</section>}
    <BodyLinks />
    {some && <details class="table"><summary>Show the numbers in a table</summary><div class="wide"><table class="versus"><thead><tr><th scope="col">From</th>{used.map((f) => <th key={f} scope="col">{FOCUS[f].name}, min</th>)}<th scope="col">Sets</th><th scope="col">Lifted, lb</th></tr></thead><tbody>{s.bars.map((b) => <tr key={b.from}><th scope="row">{day(b.from)}</th>{used.map((f) => <td key={f}>{b.minutes[f] ?? 0}</td>)}<td>{b.sets}</td><td>{big(b.lb)}</td></tr>)}</tbody></table></div></details>}
    <div class="row pad noprint"><button class="btn solid" onClick={() => void file()}>Save this summary</button></div>{note && <p class="note noprint" role="status">{note}</p>}<p class="note noprint">It saves as a web page that you can open, print or send.</p></main>;
}
