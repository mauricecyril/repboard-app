// The user's own sounds. Every recording or file becomes a short mono WAV, which any phone, browser or TV can play.
import { useEffect, useState } from 'preact/hooks';
import type { When } from './hype.ts';

export interface Clip { id: string; name: string; sec: number; /** Short sounds for the buzzer and countdown, or longer coaching. */ use: 'cue' | 'coach'; when: When; wav: Uint8Array }
export const RATE = 22050, LIMIT = { cue: 10, coach: 30 } as const, MOST = 60;
/** Largest WAV a TV accepts. */
export const MAX_BYTES = 44 + RATE * 2 * (LIMIT.coach + 1);

let clips: Clip[] = [], ready: Promise<void> | null = null; const subs = new Set<() => void>(), told = () => subs.forEach((f) => f());
/** Sounds a phone sent to this TV. Kept until the screen closes. */
const sent = new Map<string, Uint8Array>();
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('repboard-sounds', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
/** Private windows have no storage, so there the sounds last until the page closes. */
async function store(f: (s: IDBObjectStore) => void) { try { const d = await open(), t = d.transaction('clips', 'readwrite'); f(t.objectStore('clips')); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); d.close(); return true; } catch { return false; } }
export function loadClips() {
  return (ready ??= (async () => { try { const d = await open(), l = await new Promise<Clip[]>((ok, no) => { const r = d.transaction('clips').objectStore('clips').getAll(); r.onsuccess = () => ok(r.result as Clip[]); r.onerror = () => no(r.error); }); d.close(); clips = [...l.filter((c) => !clips.some((x) => x.id === c.id)), ...clips]; told(); } catch { /* none saved */ } })());
}
export const allClips = () => clips;
export const onClips = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const bytesOf = (id: string) => clips.find((c) => c.id === id)?.wav ?? sent.get(id);
export const keepSent = (id: string, wav: Uint8Array) => { if (sent.size > MOST) sent.clear(); sent.set(id, wav); };
export function useClips() { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); void loadClips(); return () => { subs.delete(f); }; }, []); return clips; }

