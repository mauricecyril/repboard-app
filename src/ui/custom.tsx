import { useMemo, useState } from 'preact/hooks';
import { BY_ID, EXERCISES, familyOf, nameOf, rootOf, type Muscle, type Way } from '../data/exercises.ts';
import { WAYS } from '../data/versions.ts';
import { figureFor } from '../coach/figure.ts';
import { buildCustom, fromTemplate, LAST, missing, moves, newBlock, newId, newMove, TEMPLATES, TOP, type Custom, type CustomBlock, type CustomMove, type Last } from '../engine/custom.ts';
import { FOCUS, type Focus, type Workout } from '../engine/generate.ts';
import { canTempo, code, NORMAL } from '../engine/tempo.ts';
import { inUse, toolFor } from '../engine/weights.ts';
import { get, keepCustom, request, set, setSettings, useStore } from '../store.ts';
import { printThis } from './print.tsx';
import { AlwaysLight, Lineup, Plate, Switch } from './build.tsx';
import { Thumb } from './coach.tsx';
import { fmt, isTv, plural } from './env.ts';
import { Icon } from './icons.tsx';
import { DaySheet } from './journal.tsx';
import { MUSCLES } from './pages.tsx';
import { Stepper, TempoPick } from './pace.tsx';

interface Props { edit: Custom | null; setEdit(c: Custom | null): void; start(w: Workout): void; open(id: string): void; added(date: string): void }
export function CustomPage(p: Props) {
  const st = useStore(), [when, setWhen] = useState<Workout | null>(null), [sure, setSure] = useState('');
  if (p.edit) return <Editor key={p.edit.id} first={p.edit} done={() => p.setEdit(null)} start={p.start} open={p.open} />;
  const fresh = (): Custom => ({ id: newId(), name: 'My workout', focus: 'strength', warm: 5, cool: 3, blocks: [newBlock()], at: Date.now() });
  return <main class="page narrow customs"><h1>Custom workouts</h1><p class="lead">Choose every move, set, rep, tempo, weight and rest yourself. Your workouts play on this device and the TV like any other.</p>
    <button class="btn solid" data-first onClick={() => p.setEdit(fresh())}><Icon n="plus" /> New workout</button>
    {st.customs.length > 0 && <ul class="mineall">{st.customs.map((c) => { const w = buildCustom(c, request()), lost = missing(c, request()), none = !moves(c); return <li key={c.id}><div class="chead"><Plate focus={c.focus} /><div><h2>{c.name}</h2><p>{none ? 'No moves yet' : `${w.minutes} min, ${plural(moves(c), 'move')}, ${plural(c.blocks.length, 'block')}`}</p>{lost.length > 0 && <p class="note">Your equipment list does not cover {lost.map((i) => nameOf(i).toLowerCase()).slice(0, 3).join(', ')}{lost.length > 3 ? ' and more' : ''}.</p>}</div></div>
      <div class="row"><button class="btn solid" disabled={none} onClick={() => p.start(w)}><Icon n="play" /> Start</button><button class="btn" onClick={() => p.setEdit(c)}><Icon n="edit" /> Edit</button><button class="btn" disabled={none} onClick={() => setWhen(w)}><Icon n="calendar" /> Plan a day</button><button class="btn" onClick={() => keepCustom({ ...c, id: newId(), name: `${c.name} copy`.slice(0, 60), at: Date.now() })}><Icon n="copy" /> Copy</button>
        <button class="btn" onClick={() => { if (sure === c.id) set({ customs: get().customs.filter((x) => x.id !== c.id) }); else setSure(c.id); }}>{sure === c.id ? 'Delete for good' : 'Delete'}</button></div></li>; })}</ul>}
    <h2>Start from a template</h2><p class="note">Each one opens with moves that fit your equipment, ready to change.</p>
    <ul class="temps">{TEMPLATES.map((t) => <li key={t.id}><button onClick={() => { const c = fromTemplate(t.id, request()); keepCustom(c); p.setEdit(c); }}><Plate focus={t.focus} /><span><b>{t.name}</b><small>{t.why}</small></span></button></li>)}</ul>
    <p class="note">You can also open any workout from the Workout page with “Edit as a custom workout”.</p>
    {when && <DaySheet w={when} close={() => setWhen(null)} added={p.added} />}</main>;
}

