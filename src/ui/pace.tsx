import { useEffect, useRef } from 'preact/hooks';
import { BY_ID } from '../data/exercises.ts';
import { code, height, MOST, NORMAL, phaseAt, readTempo, same, SAY, TEMPOS, tempoOf, total, type Pace, type Phase, type Tempo, type TempoId } from '../engine/tempo.ts';
import { setSettings, useStore } from '../store.ts';
import { Switch } from './build.tsx';
import { Icon } from './icons.tsx';

const LONG: [keyof Tempo, string][] = [['down', 'Lowering'], ['hold', 'Pause at the bottom'], ['up', 'Lifting'], ['top', 'Pause at the top']];
const secs = (n: number) => `${n} ${n === 1 ? 'second' : 'seconds'}`;
/** A number with less and more buttons, that can also be typed. */
export function Stepper({ id, label, v, set, min, max, by = 1, unit }: { id: string; label: string; v: number; set(v: number): void; min: number; max: number; by?: number; unit?: string }) {
  const go = (x: number) => set(Math.max(min, Math.min(max, Math.round(x * 100) / 100)));
  return <div class="step"><label for={id}>{label}</label><div class="stepper"><button class="ib" type="button" aria-label={`${label}: less`} disabled={v <= min} onClick={() => go(v - by)}><Icon n="minus" s={18} /></button><span><input id={id} type="number" inputMode="decimal" min={min} max={max} step="any" value={v} onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onChange={(e) => { const n = parseFloat(e.currentTarget.value); if (Number.isFinite(n)) go(n); e.currentTarget.value = String(Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n * 100) / 100)) : v); }} />{unit && <i>{unit}</i>}</span><button class="ib" type="button" aria-label={`${label}: more`} disabled={v >= max} onClick={() => go(v + by)}><Icon n="plus" s={18} /></button></div></div>;
}
/** Ready-made tempos and the user's own seconds for each part of a rep. */
export function TempoPick({ t, set, id }: { t: Tempo; set(t: Tempo): void; id: string }) {
  const at = (Object.keys(TEMPOS) as TempoId[]).find((k) => same(tempoOf(k), t)), put = (k: keyof Tempo, v: number) => set(readTempo({ ...t, [k]: v }, t));
  return <div class="tempo"><div class="chips" role="radiogroup" aria-label="Tempo">{(Object.keys(TEMPOS) as TempoId[]).map((k) => <button key={k} role="radio" aria-checked={at === k} class={`chip ${at === k ? 'on' : ''}`} onClick={() => set(tempoOf(k))}>{TEMPOS[k].name}<small>{code(tempoOf(k))}</small></button>)}</div>
    <p class="note">{at ? TEMPOS[at].why : 'Your own tempo.'}</p>
    <div class="phases">{LONG.map(([k, n]) => <Stepper key={k} id={`${id}-${k}`} label={n} v={t[k]} set={(v) => put(k, v)} min={k === 'down' || k === 'up' ? 0.2 : 0} max={MOST} by={0.5} />)}</div>
    <p class="note">Seconds, and parts of a second such as 0.5 work too. Each rep takes {secs(total(t))}.</p></div>;
}
/** Turns time under tension on for any workout. */
export function TempoPanel({ own }: { /** The workout type is built on a tempo, so this only changes which one. */ own: boolean }) {
  const t = useStore().settings.tune, put = (p: Partial<typeof t>) => setSettings({ tune: { ...t, ...p } }), on = t.slow;
  return <details class="tune"><summary><b>Time under tension</b><span>{on ? `${code(t.tempo)}, ${total(t.tempo)} s a rep` : own ? `Standard, ${code(NORMAL)}` : 'Off. Reps go at a natural pace'}</span></summary>
    <Switch id="slow-reps" on={on} set={(slow) => put({ slow })} label={own ? 'Use my own tempo' : 'Set the tempo of every rep'} sub="Seconds for lowering, pausing and lifting" />
    {on && <TempoPick id="tune" t={t.tempo} set={(tempo) => put({ tempo })} />}
    {(on || own) && <fieldset><legend>Time under tension in each set</legend><div class="chips">{[0, 20, 30, 40, 50, 60, 70].map((v) => <button key={v} class={`chip ${t.under === v ? 'on' : ''}`} aria-pressed={t.under === v} onClick={() => put({ under: v })}>{v ? `${v} s` : 'Auto'}</button>)}</div></fieldset>}
    <p class="note">{on || own ? 'Auto keeps sets at 60 seconds or less. Reps you set yourself stay as they are. ' : ''}Slow reps use lighter weights. Holds, jumps, swings and cardio keep their own pace.{own ? ' Slow lowering and the tempo ladder have their own tempos.' : ''}</p></details>;
}

