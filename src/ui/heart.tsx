import { useEffect, useState } from 'preact/hooks';
import { addPerson, antStep, canAnt, canPulse, canWeb, checkAnt, choose, editPerson, HEART, hold, look, maxOf, MOST, pick, removePerson, useLive, usePeople, zoneOf, type AntState, type HeartLog, type Live, type Person } from '../pulse.ts';
import { profiles } from '../store.ts';
import { Switch } from './build.tsx';
import { Icon } from './icons.tsx';

/** Fills with effort and takes the color of the zone. The number and zone are always written too. */
export function Ring({ bpm, max, name }: { bpm: number; max: number; name: string }) {
  const z = zoneOf(bpm, max), f = bpm ? Math.min(1, bpm / max) : 0;
  return <svg class={`ring ${bpm ? '' : 'none'}`} viewBox="0 0 100 100" role="img" aria-label={bpm ? `${name}: ${bpm} beats per minute, zone ${z + 1}` : `${name}: no signal`}>
    <circle cx="50" cy="50" r="50" fill="#17191c" /><circle cx="50" cy="50" r="42" class="rim" /><circle cx="50" cy="50" r="42" class="arc" stroke={HEART[z].color} stroke-dasharray={`${(f * 263.9).toFixed(1)} 264`} transform="rotate(-90 50 50)" style={{ opacity: f ? 1 : 0 }} />
    <text x="50" y="57" class="bpm">{bpm || '--'}</text><text x="50" y="74" class="zn">{bpm ? `Zone ${z + 1}` : 'No signal'}</text></svg>;
}
/** Everyone's heart rate, on the player. */
export function Pulse({ list }: { list: Live[] }) { return <ul class={`pulse ${list.length > 4 ? 'many' : ''}`} style={{ '--n': list.length }}>{list.map((p) => <li key={p.id}><Ring {...p} /><b>{p.name}</b></li>)}</ul>; }
export const usePulse = () => { useEffect(hold, []); return useLive(); };

