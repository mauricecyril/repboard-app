import { useState } from 'preact/hooks';
import type { Station } from '../data/exercises.ts';
import { allWeights, BENCHES, HOME, isStack, RIDE, hasRide, isBarbell, PLATES, RACKS, isCustom, isFixed, byOf, isPlated, KINDS, modelOf, MODELS, newSet, ownedWeights, setName, STATIONS, withModel, type By, type Gear, type GearSet, type SetKind } from '../engine/weights.ts';
import { editSet, setGear, useStore } from '../store.ts';
import { setRange, Switch } from './build.tsx';
import { plural } from './env.ts';
import { Icon } from './icons.tsx';

/** Everything the user trains with: any number of weight sets, then the things bodyweight moves need. */
export function Equipment() {
  const g = useStore().settings.gear, [open, setOpen] = useState<string | null>(null), [adding, setAdding] = useState(false);
  const add = (kind: SetKind) => { const s = newSet(kind); setGear({ sets: [...g.sets, s] }); setOpen(s.id); setAdding(false); };
  // A rack or a plate-loaded attachment is no use without plates, so the first one brings a bar along.
  const withBar = (p: Partial<Gear>) => setGear({ ...p, ...(g.sets.some(isBarbell) ? {} : { sets: [...g.sets, newSet('barbell')] }) });
  return <><h2>Your weights and machines</h2><p class="note">Add everything you own. Repboard saves it and picks the closest match for each move.</p>
    <ul class="gear">{g.sets.map((s) => <li key={s.id} class={s.on ? '' : 'off'}><div class="gearhead"><button aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}><b>{setName(s)}</b><span>{setRange(s)}{isStack(s) ? ', weight stack' : isBarbell(s) ? ', with plates' : isPlated(s) ? (s.pair ? ', with plates, a pair' : ', with plates, one') : s.pair ? ', a pair' : ', one'}{s.on ? '' : ', not in use'}</span></button><i class={open === s.id ? 'up' : ''} aria-hidden="true" /></div>
      {open === s.id && <SetEditor s={s} remove={() => { setGear({ sets: g.sets.filter((x) => x.id !== s.id) }); setOpen(null); }} />}</li>)}</ul>
    {!g.sets.length && <p class="note">No weights yet, so workouts are bodyweight only.</p>}
    {adding || !g.sets.length ? <div class="goals add">{(Object.keys(KINDS) as SetKind[]).map((k) => <button key={k} onClick={() => add(k)}><b>{KINDS[k].name}</b><span>{KINDS[k].blurb}</span></button>)}</div> : <button class="btn" onClick={() => setAdding(true)}><Icon n="plus" /> Add weights or a machine</button>}
    <h2>Rack and attachments</h2><div class="goals add" role="radiogroup" aria-label="Rack">{(['none', ...Object.keys(RACKS)] as Gear['rack'][]).map((k) => <button key={k} role="radio" aria-checked={g.rack === k} class={g.rack === k ? 'on' : ''} onClick={() => (k === 'none' ? setGear({ rack: k }) : withBar({ rack: k }))}><b>{k === 'none' ? 'No rack' : RACKS[k].name}</b><span>{k === 'none' ? 'Barbell lifts from the floor' : RACKS[k].blurb}</span></button>)}</div>
    {(g.rack === 'power' || g.rack === 'half') && <Switch id="rack-bar" on={g.rackBar} set={(v) => setGear({ rackBar: v })} label="My rack has a pull-up bar" />}
    <Switch id="has-land" on={g.land} set={(v) => (v ? withBar({ land: v }) : setGear({ land: v }))} label="Pivot for a barbell (landmine)" sub="Holds one end on the floor: pivot squats, presses, rows and twists" />
    <Switch id="has-belt" on={g.belt} set={(v) => (v ? withBar({ belt: v }) : setGear({ belt: v }))} label="Belt squat" sub="Rack attachment or machine: squats, pulses, marches and calf raises" />
    <Switch id="has-hack" on={g.hack} set={(v) => (v ? withBar({ hack: v }) : setGear({ hack: v }))} label="Hack squat" sub="Sled or rack attachment: wide, narrow and calf raises" />
    <Switch id="has-hyper" on={g.hyper} set={(v) => setGear({ hyper: v })} label="Reverse hyper" sub="Reverse sit-ups for glutes and lower back, with or without plates" />
    <Switch id="has-ghd" on={g.ghd} set={(v) => setGear({ ghd: v })} label="GHD or back extension bench" sub="Back extensions, glute-ham raises and sit-ups" />
    <p class="note">Rack dip handles count as dip bars below. For cables, a leg press or a Smith machine, add a machine above.</p>
    <h2>Bars, rings and straps</h2><p class="note">Floor moves are always included. Turn on what you have to unlock more.</p>
    <Switch id="has-bar" on={g.bar} set={(v) => setGear({ bar: v })} label="Pull-up bar" sub="Pull-ups, chin-ups, hangs and leg raises" />
    <Switch id="has-dips" on={g.dips} set={(v) => setGear({ dips: v })} label="Dip bars or parallettes" sub="Dips, support holds and L-sits" />
    <Switch id="has-rings" on={g.rings} set={(v) => setGear({ rings: v })} label="Gymnastic rings" sub="Ring rows, dips, pull-ups and support holds" />
    <Switch id="has-straps" on={g.straps} set={(v) => setGear({ straps: v })} label="Suspension trainer" sub="TRX-style strap rows, presses, tucks and leg curls" />
    <h2>Bench, chair and stool</h2>
    <Switch id="has-bench" on={g.bench !== 'none'} set={(v) => setGear({ bench: v ? 'flat' : 'none' })} label="Weight bench" sub="Presses, flys, hip thrusts and step-ups" />
    {g.bench !== 'none' && <><h3>Does it adjust?</h3><div class="goals add" role="radiogroup" aria-label="How your bench adjusts">{(Object.keys(BENCHES) as (keyof typeof BENCHES)[]).map((k) => <button key={k} role="radio" aria-checked={g.bench === k} class={g.bench === k ? 'on' : ''} onClick={() => setGear({ bench: k })}><b>{BENCHES[k].name}</b><span>{BENCHES[k].blurb}</span></button>)}</div></>}
    <Switch id="has-chair" on={g.chair} set={(v) => setGear({ chair: v })} label="Sturdy chair" sub="Dips, step-ups, raised push-ups and seated moves" />
    <Switch id="has-stool" on={g.stool} set={(v) => setGear({ stool: v })} label="Stool" sub="Seated presses and curls, supported rows and split squats" />
    <h2>Cardio and core</h2>
    <Switch id="has-bike" on={g.bike} set={(v) => setGear({ bike: v })} label="Stationary bike" sub="Easy spins, steady rides, climbs and sprints" />
    <Switch id="has-rower" on={g.rower} set={(v) => setGear({ rower: v })} label="Rowing machine" sub="Easy rows, steady rows, power strokes and sprints" />
    <Switch id="has-tread" on={g.tread} set={(v) => setGear({ tread: v })} label="Treadmill" sub="Walks, hills, jogs, runs and sprints" />
    <Switch id="has-ellip" on={g.ellip} set={(v) => setGear({ ellip: v })} label="Elliptical" sub="Forward, backward and hands-free strides" />
    <Switch id="has-stairs" on={g.stairs} set={(v) => setGear({ stairs: v })} label="Stair climber" sub="Easy climbs, fast climbs and kickbacks" />
    <Switch id="has-airbike" on={g.airbike} set={(v) => setGear({ airbike: v })} label="Air bike" sub="Arms and legs together, or one at a time" />
    <Switch id="has-rope" on={g.rope} set={(v) => setGear({ rope: v })} label="Skipping rope" sub="Basic jumps, boxer steps and high knees" />
    <Switch id="has-wheel" on={g.wheel} set={(v) => setGear({ wheel: v })} label="Ab roller wheel" sub="Short, full, angled and standing rollouts" />
    <Switch id="has-ball" on={g.ball} set={(v) => setGear({ ball: v })} label="Large inflatable ball" sub="Also called a stability or Swiss ball: crunches, curls, tucks, planks and presses" />
    <Switch id="has-dome" on={g.dome} set={(v) => setGear({ dome: v })} label="Half-ball balance trainer" sub="Flat on one side: balance squats, lunges, planks, push-ups and bridges" />
    <Switch id="has-step" on={g.step} set={(v) => setGear({ step: v })} label="Step platform" sub="Step cardio, raised push-ups, step-ups and calf raises" />
    <h2>Boxing and kickboxing</h2>
    <Switch id="has-bag" on={g.bag} set={(v) => setGear({ bag: v })} label="Hanging heavy bag" sub="Jabs, crosses, hooks, uppercuts and combinations" />
    <Switch id="has-stand" on={g.stand} set={(v) => setGear({ stand: v })} label="Free-standing bag" sub="The same moves on a bag with a floor base" />
    {(g.bag || g.stand) && <Switch id="has-kicks" on={g.kicks} set={(v) => setGear({ kicks: v })} label="Add kicks and knees" sub="Push kicks, round kicks, low kicks and knee strikes" />}
    <Switch id="has-jab" on={g.jab} set={(v) => setGear({ jab: v })} label="Jab bag" sub="A small bag on a spring post: quick, light punches" />
    <Switch id="has-dend" on={g.dend} set={(v) => setGear({ dend: v })} label="Double-end bag" sub="A ball on two cords: timing, straight punches and slips" />
    <Switch id="has-speed" on={g.speed} set={(v) => setGear({ speed: v })} label="Speed bag" sub="Small circles for rhythm and shoulder endurance" />
    {hasRide(g, 'box') && <p class="note">Wear wraps and gloves on every bag. Keep your wrist straight and start light. In the builder, choose {RIDE.box} to do a whole cardio workout on the bag.</p>}
    <h2>Resistance bands</h2>
    <Switch id="has-band" on={g.band} set={(v) => setGear({ band: v })} label="Long bands, with or without handles" sub="Curls, presses, rows, pull-aparts and seated moves" />
    {g.band && <Switch id="has-anchor" on={g.anchor} set={(v) => setGear({ anchor: v })} label="Door anchor or a sturdy post" sub="Pulldowns, face pulls, chest presses, chops and rotations" />}
    <Switch id="has-loop" on={g.loop} set={(v) => setGear({ loop: v })} label="Short loop bands" sub="Around the knees or ankles: walks, bridges, clams and leg lifts" />
    {(g.band || g.loop) && <p class="note">Check bands for nicks before each workout and never point a stretched one at your face. The coach shows a light band in yellow, a medium one in red and a strong one in blue.</p>}
    <h2>Your mix</h2>
    <Switch id="mix" on={g.mix} set={(v) => setGear({ mix: v })} label="Mix bodyweight moves into lifting" sub="Turn off to lift weights in every strength set" /></>;
}