const sets = (m: CustomMove, b: CustomBlock) => (m.sec ? `${m.sec} s` : `${m.reps!.every((r) => r === m.reps![0]) ? m.reps![0] : Array.from({ length: Math.min(b.rounds, 8) }, (_, i) => m.reps![Math.min(i, m.reps!.length - 1)]).join(', ')} reps${BY_ID[m.ex].sides === 'each' ? ' each side' : ''}`);
const about = (m: CustomMove, b: CustomBlock) => [`${b.rounds} × ${sets(m, b)}`, m.tempo && `${code(m.tempo)} tempo`, m.v && `${m.v} ${m.u ?? 'lb'}`, m.step && `${m.step > 0 ? '+' : ''}${m.step}% each round`, m.last && LAST[m.last].name.toLowerCase()].filter(Boolean).join(', ');

function Editor({ first, done, start, open }: { first: Custom; done(): void; start(w: Workout): void; open(id: string): void }) {
  const st = useStore(), [c, setC] = useState(first), [at, setAt] = useState(''), [pick, setPick] = useState<number | null>(null), [look, setLook] = useState(false), t = st.settings.tune, w = useMemo(() => buildCustom(c, request()), [c, st.settings, st.saved]);
  const put = (p: Partial<Custom>) => { const n = { ...c, ...p, at: Date.now() }; setC(n); if (moves(n) || st.customs.some((x) => x.id === n.id)) keepCustom(n); };
  const block = (i: number, p: Partial<CustomBlock>) => put({ blocks: c.blocks.map((b, k) => (k === i ? { ...b, ...p } : b)) }), move = (i: number, k: number, m: CustomMove) => block(i, { moves: c.blocks[i].moves.map((x, n) => (n === k ? m : x)) });
  const shift = <T,>(l: T[], i: number, by: number) => { const n = [...l], [x] = n.splice(i, 1); n.splice(i + by, 0, x); return n; }, any = moves(c) > 0;
  return <main class="page narrow maker"><button class="link backlink" onClick={done}><Icon n="back" s={18} /> All custom workouts</button>
    <label class="field big" for="c-name">Workout name<input id="c-name" value={c.name} maxLength={60} onChange={(e) => put({ name: e.currentTarget.value.trim() || 'My workout' })} /></label>
    <h3>Type</h3><div class="chips" role="radiogroup" aria-label="Type">{(Object.keys(FOCUS) as Focus[]).map((f) => <button key={f} role="radio" aria-checked={c.focus === f} class={`chip ${c.focus === f ? 'on' : ''}`} onClick={() => put({ focus: f })}>{FOCUS[f].name}</button>)}</div><p class="note">The type sets the color and how your summaries count it.</p>
    <div class="phases"><Stepper id="c-warm" label="Warm-up" unit="min" v={c.warm} set={(warm) => put({ warm: Math.round(warm) })} min={0} max={30} /><Stepper id="c-cool" label="Cool-down" unit="min" v={c.cool} set={(cool) => put({ cool: Math.round(cool) })} min={0} max={30} /></div>
    {(c.warm > 0 || c.cool > 0) && inUse(st.settings.gear.sets).length > 0 && <><Switch id="c-light" on={(t.warmLoad && t.coolLoad) || !!t.always} set={(v) => setSettings({ tune: { ...t, warmLoad: v, coolLoad: v, ...(v ? {} : { always: false }) } })} label="Light weights in the warm-up and cool-down" /><AlwaysLight /></>}
    {c.blocks.map((b, i) => <section class="cblock" key={i}><div class="cbhead"><label class="field" for={`b-${i}`}>Block {i + 1}<input id={`b-${i}`} value={b.name} maxLength={40} placeholder={b.moves.length > 1 ? 'Superset, circuit, finisher' : 'Name this block'} onChange={(e) => block(i, { name: e.currentTarget.value.trim() })} /></label>
        <div class="acts"><button class="ib" disabled={!i} aria-label={`Move block ${i + 1} up`} onClick={() => put({ blocks: shift(c.blocks, i, -1) })}><Icon n="up" s={20} /></button><button class="ib" disabled={i === c.blocks.length - 1} aria-label={`Move block ${i + 1} down`} onClick={() => put({ blocks: shift(c.blocks, i, 1) })}><Icon n="down" s={20} /></button><button class="ib" aria-label={`Copy block ${i + 1}`} disabled={c.blocks.length >= TOP.blocks} onClick={() => put({ blocks: [...c.blocks.slice(0, i + 1), structuredClone(b), ...c.blocks.slice(i + 1)] })}><Icon n="copy" s={20} /></button><button class="ib" aria-label={`Delete block ${i + 1}`} onClick={() => { setAt(''); put({ blocks: c.blocks.filter((_, k) => k !== i) }); }}><Icon n="close" s={20} /></button></div></div>
      <div class="phases"><Stepper id={`r-${i}`} label={b.moves.length > 1 ? 'Rounds' : 'Sets'} v={b.rounds} set={(v) => block(i, { rounds: Math.round(v) })} min={1} max={TOP.rounds} />
        {b.every ? <Stepper id={`e-${i}`} label="New set every" unit="s" v={b.every} set={(v) => block(i, { every: Math.round(v) })} min={20} max={600} by={5} /> : <>{b.moves.length > 1 && <Stepper id={`k-${i}`} label="Rest between moves" unit="s" v={b.between} set={(v) => block(i, { between: Math.round(v) })} min={0} max={TOP.rest} by={5} />}<Stepper id={`s-${i}`} label={b.moves.length > 1 ? 'Rest between rounds' : 'Rest between sets'} unit="s" v={b.rest} set={(v) => block(i, { rest: Math.round(v) })} min={0} max={TOP.rest} by={5} /></>}
        {i < c.blocks.length - 1 && <Stepper id={`a-${i}`} label="Rest before the next block" unit="s" v={b.after} set={(v) => block(i, { after: Math.round(v) })} min={0} max={TOP.rest} by={5} />}</div>
      <Switch id={`c-${i}`} on={!!b.every} set={(v) => block(i, { every: v ? 60 : undefined })} label="Start each set on the clock" sub="Such as every minute. You rest for what is left" />
      <ul class="cmoves">{b.moves.map((m, k) => { const key = `${i}.${k}`, e = BY_ID[m.ex], tool = toolFor(e, inUse(st.settings.gear.sets), st.settings.gear), on = at === key; return <li key={key} class={on ? 'on' : ''}><div class="cmove"><button class="move" aria-expanded={on} onClick={() => setAt(on ? '' : key)}><Thumb id={m.ex} figure={figureFor(st.settings, c.id)} tool={tool} /><span class="mv"><b>{nameOf(m.ex, tool)}</b><span>{about(m, b)}</span></span></button><Icon n={on ? 'minus' : 'edit'} s={20} /></div>
        {on && <MoveEdit id={`m-${i}-${k}`} m={m} b={b} unit={st.settings.gear.sets[0]?.unit ?? 'lb'} set={(x) => move(i, k, x)} />}
        {on && <div class="row cacts"><button class="btn" onClick={() => open(m.ex)}>See the move</button><button class="btn" disabled={!k} onClick={() => { block(i, { moves: shift(b.moves, k, -1) }); setAt(`${i}.${k - 1}`); }}><Icon n="up" s={18} /> Up</button><button class="btn" disabled={k === b.moves.length - 1} onClick={() => { block(i, { moves: shift(b.moves, k, 1) }); setAt(`${i}.${k + 1}`); }}><Icon n="down" s={18} /> Down</button><button class="btn" onClick={() => { setAt(''); block(i, { moves: b.moves.filter((_, n) => n !== k) }); }}>Remove</button></div>}</li>; })}</ul>
      <button class="btn" disabled={b.moves.length >= TOP.moves} onClick={() => setPick(i)}><Icon n="plus" /> Add moves</button></section>)}
    <button class="btn wide" disabled={c.blocks.length >= TOP.blocks} onClick={() => put({ blocks: [...c.blocks, newBlock()] })}><Icon n="plus" /> Add a block</button>
    {any && <><button class="link" aria-expanded={look} onClick={() => setLook(!look)}>{look ? 'Hide the full lineup' : 'See the full lineup'}</button>{look && <Lineup w={w} onOpen={open} />}{!isTv && <p><button class="btn" onClick={() => printThis({ w })}><Icon n="print" /> Print or PDF</button></p>}</>}
    <div class="cbar"><p aria-live="polite"><b>{any ? fmt(w.segments.reduce((a, s) => a + s.sec, 0)) : '0:00'}</b><span>{any ? 'Saved as you go' : 'Add a move to begin'}</span></p><button class="btn" onClick={done}>Done</button><button class="btn solid" disabled={!any} onClick={() => start(w)}><Icon n="play" /> Start</button></div>
    {pick !== null && <Picker have={c.blocks[pick].moves.map((m) => m.ex)} add={(id) => block(pick, { moves: [...c.blocks[pick].moves, newMove(id)].slice(0, TOP.moves) })} close={() => setPick(null)} />}</main>;
}