/** Cuts silence off both ends, evens out the volume and limits the length. */
export function tidy(x: Float32Array, rate: number, max: number): Float32Array {
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v)); if (peak < 0.003) return new Float32Array(0);
  const gate = peak * 0.03, pad = Math.round(rate * 0.04); let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < gate) a++; while (b > a && Math.abs(x[b]) < gate) b--;
  a = Math.max(0, a - pad); b = Math.min(x.length, b + pad * 3, a + Math.floor(max * rate)); const o = x.slice(a, b), k = Math.min(12, 0.92 / peak), fade = Math.min(o.length, Math.round(rate * 0.012));
  for (let i = 0; i < o.length; i++) o[i] *= k * Math.min(1, (o.length - i) / fade); return o;
}
export function toWav(x: Float32Array, rate = RATE): Uint8Array {
  const o = new Uint8Array(44 + x.length * 2), d = new DataView(o.buffer), s = (at: number, t: string) => { for (let i = 0; i < t.length; i++) o[at + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return o;
}
/** Length in seconds of a WAV this app made, or null when it is anything else. */
export function wavSec(b: Uint8Array): number | null {
  if (b.length < 46 || b.length > MAX_BYTES) return null; const t = (a: number, n: number) => String.fromCharCode(...b.subarray(a, a + n)), d = new DataView(b.buffer, b.byteOffset, b.length);
  return t(0, 4) === 'RIFF' && t(8, 8) === 'WAVEfmt ' && d.getUint16(20, true) === 1 && d.getUint16(22, true) === 1 && d.getUint32(24, true) === RATE && d.getUint32(40, true) === b.length - 44 ? (b.length - 44) / 2 / RATE : null;
}
/** Reads any audio the browser understands. The message in a thrown error is meant for the user. */
export async function addClip(data: Blob, name: string, use: Clip['use']): Promise<{ clip: Clip; saved: boolean }> {
  await loadClips(); if (clips.length >= MOST) throw new Error(`You have ${MOST} sounds, which is the most Repboard keeps. Remove one first.`); if (data.size > 6e7) throw new Error('That file is too large. Pick one under 60 MB.');
  let buf: AudioBuffer; const C = globalThis.OfflineAudioContext; try { buf = await new C(1, 1, RATE).decodeAudioData(await data.arrayBuffer()); } catch { throw new Error('That file has no sound this device can read. Try an MP3, M4A or WAV file.'); }
  const mono = new Float32Array(buf.length); for (let c = 0; c < buf.numberOfChannels; c++) { const x = buf.getChannelData(c); for (let i = 0; i < x.length; i++) mono[i] += x[i] / buf.numberOfChannels; }
  const x = tidy(mono, buf.sampleRate, LIMIT[use]); if (x.length < buf.sampleRate * 0.03) throw new Error('No sound was heard. Try again closer to the microphone.');
  const clip: Clip = { id: Math.random().toString(36).slice(2, 12), name: name.trim().slice(0, 40) || 'My sound', use, when: 'work', sec: Math.round((x.length / RATE) * 100) / 100, wav: toWav(x) };
  clips = [...clips, clip]; told(); return { clip, saved: await store((s) => s.put(clip)) };
}
export function editClip(id: string, p: Partial<Pick<Clip, 'name' | 'when'>>) { clips = clips.map((c) => (c.id === id ? { ...c, ...p } : c)); const c = clips.find((x) => x.id === id); told(); if (c) void store((s) => s.put(c)); }
export function removeClip(id: string) { clips = clips.filter((c) => c.id !== id); told(); void store((s) => s.delete(id)); }

export function to64(b: Uint8Array) { let s = ''; for (let i = 0; i < b.length; i += 8190) s += btoa(String.fromCharCode(...b.subarray(i, i + 8190))); return s; }
export function from64(t: string) { try { const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; } catch { return null; } }
export type Packed = Omit<Clip, 'wav'> & { wav: string };
export const packClips = (): Packed[] => clips.map((c) => ({ ...c, wav: to64(c.wav) }));
/** Adds the sounds from a backup, skipping any already here. */
export async function unpackClips(l: unknown) {
  await loadClips(); if (!Array.isArray(l)) return;
  for (const c of l.slice(0, MOST) as Partial<Packed>[]) { const wav = typeof c?.wav === 'string' ? from64(c.wav) : null, sec = wav && wavSec(wav); if (!wav || !sec || typeof c.id !== 'string' || !/^[a-z0-9]{4,12}$/.test(c.id) || clips.length >= MOST || clips.some((x) => x.id === c.id)) continue; const n: Clip = { id: c.id, name: String(c.name ?? 'My sound').slice(0, 40), sec, use: c.use === 'coach' ? 'coach' : 'cue', when: c.when === 'rest' || c.when === 'end' ? c.when : 'work', wav }; clips = [...clips, n]; await store((s) => s.put(n)); }
  told();
}
const PIECE = 48000;
/** A sound in pieces small enough for Google Cast, which allows 64 KB a message. */
export function pieces(id: string): { id: string; i: number; n: number; d: string }[] { const b = bytesOf(id); if (!b) return []; const t = to64(b), n = Math.ceil(t.length / PIECE); return Array.from({ length: n }, (_, i) => ({ id, i, n, d: t.slice(i * PIECE, (i + 1) * PIECE) })); }
const parts = new Map<string, string[]>();
/** Collects pieces on the TV. True once a sound is complete and valid. */
export function takePiece(p: { id: string; i: number; n: number; d: string }) {
  if (parts.size > 12) parts.clear(); const l = p.i === 0 ? [] : parts.get(p.id); if (!l || l.length !== p.i) { parts.delete(p.id); return false; } l.push(p.d); parts.set(p.id, l); if (l.length < p.n) return false;
  parts.delete(p.id); const b = from64(l.join('')); if (!b || !wavSec(b)) return false; keepSent(p.id, b); return true;
}