/** A looping example of the pace display. */
function Sample({ p }: { p: Pace }) {
  const bar = useRef<HTMLDivElement>(null), ring = useRef<SVGCircleElement>(null), n = useRef<HTMLElement>(null), say = useRef<HTMLElement>(null), live = useRef(p); live.current = p;
  useEffect(() => { let raf = 0; const e = BY_ID['goblet-squat'], one = total(NORMAL), t0 = performance.now(); const loop = () => {
    raf = requestAnimationFrame(loop); const t = ((performance.now() - t0) / 1000) % (one * 8), k = Math.floor(t / one), x = phaseAt(e, NORMAL, t - k * one, k)!, f = live.current.fill === 'lift' ? height(e, x.anim) ?? 0 : (t - k * one) / one;
    if (bar.current) bar.current.style.transform = `scaleX(${f})`; if (ring.current) ring.current.style.strokeDashoffset = String(100 - f * 100); if (n.current) n.current.textContent = String(k + 1); if (say.current) say.current.textContent = `${SAY[x.phase as Phase]}${x.sec >= 1.5 ? ` ${Math.ceil(x.left)}` : ''}`;
  }; loop(); return () => cancelAnimationFrame(raf); }, []);
  const round = p.style === 'circle' || p.style === 'both';
  return <div class="pacebox" aria-hidden="true"><div class={`reps pace-${p.size} ${round ? 'ringed' : ''}`}>{round && <div class="repring"><svg viewBox="0 0 36 36"><circle class="track" cx="18" cy="18" r="15" /><circle ref={ring} cx="18" cy="18" r="15" pathLength={100} /></svg><b ref={n}>1</b></div>}<div class="repside"><div class="rephead"><span>{round ? '8 reps' : <>Rep <b ref={n}>1</b> of 8</>}</span><em ref={say} /></div>{(p.style === 'bar' || p.style === 'both') && <div class="repbar"><div ref={bar} /></div>}</div></div></div>;
}
export function PaceSettings() {
  const p = useStore().settings.pace, put = (x: Partial<Pace>) => setSettings({ pace: { ...p, ...x } });
  const row = <K extends keyof Pace>(k: K, label: string, l: [Pace[K], string][]) => <><h3>{label}</h3><div class="chips" role="radiogroup" aria-label={label}>{l.map(([v, n]) => <button key={n} role="radio" aria-checked={p[k] === v} class={`chip ${p[k] === v ? 'on' : ''}`} onClick={() => put({ [k]: v } as Partial<Pace>)}>{n}</button>)}</div></>;
  return <><h2 id="pace">Rep pace</h2><p class="note">A bar or circle fills with every rep, so you can match the coach’s speed on the phone and the TV.</p><Sample p={p} />
    {row('style', 'Show', [['bar', 'Bar'], ['circle', 'Circle'], ['both', 'Both'], ['off', 'Only the count']])}
    {p.style !== 'off' && <>{row('fill', 'It fills', [['rep', 'Once each rep'], ['lift', 'Up as you lift, down as you lower']])}{row('size', 'Size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']])}</>}
    <Switch id="pace-tick" on={p.tick} set={(tick) => put({ tick })} label="Tick with each part of the rep" sub="A low tick to lower, a higher one to lift" /></>;
}
