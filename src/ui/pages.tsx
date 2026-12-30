import { BodyNeeds, IllSettings } from './able.tsx';
import { fit, plain, sideText } from '../engine/able.ts';
import { SafetySettings } from './safety.tsx';
import { useState } from 'preact/hooks';
import { BY_ID, EXERCISES, familyOf, nameOf, rootOf, type Exercise, type Muscle, type Seat, type Way } from '../data/exercises.ts';
import { WAYS } from '../data/versions.ts';
import { rangeText, TIP, tipsFor, type TipKind } from '../engine/tips.ts';
import { inUse, toolFor, toolsFor, type Level, type Tool } from '../engine/weights.ts';
import { setSettings, useStore } from '../store.ts';
import { figureFor } from '../coach/figure.ts';
import { AdvancedPage, setSkip } from './advanced.tsx';
import { CoachSettings } from './cast.tsx';
import { Coach, Thumb } from './coach.tsx';
import { Icon } from './icons.tsx';
import { LeastWeight, MoveRules, Switch } from './build.tsx';
import { isTv, plural } from './env.ts';
import { Equipment } from './gear.tsx';
import { ProfileList } from './profiles.tsx';
import { TrackSettings } from './track.tsx';
import { DataSettings } from './data.tsx';
import { PaceSettings } from './pace.tsx';
import { MusicSettings } from './music.tsx';
import { SoundSettings } from './sounds.tsx';
import { SyncSettings } from './sync.tsx';
import { SoreSettings } from './sore.tsx';
import { JOINTS, loads } from '../engine/joints.ts';
import { needs } from './needs.ts';
import { MoveTargets, StartWeights } from './targets.tsx';
import type { Look } from '../tv/protocol.ts';