function MoveEdit({ id, m, b, unit, set: put }: { id: string; m: CustomMove; b: CustomBlock; unit: 'lb' | 'kg'; set(m: CustomMove): void }) {
  const e = BY_ID[m.ex], timed = !!m.sec, each = !timed && m.reps!.length > 1, sides = e.sides === 'each' ? ' each side' : '', row = Array.from({ length: b.rounds }, (_, i) => m.reps?.[Math.min(i, m.reps.length - 1)] ?? 10);
  const chip = (on: boolean, text: string, go: () => void) => <button type="button" class={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={go}>{text}</button>;
  const all = familyOf(e), root = rootOf(e), turn = (to: string) => { const n = newMove(to); put(!!n.sec === timed ? { ...m, ex: to, tempo: undefined } : { ...n, v: m.v, u: m.u }); };
  return <div class="cedit">{all.length > 0 && <label class="field verpick" for={`${id}-ver`}>Version<select id={`${id}-ver`} value={e.id} onChange={(x) => turn(x.currentTarget.value)}><option value={root.id}>Standard</option>{(Object.keys(WAYS) as Way[]).map((w) => <optgroup key={w} label={WAYS[w]}>{all.filter((v) => v.way === w).map((v) => <option key={v.id} value={v.id}>{v.name.slice(root.name.length + 2)}</option>)}</optgroup>)}</select></label>}{!e.hold && <fieldset><legend>Measure the work in</legend><div class="chips">{chip(!timed, 'Reps', () => put({ ...m, sec: undefined, reps: m.reps ?? [10] }))}{chip(timed, 'Seconds', () => put({ ...m, sec: m.sec ?? 40, last: undefined }))}</div></fieldset>}
    {timed ? <div class="phases"><Stepper id={`${id}-s`} label={e.sides === 'each' ? 'Seconds, both sides together' : 'Seconds'} v={m.sec!} set={(v) => put({ ...m, sec: Math.round(v) })} min={5} max={TOP.sec} by={5} /></div>
      : <><Switch id={`${id}-d`} on={each} set={(v) => put({ ...m, reps: v ? row.map((r, i) => Math.max(1, r - i * 2)) : [m.reps![0]] })} label="Different reps each round" />
        <div class="phases">{(each ? row : [m.reps![0]]).map((r, i) => <Stepper key={i} id={`${id}-r${i}`} label={each ? `Round ${i + 1}${sides}` : `Reps${sides}`} v={r} set={(v) => put({ ...m, reps: each ? row.map((x, k) => (k === i ? Math.round(v) : x)) : [Math.round(v)] })} min={1} max={TOP.reps} />)}</div></>}
    {canTempo(e) && <><Switch id={`${id}-t`} on={!!m.tempo} set={(v) => put({ ...m, tempo: v ? { ...NORMAL } : undefined })} label="Set the tempo" sub="Lowering, pause and lifting times" />{m.tempo && <TempoPick id={id} t={m.tempo} set={(tempo) => put({ ...m, tempo })} />}</>}
    {!!e.load && <><fieldset><legend>Weight</legend><div class="chips">{chip(!m.v, 'Choose for me', () => put({ ...m, v: undefined, u: undefined }))}{chip(!!m.v, 'My own', () => put({ ...m, v: m.v ?? get().saved[m.ex]?.v ?? 20, u: m.u ?? get().saved[m.ex]?.u ?? unit }))}</div></fieldset>
      <div class="phases">{m.v && <Stepper id={`${id}-v`} label={e.db === 'two' ? 'Weight in each hand' : 'Weight'} unit={m.u} v={m.v} set={(v) => put({ ...m, v })} min={0.5} max={1500} by={m.u === 'kg' ? 1 : 2.5} />}{b.rounds > 1 && <Stepper id={`${id}-p`} label="Change each round" unit="%" v={m.step ?? 0} set={(v) => put({ ...m, step: Math.round(v) || undefined })} min={-50} max={50} by={5} />}</div></>}
    {!timed && !b.every && <fieldset><legend>Last set</legend><div class="chips">{(Object.keys(LAST) as Last[]).filter((k) => k !== 'drop' || e.load).map((k) => <span key={k}>{chip((m.last ?? 'none') === k, LAST[k].name, () => put({ ...m, last: k === 'none' ? undefined : k }))}</span>)}</div>{m.last && <p class="note">{LAST[m.last].why}</p>}</fieldset>}</div>;
}

/** Every move, with the ones the user can do first in line. */
function Picker({ have, add, close }: { have: string[]; add(id: string): void; close(): void }) {
  const st = useStore(), [q, setQ] = useState(''), [m, setM] = useState<Muscle | 'all'>('all'), [mine, setMine] = useState(true), gear = inUse(st.settings.gear.sets), full = have.length >= TOP.moves;
  const lost = useMemo(() => new Set(missing({ id: '', name: '', focus: 'strength', warm: 0, cool: 0, at: 0, blocks: [{ ...newBlock(), moves: EXERCISES.map((e) => ({ ex: e.id })) }] }, request())), [st.settings.gear]);
  const list = EXERCISES.filter((e) => (!mine || !lost.has(e.id)) && (m === 'all' || e.muscles.includes(m)) && nameOf(e.id, toolFor(e, gear, st.settings.gear)).toLowerCase().includes(q.trim().toLowerCase()));
  return <div class="veil" role="dialog" aria-modal="true" aria-label="Add moves" onClick={(e) => e.target === e.currentTarget && close()}><div class="picker"><div class="phead"><h2>Add moves</h2><button class="btn solid" onClick={close}>Done</button></div>
    <div class="search"><input type="search" data-first placeholder="Search moves" aria-label="Search moves" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
    <div class="chips scroll"><button class={`chip ${m === 'all' ? 'on' : ''}`} aria-pressed={m === 'all'} onClick={() => setM('all')}>All muscles</button>{(Object.keys(MUSCLES) as Muscle[]).map((k) => <button key={k} class={`chip ${m === k ? 'on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{MUSCLES[k]}</button>)}</div>
    <Switch id="p-mine" on={mine} set={setMine} label="Only moves for my equipment" />{full && <p class="warn">A block holds up to {TOP.moves} moves.</p>}
    {list.length ? <ul class="grid">{list.map((e) => { const n = have.filter((x) => x === e.id).length, tool = toolFor(e, gear, st.settings.gear); return <li key={e.id}><button class={n ? 'got' : ''} disabled={full} onClick={() => add(e.id)}><Thumb id={e.id} figure={figureFor(st.settings, e.id)} tool={tool} /><b>{nameOf(e.id, tool)}</b><span>{n ? `Added${n > 1 ? ` ${n} times` : ''}` : e.muscles.map((x) => MUSCLES[x]).join(', ')}</span></button></li>; })}</ul> : <p class="lead">No moves match. Try another word or muscle.</p>}</div></div>;
}