const WAYS: [By, string, string][] = [['steps', 'Even steps', 'The same jump each time, such as 5 to 50 by 5'], ['list', 'My own list', 'Type each weight it can be set to'], ['plates', 'Handles and plates', 'You slide plates on and lock them']];
/** A common plate-loaded dumbbell to start from. */
const HANDLE = { lb: { min: 5, list: [10, 5, 5, 2.5] }, kg: { min: 2, list: [5, 2.5, 2.5, 1.25] } };

function SetEditor({ s, remove }: { s: GearSet; remove(): void }) {
  const [add, setAdd] = useState(''), up = (p: Partial<GearSet>) => editSet(s.id, p), all = allWeights(s), own = ownedWeights(s), m = modelOf(s), models = MODELS.filter((x) => x.kind === s.kind), groups = [...new Set(models.map((x) => x.group))], free = isFixed(s) || isCustom(s), by = byOf(s), typed = isFixed(s) || by === 'list', plated = by === 'plates';
  const num = (k: 'min' | 'max' | 'step', label: string) => <label class="field" for={`${k}-${s.id}`}>{label}<input id={`${k}-${s.id}`} type="number" inputMode="decimal" min="0.5" step="0.5" value={s[k]} onChange={(e) => { const v = parseFloat(e.currentTarget.value); if (v > 0) up({ [k]: Math.min(v, s.kind === 'club' ? 1500 : 300), removed: [] }); else e.currentTarget.value = String(s[k]); }} /></label>;
  const unit = (u: 'lb' | 'kg') => { if (u === s.unit) return; if (isBarbell(s)) { up(u === 'kg' ? { unit: u, min: 20, list: [20, 15, 10, 5, 5, 2.5, 1.25] } : { unit: u, min: 45, list: [45, 35, 25, 10, 10, 5, 2.5] }); return; } if (plated) { up({ unit: u, min: HANDLE[u].min, list: [...HANDLE[u].list], removed: [] }); return; } const f = u === 'kg' ? 0.5 : 2; up({ unit: u, min: s.min * f, max: s.max * f, step: s.step * f, list: s.list.map((v) => v * f), removed: [] }); };
  /** Changing how the weight is described keeps what is already there where it can. */
  const way = (k: By) => { if (k !== by) up(k === 'list' ? { by: k, list: own.length ? own : [5, 10, 15, 20, 25], removed: [] } : k === 'plates' ? { by: k, min: HANDLE[s.unit].min, list: [...HANDLE[s.unit].list], removed: [] } : { by: k, ...(all.length ? { min: all[0], max: all[all.length - 1] } : {}), step: s.unit === 'kg' ? 2.5 : 5, removed: [] }); };
  return <div class="editor">
    {models.length > 0 && groups.map((g) => <div key={g}><h3>{g || 'Model'}</h3><div class="chips">{models.filter((x) => x.group === g).map((x) => <button key={x.id} class={`chip ${s.model === x.id ? 'on' : ''}`} aria-pressed={s.model === x.id} onClick={() => up(withModel(s, x.id))}>{x.name.replace('Commercial ', '')}</button>)}</div></div>)}
    {m?.caps && <><h3>Heaviest weight with your expansion kits</h3><div class="chips">{m.caps.map((c) => <button key={c} class={`chip ${s.max === c ? 'on' : ''}`} aria-pressed={s.max === c} onClick={() => up({ max: c, removed: [] })}>{c} lb</button>)}</div></>}
    {(free || isBarbell(s)) && <div class="chips unit"><button class={`chip ${s.unit === 'lb' ? 'on' : ''}`} aria-pressed={s.unit === 'lb'} onClick={() => unit('lb')}>Pounds</button><button class={`chip ${s.unit === 'kg' ? 'on' : ''}`} aria-pressed={s.unit === 'kg'} onClick={() => unit('kg')}>Kilograms</button></div>}
    {by && <label class="field" for={`name-${s.id}`}>What you call it (optional)<input id={`name-${s.id}`} maxLength={40} autocomplete="off" value={s.name ?? ''} onChange={(e) => up({ name: e.currentTarget.value.trim() || undefined })} /></label>}
    {by && <><h3>How the weight changes</h3><div class="goals add" role="radiogroup" aria-label="How the weight changes">{WAYS.filter(([k]) => k !== 'plates' || s.kind === 'adjustable').map(([k, n, t]) => <button key={k} role="radio" aria-checked={by === k} class={by === k ? 'on' : ''} onClick={() => way(k)}><b>{n}</b><span>{t}</span></button>)}</div></>}
    {isCustom(s) && (!by || by === 'steps') && <div class="fields">{num('min', 'Lightest')}{num('max', 'Heaviest')}{num('step', 'Goes up by')}</div>}
    {typed && <form class="fields" onSubmit={(e) => { e.preventDefault(); const v = Math.round(parseFloat(add) * 100) / 100; if (v > 0 && v <= 300) { up({ list: [...new Set([...s.list, v])] }); setAdd(''); } }}><label class="field" for={`add-${s.id}`}>Add a weight<input id={`add-${s.id}`} type="number" inputMode="decimal" min="0.5" step="any" value={add} onInput={(e) => setAdd(e.currentTarget.value)} /></label><button class="btn">Add</button></form>}
    {plated && <><h3>Empty handle</h3><div class="fields">{num('min', `Weight with collars (${s.unit})`)}</div></>}
    {isBarbell(s) && <><h3>Bar weight</h3><div class="chips">{(s.unit === 'lb' ? [45, 35, 33, 25, 15] : [20, 15, 10, 7]).map((v) => <button key={v} class={`chip ${s.min === v ? 'on' : ''}`} aria-pressed={s.min === v} onClick={() => up({ min: v })}>{v} {s.unit}</button>)}</div><div class="fields">{num('min', 'Or type it')}</div></>}
    {(isBarbell(s) || plated) && <><h3>{plated ? 'Pairs of plates for each dumbbell' : 'Pairs of plates'}</h3><ul class="plateset">{PLATES[s.unit].map((p) => { const n = s.list.filter((x) => x === p).length; return <li key={p}><b>{p} {s.unit}</b><button class="ib" aria-label={`One pair of ${p} less`} disabled={!n} onClick={() => { const l = [...s.list]; l.splice(l.indexOf(p), 1); up({ list: l, removed: [] }); }}><Icon n="minus" s={18} /></button><span>{n}</span><button class="ib" aria-label={`One pair of ${p} more`} disabled={n >= 8 || s.list.length >= 24} onClick={() => up({ list: [...s.list, p], removed: [] })}><Icon n="plus" s={18} /></button></li>; })}</ul><p class="note">{plated ? 'One pair is a plate for each end of the handle. ' : ''}{setRange(s)} in total{plated ? ' for each dumbbell' : ''}. Workouts tell you which plates to put on each side.</p></>}
    {isBarbell(s) ? null : all.length ? <><h3>Weights you can use</h3><p class="note">{plural(own.length, 'weight')}. Tap one to {typed ? 'remove it' : 'turn it off or on'}.</p><div class="chips stack">{all.map((v) => <button key={v} class={`chip ${s.removed.includes(v) ? '' : 'on'}`} aria-pressed={!s.removed.includes(v)} onClick={() => up(typed ? { list: s.list.filter((x) => x !== v) } : { removed: s.removed.includes(v) ? s.removed.filter((x) => x !== v) : [...s.removed, v] })}>{v}</button>)}</div></> : <p class="warn">{typed ? 'Add at least one weight.' : 'The heaviest weight must be more than the lightest.'}</p>}
    {isStack(s) ? <><h3>What it has</h3><div class="chips">{(s.kind === 'machine' ? HOME : (Object.keys(STATIONS) as Station[])).map((k) => { const has = !!s.stations?.includes(k); return <button key={k} class={`chip ${has ? 'on' : ''}`} aria-pressed={has} onClick={() => up({ stations: has ? s.stations!.filter((x) => x !== k) : [...(s.stations ?? []), k] })}>{STATIONS[k]}</button>; })}</div></>
      : isBarbell(s) ? null : <Switch id={`pair-${s.id}`} on={s.pair} set={(v) => up({ pair: v })} label="I have a pair" sub="Off means one, so moves that need two are skipped" />}
    <Switch id={`on-${s.id}`} on={s.on} set={(v) => up({ on: v })} label="Use in workouts" sub="Turn off while it is away or lent out" />
    <button class="btn" onClick={remove}>Remove this set</button></div>;
}
