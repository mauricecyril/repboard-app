// Songs the user adds. They stay in this device's own storage and are never sent anywhere.
import { useEffect, useState } from 'preact/hooks';
import type { Deck, Mood } from './music.ts';

export interface Song { id: string; name: string; bytes: number; /** Which part of a workout it is for. */ when: 'any' | 'main' | 'easy' }
type Stored = Song & { file: Blob };
export const MOST = 200, ROOM = 1.5e9;
let songs: Song[] = [], ready: Promise<void> | null = null; const subs = new Set<() => void>(), told = () => subs.forEach((f) => f());
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('repboard-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
async function using<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await open(); try { return await new Promise<T>((ok, no) => { const t = d.transaction('songs', mode), r = f(t.objectStore('songs')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
const plain = ({ id, name, bytes, when }: Song): Song => ({ id, name, bytes, when });
export const loadSongs = () => (ready ??= using('readonly', (s) => s.getAll() as IDBRequest<Stored[]>).then((l) => { songs = l.map(plain).sort((a, b) => a.name.localeCompare(b.name)); told(); }).catch(() => {}));
export function useSongs() { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); void loadSongs(); return () => { subs.delete(f); }; }, []); return songs; }
/** Resolves to what to tell the user. */
export async function addSongs(files: File[]): Promise<string> {
  await loadSongs(); let n = 0, bad = 0;
  for (const f of files) {
    if (songs.length >= MOST || songs.reduce((a, s) => a + s.bytes, 0) + f.size > ROOM) return `Added ${n}. There is room for ${MOST} songs and 1.5 GB.`;
    const name = f.name.replace(/\.[a-z0-9]{2,4}$/i, '').slice(0, 100) || 'Song'; if (songs.some((s) => s.name === name && s.bytes === f.size)) continue;
    if (!(await playable(f))) { bad++; continue; }
    const s: Song = { id: Math.random().toString(36).slice(2, 12), name, bytes: f.size, when: 'any' };
    try { await using('readwrite', (x) => x.put({ ...s, file: f } satisfies Stored)); } catch { return `Added ${n}. This device has no more room for songs, or does not let the app keep files.`; }
    songs = [...songs, s].sort((a, b) => a.name.localeCompare(b.name)); n++; told();
  }
  return `${n ? `Added ${n} ${n === 1 ? 'song' : 'songs'}.` : 'Nothing new was added.'}${bad ? ` ${bad} ${bad === 1 ? 'file is' : 'files are'} in a format this device cannot play.` : ''}`;
}
const playable = (f: Blob) => new Promise<boolean>((ok) => { const a = new Audio(), u = URL.createObjectURL(f), end = (v: boolean) => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); ok(v); }, t = setTimeout(() => end(false), 8000); a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration > 1); a.onerror = () => end(false); a.src = u; });
export async function dropSong(id: string) { try { await using('readwrite', (s) => s.delete(id)); } catch { /* gone already */ } songs = songs.filter((s) => s.id !== id); told(); }
export async function markSong(id: string, when: Song['when']) { try { const s = await using('readonly', (x) => x.get(id) as IDBRequest<Stored | undefined>); if (s) await using('readwrite', (x) => x.put({ ...s, when })); } catch { /* kept until the app closes */ } songs = songs.map((s) => (s.id === id ? { ...s, when } : s)); told(); }

/** Plays the user's songs in a random order, without a repeat until all have had a turn. */
export class Jukebox implements Deck {
  private a?: HTMLAudioElement; private url = ''; private on = false; private v = 0.5; private easy = false; private done = new Set<string>(); private id = ''; private fade?: ReturnType<typeof setInterval>; private turn = 0;
  /** The name of the song that is on. */ now = ''; told?: () => void;
  start() { if (this.on) return; this.on = true; if (this.a?.src) { this.a.volume = this.v; void this.a.play().catch(() => {}); } else void this.load(); }
  stop() { this.on = false; this.a?.pause(); }
  next() { this.done.add(this.id); void this.load(); }
  private fits = (s: Song) => s.when === 'any' || s.when === (this.easy ? 'easy' : 'main');
  private async load(tries = 0): Promise<void> {
    const mine = ++this.turn; await loadSongs(); let l = songs.filter(this.fits); if (!l.length) l = songs; if (!l.length || tries > 5 || mine !== this.turn) return;
    let free = l.filter((s) => !this.done.has(s.id)); if (!free.length) { this.done.clear(); free = l.length > 1 ? l.filter((s) => s.id !== this.id) : l; }
    const s = free[Math.floor(Math.random() * free.length)], got = await using('readonly', (x) => x.get(s.id) as IDBRequest<Stored | undefined>).catch(() => undefined); if (mine !== this.turn) return; this.id = s.id; this.done.add(s.id); if (!got) return this.load(tries + 1);
    const a = (this.a ??= new Audio()), old = this.url; a.onended = () => void this.load(); a.onerror = () => { if (a.src && this.on) void this.load(tries + 1); }; this.url = URL.createObjectURL(got.file); a.src = this.url; a.volume = this.v; if (old) URL.revokeObjectURL(old); this.now = s.name; this.told?.(); if (this.on) void a.play().catch(() => {});
  }
  volume(v: number, sec: number) { this.v = v; const a = this.a; if (!a) return; clearInterval(this.fade); const from = a.volume, n = Math.max(1, Math.round(sec / 0.05)); let i = 0; this.fade = setInterval(() => { i++; a.volume = Math.max(0, Math.min(1, from + ((v - from) * i) / n)); if (i >= n) clearInterval(this.fade); }, 50); }
  /** Changes songs when the workout moves between hard and easy parts and the current one is marked for the other. */
  mood(m: Mood, force: number) { const easy = m === 'relax' || m === 'stretch' || (force > 0.5 && force < 0.75); if (easy === this.easy) return; this.easy = easy; const s = songs.find((x) => x.id === this.id); if (this.on && s && !this.fits(s) && songs.some(this.fits)) void this.load(); }
  close() { this.turn++; this.on = false; clearInterval(this.fade); if (this.a) { this.a.onended = this.a.onerror = null; this.a.pause(); this.a.removeAttribute('src'); this.a = undefined; } if (this.url) URL.revokeObjectURL(this.url); this.url = ''; }
}