export const MUSCLES: Record<Muscle, string> = { quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', chest: 'Chest', shoulders: 'Shoulders', triceps: 'Triceps', biceps: 'Biceps', back: 'Back', lowerback: 'Lower back', abs: 'Abs', obliques: 'Obliques' };

export function Bars({ rows, mark }: { rows: [string, number][]; mark?: number }) {
  const max = Math.max(mark ? mark * 1.5 : 1, ...rows.map((r) => r[1]));
  return <div class="bars" role="table">{rows.map(([n, v]) => <div role="row" key={n}><span role="rowheader">{n}</span><div role="cell" aria-label={String(v)}><i style={{ width: `${(v / max) * 100}%` }} class={mark && v >= mark ? 'hit' : ''} />{mark && <u style={{ left: `${(mark / max) * 100}%` }} />}</div><b aria-hidden="true">{v}</b></div>)}</div>;
}

export function Moves({ open }: { open(id: string, tool?: Tool): void }) {
  const st = useStore(), [q, setQ] = useState(''), [m, setM] = useState<Muscle | 'all'>('all'), [k, setK] = useState('any');
  const kinds: [string, string, (e: Exercise) => boolean][] = [['any', 'Any equipment', () => true], ...(plain(st.settings.able) ? [] : [['mine', 'Suits my body', (e: Exercise) => !!fit(e, st.settings.able)] as [string, string, (e: Exercise) => boolean]]), ['bw', 'Bodyweight', (e) => !e.db && !e.bb && !e.rig && !e.seat], ['db', 'Dumbbells', (e) => !!e.db && e.kb !== 'only'], ['kb', 'Kettlebells', (e) => !!e.kb], ['bb', 'Barbell', (e) => !!e.bb], ['rack', 'Rack', (e) => e.rig === 'rack'], ['land', 'Pivot barbell', (e) => e.rig === 'land'], ['belt', 'Belt squat', (e) => e.rig === 'belt'], ['hack', 'Hack squat', (e) => e.rig === 'hack'], ['hyper', 'Reverse hyper', (e) => e.rig === 'hyper'], ['ghd', 'Back extension bench', (e) => e.rig === 'ghd'], ['bar', 'Pull-up bar', (e) => e.rig === 'bar'], ['dips', 'Dip bars', (e) => e.rig === 'dips'], ['rings', 'Rings', (e) => e.rig === 'rings' || e.rig === 'straps'], ['straps', 'Suspension trainer', (e) => e.rig === 'straps'], ['gym', 'Home gym machine', (e) => e.rig === 'gym'], ['cable', 'Cables', (e) => e.rig === 'cable'], ['mach', 'Gym machines', (e) => e.rig === 'mach'], ['smith', 'Smith machine', (e) => e.rig === 'smith'], ['rower', 'Rowing machine', (e) => e.rig === 'rower'], ['tread', 'Treadmill', (e) => e.rig === 'tread'], ['ellip', 'Elliptical', (e) => e.rig === 'ellip'], ['stairs', 'Stair climber', (e) => e.rig === 'stairs'], ['airbike', 'Air bike', (e) => e.rig === 'airbike'], ['bag', 'Heavy bag', (e) => e.rig === 'bag'], ['jab', 'Jab bag', (e) => e.rig === 'jab'], ['dend', 'Double-end bag', (e) => e.rig === 'dend'], ['speed', 'Speed bag', (e) => e.rig === 'speed'], ['bike', 'Bike', (e) => e.rig === 'bike'], ['rope', 'Skipping rope', (e) => e.rig === 'rope'], ['wheel', 'Ab wheel', (e) => e.rig === 'wheel'], ['ball', 'Inflatable ball', (e) => e.rig === 'ball'], ['dome', 'Balance trainer', (e) => e.rig === 'dome'], ['step', 'Step platform', (e) => e.rig === 'step'], ['band', 'Bands', (e) => e.rig === 'band'], ['skill', 'Advanced calisthenics', (e) => !!e.skill], ['wall', 'Wall', (e) => e.rig === 'wall'], ['wheelchair', 'Wheelchair', (e) => !!e.seat?.includes('wheel')], ['preg', 'Pregnancy', (e) => !!e.own?.includes('preg')], ['post', 'After birth', (e) => !!e.own?.includes('post')], ['amp', 'Limb loss', (e) => !!e.own?.includes('amp')], ['weak', 'One weaker side', (e) => !!e.own?.includes('weak')], ['rehab', 'Gentle recovery', (e) => !!e.own?.includes('rehab')], ['bench', 'Bench', (e) => !!e.seat && (['bench', 'incline', 'decline'] as Seat[]).some((s) => e.seat!.includes(s))], ['chair', 'Chair', (e) => !!e.seat?.includes('chair')], ['stool', 'Stool', (e) => !!e.seat?.includes('stool')]];
  const fits = kinds.find((x) => x[0] === k)![2], hold = (e: Exercise) => (k === 'kb' ? 'kb' : k === 'rings' && e.rig === 'straps' ? 'rings' : k === 'straps' ? undefined : toolFor(e, inUse(st.settings.gear.sets), st.settings.gear));
  const list = EXERCISES.filter((e) => fits(e) && (m === 'all' || e.muscles.includes(m)) && nameOf(e.id, hold(e)).toLowerCase().includes(q.trim().toLowerCase()));
  return <main class="page"><h1>{EXERCISES.length} moves, shown in motion</h1><div class="search"><input id="move-search" type="search" placeholder="Search moves" aria-label="Search moves" value={q} onInput={(e) => setQ(e.currentTarget.value)} /></div>
    <div class="chips scroll"><button class={`chip ${m === 'all' ? 'on' : ''}`} onClick={() => setM('all')}>All muscles</button>{(Object.keys(MUSCLES) as Muscle[]).map((k) => <button key={k} class={`chip ${m === k ? 'on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{MUSCLES[k]}</button>)}</div>
    <div class="chips scroll">{kinds.map(([id, n]) => <button key={id} class={`chip ${k === id ? 'on' : ''}`} aria-pressed={k === id} onClick={() => setK(id)}>{n}</button>)}</div>
    {list.length ? <ul class="grid">{list.map((e) => <li key={e.id}><button onClick={() => open(e.id, hold(e))}><Thumb id={e.id} figure={figureFor(st.settings, e.id)} tool={hold(e)} /><b>{nameOf(e.id, hold(e))}</b><span>{e.muscles.map((x) => MUSCLES[x]).join(', ')}</span></button></li>)}</ul> : <p class="lead">No moves match. Try another word or muscle.</p>}</main>;
}
const HELD: Partial<Record<Tool, string>> = { pb: 'Block dumbbell', db: 'Dumbbell', kb: 'Kettlebell' };
export function MoveSheet({ id, tool: first, close }: { id: string; /** What the list or workout showed. */ tool?: Tool; close(): void }) {
  const st = useStore(), [ver, setVer] = useState(id), [held, setHeld] = useState(first), e = BY_ID[ver] ?? BY_ID[id], sets = inUse(st.settings.gear.sets), own = toolsFor(e, sets), tool = held && (own.includes(held) || (held === 'kb' && !!e.kb) || (held === 'rings' && e.rig === 'straps')) ? held : toolFor(e, sets, st.settings.gear), name = nameOf(e.id, tool), thing = tool === 'kb' ? 'kettlebell' : 'dumbbell';
  return <div class="veil" role="dialog" aria-modal="true" aria-label={name} onClick={(x) => x.target === x.currentTarget && close()}><div class="sheet"><div class="stagebox"><Coach ex={e} figure={figureFor(st.settings, id)} tool={tool} /></div><div class="info"><button class="ib x" data-first onClick={close} aria-label="Close"><Icon n="close" /></button><h2>{name}</h2>{loads(e, st.settings.sore).length > 0 && <p class="warn">This move loads {loads(e, st.settings.sore).map((j) => JOINTS[j].soft).join(' and ')}, so your workouts leave it out.</p>}
    {!plain(st.settings.able) && (fit(e, st.settings.able) ? sideText(e, st.settings.able) && <p class="note">You do this with your {sideText(e, st.settings.able)!.toLowerCase()}.</p> : <p class="warn">This move does not suit what you set under Your body, so your workouts leave it out.</p>)}{e.skill && <p class="note">An advanced skill. Warm up your wrists and shoulders, use a mat, and get the step before it solid first.</p>}
    {own.length > 1 && <div class="chips" role="radiogroup" aria-label="Show with">{own.map((t) => <button key={t} class={`chip ${tool === t ? 'on' : ''}`} role="radio" aria-checked={tool === t} onClick={() => setHeld(t)}>{HELD[t]}</button>)}</div>}
    <TipList e={e} tool={tool} /><Versions e={e} pick={setVer} /><dl><dt>Works</dt><dd>{e.muscles.map((x) => MUSCLES[x]).join(', ')}{e.also.length ? `, with help from ${e.also.map((x) => MUSCLES[x].toLowerCase()).join(' and ')}` : ''}</dd><dt>Needs</dt><dd>{needs(e, thing)}</dd>{rangeText(e) && <><dt>Range</dt><dd>{rangeText(e)}, as the coach shows it. Stay where it feels smooth.</dd></>}<dt>Level</dt><dd>{['Beginner', 'Intermediate', 'Advanced'][e.level - 1]}{e.impact ? ', with jumping' : ''}</dd></dl><MoveTargets key={e.id} e={e} />{!isTv && <Switch id="skip" on={!st.settings.pro.skip.includes(id)} set={(v) => setSkip(id, !v)} label="Use in my workouts" sub="When Repboard builds them" />}</div></div></div>;
}

function TipSettings() {
  const t = useStore().settings.tips, put = (p: Partial<typeof t>) => setSettings({ tips: { ...t, ...p } });
  return <><h2>Form tips</h2><Switch id="tips-board" on={t.board} set={(board) => put({ board })} label="Show tips during each move" sub="How to do it, how to breathe and what to avoid, on the phone and the TV" />{t.board && <div class="chips" role="radiogroup" aria-label="Change the tip every">{[5, 8, 12].map((n) => <button key={n} role="radio" aria-checked={t.every === n} class={`chip ${t.every === n ? 'on' : ''}`} onClick={() => put({ every: n })}>Every {n} s</button>)}</div>}
    <Switch id="tips-line" on={t.lineup} set={(lineup) => put({ lineup })} label="Show a tip under each move in the overview" /></>;
}
/** What to do, how to breathe, what to avoid and where to feel it. */
export function TipList({ e, tool }: { e: Exercise; tool?: string }) { return <ul class="tiplist">{(Object.keys(TIP) as TipKind[]).map((k) => { const l = tipsFor(e, tool).filter((t) => t.kind === k); return <li key={k}><b>{TIP[k]}</b><span>{l.map((t) => `${t.text}.`).join(' ')}</span></li>; })}</ul>; }
/** Easier, different and harder versions. Tapping one shows how it moves. */
function Versions({ e, pick }: { e: Exercise; pick(id: string): void }) {
  const root = rootOf(e), all = familyOf(e); if (!all.length) return null; const chip = (v: Exercise, t: string) => <button key={v.id} class={`chip ${v.id === e.id ? 'on' : ''}`} aria-pressed={v.id === e.id} onClick={() => pick(v.id)}>{t}</button>, cut = (v: Exercise) => { const t = v.name.slice(root.name.length + 2); return t[0].toUpperCase() + t.slice(1); };
  return <div class="versions"><h3>{plural(all.length, 'version')}</h3><div class="chips">{chip(root, 'Standard')}</div>{(Object.keys(WAYS) as Way[]).map((w) => { const l = all.filter((v) => v.way === w); return l.length > 0 && <div key={w}><h3>{WAYS[w]}</h3><div class="chips">{l.map((v) => chip(v, cut(v)))}</div></div>; })}</div>;
}
const SOURCES: [string, string, string][] = [
  ['Lift each muscle at least twice a week, about 10 sets a week for growth, 2 to 3 heavier sets for strength', 'ACSM position stand on resistance training, 2026', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823'],
  ['Rest about 60 to 90 seconds between lifting sets', 'Singer and colleagues, 2024', 'https://doaj.org/article/18363f4031e0487793db2084bee23f38'],
  ['Reps of about 0.5 to 8 seconds build similar muscle, and slower lowering with a faster lift looks favorable', 'Wilk and colleagues, review of movement tempo, 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8310485/'],
  ['Intervals trim body fat slightly more than steady cardio, in less time', 'Poon and colleagues, umbrella review, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11560999/'],
  ['Four-minute hard intervals to raise VO2 max', 'Helgerud and colleagues, 2007', 'https://pubmed.ncbi.nlm.nih.gov/17414804/'],
  ['Pregnancy: 150 minutes a week of moderate activity, with rules on what to leave out and when to stop', 'Canadian guideline for physical activity throughout pregnancy, 2019', 'https://www.gov.nl.ca/tcar/files/Canadian-Guideline-for-Physical-Activity-Throughout-Pregnancy.pdf'],
  ['Spinal cord injury: aerobic and strength work for the muscles that work, twice a week or more', 'Martin Ginis and colleagues, 2018', 'https://link.springer.com/article/10.1038/s41393-017-0017-3'],
  ['Limb loss, stroke and one-sided weakness', 'National Center on Health, Physical Activity and Disability', 'https://www.nchpad.org/resources/stroke/'],
  ['Returning after a cold or flu', 'Snyders and colleagues, review, 2022', 'https://bjsm.bmj.com/content/early/2021/12/15/bjsports-2021-104719'],
  ['150 to 300 moderate or 75 to 150 vigorous minutes a week, plus two strength days', 'World Health Organization guidelines', 'https://www.ncbi.nlm.nih.gov/books/NBK566048/'],
];
export function SettingsPage() {
  const st = useStore(), s = st.settings, [adv, setAdv] = useState(false); if (adv) return <AdvancedPage back={() => { setAdv(false); scrollTo(0, 0); }} />;
  return <main class="page narrow settings"><h1>Settings</h1>
    <h2>Profiles</h2><ProfileList />
    <SyncSettings />
    <Equipment />
    <CoachSettings />
    <TrackSettings />
    <DataSettings />
    <h2>Your level</h2><div class="goals three" role="radiogroup" aria-label="Level">{([[1, 'Beginner', 'New or returning'], [2, 'Intermediate', 'Training most weeks'], [3, 'Advanced', 'Years of training']] as [Level, string, string][]).map(([l, n, t]) => <button key={l} role="radio" aria-checked={s.level === l} class={s.level === l ? 'on' : ''} onClick={() => setSettings({ level: l })}><b>{n}</b><span>{t}</span></button>)}</div>
    <Switch id="skills" on={s.skills} set={(v) => setSettings({ skills: v })} label="Advanced calisthenics" sub="Muscle-ups, levers, planches, flags and handstands in Strength and Abs. The Calisthenics skills format always has them" />
    <h2>Which moves</h2><p class="note">For workouts and plans. Workouts you build yourself keep the moves you chose.</p><MoveRules /><LeastWeight />
    <h2>Variety</h2><p class="note">Every move has easier, harder and different versions. Choose how often your workouts use them. During a workout, tap Easier or Harder to change the move on the spot.</p><div class="goals three" role="radiogroup" aria-label="Variety">{([[0, 'Standard moves', 'No versions'], [1, 'Some versions', 'About one move in four'], [2, 'Many versions', 'Most moves']] as [0 | 1 | 2, string, string][]).map(([v, n, t]) => <button key={v} role="radio" aria-checked={s.vary === v} class={s.vary === v ? 'on' : ''} onClick={() => setSettings({ vary: v })}><b>{n}</b><span>{t}</span></button>)}</div>
    <TipSettings />
    <BodyNeeds />
    <SoreSettings />
    <IllSettings />
    <StartWeights />
    <h2>Screen colors</h2><div class="goals three" role="radiogroup" aria-label="Screen colors">{([['classic', 'Classic', 'Red, blue, green'], ['safe', 'Color-blind friendly', 'Orange, blue, gray'], ['night', 'Night', 'Darker, for a dim room']] as [Look, string, string][]).map(([k, n, t]) => <button key={k} role="radio" aria-checked={s.look === k} class={s.look === k ? 'on' : ''} onClick={() => setSettings({ look: k })}><span class={`swatch look-${k}`} aria-hidden="true"><i /><i /><i /><i /></span><b>{n}</b><span>{t}</span></button>)}</div>
    <PaceSettings />
    <SoundSettings /><MusicSettings />
    <button class="advlink" onClick={() => { setAdv(true); scrollTo(0, 0); }}><span><b>Advanced settings</b><small>Progression, heart rate zones, camera, moves to leave out, picture quality, copies and settings as text</small></span><Icon n="sliders" /></button>
    <h2>How workouts are built</h2><ul class="sources">{SOURCES.map(([a, b, u]) => <li key={u}>{a}. <a href={u} target="_blank" rel="noreferrer">{b}</a></li>)}</ul><SafetySettings />
  </main>;
}
