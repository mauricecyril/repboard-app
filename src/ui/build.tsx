import { Feeling } from './able.tsx';
import { plain } from '../engine/able.ts';
import { SafetyNote } from './safety.tsx';
import { useMemo, useState } from 'preact/hooks';
import { BY_ID, nameOf } from '../data/exercises.ts';
import { AIMED, AREAS, AUTO, Builder, FOCUS, FORMATS, generate, PARTS, swapExercise, type Area, type Focus, type Part, type Tune, type Workout } from '../engine/generate.ts';
import { hasRide, inUse, isRide, ownedWeights, RIDE, setName, type GearSet, type Kit, type Ride, type Tool } from '../engine/weights.ts';
import { request, setDraft, setSettings, useStore } from '../store.ts';
import { figureFor } from '../coach/figure.ts';
import { Coach, Thumb } from './coach.tsx';
import { fmt, isTv } from './env.ts';
import { printThis } from './print.tsx';
import { Icon } from './icons.tsx';
import { goalText, weightText } from './player.tsx';
import { pastText } from '../engine/log.ts';
import { soreText } from '../engine/joints.ts';
import { code } from '../engine/tempo.ts';
import { tipsFor } from '../engine/tips.ts';
import { goalLine } from './targets.tsx';
import { DaySheet } from './journal.tsx';
import { fromWorkout, type Custom } from '../engine/custom.ts';
import { TempoPanel } from './pace.tsx';
import { LookBack } from './track.tsx';

export const PLATE: Record<Focus, string> = { hiit: 'red', strength: 'blue', cardio: 'orange', lean: 'yellow', abs: 'green', tempo: 'teal', mobility: 'white', recovery: 'plum' };
export const newSeed = () => Math.floor(Math.random() * 1e9);
export const setRange = (s: GearSet) => { const o = ownedWeights(s); return o.length ? `${o[0]}${o.length > 1 ? ` to ${o[o.length - 1]}` : ''} ${s.unit}` : 'No weights yet'; };
const KITS: [Kit, string][] = [['all', 'Everything I own'], ['db', 'Dumbbells'], ['kb', 'Kettlebells'], ['bb', 'Barbell'], ['gym', 'Machines'], ['bw', 'Bodyweight'], ...(Object.entries(RIDE) as [Ride, string][])];
/** A bumper plate seen face on. */
export const Plate = ({ focus }: { focus: Focus }) => <svg viewBox="0 0 64 64" class={`plate p-${PLATE[focus]}`} aria-hidden="true"><circle cx="32" cy="32" r="31" class="rim" /><circle cx="32" cy="32" r="24" class="groove" /><circle cx="32" cy="32" r="11" class="hub" /><circle cx="32" cy="32" r="5" class="hole" /></svg>;

/** Every block with its exercises, targets and swap buttons. */
export function Lineup({ w, onSwap, onOpen }: { w: Workout; onSwap?(id: string): void; onOpen?(id: string, tool?: Tool): void }) {
  const st = useStore(), figure = figureFor(st.settings, w.id);
  return <div class="lineup">{w.blocks.map((b, i) => {
    const seen = new Map<string, (typeof w.segments)[0]>(); let sec = 0;
    for (const s of w.segments) if (s.block === i) { sec += s.sec; if (s.ex && !seen.has(s.ex)) seen.set(s.ex, s); }
    return <section key={i} class={`blk k-${b.kind}`}><h3>{b.name}<small>{b.detail}</small><time>{fmt(sec)}</time></h3><ul>{[...seen.values()].map((s) => <li key={s.ex}>
      <button class="move" onClick={() => onOpen?.(s.ex!, s.tool)}><Thumb id={s.ex!} figure={figure} tool={s.tool} seat={s.seat} /><span class="mv"><b>{nameOf(s.ex!, s.tool, s.seat)}</b><span>{goalText(s)}{s.side ? `, ${s.side.toLowerCase()}` : ''}{s.tempo ? `, ${code(s.tempo)} tempo` : ''}{s.weight !== undefined ? <em>{weightText(s)}{s.plates ? `, ${s.plates}` : ''}</em> : ''}</span>{b.kind === 'main' && (() => { const p = [goalLine(st.goals[s.ex!]), pastText(st.history, s.ex!, st.settings.remind)].filter(Boolean).join('. '); return p && <small>{p}</small>; })()}{st.settings.tips.lineup && b.kind === 'main' && (() => { const t = tipsFor(BY_ID[s.ex!], s.tool, s.seat); return <small class="tip">{t[0].text}. Avoid: {t.find((x) => x.kind === 'avoid')!.text.toLowerCase()}.</small>; })()}</span></button>
      {onSwap && b.kind === 'main' && <button class="ib swap" onClick={() => onSwap(s.ex!)} aria-label={`Swap ${BY_ID[s.ex!].name}`}><Icon n="swap" s={20} /></button>}
    </li>)}</ul></section>;
  })}</div>;
}

