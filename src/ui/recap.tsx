import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Stage } from '../coach/stage.ts';
import type { Figure } from '../coach/figure.ts';
import type { Muscle } from '../data/exercises.ts';
import { cheer, compare, glow, numbers, observations, trained, type Num, type RecapOptions } from '../engine/recap.ts';
import { figureFor } from '../coach/figure.ts';
import { get, setSettings, useStore } from '../store.ts';
import type { Entry } from '../engine/log.ts';
import { Switch } from './build.tsx';
import { calm } from './coach.tsx';
import { isTv, plural } from './env.ts';
import { MUSCLES } from './pages.tsx';

const change = (p: Partial<RecapOptions>) => setSettings({ recap: { ...get().settings.recap, ...p } });
/** The body with the trained muscles lit up. It turns by itself, or with a finger, a mouse or the arrow keys. */
function Turning({ levels, figure, spin, label }: { levels: Partial<Record<Muscle, number>>; figure: Figure; spin: boolean; label: string }) {
  const box = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), on = useRef(spin), at = useRef(20), [failed, fail] = useState(false); on.current = spin && !calm();
  useEffect(() => {
    const el = box.current!, c = document.createElement('canvas'); el.append(c); let s: Stage; try { s = new Stage(c, { figure, lowPower: isTv }); } catch { fail(true); c.remove(); return; }
    stage.current = s; s.showBody(levels); let raf = 0, last = 0, held: number | null = null;
    const fit = () => s.size(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight), Math.min(devicePixelRatio || 1, isTv ? 1 : 2)), ro = new ResizeObserver(fit); ro.observe(el); fit();
    const loop = (t: number) => { raf = requestAnimationFrame(loop); if (document.hidden) return; const dt = Math.min(100, t - last); last = t; if (on.current && held === null) at.current -= dt * 0.03; s.draw(0, at.current); }; raf = requestAnimationFrame(loop);
    const down = (e: PointerEvent) => { held = e.clientX; }, move = (e: PointerEvent) => { if (held !== null) { at.current -= (e.clientX - held) * 0.6; held = e.clientX; } }, up = () => { held = null; }, key = (e: KeyboardEvent) => { if (!isTv && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); at.current += e.key === 'ArrowLeft' ? 20 : -20; } };
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('keydown', key); s.dispose(); s.renderer.forceContextLoss(); c.remove(); stage.current = null; };
  }, []);
  useEffect(() => { stage.current?.setFigure(figure); stage.current?.showBody(levels); }, [levels, figure]);
  return <div class="turning"><div class="coach" ref={box} role="img" tabIndex={isTv ? undefined : 0} aria-label={label}>{failed && <p>The 3D body needs WebGL, which this browser has turned off.</p>}</div>{!failed && <div class="row"><button class="btn" onClick={() => { at.current = 0; change({ spin: false }); }}>Front</button><button class="btn" onClick={() => { at.current = 180; change({ spin: false }); }}>Back</button><button class="btn" aria-pressed={spin} onClick={() => change({ spin: !spin })}>{spin ? 'Stop turning' : 'Turn'}</button></div>}</div>;
}
const NAME: Record<Num, string> = { minutes: 'Minutes', sets: 'Sets', reps: 'Reps', lb: 'Pounds lifted', beat: 'Average heart rate' }, big = (n: number) => Math.round(n).toLocaleString();
const half = (n: number) => `${Math.floor(n) || ''}${n % 1 ? '½' : ''}` || '0';

/** Everything about one finished workout. */
export function Recap({ e, seed }: { e: Entry; seed: string }) {
  const st = useStore(), o = st.settings.recap, h = st.history, list = useMemo(() => trained(e.log), [e.log]), levels = useMemo(() => glow(list), [list]), n = numbers(e), c = useMemo(() => compare(e, h, o.vs), [e, h, o.vs]), said = useMemo(() => observations(e, h), [e, h]), days = c && c.n === 1 ? new Date(c.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  return <div class="recap">{o.cheer && <p class="cheer">{cheer(e, h)}</p>}
    {o.body && list.length > 0 && <><h2>Muscles you trained</h2><div class="worked"><Turning levels={levels} figure={figureFor(st.settings, seed)} spin={o.spin} label={`Body with the trained muscles lit up: ${list.map(([m]) => MUSCLES[m]).join(', ')}`} /><ul class="work">{list.map(([m, v]) => <li key={m}><span>{MUSCLES[m]}</span><i style={{ width: `${(v / list[0][1]) * 100}%`, opacity: 0.35 + 0.65 * (v / list[0][1]) }} /><b>{half(v)} {v <= 1 ? 'set' : 'sets'}</b></li>)}</ul></div><p class="note">Brighter means more sets. Helping muscles count half.</p></>}
    {o.stats && <><h2>Your numbers</h2><dl class="tiles">{(Object.keys(n) as Num[]).map((k) => <div class="tile" key={k}><dt>{NAME[k]}</dt><dd>{big(n[k]!)}</dd></div>)}<div class="tile"><dt>Moves</dt><dd>{e.log?.length ?? e.ex.length}</dd></div><div class="tile"><dt>Muscle groups</dt><dd>{list.length}</dd></div></dl></>}
    {o.compare && <><h2>Compared with {o.vs === 'last' ? 'last time' : 'your usual'}</h2><div class="chips" role="group" aria-label="Compare with">{([['last', 'Last one like this'], ['usual', 'My usual']] as const).map(([k, t]) => <button key={k} class={`chip ${o.vs === k ? 'on' : ''}`} aria-pressed={o.vs === k} onClick={() => change({ vs: k })}>{t}</button>)}</div>
      {c ? <><table class="versus"><thead><tr><th scope="col"></th><th scope="col">This one</th><th scope="col">{c.n === 1 ? days : 'Usual'}</th><th scope="col">Change</th></tr></thead><tbody>{c.rows.map((r) => { const d = r.now - r.was; return <tr key={r.k}><th scope="row">{NAME[r.k]}</th><td>{big(r.now)}</td><td>{big(r.was)}</td><td>{d > 0 ? '+' : d < 0 ? '−' : ''}{d ? big(Math.abs(d)) : 'Same'}</td></tr>; })}</tbody></table><p class="note">{c.n === 1 ? 'Your last workout of the same type.' : `The average of your last ${plural(c.n, 'workout')} of the same type.`}</p></> : <p class="note">This is your first logged workout of this type, so there is nothing to compare yet.</p>}</>}
    {o.notes && said.length > 0 && <><h2>Worth knowing</h2><ul class="said2">{said.map((x) => <li key={x}>{x}</li>)}</ul></>}
  </div>;
}
export function RecapOptionsList() {
  const o = useStore().settings.recap, put = change;
  return <><Switch id="rc-body" on={o.body} set={(v) => put({ body: v })} label="Muscles on the 3D body" sub="Lights up what you trained" />{o.body && <Switch id="rc-spin" on={o.spin} set={(v) => put({ spin: v })} label="Turn the body by itself" sub="You can always turn it with a finger" />}<Switch id="rc-stats" on={o.stats} set={(v) => put({ stats: v })} label="Your numbers" sub="Sets, reps, weight lifted and more" /><Switch id="rc-comp" on={o.compare} set={(v) => put({ compare: v })} label="Comparison" sub="With your last workout of the type, or your usual" /><Switch id="rc-notes" on={o.notes} set={(v) => put({ notes: v })} label="Observations" sub="Personal bests, streaks and muscles that need a turn" /><Switch id="rc-cheer" on={o.cheer} set={(v) => put({ cheer: v })} label="Encouragement" /></>;
}
