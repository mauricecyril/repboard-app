// The user's own body and how they feel: what workouts should leave out, and what the coach looks like.
import { useMemo } from 'preact/hooks';
import { BY_ID, EXERCISES } from '../data/exercises.ts';
import { ABLE, fit, LIMBS, plain, PREG, stateName, type Able, type LimbKey, type Preg, type State } from '../engine/able.ts';
import { easeOf, illDays, ILLS, type Ill } from '../engine/ease.ts';
import { isoDay } from '../engine/plan.ts';
import { figureFor } from '../coach/figure.ts';
import { setSettings, useStore } from '../store.ts';
import { Switch } from './build.tsx';
import { Coach } from './coach.tsx';
import { plural } from './env.ts';
import { Stepper } from './pace.tsx';

/** Moves that show a body well, first the ones that need the least. */
const SHOW = ['lateral-raise', 'squat', 'sit-stand', 'seat-punch', 'seat-tap', 'chair-side-leg', 'seat-jack', 'seat-breathe'];
export function BodyNeeds() {
  const s = useStore().settings, a = s.able, put = (p: Partial<Able>) => setSettings({ able: { ...a, ...p } }), on = !plain(a), n = useMemo(() => EXERCISES.filter((e) => fit(e, a) && (on || !e.own || e.own.includes('all'))).length, [a]);
  const show = SHOW.map((i) => BY_ID[i]).find((e) => fit(e, a) && (a.chair ? e.seat?.includes('wheel') : true)) ?? BY_ID['seat-breathe'], arms = a.al > 3 || a.ar > 3, legs = a.ll > 3 || a.lr > 3;
  return <><h2 id="body-needs">Your body</h2><p class="note">Pregnancy, injury, disability or limb loss. Workouts, warm-ups, plans and swaps use only moves that suit what you set here, and your coach looks and moves the same way. It stays on your devices.</p>
    {on && <div class="coachbox"><div class="live"><Coach ex={show} figure={figureFor(s, 'body')} seat={a.chair ? 'wheel' : undefined} /></div><div><p><b>{plural(n, 'move')}</b> {n === 1 ? 'suits' : 'suit'} you, before your equipment and level are counted.</p>{n < 25 && <p class="note">That is a short list, so workouts will repeat moves. A physiotherapist can show you more that fit you.</p>}<button class="btn" onClick={() => setSettings({ able: { ...ABLE } })}>Clear all of this</button></div></div>}
    <h3>Pregnancy and birth</h3><div class="chips" role="radiogroup" aria-label="Pregnancy and birth">{PREG.map((t, i) => <button key={t} role="radio" aria-checked={a.preg === i} class={`chip ${a.preg === i ? 'on' : ''}`} onClick={() => put({ preg: i as Preg })}>{t}</button>)}</div>
    {a.preg > 0 && <div class="safety"><p>{a.preg === 4 ? 'Ask your doctor or midwife when you can start again, above all after a caesarean or a difficult birth. Begin with breathing, pelvic floor and walking, and build up slowly. Stop if you leak, feel heaviness or bulging, or bleeding gets heavier.' : 'Ask your doctor or midwife before you train. Some conditions, such as bleeding, a low-lying placenta later on, high blood pressure or a risk of early labour, mean you should not exercise or need a plan of your own.'}</p>{a.preg < 4 && <p>Workouts leave out jumping, hanging, balance tools and fast heavy lifts, and stay at an effort where you can talk. From the second trimester they also leave out lying on your back or front, crunches and hard twists. Drink enough, do not overheat, and stop for bleeding, fluid, dizziness, chest pain, a headache, calf pain or contractions.</p>}</div>}
    <h3>Arms and legs</h3>{(Object.keys(LIMBS) as LimbKey[]).map((k) => <label class="field limb" key={k} for={`limb-${k}`}>{LIMBS[k]}<select id={`limb-${k}`} value={a[k]} onChange={(e) => put({ [k]: Number(e.currentTarget.value) as State })}>{([0, 1, 2, 3, 4, 5] as State[]).map((v) => <option key={v} value={v}>{stateName(k, v)}</option>)}</select></label>)}
    {arms && <Switch id="arm-on" on={a.armOn} set={(v) => put({ armOn: v })} label="I train with my prosthetic arm on" sub="Moves still never put your weight or a heavy load on it" />}{legs && <Switch id="leg-on" on={a.legOn} set={(v) => put({ legOn: v })} label="I train with my prosthetic leg on" sub="Adds standing moves. Jumps, deep lunges and one-leg balances stay out" />}
    {(a.al === 3 || a.ar === 3 || a.ll === 3 || a.lr === 3) && <p class="note">An injured limb stays still in every move. When your doctor or physiotherapist says it can work again, change it to Weaker.</p>}
    <h3>Position and balance</h3>
    <Switch id="ab-chair" on={a.chair} set={(v) => put({ chair: v })} label="I train in a wheelchair" sub="Seated moves, with your legs resting. Lock the brakes first" />
    <Switch id="ab-trunk" on={a.trunk} set={(v) => put({ trunk: v })} label="I need support to sit upright" sub="Leaves out leaning, reaching far and sitting without a backrest" />
    <Switch id="ab-floor" on={a.floor} set={(v) => put({ floor: v })} label="I can get down to the floor and up again" sub="Turn off to leave out every floor move" />
    <Switch id="ab-balance" on={a.balance} set={(v) => put({ balance: v })} label="I lose my balance easily" sub="Moves are seated, held or on two feet" />
    {on && <div class="safety"><p><b>Check with a professional first.</b> These rules follow published guidance, but they cannot know your history. A doctor, midwife or physiotherapist can, and their advice comes before anything shown here. Use caution, keep something sturdy within reach, and stop if something hurts or feels wrong. Repboard comes with no warranty.</p>
      {a.chair && <p>If you have a spinal cord injury: shift your weight often to protect your skin, keep cool, and stop if you get a pounding headache, sweating or flushing above your injury. That can be autonomic dysreflexia, which needs help right away.</p>}{(arms || legs) && <p>Check your skin, liner and socket before and after. Leave the prosthesis off when there is redness that stays, a sore or swelling.</p>}{(a.al === 1 || a.al === 2 || a.ar === 1 || a.ar === 2 || a.ll === 1 || a.ll === 2 || a.lr === 1 || a.lr === 2) && <p>After a stroke, get medical clearance first, keep breathing through every effort, and rise slowly. Never pull on a weak shoulder.</p>}</div>}</>;
}

