import { useEffect, useRef, useState } from 'preact/hooks';
import { BEEPS, BUZZERS, CUES, Sound, type Beep, type Buzzer, type Cue } from '../engine/audio.ts';
import { addClip, editClip, LIMIT, removeClip, useClips, type Clip } from '../engine/clips.ts';
import type { Hype, When } from '../engine/hype.ts';
import { clipRefs, get, setSettings, useStore } from '../store.ts';
import { isTv } from './env.ts';
import { Icon } from './icons.tsx';
import { Switch } from './build.tsx';

let demo: Sound | null = null, off: ReturnType<typeof setTimeout> | undefined;
/** Plays a sample with the current settings, even when sounds are off. */
function sample(f: (s: Sound) => void, ids: string[] = []) {
  demo ??= new Sound({ ...get().settings, sound: true }); const s = demo; s.opt = { ...get().settings, rate: get().settings.pro.rate, clips: clipRefs(), sound: true, volume: Math.max(0.05, get().settings.volume) }; s.hush(); s.unlock(); void s.prepare(ids).then(() => { s.fresh(); f(s); });
  clearTimeout(off); off = setTimeout(() => { demo?.close(); demo = null; }, 40000);
}
const secs = (n: number) => (n < 10 ? `${Math.round(n * 10) / 10} s` : `${Math.round(n)} s`);

/** Record with the microphone or pick a file. */
function AddSound({ use }: { use: Clip['use'] }) {
  const [state, setState] = useState<'idle' | 'live' | 'busy'>('idle'), [left, setLeft] = useState(0), [note, setNote] = useState(''), rec = useRef<{ m: MediaRecorder; s: MediaStream; t: ReturnType<typeof setInterval> } | null>(null), max = LIMIT[use], gone = useRef(false);
  const end = () => { const r = rec.current; if (!r) return; clearInterval(r.t); if (r.m.state !== 'inactive') r.m.stop(); r.s.getTracks().forEach((t) => t.stop()); rec.current = null; };
  useEffect(() => () => { gone.current = true; end(); }, []);
  const take = async (b: Blob, name: string) => {
    setState('busy'); try { const r = await addClip(b, name, use); setNote(`${r.clip.name} added, ${secs(r.clip.sec)}.${r.saved ? '' : ' This browser cannot store sounds, so it lasts until you close the page.'}`); } catch (e) { setNote((e as Error).message); } setState('idle');
  };
  const record = async () => {
    setNote(''); demo?.hush(); if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) { setNote('Recording is not available here. Choose a sound file instead.'); return; }
    let s: MediaStream; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { setNote((e as Error).name === 'NotFoundError' ? 'No microphone was found. Choose a sound file instead.' : 'The microphone is blocked. Allow it for Repboard in your settings, or choose a sound file instead.'); return; }
    if (gone.current) { s.getTracks().forEach((t) => t.stop()); return; }
    const m = new MediaRecorder(s), bits: Blob[] = [], at = Date.now(); m.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); }; m.onstop = () => { if (!gone.current) void take(new Blob(bits, { type: m.mimeType }), `Recording ${new Date().toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`); };
    m.start(); setLeft(max); setState('live'); rec.current = { m, s, t: setInterval(() => { const l = max - (Date.now() - at) / 1000; setLeft(l); if (l <= 0) end(); }, 100) };
  };
  if (isTv) return <p class="note">Add sounds in Repboard on your phone. They play here when you cast.</p>;
  return <div class="record">{state === 'live' ? <button class="btn solid live" onClick={end}><i aria-hidden="true" /> Stop recording<span>{Math.max(0, Math.ceil(left))} s left</span></button> : <div class="row"><button class="btn" disabled={state === 'busy'} onClick={() => void record()}><i class="dot" aria-hidden="true" /> Record</button><label class="btn file" for={`snd-${use}`}>Choose a sound file<input id={`snd-${use}`} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void take(f, f.name.replace(/\.[^.]+$/, '')); }} /></label></div>}
    <p class="note" role="status">{note || (state === 'busy' ? 'Getting your sound ready…' : `Up to ${max} seconds. Longer files are cut, and silence at each end is removed.`)}</p></div>;
}
function ClipRow({ c, children }: { c: Clip; children?: preact.ComponentChildren }) {
  const drop = () => { const s = get().settings; removeClip(c.id); setSettings({ cues: Object.fromEntries(Object.entries(s.cues).filter(([, v]) => v !== c.id)) }); };
  return <li><button class="ib" aria-label={`Play ${c.name}`} onClick={() => sample((s) => s.clip(c.id), [c.id])}><Icon n="play" s={18} /></button><label class="name"><input value={c.name} maxLength={40} aria-label="Name" onChange={(e) => { const v = e.currentTarget.value.trim(); if (v) editClip(c.id, { name: v }); else e.currentTarget.value = c.name; }} /><small>{secs(c.sec)}</small></label><button class="ib" aria-label={`Remove ${c.name}`} onClick={drop}><Icon n="close" s={18} /></button>{children}</li>;
}

