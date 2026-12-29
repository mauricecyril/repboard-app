import { JOINTS, REGIONS, soreText, type Joint } from '../engine/joints.ts';
import { setSettings, useStore } from '../store.ts';

const HOW: [0 | 1 | 2, string][] = [[0, 'Fine'], [1, 'Go easy'], [2, 'Avoid']];
/** Which joints are sore, and how far to stay away from loading them. */
export function SoreSettings() {
  const s = useStore().settings, any = Object.values(s.sore).some(Boolean);
  return <><h2 id="sore">Sore spots</h2><p class="note">Workouts, warm-ups, plans and swaps go around the spots you mark.</p>
    {(Object.keys(REGIONS) as (keyof typeof REGIONS)[]).map((r) => <section key={r}><h3>{REGIONS[r]}</h3>{(Object.keys(JOINTS) as Joint[]).filter((j) => JOINTS[j].at === r).map((j) => <div class="sore" key={j}><b>{JOINTS[j].name}</b><div class="seg" role="radiogroup" aria-label={JOINTS[j].name}>{HOW.map(([v, t]) => <button key={v} role="radio" aria-checked={(s.sore[j] ?? 0) === v} class={(s.sore[j] ?? 0) === v ? 'on' : ''} onClick={() => { const n = { ...s.sore }; if (v) n[j] = v; else delete n[j]; setSettings({ sore: n }); }}>{t}</button>)}</div></div>)}</section>)}
    {any && <button class="btn sorted" onClick={() => setSettings({ sore: {} })}>Clear all sore spots</button>}
    <p class="note">{any ? `Go easy leaves out the moves that ask the most of ${soreText(s.sore)}. Avoid leaves out every move that loads the spot. ` : ''}This is general guidance, not medical advice. See a doctor or physiotherapist about pain that is sharp, new or not getting better.</p></>;
}
