// Music during a workout: the built-in band, the user's songs, or a playlist in another app.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Segment, Workout } from '../engine/generate.ts';
import { FAMILIES, feel, LiveBand, MOODS, placeOf, TUNES, type Deck, type Mood, type Music } from '../engine/music.ts';
import { addSongs, dropSong, Jukebox, markSong, useSongs, type Song } from '../engine/songs.ts';
import { native } from '../tv/link.ts';
import { get, setSettings, useStore } from '../store.ts';
import { Switch } from './build.tsx';
import { isTv } from './env.ts';
import { Icon } from './icons.tsx';

export const putMusic = (p: Partial<Music>) => setSettings({ music: { ...get().settings.music, ...p } });
const SETS: [string, (Mood | 'auto')[]][] = [['Mood', ['auto', ...(Object.keys(MOODS) as Mood[])]], ...FAMILIES], moodName = (m: Mood | 'auto') => (m === 'auto' ? 'Match the workout' : TUNES[m]);
const keys = (k: 'toggle' | 'next' | 'prev') => native?.mediaKey?.(k);

export interface Playing { /** Silence or lower the music for this many seconds. */ duck(sec: number): void; next(): void; song: string }
/** Keeps the music in step with the workout. `here` is false while another screen makes the sound. */
export function useMusic(m: Music, w: Workout, s: Segment, playing: boolean, here: boolean): Playing {
  const deck = useRef<{ from: string; d: Deck } | null>(null), low = useRef(false), wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), [song, setSong] = useState(''), now = useRef(m); now.current = m;
  const from = here && (m.from === 'built' || m.from === 'mine') ? m.from : 'off', f = feel(m.from === 'mine' ? { ...m, mood: 'auto' } : m, w, s), loud = () => { const v = now.current, soft = v.from === 'mine' && v.calm && f.force < 0.5 ? 0.5 : 1; return v.volume * soft * (low.current ? 0.3 : 1); };
  useEffect(() => {
    if (deck.current && deck.current.from !== from) { deck.current.d.close(); deck.current = null; setSong(''); } if (from === 'off') return;
    if (!deck.current) { const j = from === 'mine' ? new Jukebox() : new LiveBand(); if (j instanceof Jukebox) j.told = () => setSong(j.now); deck.current = { from, d: j }; }
    const d = deck.current.d; d.mood(f.mood, f.force); d.volume(loud(), 0.6); if (playing) d.start(); else d.stop();
  }, [from, f.mood, f.force, m.volume, m.calm, playing]);
  useEffect(() => () => { clearTimeout(wait.current); deck.current?.d.close(); deck.current = null; }, []);
  return { song, next: () => deck.current?.d.next(), duck: (sec) => { if (!now.current.duck || !deck.current) return; low.current = true; deck.current.d.volume(loud(), 0.12); clearTimeout(wait.current); wait.current = setTimeout(() => { low.current = false; deck.current?.d.volume(loud(), 0.7); }, sec * 1000); } };
}
/** The music sheet during a workout. */
export function MusicSheet({ play, close }: { play: Playing; close(): void }) {
  const m = useStore().settings.music, songs = useSongs();
  return <div class="veil" role="dialog" aria-modal="true" aria-label="Music" onClick={(e) => e.target === e.currentTarget && close()}><div class="dialog musicbox"><button class="ib x" onClick={close} aria-label="Close" data-first><Icon n="close" /></button><h2>Music</h2><Source m={m} songs={songs.length} top={<><Loud m={m} /><button class="btn" onClick={play.next}><Icon n="next" s={18} /> New tune</button></>} />
    {m.from === 'mine' && play.song && <p class="note">Now playing: {play.song}</p>}{m.from === 'mine' && <><Loud m={m} /><button class="btn" onClick={play.next}><Icon n="next" s={18} /> Next song</button></>}
    {m.from === 'app' && <><Lists m={m} />{native?.mediaKey && <div class="row"><button class="ib" aria-label="Previous song" onClick={() => keys('prev')}><Icon n="prev" /></button><button class="ib" aria-label="Play or pause the music" onClick={() => keys('toggle')}><Icon n="play" /></button><button class="ib" aria-label="Next song" onClick={() => keys('next')}><Icon n="next" /></button></div>}</>}</div></div>;
}
const Loud = ({ m }: { m: Music }) => <label class="field vol" for="m-vol">Music volume<input id="m-vol" type="range" min="0" max="1" step="0.05" value={m.volume} onInput={(e) => putMusic({ volume: parseFloat(e.currentTarget.value) })} /></label>;
/** Where the music comes from and its style. `top` sits above the long list of styles. */
function Source({ m, songs, top }: { m: Music; songs: number; top?: ComponentChildren }) {
  const all: [Music['from'], string][] = [['off', 'No music'], ['built', 'Built in'], ...(isTv ? [] : [['mine', 'My songs'], ['app', 'Another app']] as [Music['from'], string][])];
  return <><div class="chips" role="radiogroup" aria-label="Music from">{all.map(([k, n]) => <button key={k} role="radio" aria-checked={m.from === k} class={`chip ${m.from === k ? 'on' : ''}`} onClick={() => putMusic({ from: k })}>{n}</button>)}</div>
    {m.from === 'built' && <>{top}{SETS.map(([h, l]) => <div key={h}><h3>{h}</h3><div class="chips" role="radiogroup" aria-label={h}>{l.map((k) => <button key={k} role="radio" aria-checked={m.mood === k} class={`chip ${m.mood === k ? 'on' : ''}`} onClick={() => putMusic({ mood: k })}>{moodName(k)}</button>)}</div></div>)}</>}
    {m.from === 'mine' && songs === 0 && <p class="note">Add songs in Settings, under Music.</p>}</>;
}
/** Buttons that open the saved playlists where they live. */
function Lists({ m, edit }: { m: Music; edit?: boolean }) {
  if (!m.lists.length) return edit ? null : <p class="note">Add a playlist link in Settings, under Music. Or start any music app yourself, and Repboard’s sounds play over it.</p>;
  return <ul class="log lists">{m.lists.map((l) => <li key={l.url}><span><b>{l.name}</b><small>{placeOf(l.url)}</small></span><a class="btn" href={l.url} target="_blank" rel="noreferrer">Open</a>{edit && <button class="ib" aria-label={`Remove ${l.name}`} onClick={() => putMusic({ lists: m.lists.filter((x) => x.url !== l.url) })}><Icon n="close" s={18} /></button>}</li>)}</ul>;
}
let demo: LiveBand | undefined, end: ReturnType<typeof setTimeout> | undefined;
export function MusicSettings() {
  const m = useStore().settings.music, songs = useSongs(), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [name, setName] = useState(''), [url, setUrl] = useState(''), [on, setOn] = useState(false), place = placeOf(url);
  const hush = () => { clearTimeout(end); demo?.close(); demo = undefined; setOn(false); }; useEffect(() => hush, []); useEffect(() => setNote(''), [m.from]); useEffect(() => { if (m.from !== 'built') hush(); else if (demo) { demo.mood(m.mood === 'auto' ? 'high' : m.mood, 1); demo.volume(m.volume, 0.2); clearTimeout(end); end = setTimeout(hush, 25000); } }, [m.from, m.mood, m.volume]);
  const hear = () => { if (on) { hush(); return; } demo = new LiveBand(); demo.mood(m.mood === 'auto' ? 'high' : m.mood, 1); demo.volume(m.volume, 0.1); demo.start(); setOn(true); end = setTimeout(hush, 25000); };
  return <><h2>Music</h2><p class="note">Music starts and stops with the workout. It is off until you choose something.</p><Source m={m} songs={-1} top={<><p class="note">{m.mood === 'auto' ? 'High energy for intervals, urban for lifting, chill for slow reps, and stretching or relax for the end.' : 'Tap Listen, then try styles below. Every tune is made up on the spot, so it needs no internet and never ends.'}</p><button class="btn" aria-pressed={on} onClick={hear}><Icon n={on ? 'pause' : 'play'} s={18} /> {on ? 'Stop' : 'Listen'}</button></>} />
    {m.from === 'mine' && <><p class="note">Songs stay on this device, so they are not in backups or on your other devices. With a TV connected, they keep playing here.</p>{songs.length > 0 && <ul class="log lists">{songs.map((s) => <li key={s.id}><span><b>{s.name}</b></span><select aria-label={`When to play ${s.name}`} value={s.when} onChange={(e) => void markSong(s.id, e.currentTarget.value as Song['when'])}><option value="any">Any time</option><option value="main">Hard parts</option><option value="easy">Warm-up and stretching</option></select><button class="ib" aria-label={`Remove ${s.name}`} onClick={() => void dropSong(s.id)}><Icon n="close" s={18} /></button></li>)}</ul>}
      <label class={`btn file ${busy ? 'busy' : ''}`} for="songs">{busy ? 'Adding…' : 'Add songs'}<input id="songs" type="file" accept="audio/*,.mp3,.m4a,.ogg,.opus,.flac,.wav" multiple disabled={busy} onChange={(e) => { const f = [...(e.currentTarget.files ?? [])]; e.currentTarget.value = ''; if (!f.length) return; setBusy(true); void addSongs(f).then(setNote).finally(() => setBusy(false)); }} /></label></>}
    {m.from === 'app' && <><p class="note">Spotify, YouTube, YouTube Music, Apple Music and others play in their own app. Save a playlist link here to open it with one tap, then come back to Repboard. {native?.mediaKey ? 'During a workout, the music button can pause and skip songs.' : 'Repboard’s buzzers and voice play over the music.'}</p><Lists m={m} edit />
      <form class="fields" onSubmit={(e) => { e.preventDefault(); if (!place) return; putMusic({ lists: [...m.lists.filter((x) => x.url !== url.trim()), { name: name.trim() || `${place} playlist`, url: url.trim() }].slice(-30) }); setName(''); setUrl(''); }}><label class="field wide">Playlist link<input type="url" inputMode="url" maxLength={600} value={url} placeholder="https://open.spotify.com/playlist/…" onInput={(e) => setUrl(e.currentTarget.value)} /></label><label class="field">Name<input type="text" maxLength={60} value={name} placeholder="Leg day" onInput={(e) => setName(e.currentTarget.value)} /></label><button class="btn" disabled={!place}>Add</button></form>{url.trim() && !place && <p class="warn">Paste a share link from Spotify, YouTube, YouTube Music, Apple Music, SoundCloud, TIDAL, Deezer, Amazon Music or Bandcamp.</p>}</>}
    {(m.from === 'built' || m.from === 'mine') && <><Loud m={m} /><Switch id="m-calm" on={m.calm} set={(calm) => putMusic({ calm })} label="Softer while resting" /><Switch id="m-duck" on={m.duck} set={(duck) => putMusic({ duck })} label="Lower the music for the voice and buzzers" /></>}{note && <p class="note" role="status">{note}</p>}</>;
}