export function Build({ start, open, settings, progress, day, added, custom }: { /** Opens this workout in the builder. */ custom(c: Custom): void; /** The day this workout is for, when it came from the journal. */ day?: string; added(date: string): void; start(w: Workout): void; open(id: string, tool?: Tool): void; settings(): void; progress(): void }) {
  const st = useStore(), { draft: d, settings: s } = st, [swaps, setSwaps] = useState<{ key: string; list: [string, number][] }>({ key: '', list: [] });
  const moves: Kit[] = d.focus === 'cardio' || d.focus === 'hiit' || d.focus === 'lean' ? (Object.keys(RIDE) as Ride[]).filter((k) => hasRide(s.gear, k) && !(k === 'rope' && s.lowImpact)) : [];
  const have = (['db', 'kb', 'bb', 'gym'] as Kit[]).filter((k) => inUse(s.gear.sets, k).length), kit: Kit = d.kit === 'all' || d.kit === 'bw' || have.includes(d.kit) || moves.includes(d.kit) ? d.kit : 'all', req = { ...request(kit), ...d }, key = JSON.stringify([d, s.level, s.lowImpact, s.noFloor, s.onlyGear, s.gear, s.tune, s.start, s.sore, s.able, s.ill, s.skills, st.extra, st.saved, st.goals, st.history.length]);
  const w = useMemo(() => { let x = generate(req); if (swaps.key === key) for (const [id, n] of swaps.list) x = swapExercise(x, id, req, n); return x; }, [key, swaps]);
  const calm = d.focus === 'mobility' || d.focus === 'recovery', geared = useMemo(() => s.onlyGear && new Builder(req).geared, [key]);
  const [when, setWhen] = useState(false);
  const main = w.segments.find((x) => x.kind === 'work' && x.ex) ?? w.segments.find((x) => x.ex)!, hero = BY_ID[main.ex!];
  const swap = (id: string) => setSwaps((p) => ({ key, list: [...(p.key === key ? p.list : []), [id, (p.key === key ? p.list.length : 0) + 1]] }));
  const fresh = (p: Partial<typeof d>) => setDraft({ ...p, seed: newSeed() });
  const hasArea = d.focus === 'strength' || d.focus === 'lean' || d.focus === 'tempo';
  return <main class="build"><SafetyNote settings={settings} />
    <section class={`hero p-${PLATE[d.focus]}`}>
      <Coach ex={hero} figure={figureFor(s, w.id)} tool={main.tool} seat={main.seat} />
      <div class="pitch"><p>{FOCUS[d.focus].name}, {d.minutes} min</p><h1>{w.title}</h1><p class="why"><b>{w.format}.</b> {w.why}</p>
        <div class="row"><button class="btn start" data-first onClick={() => start(w)}><Icon n="play" /> Start workout</button><button class="btn ghost" onClick={() => fresh({})}><Icon n="shuffle" /> Shuffle</button><button class="btn ghost" onClick={() => setWhen(true)}><Icon n="calendar" /> {day ? new Date(`${day}T12:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Another day'}</button></div></div>
    </section>
    <section class="setup">
      <h2>What are you training?</h2>
      <div class="plates" role="radiogroup" aria-label="Workout type">{(Object.keys(FOCUS) as Focus[]).map((f) => <button key={f} role="radio" aria-checked={d.focus === f} class={d.focus === f ? 'on' : ''} onClick={() => fresh({ focus: f, format: 'auto' })}><Plate focus={f} /><b>{FOCUS[f].name}</b></button>)}</div>
      <p class="note">{FOCUS[d.focus].blurb}</p>
      <h2>How long?</h2>
      <div class="mins"><button class="ib" aria-label="5 minutes less" disabled={d.minutes <= 5} onClick={() => setDraft({ minutes: Math.max(5, d.minutes - 5) })}><Icon n="minus" /></button><label class="mine"><input id="minutes" type="number" inputMode="numeric" min="5" max="180" step="1" aria-label="Workout minutes" value={d.minutes} onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onChange={(e) => { const v = Math.round(parseFloat(e.currentTarget.value)); if (v > 0) setDraft({ minutes: Math.max(5, Math.min(180, v)) }); e.currentTarget.value = String(v > 0 ? Math.max(5, Math.min(180, v)) : d.minutes); }} /> min</label><button class="ib" aria-label="5 minutes more" disabled={d.minutes >= 180} onClick={() => setDraft({ minutes: Math.min(180, d.minutes + 5) })}><Icon n="plus" /></button>
        <div class="chips">{[15, 30, 45, 60].map((m) => <button key={m} class={`chip ${d.minutes === m ? 'on' : ''}`} aria-pressed={d.minutes === m} onClick={() => setDraft({ minutes: m })}>{m}</button>)}</div></div><p class="note">Tap the number to type any length from 5 to 180 minutes.</p>
      {d.focus !== 'mobility' && d.focus !== 'recovery' && <Ends lifts={have.length > 0} bare={w.segments.some((x) => (x.kind === 'warm' || x.kind === 'cool') && x.ex && x.weight === undefined)} />}
      {(hasArea || AIMED.includes(d.focus)) && <h2>Which area?</h2>}
      {hasArea && <><div class="chips">{(Object.keys(AREAS) as Area[]).map((a) => <button key={a} class={`chip ${d.area === a && !d.parts.length ? 'on' : ''}`} aria-pressed={d.area === a && !d.parts.length} onClick={() => setDraft({ area: a, parts: [] })}>{AREAS[a]}</button>)}</div><h3>Or pick body parts</h3></>}
      {AIMED.includes(d.focus) && <div class="chips">{!hasArea && <button class={`chip ${d.parts.length ? '' : 'on'}`} aria-pressed={!d.parts.length} onClick={() => setDraft({ parts: [] })}>Full body</button>}{(Object.keys(PARTS) as Part[]).map((p) => <button key={p} class={`chip ${d.parts.includes(p) ? 'on' : ''}`} aria-pressed={d.parts.includes(p)} onClick={() => setDraft({ parts: d.parts.includes(p) ? d.parts.filter((x) => x !== p) : [...d.parts, p] })}>{PARTS[p].name}</button>)}</div>}
      <h2>Format</h2>
      <div class="chips"><button class={`chip ${d.format === 'auto' ? 'on' : ''}`} aria-pressed={d.format === 'auto'} onClick={() => setDraft({ format: 'auto' })}>Surprise me</button>{FORMATS[d.focus].map((f) => <button key={f.id} class={`chip ${d.format === f.id ? 'on' : ''}`} aria-pressed={d.format === f.id} onClick={() => setDraft({ format: f.id })}>{f.name}</button>)}</div>
      {d.focus !== 'mobility' && d.focus !== 'recovery' && <TunePanel focus={d.focus} />}{d.focus !== 'mobility' && d.focus !== 'recovery' && d.focus !== 'cardio' && <TempoPanel own={d.focus === 'tempo'} />}
      <h2>Train with</h2>
      {have.length + moves.length ? <div class="chips">{KITS.filter(([k]) => k === 'all' || (k === 'bw' && have.length > 0) || moves.includes(k) || (have.length > 1 && have.includes(k))).map(([k, n]) => <button key={k} class={`chip ${kit === k ? 'on' : ''}`} aria-pressed={kit === k} onClick={() => setDraft({ kit: k })}>{n}</button>)}</div> : <p class="note">Bodyweight only. Add weights in Settings to lift.</p>}
      {kit !== 'bw' && have.length > 0 && <ul class="racked">{inUse(s.gear.sets, isRide(kit) ? 'all' : kit).map((x) => <li key={x.id}><b>{setName(x)}</b> {setRange(x)}</li>)}</ul>}
      {kit !== 'bw' && have.length > 0 && <LeastWeight />}
      <Switch id="low-impact" on={s.lowImpact} set={(v) => setSettings({ lowImpact: v })} label="No jumping" sub="Low impact, easier on joints and neighbours" />
      <MoveRules bare={kit === 'bw'} />
      {kit !== 'bw' && s.onlyGear && (calm ? <p class="note">Mobility and recovery workouts stay as they are.</p> : <p class="note going">{geared ? 'Warm-ups and stretches can still use just your body. You can skip them or add light weights above.' : 'You have too little equipment set up for this kind of workout, so it still uses bodyweight moves. Add more in Settings.'}</p>)}
      <h2>How do you feel?</h2><Feeling />
      {!plain(s.able) && <p class="note going">Only moves that suit your body, as you set it in Settings.</p>}{Object.values(s.sore).some(Boolean) && <p class="note going">Going easy on {soreText(s.sore)}.</p>}
      <button class="link" onClick={settings}>{st.weightsSet ? 'Change equipment, level, body and sore spots' : 'Tell Repboard what equipment you own'}</button>
    </section>
    {when && <DaySheet w={w} day={day} close={() => setWhen(false)} added={added} />}
    <section class="plan"><LookBack all={progress} /><h2>The lineup</h2><Lineup w={w} onSwap={swap} onOpen={open} /><button class="btn" onClick={() => custom(fromWorkout(w))}><Icon n="edit" /> Edit as a custom workout</button> {!isTv && <button class="btn" onClick={() => printThis({ w, date: day })}><Icon n="print" /> Print or PDF</button>}</section>
  </main>;
}
/** Warm-up and cool-down: left out, bodyweight, or with lighter weights. */
function Ends({ lifts, bare }: { lifts: boolean; /** This workout has a warm-up or cool-down move without a weight. */ bare: boolean }) {
  const t = useStore().settings.tune, put = (p: Partial<Tune>) => setSettings({ tune: { ...t, ...p } }), all = lifts && !!t.always, light = lifts && ((t.warm && (all || t.warmLoad)) || (t.cool && (all || t.coolLoad)));
  const row = (label: string, on: boolean, load: boolean, go: (on: boolean, load: boolean) => void) => <fieldset><legend>{label}</legend><div class="chips">{([['Skip', false, false], ['Bodyweight', true, false], ['Add light weights', true, true]] as [string, boolean, boolean][]).filter((x) => lifts || !x[2]).map(([n, a, b]) => { const is = on === a && (!a || (lifts && load) === b); return <button key={n} class={`chip ${is ? 'on' : ''}`} aria-pressed={is} onClick={() => go(a, b)}>{n}</button>; })}</div></fieldset>;
  return <section class="ends"><h2>Warm-up and cool-down</h2>{row('Warm-up', t.warm, t.warmLoad || all, (warm, warmLoad) => put({ warm, warmLoad, ...(warm && !warmLoad ? { always: false } : {}) }))}{row('Cool-down', t.cool, t.coolLoad || all, (cool, coolLoad) => put({ cool, coolLoad, ...(cool && !coolLoad ? { always: false } : {}) }))}
    {lifts && (t.warm || t.cool) && <AlwaysLight />}
    {all && bare && <p class="note going">No weighted move here suits your equipment, body or sore spots, so some moves still use none.</p>}
    {light && <><fieldset><legend>How light?</legend><div class="chips">{[30, 40, 50, 60].map((v) => <button key={v} class={`chip ${t.light === v ? 'on' : ''}`} aria-pressed={t.light === v} onClick={() => put({ light: v })}>{v}%</button>)}</div></fieldset><fieldset><legend>Reps in each light set</legend><div class="chips">{[6, 8, 10, 12, 15].map((v) => <button key={v} class={`chip ${t.lightReps === v ? 'on' : ''}`} aria-pressed={t.lightReps === v} onClick={() => put({ lightReps: v })}>{v}</button>)}</div></fieldset><p class="note">Every move in these parts uses a light weight. Lifts get a share of this workout’s own weights, and easy moves and stretches use your lightest ones. {all ? 'If nothing you own is light enough, your lightest weight is used, on moves that can take it.' : 'If nothing you own is light enough, a bodyweight move takes its place.'}</p></>}</section>;
}
/** Turning it on puts weights in both parts. The user can still skip either one. */
export function AlwaysLight() {
  const t = useStore().settings.tune;
  return <Switch id="always-light" on={!!t.always} set={(v) => setSettings({ tune: { ...t, always: v, ...(v ? { warmLoad: true, coolLoad: true } : {}) } })} label="Always use light weights" sub="Every warm-up and cool-down move has a weight, with no bodyweight moves in between" />;
}
/** The user's own sets, reps and timing. */
function TunePanel({ focus }: { focus: Focus }) {
  const t = useStore().settings.tune, put = (p: Partial<Tune>) => setSettings({ tune: { ...t, ...p } }), lift = focus === 'strength' || focus === 'lean' || focus === 'tempo', timed = focus !== 'strength' && focus !== 'cardio';
  const row = (k: 'sets' | 'reps' | 'setRest' | 'work' | 'rest' | 'ready', label: string, list: number[], unit = '') => <fieldset><legend>{label}</legend><div class="chips">{list.map((v) => <button key={v} class={`chip ${t[k] === v ? 'on' : ''}`} aria-pressed={t[k] === v} onClick={() => put({ [k]: v })}>{v ? `${v}${unit}` : 'Auto'}</button>)}</div></fieldset>;
  const mine = [(lift || timed) && t.sets && `${t.sets} sets`, lift && t.reps && `${t.reps} reps`, lift && t.setRest && `${t.setRest} s rest between sets`, timed && t.work && `${t.work} s work`, timed && t.rest && `${t.rest} s rest`, t.ready !== AUTO.ready && `${t.ready} s to get ready`].filter(Boolean).join(', ');
  return <details class="tune"><summary><b>Sets, reps and timing</b><span>{mine ? mine[0].toUpperCase() + mine.slice(1) : 'Automatic for your level'}</span></summary>
    {focus !== 'cardio' && row('sets', 'Sets of each exercise', [0, 2, 3, 4, 5])}{lift && row('reps', 'Reps in each lifting set', [0, 5, 8, 10, 12, 15])}{lift && row('setRest', 'Rest between lifting sets', [0, 30, 45, 60, 90, 120], ' s')}
    {timed && row('work', 'Work interval', [0, 20, 30, 40, 45, 50, 60], ' s')}{timed && row('rest', 'Rest interval', [0, 10, 15, 20, 30, 45], ' s')}{row('ready', 'Get-ready time', [5, 10, 20, 30], ' s')}
    <p class="note">These fit around your total time. Tabata, pyramid, every-minute and cardio formats keep their own intervals.</p><button class="btn" onClick={() => put({ sets: 0, reps: 0, setRest: 0, work: 0, rest: 0, ready: AUTO.ready })}>Back to automatic</button></details>;
}
/** The lightest weight for main moves. Warm-up and cool-down weights stay below it. */
export function LeastWeight() {
  const { tune: t, gear, ill } = useStore().settings, u = t.least?.u ?? inUse(gear.sets)[0]?.unit ?? 'lb', put = (v: number) => setSettings({ tune: { ...t, least: v > 0 ? { v: Math.min(500, Math.round(v * 10) / 10), u } : undefined } }), list = u === 'kg' ? [4, 6, 8, 10, 12, 15] : [10, 15, 20, 25, 30, 40], v = t.least?.v ?? 0;
  return <fieldset class="least"><legend>Minimum weight for main moves</legend><div class="chips"><button class={`chip ${v ? '' : 'on'}`} aria-pressed={!v} onClick={() => put(0)}>None</button>{list.map((x) => <button key={x} class={`chip ${v === x ? 'on' : ''}`} aria-pressed={v === x} onClick={() => put(x)}>{x} {u}</button>)}
    <label class={`chip own ${v && !list.includes(v) ? 'on' : ''}`}><input id="least" type="number" inputMode="decimal" min="1" max="500" step="any" placeholder="Other" aria-label={`Minimum weight, ${u}`} value={v && !list.includes(v) ? v : ''} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onChange={(e) => { const n = parseFloat(e.currentTarget.value); if (n > 0) put(n); else if (v && !list.includes(v)) put(0); }} /> {u}</label></div>
    <p class="note">{v ? `Main moves use ${v} ${u} or more, and light warm-up and cool-down weights stay below ${v} ${u}. If your equipment has nothing in that range, the closest weight you own is used. Moves that are safe only with less weight are left out.${ill.now === 'well' ? '' : ' The minimum waits while you are ill or recovering.'}` : 'Repboard picks each weight for the move and your level.'}</p></fieldset>;
}
/** Which moves workouts and plans may use. */
export function MoveRules({ bare }: { /** Today is bodyweight only. */ bare?: boolean }) {
  const s = useStore().settings;
  return <><Switch id="no-floor" on={s.noFloor} set={(v) => setSettings({ noFloor: v })} label="No floor moves" sub="Nothing lying, sitting or kneeling on the floor, or with your hands on it" />
    {!bare && <Switch id="only-gear" on={s.onlyGear} set={(v) => setSettings({ onlyGear: v })} label="Equipment only" sub="Every main move uses your weights, machines, bench or other gear" />}</>;
}
export const Switch = (p: { id: string; on: boolean; set(v: boolean): void; label: string; sub?: string }) => <label class="switch" for={p.id}><span><b>{p.label}</b>{p.sub && <small>{p.sub}</small>}</span><input id={p.id} type="checkbox" role="switch" checked={p.on} onChange={(e) => p.set(e.currentTarget.checked)} /><i /></label>;