const when = (v: Ill['now']) => (v === 'ill' ? 'While ill' : 'While recovering');
export const setIll = (s: { ill: Ill }, now: Ill['now']) => setSettings({ ill: { ...s.ill, now, since: now === 'well' ? undefined : s.ill.since ?? isoDay(new Date()) } });
/** Feeling well, ill or recovering, for the Build page and Settings. */
export function Feeling() {
  const s = useStore().settings, i = s.ill, e = easeOf(i), days = illDays(i, isoDay(new Date()));
  return <><div class="chips" role="radiogroup" aria-label="How you feel">{(Object.keys(ILLS) as Ill['now'][]).map((k) => <button key={k} role="radio" aria-checked={i.now === k} class={`chip ${i.now === k ? 'on' : ''}`} onClick={() => setIll(s, k)}>{ILLS[k]}</button>)}</div>
    {e && <p class="note going">Your schedule stays. Effort is at {e.effort}% and weights at {e.weight}% until you feel well{days > 1 ? `, day ${days} so far` : ''}. {i.now === 'ill' ? 'With a fever, a deep cough, chest symptoms, aching muscles or an upset stomach, rest instead and skip the day.' : 'Move back up over several days, and rest again if symptoms return.'}</p>}</>;
}
export function IllSettings() {
  const s = useStore().settings, i = s.ill, put = (k: 'ill' | 'back', p: Partial<Ill['ill']>) => setSettings({ ill: { ...i, [k]: { ...i[k], ...p } } });
  return <><h2 id="illness">Illness and recovery</h2><p class="note">Keeps your plan running while you are ill or getting over it, with less effort and lighter weights.</p><Feeling />
    {(['ill', 'back'] as const).map((k) => <section key={k}><h3>{when(k)}</h3><Stepper id={`${k}-e`} label="Share of your usual effort" v={i[k].effort} set={(v) => put(k, { effort: Math.round(v) })} min={20} max={100} by={5} unit="%" /><Stepper id={`${k}-w`} label="Share of your usual weights" v={i[k].weight} set={(v) => put(k, { weight: Math.round(v) })} min={20} max={100} by={5} unit="%" /></section>)}
    <p class="note">Effort lowers the reps and the hardest zone. Nothing jumps. Weights and reps from these days do not change what Repboard suggests later. This is general guidance. See a doctor about a fever, chest pain, trouble breathing, or symptoms that last.</p></>;
}