/** Average, highest and time in each zone. */
export function HeartSummary({ h }: { h: HeartLog }) {
  const top = Math.max(...h.z, 1), t = (s: number) => (s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`);
  return <div class="heart"><p><b>{h.avg}</b> average <b>{h.max}</b> highest</p><ul>{HEART.map((z, i) => <li key={z.name}><span>Zone {i + 1}, {z.name.toLowerCase()}</span><i><i style={{ width: `${(h.z[i] / top) * 100}%`, background: z.color }} /></i><em>{t(h.z[i])}</em></li>)}</ul><p class="note">{h.src === 'connect' ? 'Read from Health Connect after the workout.' : 'Recorded live.'}</p></div>;
}

const GUIDE: [string, string][] = [
  ['Pixel Watch, first generation', 'Install the Repboard watch app, open it and press Start. The guide has the steps.'],
  ['Pixel Watch 2 and newer', 'Swipe down on the watch, tap Connected Fitness, then Connect.'],
  ['Fitbit Charge 6', 'Swipe down on the band and tap Broadcast HR.'],
  ['Fitbit Sense 2', 'It has no way to share live heart rate. Turn on heart rate under Health Connect below, and Repboard adds it to your log after the watch syncs.'],
  ['Garmin vívosmart 5', 'Turn on heart rate broadcasting on the band. It sends ANT+, so set up ANT+ below if it does not appear here. Without ANT+, Garmin Connect can share heart rate through Health Connect after the workout.'],
  ['Other Garmin watches', 'Turn on Broadcast Heart Rate. Many send ANT+, and models with Virtual Run also send Bluetooth.'],
  ['PineTime', 'Use InfiniTime 1.16. On the watch open Settings, Heartrate and choose Cont, then open the Heart rate app and press Start. The last four characters of its BLE MAC, under Settings, About, tell two watches apart. It takes one connection at a time, so disconnect it from any app on another phone.'],
  ['Apple Watch', 'Use an iPhone app that shares the watch’s heart rate over Bluetooth, such as HeartCast.'],
  ['Chest straps and armbands', 'Any with Bluetooth or ANT+, such as Garmin, Polar, Wahoo and Coospo. Put it on first. One with both may be listed twice, so add either.'],
];
const FILES = 'https://raw.githubusercontent.com/ant-wireless/ANT-Android-SDKs/master/';
function AntSetup({ a }: { a: AntState | null }) {
  const step = a && antStep(a), apps: [string, boolean, string][] = a ? [['ANT Radio Service', a.radio, 'ANT_Android_SDK/Services/Android_ANTRadioService_4-18-0.apk'], ['ANT+ Plugins Service', a.plugins, 'ANT%2B_Android_SDK/Services/Android_AntPlusPlugins_3-9-0.apk'], ...(a.built ? [] : [['ANT USB Service', a.usb, 'ANT_Android_SDK/Services/Android_ANTUSBService_1-6-2.apk'] as [string, boolean, string]])] : [];
  useEffect(() => { checkAnt(); const t = setInterval(checkAnt, 3000); return () => clearInterval(t); }, []);
  return <details class="ant"><summary>ANT+ sensors{step === 'ready' ? ': ready' : ''}</summary>
    {!canAnt ? <p class="note">ANT+ works in the Repboard Android app, on a phone or a Google TV. Browsers cannot receive it.</p> : a && <>
      <p class="note">{a.built ? 'This device has an ANT+ radio.' : 'This device has no ANT+ radio, so it needs an ANT+ USB stick. On a phone, add a USB adapter if the stick does not fit.'}</p>
      <ul>{apps.map(([n, ok, f]) => <li key={n}><span><b>{n}</b><small>{ok ? 'Installed' : 'Free, from Garmin'}</small></span>{ok ? <Icon n="check" /> : <a class="btn" href={FILES + f}>Download</a>}</li>)}{!a.built && <li><span><b>ANT+ USB stick</b><small>{a.stick ? 'Plugged in' : 'Not plugged in'}</small></span>{a.stick && <Icon n="check" />}</li>}</ul>
      <p class={step === 'failed' || step === 'full' ? 'warn' : 'note'} role="status">{{ apps: 'Download and open each app above, then come back here.', stick: 'Plug in the stick and allow it if Android asks.', full: 'The ANT+ radio has no free channel. Close other apps that use ANT+ or turn off a sensor.', failed: 'ANT+ did not start. Unplug the stick, plug it in again, then look for sensors.', ready: 'Tap Add a heart rate sensor above. ANT+ sensors appear in the same list.' }[step!]}</p></>}</details>;
}
export function HeartSettings() {
  useEffect(() => { const off = hold(); return () => { look(false); off(); }; }, []);
  const h = usePeople(), [open, setOpen] = useState(''), who = profiles(), used = h.people.map((p) => p.me);
  const add = (s: { id: string; name: string }) => { const mine = !used.includes(who.active), n = who.list.find((x) => x.id === who.active)!.name; addPerson(s, mine && n !== 'My profile' ? n : mine ? 'Me' : `Guest ${h.people.length}`, mine ? who.active : undefined); };
  return <><h2>Heart rate</h2><p class="note">Pair a watch, band or chest strap for each person. Everyone gets a ring on the workout screen and the TV, up to {MOST} at once.</p>
    {h.people.length > 0 && <ul class="pairs">{h.people.map((p) => <li key={p.id}><div class="pair"><Ring bpm={h.bpm(p)} max={maxOf(p)} name={p.name} /><button class="who" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}><b>{p.name}</b><small>{p.sensor.name}{p.me === who.active ? '. Saved to your log' : ''}</small></button><button class="link" onClick={() => setOpen(open === p.id ? '' : p.id)}>{open === p.id ? 'Close' : 'Edit'}</button></div>{open === p.id && <Edit p={p} used={used} gone={() => setOpen('')} reconnect={canWeb && !h.bpm(p)} />}</li>)}</ul>}
    {canPulse ? <>{h.scanning ? <><h3>Nearby sensors</h3>{h.found.length ? <ul class="tvs">{h.found.map((s) => <li key={s.id}><button onClick={() => add(s)}><Icon n="plus" /><span><b>{s.name}</b><small>Tap to add</small></span></button></li>)}</ul> : <p class="note" role="status">Looking. Turn on heart rate sharing on the watch or put the strap on.</p>}<button class="btn" onClick={() => look(false)}>Stop looking</button></> : <button class="btn" onClick={() => look(true)}><Icon n="plus" /> Add a heart rate sensor</button>}</>
      : h.choices ? <><h3>Nearby sensors</h3>{h.choices.length ? <ul class="tvs">{h.choices.map((s) => <li key={s.id}><button onClick={() => choose(s.id)}><Icon n="plus" /><span><b>{s.name || 'Heart rate sensor'}</b><small>Tap to connect</small></span></button></li>)}</ul> : <p class="note" role="status">Looking. Turn on heart rate sharing on the watch or put the strap on.</p>}<button class="btn" onClick={() => choose('')}>Stop looking</button></>
      : canWeb ? <button class="btn" onClick={() => void pick().then((s) => s && add(s))}><Icon n="plus" /> Add a heart rate sensor</button> : <p class="warn">This browser cannot reach Bluetooth sensors. Use the Repboard Android app, or Chrome on Android or a computer.</p>}
    {h.note && <p class="warn" role="status">{h.note}</p>}
    <AntSetup a={h.ant} />
    <details><summary>How to connect each watch</summary><dl class="watches">{GUIDE.map(([n, t]) => <div key={n}><dt>{n}</dt><dd>{t}</dd></div>)}</dl></details></>;
}
function Edit({ p, used, gone, reconnect }: { p: Person; used: (string | undefined)[]; gone(): void; reconnect: boolean }) {
  const num = (v: string, lo: number, hi: number) => { const n = Math.round(parseFloat(v)); return n >= lo && n <= hi ? n : undefined; };
  return <div class="pairedit"><Switch id={`p-${p.id}`} on={p.on} set={(v) => editPerson(p.id, { on: v })} label="Training today" sub="Connects and shows a ring" />
    <div class="fields"><label class="field">Name<input value={p.name} maxLength={16} onChange={(e) => { const v = e.currentTarget.value.trim(); if (v) editPerson(p.id, { name: v }); }} /></label><label class="field">Age<input type="number" inputMode="numeric" min="8" max="100" value={p.age ?? ''} onChange={(e) => editPerson(p.id, { age: num(e.currentTarget.value, 8, 100) })} /></label><label class="field">Maximum heart rate<input type="number" inputMode="numeric" min="120" max="230" placeholder={String(maxOf({ age: p.age }))} value={p.max ?? ''} onChange={(e) => editPerson(p.id, { max: num(e.currentTarget.value, 120, 230) })} /></label></div>
    <p class="note">Zones use {maxOf(p)} as the maximum{p.max ? '' : p.age ? ', estimated from age' : '. Add an age for a better estimate'}.</p>
    <h3>Save heart rate to</h3><div class="chips"><button class={`chip ${p.me ? '' : 'on'}`} aria-pressed={!p.me} onClick={() => editPerson(p.id, { me: undefined })}>Nobody, a guest</button>{profiles().list.map((x) => <button key={x.id} class={`chip ${p.me === x.id ? 'on' : ''}`} aria-pressed={p.me === x.id} disabled={p.me !== x.id && used.includes(x.id)} onClick={() => editPerson(p.id, { me: x.id })}>{x.name}</button>)}</div>
    <div class="row">{reconnect && <button class="btn" onClick={() => void pick(p)}>Connect again</button>}<button class="btn" onClick={() => { removePerson(p.id); gone(); }}>Remove</button></div></div>;
}
