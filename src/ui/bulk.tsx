// One starting weight, or the same change, for many moves at once.
import { useMemo, useState } from 'preact/hooks';
import { EXERCISES, nameOf, type Exercise, type Muscle } from '../data/exercises.ts';
import { missing, newBlock } from '../engine/custom.ts';
import { closest, inUse, KINDS, setsFor, toolFor, type Lift, type Tool, type Unit } from '../engine/weights.ts';
import { get, request, set, useStore } from '../store.ts';
import { plural } from './env.ts';
import { each, nowUsing } from './targets.tsx';

const HOLD: [string, string, Tool[]][] = [['hand', 'Dumbbells', ['db', 'pb']], ['kb', 'Kettlebells', ['kb']], ['bar', 'Barbell', ['bb']], ['stack', 'Machines and cables', ['stack']]];
const GROUPS: [string, string, Muscle[]][] = [['legs', 'Legs', ['quads', 'glutes', 'hamstrings', 'calves']], ['chest', 'Chest', ['chest']], ['back', 'Back', ['back', 'lowerback']], ['shoulders', 'Shoulders', ['shoulders']], ['arms', 'Arms', ['biceps', 'triceps']], ['core', 'Core', ['abs', 'obliques']]];

export function BulkWeights() {
  const st = useStore(), s = st.settings, sets = inUse(s.gear.sets), [open, setOpen] = useState(false), [part, setPart] = useState('all'), [kit, setKit] = useState('all'), [off, setOff] = useState<string[]>([]), [mode, setMode] = useState<'same' | 'pct'>('same'), [v, setV] = useState(''), [u, setU] = useState<Unit>(sets[0]?.unit ?? 'lb'), [pct, setPct] = useState(10), [did, setDid] = useState<{ text: string; was: typeof st.saved } | null>(null);
  const mine = useMemo(() => { if (!open) return []; const all = EXERCISES.filter((e) => e.load && e.pattern !== 'mobility'), lost = new Set(missing({ id: '', name: '', focus: 'strength', warm: 0, cool: 0, at: 0, blocks: [{ ...newBlock(), moves: all.map((e) => ({ ex: e.id })) }] }, request())); return all.filter((e) => !lost.has(e.id)); }, [open, s.gear, s.able, s.sore]);
  const holds = (e: Exercise, l: Tool[]) => (e.plates ? l.includes('bb') : setsFor(e, sets).some((x) => l.includes(KINDS[x.kind].tool)));
  const kits = HOLD.filter(([, , l]) => mine.some((e) => holds(e, l))), use = HOLD.find((k) => k[0] === kit)?.[2], muscles = GROUPS.find((g) => g[0] === part)?.[2], pool = use ? sets.filter((x) => use.includes(KINDS[x.kind].tool)) : sets;
  const list = mine.filter((e) => (!use || holds(e, use)) && (!muscles || muscles.includes(e.muscles[0]))), picked = list.filter((e) => !off.includes(e.id)), n = parseFloat(v), ready = picked.length > 0 && (mode === 'pct' || n > 0);
  const put = (f: (e: Exercise) => Lift | null | undefined, say: (k: number, near: number) => string) => {
    const now = get(), saved = { ...now.saved }, streak = { ...now.streak }; let k = 0, near = 0;
    for (const e of picked) { const l = f(e); if (l === null) continue; k++; if (l) { saved[e.id] = l; if (mode === 'same' && Math.abs(l.v - n) > 0.01) near++; } else delete saved[e.id]; streak[e.id] = 0; }
    set({ saved, streak }); setDid({ text: say(k, near), was: now.saved });
  };
  const apply = () => put((e) => (mode === 'same' ? closest(e, pool, s.level, { v: n, u }) : (() => { const at = nowUsing(e); return at && closest(e, sets, s.level, { v: at.v * (1 + pct / 100), u: at.u }); })()), (k, near) => (k < picked.length ? `${plural(k, 'move')} set. ${picked.length - k} left as they were, because nothing you own is that light.` : `${plural(k, 'move')} set.`) + (near ? ` ${near} got the closest weight you own.` : ''));
  const chips = (label: string, o: [string, string][], at: string, go: (k: string) => void) => <fieldset><legend>{label}</legend><div class="chips">{o.map(([k, t]) => <button key={k} class={`chip ${at === k ? 'on' : ''}`} aria-pressed={at === k} onClick={() => { go(k); setDid(null); }}>{t}</button>)}</div></fieldset>;
  return <details class="tune bulk" open={open} onToggle={(x) => setOpen(x.currentTarget.open)}><summary><b>Set several moves at once</b><span>By muscle or equipment</span></summary>{open && <>
    {chips('Muscles', [['all', 'All'], ...GROUPS.map((g) => [g[0], g[1]] as [string, string])], part, setPart)}{kits.length > 1 && chips('Equipment', [['all', 'All'], ...kits.map((k) => [k[0], k[1]] as [string, string])], kit, setKit)}
    {chips('What to do', [['same', 'Give all the same weight'], ['pct', 'Raise or lower them']], mode, (k) => setMode(k as 'same'))}
    {mode === 'same' ? <div class="fields"><label class="field" for="bulk-v">Starting weight<input id="bulk-v" type="number" inputMode="decimal" min="0" max="1500" step="0.5" value={v} onInput={(x) => { setV(x.currentTarget.value); setDid(null); }} /></label><label class="field" for="bulk-u">Unit<select id="bulk-u" value={u} onChange={(x) => setU(x.currentTarget.value as Unit)}><option value="lb">lb</option><option value="kg">kg</option></select></label></div>
      : chips('Change', [-20, -10, -5, 5, 10, 20].map((k) => [String(k), `${k > 0 ? '+' : '−'}${Math.abs(k)}%`] as [string, string]), String(pct), (k) => setPct(Number(k)))}
    <div class="bulkhead"><b>{picked.length} of {plural(list.length, 'move')} picked</b><button class="link" onClick={() => setOff(off.filter((i) => !list.some((e) => e.id === i)))}>Pick all</button><button class="link" onClick={() => setOff([...new Set([...off, ...list.map((e) => e.id)])])}>Pick none</button></div>
    <ul class="picks">{list.map((e) => { const l = nowUsing(e); return <li key={e.id}><label><input type="checkbox" checked={!off.includes(e.id)} onChange={(x) => { const on = x.currentTarget.checked; setOff(on ? off.filter((i) => i !== e.id) : [...off, e.id]); }} /><span>{nameOf(e.id, toolFor(e, sets))}</span><small>{l && `${l.v} ${l.u}${each(e)}`}{st.saved[e.id] ? '' : ', suggested'}</small></label></li>; })}</ul>
    <div class="row"><button class="btn start" disabled={!ready} onClick={apply}>{mode === 'same' ? `Set ${plural(picked.length, 'move')}` : `Change ${plural(picked.length, 'move')}`}</button><button class="btn" disabled={!picked.some((e) => st.saved[e.id])} onClick={() => put(() => undefined, (k) => `${plural(k, 'move')} back to the suggested weight.`)}>Use suggested</button></div>
    {did && <p class="note" role="status">{did.text} <button class="link" onClick={() => { set({ saved: did.was }); setDid(null); }}>Undo</button></p>}
    <p class="note">Moves with two weights use this weight in each hand. Each move gets the closest weight you own, and still adjusts as you log and rate your sets.</p></>}</details>;
}
