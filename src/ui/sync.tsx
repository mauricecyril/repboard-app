import { useState } from 'preact/hooks';
import { copyOf, profiles } from '../store.ts';
import { answer, canSync, forget, matched, pairWith, turn, useSync, type Far } from '../sync.ts';
import { Switch } from './build.tsx';
import { plural } from './env.ts';
import { Icon } from './icons.tsx';

export function SyncSettings() {
  const s = useSync(), [gone, setGone] = useState('');
  if (!canSync) return <><h2>Sync between devices</h2><p class="note">Sync works between the Repboard apps for Android, Google TV, Windows, Mac and Linux. In a browser, export a backup and restore it on the other device.</p></>;
  return <><h2>Sync between devices</h2><Switch id="sync-on" on={s.on} set={turn} label="Sync over my Wi-Fi" sub="Profiles, plans, history, settings and your own sounds" />
    {s.on && <>{s.peers.length > 0 && <ul class="log synced">{s.peers.map((p) => <li key={p.id}><Icon n={p.here ? 'check' : 'swap'} /><span><b>{p.name}</b><small>{!p.key ? 'Needs pairing again' : p.here ? (p.joined ? 'In sync' : 'Setting up') : p.last ? `Last synced ${new Date(p.last).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : 'Not in reach'}</small></span>{gone === p.id ? <button class="btn" onClick={() => { forget(p.id); setGone(''); }}>Stop syncing</button> : <button class="link" onClick={() => setGone(p.id)}>Remove</button>}</li>)}</ul>}
      <h3>Add a device</h3>{s.near.length ? <ul class="tvs">{s.near.map((n) => <li key={n.id}><button disabled={!!s.wait} onClick={() => pairWith(n.id)}><Icon n="plus" /><span><b>{n.name}</b><small>{s.wait === n.id ? 'Connecting' : 'Pair'}</small></span></button></li>)}</ul> : <p class="note" role="status">Looking. Open Repboard on the other device, on the same Wi-Fi, and turn on sync there too.</p>}
      {s.note && <p class="warn" role="status">{s.note}</p>}
      <p class="note">Devices sync directly and encrypted while Repboard is open on both. Nothing goes through the internet, and there is no account. Deleting a profile removes it from one device only.</p></>}</>;
}
/** The six digits, and after that who is who. It shows on top of any page. */
export function SyncPrompt() {
  const s = useSync();
  if (s.ask) return <div class="veil" role="dialog" aria-modal="true" aria-label="Pair devices"><div class="dialog"><h2>Pair with {s.ask.peer.name}?</h2><p>Both screens should show this number.</p><p class="digits">{s.ask.digits}</p>{s.ask.said ? <p class="note" role="status">Now confirm on {s.ask.peer.name}.</p> : <div class="row"><button class="btn solid" data-first onClick={() => answer(true)}>The numbers match</button><button class="btn" onClick={() => answer(false)}>Cancel</button></div>}</div></div>;
  return s.match ? <Match key={s.match.peer.id} name={s.match.peer.name} far={s.match.far} /> : null;
}
function Match({ name, far }: { name: string; far: Far[] }) {
  const mine = profiles().list, [to, setTo] = useState<string[]>(() => { const used = new Set<string>(); return far.map((f) => { const x = mine.find((m) => !used.has(m.id) && m.name.toLowerCase() === f.name.toLowerCase()) ?? (mine.length === 1 && far.length === 1 && (!f.n || !copyOf(mine[0].id).state.history.length) ? mine[0] : undefined); if (x) used.add(x.id); return x?.id ?? ''; }); });
  return <div class="veil" role="dialog" aria-modal="true" aria-label="Match profiles"><div class="dialog"><h2>Who is who?</h2><p>Choose who each profile on {name} is, so their histories join up. A joined history cannot be split again.</p>
    {far.map((f, i) => <fieldset key={i} class="whois"><legend>{f.name} <small>{plural(f.n, 'workout')} on {name}</small></legend><div class="chips">{mine.map((m) => <button key={m.id} class={`chip ${to[i] === m.id ? 'on' : ''}`} aria-pressed={to[i] === m.id} disabled={to[i] !== m.id && to.includes(m.id)} onClick={() => setTo(to.map((x, k) => (k === i ? m.id : x)))}>Same as {m.name}</button>)}<button class={`chip ${to[i] ? '' : 'on'}`} aria-pressed={!to[i]} onClick={() => setTo(to.map((x, k) => (k === i ? '' : x)))}>Someone else</button></div></fieldset>)}
    <div class="row pad"><button class="btn solid" data-first onClick={() => matched(to)}>Start syncing</button></div></div></div>;
}
