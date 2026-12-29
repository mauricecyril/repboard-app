import { useState } from 'preact/hooks';
import { addProfile, profiles, removeProfile, renameProfile, switchProfile, useStore } from '../store.ts';
import { Icon } from './icons.tsx';

const TONES = ['red', 'blue', 'yellow', 'green', 'orange', 'white'];
export const Face = ({ id }: { id: string }) => { const l = profiles().list, i = Math.max(0, l.findIndex((p) => p.id === id)); return <span class={`face p-${TONES[i % TONES.length]}`} aria-hidden="true">{(l[i]?.name.trim()[0] ?? '?').toUpperCase()}</span>; };

/** Who is training: switch, add, rename or remove. */
export function ProfileList({ picked }: { picked?(): void }) {
  useStore(); const w = profiles(), [name, setName] = useState(''), [edit, setEdit] = useState<string | null>(null), [gone, setGone] = useState<string | null>(null);
  const make = (copy: boolean) => { addProfile(name, copy); setName(''); };
  return <><ul class="people">{w.list.map((p) => <li key={p.id} class={p.id === w.active ? 'on' : ''}>{edit === p.id
    ? <form class="rename" onSubmit={(e) => { e.preventDefault(); renameProfile(p.id, (e.currentTarget.elements.namedItem('n') as HTMLInputElement).value); setEdit(null); }}><label class="field" for={`n-${p.id}`}>Name<input id={`n-${p.id}`} name="n" defaultValue={p.name} maxLength={30} /></label><button class="btn solid">Save</button></form>
    : <><button class="who" aria-pressed={p.id === w.active} onClick={() => { switchProfile(p.id); picked?.(); }}><Face id={p.id} /><span><b>{p.name}</b><small>{p.id === w.active ? 'Training now' : 'Tap to switch'}</small></span></button><button class="link" onClick={() => setEdit(p.id)}>Rename</button>{w.list.length > 1 && <button class="link" onClick={() => setGone(p.id)}>Delete</button>}</>}
    {gone === p.id && <div class="sure"><p>Delete {p.name}? Its workouts, notes and settings cannot be brought back.</p><div class="row"><button class="btn" onClick={() => { removeProfile(p.id); setGone(null); }}>Delete profile</button><button class="btn" onClick={() => setGone(null)}>Keep it</button></div></div>}</li>)}</ul>
    <h3>New profile</h3><p class="note">For another person, or another place such as a hotel or a gym.</p><label class="field" for="new-profile">Name<input id="new-profile" value={name} maxLength={30} autocomplete="off" onInput={(e) => setName(e.currentTarget.value)} /></label>
    <div class="row addp"><button class="btn solid" disabled={!name.trim()} onClick={() => make(true)}>Copy my setup</button><button class="btn" disabled={!name.trim()} onClick={() => make(false)}>Start fresh</button></div><p class="note">A copy keeps your equipment, options and lifting weights. Each profile has its own workouts, plan and notes.</p></>;
}
export function ProfileSheet({ close }: { close(): void }) {
  return <div class="veil" role="dialog" aria-modal="true" aria-label="Profiles" onClick={(e) => e.target === e.currentTarget && close()}><div class="dialog"><button class="ib x" onClick={close} aria-label="Close"><Icon n="close" /></button><h2>Who is training?</h2><ProfileList picked={close} /></div></div>;
}
