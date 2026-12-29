// Copies of every profile, kept on this device without being asked. They are the same text as an exported backup.
import { backup, readBackup, type Backup } from './engine/export.ts';
import { loadClips, packClips } from './engine/clips.ts';
import { everyone, get } from './store.ts';

/** `n` is how many workouts all profiles hold together. */
export interface Snap { at: number; n: number; people: number; why: 'auto' | 'before' | 'mine'; text: string }
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('repboard-backups', 1); r.onupgradeneeded = () => r.result.createObjectStore('copies', { keyPath: 'at' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); });
const run = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await open(); try { return await new Promise<T>((ok, no) => { const t = d.transaction('copies', mode), r = f(t.objectStore('copies')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
export const version = typeof __VERSION__ === 'string' ? __VERSION__ : '';
/** The whole backup as text, with the user's sounds. */
export async function fullBackup(ids?: string[], kind: Backup['kind'] = 'full', sounds = true) { if (sounds) await loadClips(); return backup(everyone(ids), sounds && kind === 'full' ? packClips() : [], kind, version); }
/** Newest first. */
export async function snaps(): Promise<Snap[]> { try { return ((await run('readonly', (s) => s.getAll())) as Snap[]).sort((a, b) => b.at - a.at); } catch { return []; } }
/** False when this browser cannot store copies, as in a private window. Sounds stay out, since they rarely change and are large. */
export async function takeSnap(why: Snap['why']): Promise<boolean> {
  try {
    const text = await fullBackup(undefined, 'full', false), all = everyone(), n = all.reduce((a, p) => a + (p.data.history as unknown[]).length, 0); await run('readwrite', (s) => s.put({ at: Date.now(), n, people: all.length, why, text } satisfies Snap));
    for (const x of (await snaps()).slice(get().settings.screen.keep)) await run('readwrite', (s) => s.delete(x.at)); return true;
  } catch { return false; }
}
export const dropSnap = (at: number) => run('readwrite', (s) => s.delete(at)).catch(() => undefined);
export const readSnap = (s: Snap) => readBackup(s.text);
/** Keeps a copy when the last one is old enough and there is something to lose. */
export async function autoSnap(now = Date.now()) {
  const { copies } = get().settings.screen; if (copies === 'off' || !everyone().some((p) => (p.data.history as unknown[]).length || p.data.weightsSet)) return;
  const last = (await snaps()).find((s) => s.why === 'auto'); if (!last || now - last.at > (copies === 'day' ? 20 : 164) * 3.6e6) await takeSnap('auto');
}
export function startSnaps() { setTimeout(() => void autoSnap(), 8000); setInterval(() => void autoSnap(), 3.6e6); }