export function SoundSettings() {
  const s = useStore().settings, clips = useClips(), mine = clips.filter((c) => c.use === 'cue'), talk = clips.filter((c) => c.use === 'coach'), cue = (k: Cue, id?: string) => { const cues = { ...s.cues }; if (id) cues[k] = id; else delete cues[k]; setSettings({ cues }); };
  const play = (k: Cue, ids: string[] = []) => sample((x) => (k === 'count' ? x.count(3) : k === 'buzzer' ? x.buzzer() : k === 'reps' ? x.repsDone() : x[k]()), ids), hype = (p: Partial<Hype>) => setSettings({ hype: { ...s.hype, ...p } }), h = s.hype, has = (k: Cue) => mine.some((c) => c.id === s.cues[k]);
  const own = (k: Cue) => mine.map((c) => <button key={c.id} class={`chip mine ${s.cues[k] === c.id ? 'on' : ''}`} aria-pressed={s.cues[k] === c.id} onClick={() => { cue(k, c.id); play(k, [c.id]); }}>{c.name}</button>);
  return <><h2>Sound</h2><Switch id="snd" on={s.sound} set={(v) => setSettings({ sound: v })} label="Buzzer and countdown" sub="Buzzer at the end of every interval, beeps before each change" /><Switch id="voice" on={s.voice} set={(v) => setSettings({ voice: v })} label="Voice prompts" sub="Says the next move and when to switch sides" />
    <label class="field vol" for="vol">Volume<input id="vol" type="range" min="0" max="1" step="0.05" value={s.volume} onInput={(e) => setSettings({ volume: parseFloat(e.currentTarget.value) })} /></label>
    <h3>Buzzer</h3><div class="chips">{(Object.keys(BUZZERS) as Buzzer[]).map((k) => <button key={k} class={`chip ${!has('buzzer') && s.buzzer === k ? 'on' : ''}`} aria-pressed={!has('buzzer') && s.buzzer === k} onClick={() => { cue('buzzer'); setSettings({ buzzer: k }); play('buzzer'); }}>{BUZZERS[k]}</button>)}{own('buzzer')}</div>
    <h3>Countdown</h3><div class="chips">{[0, 3, 5, 10].map((n) => <button key={n} class={`chip ${s.count === n ? 'on' : ''}`} aria-pressed={s.count === n} onClick={() => setSettings({ count: n })}>{n ? `Last ${n} seconds` : 'Off'}</button>)}</div>
    {s.count > 0 && <><h3>Countdown sound</h3><div class="chips">{(Object.keys(BEEPS) as Beep[]).map((k) => <button key={k} class={`chip ${!has('count') && s.beep === k ? 'on' : ''}`} aria-pressed={!has('count') && s.beep === k} onClick={() => { cue('count'); setSettings({ beep: k }); play('count'); }}>{BEEPS[k]}</button>)}{own('count')}</div>{has('count') && <p class="note">Sounds up to 1 second play on every beat. Longer ones play once, from the first beat.</p>}</>}
    <h3>Your own sounds</h3><p class="note">Use your voice, a clip or a file. New sounds appear next to the built-in buzzers and countdowns.</p>{mine.length > 0 && <ul class="clips">{mine.map((c) => <ClipRow key={c.id} c={c} />)}</ul>}<AddSound use="cue" />
    {mine.length > 0 && <details class="tune"><summary><b>Use them at other moments</b><span>Start of work, switching sides, reps done and the finish</span></summary>{(['go', 'half', 'reps', 'finish'] as Cue[]).map((k) => <fieldset key={k}><legend>{CUES[k]}</legend><div class="chips"><button class={`chip ${has(k) ? '' : 'on'}`} aria-pressed={!has(k)} onClick={() => { cue(k); play(k); }}>Built in</button>{own(k)}</div></fieldset>)}</details>}
    <h2>Coaching and motivation</h2><Switch id="h-form" on={h.form} set={(v) => hype({ form: v })} label="Form tips" sub="The coach says how to do the move while you work" /><Switch id="h-cheer" on={h.cheer} set={(v) => hype({ cheer: v })} label="Motivation" sub="Encouragement during work and rest" />
    {(h.form || h.cheer) && <><h3>How often?</h3><div class="chips">{([[1, 'Now and then'], [2, 'Every interval'], [3, 'As much as possible']] as const).map(([k, n]) => <button key={k} class={`chip ${h.often === k ? 'on' : ''}`} aria-pressed={h.often === k} onClick={() => hype({ often: k })}>{n}</button>)}</div></>}
    {h.cheer && <><h3>Who motivates you?</h3><div class="chips">{([['voice', 'Built-in voice'], ['mine', 'My recordings'], ['both', 'Both, in turn']] as const).map(([k, n]) => <button key={k} class={`chip ${h.from === k ? 'on' : ''}`} aria-pressed={h.from === k} onClick={() => hype({ from: k })}>{n}</button>)}<button class="chip" onClick={() => sample((x) => { x.opt.hype = { ...h, cheer: true }; x.cheer('work', Math.floor(Math.random() * 24), 99); }, talk.map((c) => c.id))}>Hear one</button></div>
      <h3>Your recordings</h3>{h.from === 'mine' && !talk.length && <p class="warn">Add a recording, or motivation stays silent.</p>}{talk.length > 0 && <ul class="clips">{talk.map((c) => <ClipRow key={c.id} c={c}><div class="chips when" role="radiogroup" aria-label={`When to play ${c.name}`}>{([['work', 'During work'], ['rest', 'During rest'], ['end', 'At the end']] as [When, string][]).map(([k, n]) => <button key={k} role="radio" aria-checked={c.when === k} class={`chip ${c.when === k ? 'on' : ''}`} onClick={() => editClip(c.id, { when: k })}>{n}</button>)}</div></ClipRow>)}</ul>}<AddSound use="coach" /></>}</>;
}
